import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CampoArchivo from './CampoArchivo'

describe('CampoArchivo', () => {
  it('el input de archivo se nombra con la etiqueta y reenvía name, accept y onChange', () => {
    const onChange = vi.fn()
    render(<CampoArchivo etiqueta="DNI frente" icono="documento" name="dniFrente" accept="image/*" onChange={onChange} />)
    const input = screen.getByLabelText(/DNI frente/)
    expect(input).toHaveAttribute('type', 'file')
    expect(input).toHaveAttribute('name', 'dniFrente')
    expect(input).toHaveAttribute('accept', 'image/*')
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('sin archivo muestra el texto de acción con ícono decorativo', () => {
    const { container } = render(<CampoArchivo etiqueta="Constancia" icono="imagen" textoAccion="Subir constancia" name="c" />)
    expect(screen.getByText('Subir constancia')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('con vista previa muestra la imagen con alt', () => {
    render(<CampoArchivo etiqueta="DNI frente" icono="documento" name="d" vistaPrevia="data:image/png;base64,xx" alt="Vista previa del DNI (frente)" />)
    expect(screen.getByRole('img', { name: 'Vista previa del DNI (frente)' })).toBeInTheDocument()
  })

  it('con nombre de archivo (sin imagen) lo muestra como cargado', () => {
    render(<CampoArchivo etiqueta="Comprobante" icono="documento" name="c" nombreArchivo="boleta.pdf" />)
    expect(screen.getByText('boleta.pdf')).toBeInTheDocument()
  })

  it('muestra la ayuda y el error enlazado con aria-describedby', () => {
    render(<CampoArchivo etiqueta="Comprobante" icono="documento" name="c" ayuda="PDF, JPG o PNG" error="Falta el comprobante" />)
    const input = screen.getByLabelText(/Comprobante/)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const ids = input.getAttribute('aria-describedby').split(' ')
    const textos = ids.map((id) => document.getElementById(id).textContent)
    expect(textos).toEqual(expect.arrayContaining(['PDF, JPG o PNG', 'Falta el comprobante']))
  })
})
