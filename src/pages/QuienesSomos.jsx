import PaginaLegal from '../components/ui/PaginaLegal';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import Icono from '../components/ui/Icono';
import '../css/paginas/politicas.css';

function QuienesSomos() {
  return (
    <PaginaLegal titulo="Quiénes Somos" subtitulo="Conocé más sobre RUMBLE" volverA="/" volverTexto="Volver al inicio">
      <section className="legal-seccion">
                <SeccionCabecera titulo="Bienvenidos a RUMBLE" />
                <p>
                  Somos <strong>RUMBLE</strong>, tu plataforma centralizada para descubrir y adquirir entradas
                  para los mejores eventos. Nuestra misión es simple: conectar a las personas con
                  las experiencias que aman, de la forma más fácil y segura posible.
                </p>
              </section>

              <section className="legal-seccion">
                <SeccionCabecera titulo="¿Qué Hacemos?" />
                <p>
                  Nos dedicamos a la venta de tickets para todo tipo de eventos.
                  Creemos que cada salida es una oportunidad para crear recuerdos inolvidables,
                  y queremos ser el puente para que eso suceda. En nuestra plataforma encontrarás:
                </p>
                <ul>
                  <li><Icono nombre="musica" /> Conciertos y Festivales</li>
                  <li><Icono nombre="edificio" /> Entradas a Boliches y Bares</li>
                  <li><Icono nombre="candado" /> Obras de Teatro y Eventos Culturales</li>
                  <li><Icono nombre="microfono" /> Shows de Stand Up</li>
                  <li><Icono nombre="BAR" /> Ferias, Degustaciones y mucho más.</li>
                </ul>
              </section>

              <section className="legal-seccion">
                <SeccionCabecera titulo="Nuestro Enfoque: Mendoza" />
                <p>
                  Actualmente, RUMBLE opera <strong>exclusivamente en la provincia de Mendoza</strong>.
                  Somos un equipo local apasionado por la vibrante escena de eventos de nuestra región.
                  Al centrarnos solo en Mendoza, garantizamos un catálogo curado y relevante,
                  ofreciendo tanto a locales como a turistas acceso a las mejores experiencias
                  que nuestra provincia tiene para ofrecer.
                </p>
              </section>
        
              <section className="legal-seccion">
                <SeccionCabecera titulo="Sumate a la Experiencia" />
                <p>
                  Explorá los eventos, descubrí nuevos artistas y lugares, y preparate para
                  vivir Mendoza al máximo. Gracias por confiar en RUMBLE.
                </p>
              </section>
    </PaginaLegal>
  );
}

export default QuienesSomos;
