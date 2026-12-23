'use client'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import SectionTitle from '@/components/ui/SectionTitle'
import Select from '@/components/ui/Select'
import { supabase } from '@/lib/supabaseClient'
import { EquipoConNombres } from '@/types/servicio'
import { useEffect, useState } from 'react'

interface DispositivoEditModalProps {
  isOpen: boolean
  onClose: () => void
  equipo: EquipoConNombres | null
  empresaId?: string
  onSave: (data: {
    tipo: string
    tipoNombre: string
    marca: string | null
    marcaNombre: string | null
    modelo: string
    serie: string | null
  }) => void
  isSubmitting?: boolean
}

interface TipoDispositivoOption {
  id_tipo: string
  nombre: string
}

interface MarcaOption {
  id_marca: string
  id_tipo: string
  nombre: string
}

export function DispositivoEditModal({
  isOpen,
  onClose,
  equipo,
  empresaId,
  onSave,
  isSubmitting = false,
}: DispositivoEditModalProps) {
  const [tipo, setTipo] = useState('')
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [serie, setSerie] = useState('')
  const [tipos, setTipos] = useState<TipoDispositivoOption[]>([])
  const [marcas, setMarcas] = useState<MarcaOption[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    setTipo(equipo?.tipo ?? '')
    setMarca(equipo?.marca ?? '')
    setModelo(equipo?.modelo ?? '')
    setSerie(equipo?.serie ?? '')

    const loadOptions = async () => {
      if (!empresaId) return

      setLoadingOptions(true)
      const [{ data: tiposData, error: tiposError }, { data: marcasData, error: marcasError }] =
        await Promise.all([
          supabase
            .from('tipos_dispositivo')
            .select('id_tipo, nombre')
            .eq('empresa_id', empresaId)
            .order('nombre'),
          supabase
            .from('marcas')
            .select('id_marca, id_tipo, nombre')
            .eq('empresa_id', empresaId)
            .order('nombre'),
        ])

      setLoadingOptions(false)

      if (tiposError || marcasError) {
        console.error('Error loading device options:', tiposError ?? marcasError)
        alert('Error al cargar las opciones del dispositivo.')
        return
      }

      setTipos(tiposData ?? [])
      setMarcas(marcasData ?? [])
    }

    loadOptions()
  }, [isOpen, equipo, empresaId])

  if (!isOpen) return null

  const marcasDelTipo = marcas.filter((item) => item.id_tipo === tipo)

  const handleTipoChange = (value: string) => {
    setTipo(value)
    setMarca('')
  }

  const handleSave = () => {
    const modeloNormalizado = modelo.trim()
    if (!tipo) {
      alert('El tipo de dispositivo es obligatorio.')
      return
    }
    if (!modeloNormalizado) {
      alert('El modelo del dispositivo es obligatorio.')
      return
    }

    onSave({
      tipo,
      tipoNombre: tipos.find((item) => item.id_tipo === tipo)?.nombre ?? '',
      marca: marca || null,
      marcaNombre: marcas.find((item) => item.id_marca === marca)?.nombre ?? null,
      modelo: modeloNormalizado,
      serie: serie.trim() || null,
    })
  }

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40'>
      <div className='relative w-full max-w-md rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800'>
        <button
          className='absolute right-2 top-2 text-gray-500 hover:text-gray-800'
          onClick={onClose}
          title='Cerrar'
          type='button'
        >
          ×
        </button>

        <SectionTitle className='mb-4'>Editar dispositivo</SectionTitle>

        <div className='space-y-4'>
          <Select
            label='Tipo de dispositivo'
            value={tipo}
            onChange={(event) => handleTipoChange(event.target.value)}
            disabled={loadingOptions || isSubmitting}
          >
            <option value=''>Seleccione un tipo</option>
            {tipos.map((item) => (
              <option key={item.id_tipo} value={item.id_tipo}>
                {item.nombre}
              </option>
            ))}
          </Select>
          <Select
            label='Marca'
            value={marca}
            onChange={(event) => setMarca(event.target.value)}
            disabled={!tipo || loadingOptions || isSubmitting}
          >
            <option value=''>Sin marca</option>
            {marcasDelTipo.map((item) => (
              <option key={item.id_marca} value={item.id_marca}>
                {item.nombre}
              </option>
            ))}
          </Select>
          <Input
            label='Modelo'
            type='text'
            value={modelo}
            onChange={(event) => setModelo(event.target.value)}
            disabled={isSubmitting}
          />
          <Input
            label='Número de serie (opcional)'
            type='text'
            value={serie}
            onChange={(event) => setSerie(event.target.value)}
            disabled={isSubmitting}
          />
        </div>

        <div className='mt-6 flex justify-end gap-2'>
          <Button type='button' color='secondary' onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type='button' onClick={handleSave} disabled={isSubmitting || loadingOptions}>
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </div>
    </div>
  )
}
