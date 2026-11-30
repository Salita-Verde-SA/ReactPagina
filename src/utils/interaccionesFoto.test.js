import { describe, expect, it } from 'vitest'
import { textoAmigosMeGusta, textoNotificacionFoto, enOrdenDeLectura } from './interaccionesFoto'

const ana = { id: 'a', nombre: 'Ana', username: 'ana' }
const bruno = { id: 'b', nombre: 'Bruno', username: 'bruno' }
const caro = { id: 'c', nombre: 'Caro', username: 'caro' }

describe('textoAmigosMeGusta', () => {
  it('sin amigos no hay texto', () => {
    expect(textoAmigosMeGusta([], 0)).toBe('')
    expect(textoAmigosMeGusta(undefined, 0)).toBe('')
  })

  it('uno: "A Ana le gustó"', () => {
    expect(textoAmigosMeGusta([ana], 1)).toBe('A Ana le gustó')
  })

  it('dos: "A Ana y Bruno les gustó"', () => {
    expect(textoAmigosMeGusta([ana, bruno], 2)).toBe('A Ana y Bruno les gustó')
  })

  it('tres o más: "A Ana y {n-1} amigos más les gustó"', () => {
    expect(textoAmigosMeGusta([ana, bruno, caro], 5)).toBe('A Ana y 4 amigos más les gustó')
    expect(textoAmigosMeGusta([ana, bruno, caro], 3)).toBe('A Ana y 2 amigos más les gustó')
  })

  it('usa el @usuario si no hay nombre', () => {
    expect(textoAmigosMeGusta([{ id: 'x', username: 'xx' }], 1)).toBe('A xx le gustó')
  })
})

describe('textoNotificacionFoto', () => {
  const de = (tipo, otros, nombre = 'Ana') => textoNotificacionFoto({ tipo, otros, actor: { nombre } })

  it('me gusta con un actor y con varios', () => {
    expect(de('ME_GUSTA_FOTO', 0)).toBe('A Ana le gustó tu foto')
    expect(de('ME_GUSTA_FOTO', 1)).toBe('A Ana y 1 persona más les gustó tu foto')
    expect(de('ME_GUSTA_FOTO', 3)).toBe('A Ana y 3 personas más les gustó tu foto')
  })

  it('comentario con un actor y con varios', () => {
    expect(de('COMENTARIO_FOTO', 0)).toBe('Ana comentó tu foto')
    expect(de('COMENTARIO_FOTO', 1)).toBe('Ana y 1 persona más comentaron tu foto')
    expect(de('COMENTARIO_FOTO', 4)).toBe('Ana y 4 personas más comentaron tu foto')
  })

  it('otro tipo no tiene texto de foto', () => {
    expect(de('NUEVO_SEGUIDOR', 0)).toBe('')
  })
})

describe('enOrdenDeLectura', () => {
  it('da vuelta una página (más nuevos primero) sin mutar el original', () => {
    const pagina = [{ id: 3 }, { id: 2 }, { id: 1 }]
    expect(enOrdenDeLectura(pagina).map((c) => c.id)).toEqual([1, 2, 3])
    expect(pagina.map((c) => c.id)).toEqual([3, 2, 1])
  })
})
