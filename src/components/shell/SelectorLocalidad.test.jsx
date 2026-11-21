import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SelectorLocalidad from './SelectorLocalidad'

const pocas = [
  { id: 'CAPITAL', nombre: 'Capital' },
  { id: 'MAIPU', nombre: 'Maipú' },
  { id: 'LUJAN', nombre: 'Luján de Cuyo' },
]
const muchas = [
  ...pocas,
  ...['Las Heras', 'Junín', 'Rivadavia', 'La Paz', 'Santa Rosa', 'Tunuyán'].map((nombre, i) => ({ id: `X${i}`, nombre })),
]

function montar(props = {}) {
  const onChange = vi.fn()
  const r = render(
    <>
      <button type="button">afuera</button>
      <SelectorLocalidad value="CAPITAL" localidades={pocas} onChange={onChange} {...props} />
    </>
  )
  return { onChange, ...r }
}
const disparador = () => screen.getByRole('button', { name: /localidad/i })
const abrir = async () => {
  await userEvent.click(disparador())
  return screen.getByRole('listbox')
}

afterEach(() => {
  window.innerWidth = 1024
})

describe('SelectorLocalidad — disparador', () => {
  it('muestra el nombre actual y declara el listbox', () => {
    montar()
    const b = disparador()
    expect(b).toHaveTextContent('Capital')
    expect(b).toHaveAttribute('aria-haspopup', 'listbox')
    expect(b).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('al abrir enlaza aria-controls con el listbox y marca la opción actual', async () => {
    montar({ value: 'MAIPU' })
    const lista = await abrir()
    expect(disparador()).toHaveAttribute('aria-expanded', 'true')
    expect(disparador()).toHaveAttribute('aria-controls', lista.id)
    expect(within(lista).getAllByRole('option')).toHaveLength(3)
    expect(screen.getByRole('option', { name: 'Maipú' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('option', { name: 'Capital' })).toHaveAttribute('aria-selected', 'false')
  })

  it('con otro valor muestra su nombre', () => {
    montar({ value: 'LUJAN' })
    expect(disparador()).toHaveTextContent('Luján de Cuyo')
  })
})

describe('SelectorLocalidad — selección', () => {
  it('clic en una opción llama onChange con el id y cierra', async () => {
    const { onChange } = montar()
    await abrir()
    await userEvent.click(screen.getByRole('option', { name: 'Maipú' }))
    expect(onChange).toHaveBeenCalledWith('MAIPU')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(disparador()).toHaveFocus()
  })

  it('otra opción envía otro id', async () => {
    const { onChange } = montar()
    await abrir()
    await userEvent.click(screen.getByRole('option', { name: 'Luján de Cuyo' }))
    expect(onChange).toHaveBeenCalledWith('LUJAN')
  })
})

describe('SelectorLocalidad — teclado', () => {
  it('flechas mueven la opción activa (aria-activedescendant) y Enter la elige', async () => {
    const { onChange } = montar()
    const lista = await abrir()
    const ids = within(lista).getAllByRole('option').map((o) => o.id)
    expect(lista).toHaveAttribute('aria-activedescendant', ids[0])
    await userEvent.keyboard('{ArrowDown}')
    expect(lista).toHaveAttribute('aria-activedescendant', ids[1])
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(lista).toHaveAttribute('aria-activedescendant', ids[2])
    await userEvent.keyboard('{ArrowUp}')
    expect(lista).toHaveAttribute('aria-activedescendant', ids[1])
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('MAIPU')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('Home y End saltan a los extremos; Espacio elige', async () => {
    const { onChange } = montar()
    const lista = await abrir()
    const ids = within(lista).getAllByRole('option').map((o) => o.id)
    await userEvent.keyboard('{End}')
    expect(lista).toHaveAttribute('aria-activedescendant', ids[2])
    await userEvent.keyboard('{Home}')
    expect(lista).toHaveAttribute('aria-activedescendant', ids[0])
    await userEvent.keyboard('{End} ')
    expect(onChange).toHaveBeenCalledWith('LUJAN')
  })

  it('arranca con la opción actual activa', async () => {
    montar({ value: 'LUJAN' })
    const lista = await abrir()
    expect(lista).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Luján de Cuyo' }).id)
  })

  it('ArrowDown sobre el disparador abre el listbox', async () => {
    montar()
    disparador().focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('Escape cierra y devuelve el foco al disparador sin elegir', async () => {
    const { onChange } = montar()
    await abrir()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(disparador()).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('Tab cierra el listbox', async () => {
    montar()
    await abrir()
    await userEvent.keyboard('{Tab}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('typeahead por primera letra (sin filtro) mueve la opción activa', async () => {
    montar()
    const lista = await abrir()
    await userEvent.keyboard('m')
    expect(lista).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Maipú' }).id)
    await userEvent.keyboard('l')
    expect(lista).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Luján de Cuyo' }).id)
  })
})

describe('SelectorLocalidad — clic fuera', () => {
  it('cerrar con clic fuera no elige nada', async () => {
    const { onChange } = montar()
    await abrir()
    await userEvent.click(screen.getByRole('button', { name: 'afuera' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('el disparador alterna abrir y cerrar', async () => {
    montar()
    await abrir()
    await userEvent.click(disparador())
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

const lupa = () => screen.queryByRole('button', { name: /buscar localidad/i })
const abrirYExpandir = async () => {
  await abrir()
  await userEvent.click(lupa())
  return screen.getByRole('combobox')
}

describe('SelectorLocalidad — filtro con lupa', () => {
  it('con 8 o menos opciones no hay lupa ni campo', async () => {
    montar({ localidades: muchas.slice(0, 8) })
    await abrir()
    expect(lupa()).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('con más de 8 solo se ve la lupa; el campo aparece al pulsarla y toma el foco', async () => {
    montar({ localidades: muchas })
    await abrir()
    expect(lupa()).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    await userEvent.click(lupa())
    expect(screen.getByRole('combobox', { name: /buscar localidad/i })).toHaveFocus()
  })

  it('el panel reutiliza el vidrio del menú de usuario', async () => {
    montar({ localidades: muchas })
    await abrir()
    expect(document.querySelector('.ui-desplegable')).toHaveClass('ui-vidrio-menu')
  })

  it('filtra sin tildes desde el campo', async () => {
    montar({ localidades: muchas })
    const campo = await abrirYExpandir()
    await userEvent.type(campo, 'tunuyan')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Tunuyán'])
  })

  it('filtra con otra consulta (Las Heras)', async () => {
    montar({ localidades: muchas })
    const campo = await abrirYExpandir()
    await userEvent.type(campo, 'JUNIN')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Junín'])
  })

  it('teclear con la lista enfocada expande el campo y enruta los caracteres', async () => {
    montar({ localidades: muchas })
    await abrir()
    await userEvent.keyboard('tu')
    const campo = screen.getByRole('combobox')
    expect(campo).toHaveFocus()
    expect(campo).toHaveValue('tu')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Tunuyán'])
  })

  it('filtrar y pulsar Enter elige la primera coincidencia', async () => {
    const { onChange } = montar({ localidades: muchas })
    await abrir()
    await userEvent.keyboard('las h{Enter}')
    expect(onChange).toHaveBeenCalledWith('X0')
  })

  it('sin coincidencias muestra un aviso y Enter no elige', async () => {
    const { onChange } = montar({ localidades: muchas })
    await abrir()
    await userEvent.keyboard('zzz{Enter}')
    expect(screen.getByText(/sin resultados/i)).toBeInTheDocument()
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('las flechas funcionan desde el campo y Espacio escribe en lugar de elegir', async () => {
    const { onChange } = montar({ localidades: muchas })
    const campo = await abrirYExpandir()
    await userEvent.keyboard('{ArrowDown}')
    expect(campo).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id)
    await userEvent.type(campo, 'a ')
    expect(campo).toHaveValue('a ')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('Escape: borra el texto, luego colapsa el campo, luego cierra y devuelve el foco', async () => {
    montar({ localidades: muchas })
    await abrir()
    await userEvent.keyboard('tu')
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('combobox')).toHaveValue('')
    expect(screen.getAllByRole('option')).toHaveLength(muchas.length)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(disparador()).toHaveFocus()
  })

  it('al pasar el puntero (hover) el campo se expande sin robar el foco', async () => {
    const previo = window.matchMedia
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })
    try {
      montar({ localidades: muchas })
      await abrir()
      await userEvent.hover(document.querySelector('.ui-desplegable__cabecera'))
      const campo = screen.getByRole('combobox')
      expect(campo).not.toHaveFocus()
      await userEvent.unhover(document.querySelector('.ui-desplegable__cabecera'))
      await vi.waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument())
    } finally {
      window.matchMedia = previo
    }
  })

  it('la opción elegida usa aria-selected y un check, sin clases verdes', async () => {
    montar({ value: 'MAIPU', localidades: muchas })
    await abrir()
    const op = screen.getByRole('option', { name: 'Maipú' })
    expect(op).toHaveAttribute('aria-selected', 'true')
    expect(op.querySelector('svg')).not.toBeNull()
    expect(op.className).not.toMatch(/verde/)
    expect(screen.getByRole('option', { name: 'Capital' }).querySelector('svg')).toBeNull()
  })
})

describe('SelectorLocalidad — caja lateral de búsqueda (escritorio)', () => {
  it('el campo vive en una caja de vidrio hermana del panel, fuera de la lista', async () => {
    montar({ localidades: muchas })
    const campo = await abrirYExpandir()
    const caja = campo.closest('.ui-desplegable__caja')
    const panel = document.querySelector('.ui-desplegable')
    expect(caja).not.toBeNull()
    expect(caja).toHaveClass('ui-vidrio-menu')
    expect(panel.contains(caja)).toBe(false)
    expect(screen.getByRole('listbox').contains(campo)).toBe(false)
    expect(lupa()).toHaveAttribute('aria-expanded', 'true')
  })

  it('pulsar dentro de la caja no cierra el panel; pulsar fuera cierra todo', async () => {
    montar({ localidades: muchas })
    const campo = await abrirYExpandir()
    await userEvent.click(campo.closest('.ui-desplegable__caja'))
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'afuera' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('Escape en la caja: borra, cierra la caja y luego el panel', async () => {
    montar({ localidades: muchas })
    await abrir()
    await userEvent.keyboard('tu{Escape}')
    expect(screen.getByRole('combobox')).toHaveValue('')
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(disparador()).toHaveFocus()
  })

  it('en móvil el campo queda dentro de la hoja, sin caja lateral', async () => {
    window.innerWidth = 390
    montar({ localidades: muchas })
    await abrir()
    await userEvent.click(lupa())
    const campo = screen.getByRole('combobox')
    expect(document.querySelector('.ui-desplegable__caja')).toBeNull()
    expect(document.querySelector('.ui-desplegable').contains(campo)).toBe(true)
  })
})

describe('SelectorLocalidad — otros', () => {
  it('abrirAlMontar abre de inmediato y onCerrar avisa al cerrar', async () => {
    const onCerrar = vi.fn()
    montar({ abrirAlMontar: true, onCerrar })
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalled()
  })

  it('en móvil (< 768 px) se presenta como hoja inferior con velo', async () => {
    window.innerWidth = 390
    montar()
    await abrir()
    expect(document.querySelector('.ui-desplegable--hoja')).not.toBeNull()
    expect(document.querySelector('.ui-desplegable__velo')).not.toBeNull()
  })

  it('en escritorio no usa hoja inferior', async () => {
    montar()
    await abrir()
    expect(document.querySelector('.ui-desplegable--hoja')).toBeNull()
  })
})
