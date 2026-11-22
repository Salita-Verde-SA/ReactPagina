import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../../services/lugaresService', () => ({ subirVideoLugar: vi.fn(), borrarVideoLugar: vi.fn() }))
vi.mock('../../utils/video', async (importOriginal) => ({ ...(await importOriginal()), leerDuracionVideo: vi.fn() }))
const confirmar = vi.fn()
vi.mock('../feedback/Confirmar', () => ({ useConfirmar: () => confirmar }))
const avisar = vi.fn()
vi.mock('../feedback/Toast', () => ({ useToast: () => ({ avisar }) }))

import { subirVideoLugar, borrarVideoLugar } from '../../services/lugaresService'
import { leerDuracionVideo } from '../../utils/video'
import FilaVideoLugar from './FilaVideoLugar'

const lugar = { id: 'l1', nombre: 'Nikki Club', logo: '/img/logo.jpg', video: null }
const conVideo = { ...lugar, video: { version: 'abc123def456', contentType: 'video/mp4' } }
const archivo = (tipo = 'video/mp4', bytes = 1000) => new File([new Uint8Array(bytes)], 'v.mp4', { type: tipo })

const montar = (l = lugar, onCambio = vi.fn()) => {
  render(<FilaVideoLugar lugar={l} onCambio={onCambio} />)
  return onCambio
}
const elegir = (f) => userEvent.upload(screen.getByLabelText(/Video del lugar/), f)

beforeEach(() => {
  subirVideoLugar.mockReset()
  borrarVideoLugar.mockReset()
  leerDuracionVideo.mockReset()
  confirmar.mockReset()
  avisar.mockReset()
})

describe('FilaVideoLugar', () => {
  it('explica los límites y deja "Subir video" deshabilitado hasta elegir un archivo válido', () => {
    montar()
    expect(screen.getByText(/MP4 o WebM, hasta 15 segundos y 15 MB/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Subir video' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Quitar video' })).not.toBeInTheDocument()
  })

  it('un video largo muestra el mensaje y no llama a la API', async () => {
    leerDuracionVideo.mockResolvedValue(22)
    montar()
    await elegir(archivo())
    expect(await screen.findByText('El video dura 22 s. El máximo es 15 s.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Subir video' })).toBeDisabled()
    expect(subirVideoLugar).not.toHaveBeenCalled()
  })

  it('un archivo de otro tipo o demasiado pesado se rechaza sin leer la duración', async () => {
    montar()
    await userEvent.upload(screen.getByLabelText(/Video del lugar/), archivo('video/quicktime'), { applyAccept: false })
    expect(await screen.findByText('Elegí un video MP4 o WebM.')).toBeInTheDocument()
    await userEvent.upload(screen.getByLabelText(/Video del lugar/), archivo('video/mp4', 16 * 1024 * 1024))
    expect(await screen.findByText('El video pesa 16 MB. El máximo es 15 MB.')).toBeInTheDocument()
    expect(leerDuracionVideo).not.toHaveBeenCalled()
  })

  it('sube un WebM de 10 s con la duración y avisa el cambio', async () => {
    leerDuracionVideo.mockResolvedValue(10)
    const nuevo = { ...lugar, video: { version: 'nueva1234567' } }
    subirVideoLugar.mockResolvedValue(nuevo)
    const onCambio = montar()
    const f = archivo('video/webm')
    await elegir(f)
    await userEvent.click(await screen.findByRole('button', { name: 'Subir video' }))
    await waitFor(() => expect(subirVideoLugar).toHaveBeenCalledWith('l1', f, 10))
    await waitFor(() => expect(onCambio).toHaveBeenCalledWith(nuevo))
    expect(avisar).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'exito' }))
  })

  it('si la API rechaza la subida avisa el error y no cambia el lugar', async () => {
    leerDuracionVideo.mockResolvedValue(5)
    subirVideoLugar.mockRejectedValue(Object.assign(new Error('Archivo no válido'), { status: 400 }))
    const onCambio = montar()
    await elegir(archivo())
    await userEvent.click(await screen.findByRole('button', { name: 'Subir video' }))
    await waitFor(() => expect(avisar).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'error' })))
    expect(onCambio).not.toHaveBeenCalled()
  })

  it('con video muestra la vista previa en círculo y "Quitar video" pide confirmación', async () => {
    confirmar.mockResolvedValue(true)
    borrarVideoLugar.mockResolvedValue(null)
    const onCambio = montar(conVideo)
    const previa = document.querySelector('.ui-lugar__foto video')
    expect(previa).toHaveAttribute('src', '/api/lugares/l1/video?v=abc123def456')
    await userEvent.click(screen.getByRole('button', { name: 'Quitar video' }))
    expect(confirmar).toHaveBeenCalledWith(expect.objectContaining({ destructivo: true }))
    await waitFor(() => expect(borrarVideoLugar).toHaveBeenCalledWith('l1'))
    expect(onCambio).toHaveBeenCalledWith({ ...conVideo, video: null })
  })

  it('si no confirma no se borra nada', async () => {
    confirmar.mockResolvedValue(false)
    const onCambio = montar(conVideo)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar video' }))
    expect(borrarVideoLugar).not.toHaveBeenCalled()
    expect(onCambio).not.toHaveBeenCalled()
  })
})
