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

describe('SelectorLocalidad — filtro', () => {
  it('con 8 o menos opciones no hay campo de búsqueda', async () => {
    montar({ localidades: muchas.slice(0, 8) })
    await abrir()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('con más de 8 aparece el campo con foco y filtra sin tildes', async () => {
    montar({ localidades: muchas })
    await abrir()
    const campo = screen.getByRole('combobox', { name: /buscar localidad/i })
    expect(campo).toHaveFocus()
    await userEvent.type(campo, 'tunuyan')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Tunuyán'])
  })

  it('filtrar y pulsar Enter elige la primera coincidencia', async () => {
    const { onChange } = montar({ localidades: muchas })
    await abrir()
    await userEvent.type(screen.getByRole('combobox'), 'las h{Enter}')
    expect(onChange).toHaveBeenCalledWith('X0')
  })

  it('sin coincidencias muestra un aviso y Enter no elige', async () => {
    const { onChange } = montar({ localidades: muchas })
    await abrir()
    await userEvent.type(screen.getByRole('combobox'), 'zzz{Enter}')
    expect(screen.getByText(/sin resultados/i)).toBeInTheDocument()
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('las flechas funcionan desde el campo y Espacio escribe en lugar de elegir', async () => {
    const { onChange } = montar({ localidades: muchas })
    await abrir()
    const campo = screen.getByRole('combobox')
    await userEvent.keyboard('{ArrowDown}')
    expect(campo).toHaveAttribute('aria-activedescendant', screen.getAllByRole('option')[1].id)
    await userEvent.type(campo, 'a ')
    expect(campo).toHaveValue('a ')
    expect(onChange).not.toHaveBeenCalled()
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
