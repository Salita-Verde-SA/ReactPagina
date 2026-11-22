"""Auditoria responsive con Playwright.

Uso:
  python -W ignore scripts/audit-responsive.py <outdir> [--base-url URL] [--widths 375,768,1280]
                                                [--themes oscuro,claro] [--routes /,/carrito]

Requiere el frontend (5173) y el backend (8090) levantados. Credenciales por
AUDIT_USER / AUDIT_PASS (usuario local de desarrollo); AUDIT_NOAUTH=1 audita sin sesion. Genera
<outdir>/<tema>/<ancho>/<ruta>.png y <outdir>/report.json.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROUTES = ["/", "/login", "/registro", "/registro-administrador", "/carrito", "/perfil",
          "/configuracion", "/calendario", "/favoritos", "/vista-previa", "/amigos",
          "/notificaciones", "/mensajes", "/mensajes/{conversacion}", "/solicitudes", "/configuracion/privacidad", "/configuracion/privacidad/personas", "/localidades", "/vista-admin-boliche", "/crear-evento-boliche",
          "/quienes-somos", "/politica-privacidad", "/404", "/buscar?q=techno", "/evento/{evento}",
          "/lugar/{lugar}", "/vista-administrador", "/login-admin", "/editar-perfil",
          "/gustos", "/gustos/bienvenida", "/cambiar-contrasena", "/eliminar-cuenta", "/historial-compras", "/editar-formas-pago",
          "/autenticacion-dos-factores", "/dispositivos-conectados", "/notificaciones-config", "/idioma-region",
          "/perfil/{usuario}", "/perfil/{usuario}/seguidores", "/conexiones/seguidores", "/recuperar-contrasena",
          "/editar-evento/{evento}", "/politica-de-devolucion", "/politica-de-servicio", "/403"]
HEIGHTS = {375: 812, 768: 1024, 1280: 800}

JS = """() => {
 const W = window.innerWidth, out = [];
 const doc = document.documentElement.scrollWidth;
 const sel = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
   (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
 const scrollParent = (el) => {
   let p = el.parentElement;
   while (p) {
     const o = getComputedStyle(p).overflowX;
     if (o === 'auto' || o === 'scroll') return true;
     p = p.parentElement;
   }
   return false;
 };
 for (const el of document.querySelectorAll('body *')) {
   const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
   const cs = getComputedStyle(el);
   if (cs.visibility === 'hidden' || cs.display === 'none') continue;
   if (cs.position === 'fixed' && r.right <= W + 1) continue;
   if (r.right > W + 2 || r.left < -2) {
     let p = el.parentElement, clipped = false;
     while (p) {
       const o = getComputedStyle(p).overflowX;
       if (o === 'hidden' || o === 'auto' || o === 'scroll') {
         const pr = p.getBoundingClientRect();
         if (pr.right <= W + 2 && pr.left >= -2) { clipped = true; break; }
       }
       p = p.parentElement;
     }
     if (!clipped) out.push(sel(el) + ` [${Math.round(r.left)}..${Math.round(r.right)}]`);
   }
 }
 const visible = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
   return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
 const ctrls = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')].filter(visible);
 const small32 = ctrls.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 32; });
 const small44 = ctrls.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 44; });
 const tiny = [...document.querySelectorAll('body *')].filter(e => visible(e) && e.childElementCount === 0 &&
   [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) &&
   parseFloat(getComputedStyle(e).fontSize) < 12 && !['SCRIPT', 'STYLE'].includes(e.tagName));
 return {docW: doc, W, overflow: [...new Set(out)].slice(0, 8), nOverflow: out.length,
         smallTargets: small32.length, smallTargets44: small44.length,
         smallSamples: [...new Set(small32.map(sel))].slice(0, 8),
         tinyText: tiny.length, tinySamples: [...new Set(tiny.map(sel))].slice(0, 8)};
}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("outdir")
    ap.add_argument("--base-url", default="http://localhost:5173")
    ap.add_argument("--api-url", default="http://localhost:8090")
    ap.add_argument("--widths", default="375,768,1280")
    ap.add_argument("--themes", default="oscuro,claro")
    ap.add_argument("--routes", default=",".join(ROUTES))
    a = ap.parse_args()
    user = os.environ.get("AUDIT_USER", "auditor")
    pwd = os.environ.get("AUDIT_PASS", "Audit1234!")
    widths = [int(w) for w in a.widths.split(",")]
    themes = a.themes.split(",")
    routes = a.routes.split(",")
    out = Path(a.outdir)
    res = {}
    # {evento}/{lugar}/{usuario} se resuelven con el primer elemento que devuelva el backend sembrado.
    ids = {}
    try:
        import urllib.request
        for clave, ruta in (("evento", "/api/publicaciones?size=1"), ("lugar", "/api/lugares?size=1")):
            with urllib.request.urlopen(a.api_url + ruta, timeout=10) as r0:
                ids[clave] = json.load(r0)["contenido"][0]["id"]
    except Exception as e:  # sin backend sembrado esas rutas dan 404/estado vacio
        print("aviso: no se pudieron resolver ids de evento/lugar:", e)
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context()
        if os.environ.get("AUDIT_NOAUTH"):  # sin sesion: rutas de auth y publicas
            r = type("R", (), {"status": 0})()
        else:
            r = ctx.request.post(a.api_url + "/api/auth/login", data={"username": user, "password": pwd})
        if r.status >= 400:
            r = ctx.request.post(a.api_url + "/api/auth/register", data={
                "dni": "40111222", "nombre": "Test", "apellido": "Audit", "email": "audit@test.com",
                "username": user, "password": pwd, "localidad": "CAPITAL"})
        print("auth", r.status)
        try:  # {conversacion}: la primera conversacion del usuario de auditoria (si tiene)
            rc = ctx.request.get(a.api_url + "/api/conversaciones?size=1")
            ids["conversacion"] = rc.json()["contenido"][0]["id"] if rc.ok else "x"
        except Exception:
            ids["conversacion"] = "x"
        routes = [rt.format(**{"evento": ids.get("evento", "x"), "lugar": ids.get("lugar", "x"), "usuario": user,
                               "conversacion": ids.get("conversacion", "x")}) for rt in routes]
        for tema in themes:
            for w in widths:
                d = out / tema / str(w)
                d.mkdir(parents=True, exist_ok=True)
                pg = ctx.new_page()
                pg.set_viewport_size({"width": w, "height": HEIGHTS.get(w, 900)})
                for rt in routes:
                    try:
                        pg.goto(a.base_url + rt, wait_until="load", timeout=20000)
                    except Exception:
                        pg.wait_for_timeout(1500)
                    pg.wait_for_timeout(1200)
                    if tema == "claro":
                        pg.evaluate("document.body.classList.add('claro')")
                    else:
                        pg.evaluate("document.body.classList.remove('claro')")
                    pg.wait_for_timeout(800)  # deja terminar las transiciones del tema
                    info = pg.evaluate(JS)
                    info["claro"] = pg.evaluate("document.body.classList.contains('claro')")
                    name = re.sub(r"[^A-Za-z0-9_-]", "_", rt.strip("/") or "home")[:60]
                    pg.screenshot(path=str(d / f"{name}.png"), full_page=False)
                    res[f"{tema}|{rt}@{w}"] = info
                pg.close()
        b.close()
    out.mkdir(parents=True, exist_ok=True)
    json.dump(res, open(out / "report.json", "w"), indent=1)
    tot = {}
    for k, v in res.items():
        tema, rest = k.split("|")
        w = rest.split("@")[1]
        t = tot.setdefault((tema, w), dict(rutasDesborde=0, desbordes=0, small32=0, small44=0, tiny=0))
        t["rutasDesborde"] += v["docW"] > v["W"] + 1 or v["nOverflow"] > 0
        t["desbordes"] += v["nOverflow"]
        t["small32"] += v["smallTargets"]
        t["small44"] += v["smallTargets44"]
        t["tiny"] += v["tinyText"]
        flag = "OVERFLOW" if v["docW"] > v["W"] + 1 else ""
        print(f"{k:42} docW={v['docW']:5} {flag:8} over={v['nOverflow']:3} <32={v['smallTargets']:3} <44={v['smallTargets44']:3} tiny={v['tinyText']:3} {'; '.join(v['overflow'][:3])}")
    print("\nRESUMEN (tema, ancho): rutas con desborde / desbordes / controles<32 / controles<44 / texto<12")
    for (tema, w), t in sorted(tot.items()):
        print(f"{tema:7} {w:5} {t['rutasDesborde']:3} {t['desbordes']:4} {t['small32']:4} {t['small44']:4} {t['tiny']:4}")


if __name__ == "__main__":
    sys.exit(main())
