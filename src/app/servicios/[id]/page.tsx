'use client'
import { ClienteEditModal } from '@/components/reparaciones/ClienteEditModal'
import { DispositivoEditModal } from '@/components/reparaciones/DispositivoEditModal'
import { ServicioEditModal } from '@/components/reparaciones/ServicioEditModal'
import { FormattedAmount } from '@/components/ui/FormattedAmount'
import Navbar from '@/components/ui/Navbar'
import { openWhatsApp } from '@/lib/openWhatsApp'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/stores/auth'
// @ts-ignore — Next.js handles this CSS side-effect import.
import '@/styles/print.css'
import { MensajeWhatsapp } from '@/types/mensaje_whatsapp'
import { Cliente, ServicioConNombres } from '@/types/servicio'
import {
  ArrowLeft,
  CalendarDays,
  CircleDollarSign,
  Edit,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  Smartphone,
  UserRound,
  Wrench,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'

function getBadgeColor(estado: string | null) {
  switch (estado) {
    case 'Recibido':
      return 'bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800'
    case 'En revisión':
      return 'bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800'
    case 'En reparacion':
      return 'bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800'
    case 'Listo':
      return 'bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800'
    case 'Garantía':
      return 'bg-violet-100 text-violet-800 ring-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:ring-violet-800'
    case 'Entregado':
      return 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
    case 'Anulado':
      return 'bg-red-100 text-red-800 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800'
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
  }
}

function formatFechaSimple(fecha: string) {
  return new Date(fecha).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function getFechaIngresoMostrada(servicio: ServicioConNombres) {
  const fechaIngreso = servicio.fecha_ingreso
  const fechaEntrega = servicio.fecha_entrega

  // Si por algún ajuste de datos ambas fechas son iguales, usar created_at como respaldo.
  if (fechaIngreso && fechaEntrega && fechaIngreso === fechaEntrega && servicio.created_at) {
    return servicio.created_at
  }

  return fechaIngreso
}

function toInputDatetimeValue(fecha: string) {
  const date = new Date(fecha)
  const timezoneOffsetMs = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - timezoneOffsetMs).toISOString().slice(0, 16)
}

function getLocalDatetimeNow() {
  const now = new Date()
  const timezoneOffsetMs = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - timezoneOffsetMs).toISOString().slice(0, 16)
}

function parseLocalDatetime(fechaLocal: string) {
  const [datePart, timePart] = fechaLocal.split('T')
  if (!datePart || !timePart) return null

  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute] = timePart.split(':').map(Number)
  return new Date(year, month - 1, day, hour, minute)
}

function DetailRow({
  label,
  value,
  icon,
}: {
  label: string
  value?: string | null
  icon?: ReactNode
}) {
  return (
    <div className='flex items-start gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70'>
      {icon && <span className='mt-0.5 text-slate-400 dark:text-slate-500'>{icon}</span>}
      <div className='min-w-0'>
        <p className='text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400'>
          {label}
        </p>
        <p className='mt-1 break-words font-semibold text-slate-900 dark:text-slate-100'>
          {value || 'No registrado'}
        </p>
      </div>
    </div>
  )
}

function DetailTile({
  label,
  value,
  icon,
}: {
  label: string
  value?: string | null
  icon?: ReactNode
}) {
  return (
    <div className='rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60'>
      <div className='flex items-center gap-2 text-slate-500 dark:text-slate-400'>
        {icon}
        <p className='text-xs font-semibold uppercase tracking-wide'>{label}</p>
      </div>
      <p className='mt-2 break-words font-semibold text-slate-900 dark:text-slate-100'>
        {value || 'No registrado'}
      </p>
    </div>
  )
}

function TextDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60'>
      <p className='text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
        {label}
      </p>
      <p className='mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200'>
        {value}
      </p>
    </div>
  )
}

function CostTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className='rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60'>
      <p className='text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
        {label}
      </p>
      <div className='mt-2 text-xl font-bold text-slate-900 dark:text-white'>{value}</div>
    </div>
  )
}

function ActionButton({
  children,
  onClick,
  tone,
}: {
  children: ReactNode
  onClick: () => void
  tone: 'amber' | 'orange' | 'emerald' | 'slate'
}) {
  const toneClasses = {
    amber:
      'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
    orange:
      'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300',
    emerald:
      'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
    slate:
      'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  }

  return (
    <button
      type='button'
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${toneClasses[tone]}`}
    >
      {children}
    </button>
  )
}

export default function ServicioDetallePageWrapper({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { profile } = useAuthStore()
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isClienteModalOpen, setIsClienteModalOpen] = useState(false)
  const [isDispositivoModalOpen, setIsDispositivoModalOpen] = useState(false)
  const [isFechaEntregaEditorOpen, setIsFechaEntregaEditorOpen] = useState(false)
  const [fechaEntregaDraft, setFechaEntregaDraft] = useState('')
  const [isSavingCliente, setIsSavingCliente] = useState(false)
  const [isSavingDispositivo, setIsSavingDispositivo] = useState(false)
  const [servicio, setServicio] = useState<ServicioConNombres | null>(null)
  const [error, setError] = useState<{ message?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [id, setId] = useState<string>('')
  const [mensajes, setMensajes] = useState<MensajeWhatsapp[]>([])

  const handleGoBack = () => {
    if (typeof window === 'undefined') return

    const historyIndex = window.history.state?.idx
    if (typeof historyIndex === 'number' && historyIndex > 0) {
      router.back()
      return
    }

    router.push(`/${window.location.search}`)
  }

  // Cargar mensajes de WhatsApp
  useEffect(() => {
    if (profile?.empresa_id) {
      const fetchMensajes = async () => {
        const { data, error } = await supabase
          .from('mensajes_whatsapp')
          .select('*')
          .eq('empresa_id', profile.empresa_id)
        if (error) console.error('Error fetching mensajes whatsapp:', error)
        else setMensajes(data)
      }
      fetchMensajes()
    }
  }, [profile?.empresa_id])

  // Cargar detalle del servicio
  useEffect(() => {
    ;(async () => {
      const { id } = await params
      setId(id)

      const { data, error } = await supabase
        .from('servicios')
        .select(
          `
          id_reparacion,
          numero_servicio,
          fecha_ingreso,
          created_at,
          descripcion_falla,
          estado,
          costo_estimado,
          costo_final,
          nota_trabajo,
          observaciones,
          fecha_entrega,
          equipo:equipo_id (
            id_equipo,
            tipo,
            marca,
            modelo,
            serie,
            cliente:cliente_id (
              id_cliente,
              nombre,
              telefono,
              correo
            )
          )
        `
        )
        .eq('id_reparacion', id)
        .single()

      if (!data) {
        setServicio(null)
        setError(error)
        setLoading(false)
        return
      }

      const equipoRaw = Array.isArray(data.equipo) ? data.equipo[0] : data.equipo

      // IDs únicos
      const tipoDispositivoIds = new Set<string>()
      const marcaIds = new Set<string>()
      if (equipoRaw?.tipo) tipoDispositivoIds.add(equipoRaw.tipo)
      if (equipoRaw?.marca) marcaIds.add(equipoRaw.marca)

      // Traer nombres tipo dispositivo
      let tipoDispositivoData: { id_tipo: string; nombre: string }[] | null = null
      if (tipoDispositivoIds.size > 0) {
        const { data: fetched, error: e } = await supabase
          .from('tipos_dispositivo')
          .select('id_tipo, nombre')
          .in('id_tipo', Array.from(tipoDispositivoIds))
        if (e) throw e
        tipoDispositivoData = fetched
      }
      const tipoDispositivoMap = new Map<string, string>()
      tipoDispositivoData?.forEach((td) => tipoDispositivoMap.set(td.id_tipo, td.nombre))

      // Traer nombres marcas
      let marcaData: { id_marca: string; nombre: string }[] | null = null
      if (marcaIds.size > 0) {
        const { data: fetched, error: e } = await supabase
          .from('marcas')
          .select('id_marca, nombre')
          .in('id_marca', Array.from(marcaIds))
        if (e) throw e
        marcaData = fetched
      }
      const marcaMap = new Map<string, string>()
      marcaData?.forEach((m) => marcaMap.set(m.id_marca, m.nombre))

      const clienteRaw: Cliente | undefined = equipoRaw?.cliente
        ? Array.isArray(equipoRaw.cliente)
          ? equipoRaw.cliente[0]
          : equipoRaw.cliente
        : undefined

      const servicioNormalizado: ServicioConNombres = {
        id_reparacion: data.id_reparacion ?? '',
        numero_servicio: data.numero_servicio ?? null,
        equipo_id: equipoRaw?.id_equipo ?? '',
        fecha_ingreso: data.fecha_ingreso ?? '',
        created_at: data.created_at ?? null,
        descripcion_falla: data.descripcion_falla ?? null,
        estado: data.estado ?? 'Recibido',
        costo_estimado: data.costo_estimado ?? null,
        costo_final: data.costo_final ?? null,
        nota_trabajo: data.nota_trabajo ?? null,
        observaciones: data.observaciones ?? null,
        fecha_entrega: data.fecha_entrega ?? null,
        equipo: equipoRaw
          ? {
              ...equipoRaw,
              cliente: clienteRaw ?? { id_cliente: '', nombre: '', telefono: '', correo: '' },
              tipos_dispositivo: equipoRaw.tipo
                ? { id_tipo: equipoRaw.tipo, nombre: tipoDispositivoMap.get(equipoRaw.tipo)! }
                : null,
              marcas: equipoRaw.marca
                ? { id_marca: equipoRaw.marca, nombre: marcaMap.get(equipoRaw.marca)! }
                : null,
            }
          : undefined,
      }

      setServicio(servicioNormalizado)
      setLoading(false)
      setError(error)
    })()
  }, [params, profile])

  const handleSave = async (data: Partial<ServicioConNombres>) => {
    if (!id) return
    try {
      const { error } = await supabase.from('servicios').update(data).eq('id_reparacion', id)
      if (error) {
        console.error('Error updating service:', error)
        const errorMsg = error.message || 'Error desconocido'

        // Si el error es sobre el estado 'Garantía', informar al usuario
        if (errorMsg.includes('estado') || errorMsg.includes('Garantía')) {
          alert(
            'El estado "Garantía" necesita ser agregado a la base de datos. Contacta al administrador.'
          )
        } else {
          alert(`Error al actualizar el servicio: ${errorMsg}`)
        }
      } else {
        router.refresh()
        setIsModalOpen(false)
      }
    } catch (e: unknown) {
      console.error('Exception updating service:', e)
      const message = e instanceof Error ? e.message : 'Error desconocido'
      alert(`Error al actualizar el servicio: ${message}`)
    }
  }

  const openFechaEntregaEditor = () => {
    setFechaEntregaDraft(
      servicio?.fecha_entrega ? toInputDatetimeValue(servicio.fecha_entrega) : getLocalDatetimeNow()
    )
    setIsFechaEntregaEditorOpen(true)
  }

  const handleSaveFechaEntrega = async () => {
    if (!id || !fechaEntregaDraft) return

    const parsedDate = parseLocalDatetime(fechaEntregaDraft)
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      alert('Fecha inválida.')
      return
    }

    const fechaEntregaIso = parsedDate.toISOString()
    const { error } = await supabase
      .from('servicios')
      .update({ fecha_entrega: fechaEntregaIso })
      .eq('id_reparacion', id)

    if (error) {
      console.error('Error updating delivery date:', error)
      alert('Error al actualizar la fecha de entrega.')
      return
    }

    setServicio((prev) => (prev ? { ...prev, fecha_entrega: fechaEntregaIso } : prev))
    setIsFechaEntregaEditorOpen(false)
    router.refresh()
  }

  const handleNotify = (tipo: 'recibido' | 'revision' | 'listo' | 'entregado') => {
    if (!servicio) return
    const mensaje = mensajes.find((m) => m.tipo === tipo)
    if (!mensaje) {
      alert(`No se encontró plantilla de mensaje para el estado: ${tipo}`)
      return
    }

    const telefono = servicio.equipo?.cliente?.telefono?.replace(/\D/g, '') || ''
    const clienteNombre = servicio.equipo?.cliente?.nombre || 'Estimado cliente'
    const equipoInfo =
      `${servicio.equipo?.tipos_dispositivo?.nombre || ''} ${servicio.equipo?.marcas?.nombre || ''} ${servicio.equipo?.modelo || ''}`.trim()
    const problema = servicio.descripcion_falla || 'No especificado'
    const costoEst = servicio.costo_estimado ?? '-'
    const costoFin = servicio.costo_final ?? '-'

    const plantilla = mensaje.plantilla
      .replace(/{cliente}/g, clienteNombre)
      .replace(/{equipo}/g, equipoInfo)
      .replace(/{problema}/g, problema)
      .replace(/{descripcion_falla}/g, problema)
      .replace(/{costo_estimado}/g, `₡${costoEst}`)
      .replace(/{costo_final}/g, `₡${costoFin}`)

    const text = encodeURIComponent(plantilla)
    const isWindows = typeof navigator !== 'undefined' && /Win/i.test(navigator.platform || '')
    const link = isWindows
      ? `https://web.whatsapp.com/send?phone=506${telefono}&text=${text}`
      : `https://wa.me/506${telefono}?text=${text}`

    openWhatsApp(link)
  }

  const handleSaveCliente = async (data: { nombre: string; telefono: string; correo: string }) => {
    const clienteId = servicio?.equipo?.cliente?.id_cliente
    if (!clienteId) {
      alert('No se encontró el cliente para este servicio.')
      return
    }

    setIsSavingCliente(true)
    const { error } = await supabase
      .from('clientes')
      .update({
        nombre: data.nombre,
        telefono: data.telefono || null,
        correo: data.correo || null,
      })
      .eq('id_cliente', clienteId)

    setIsSavingCliente(false)

    if (error) {
      console.error('Error updating client:', error)
      alert('Error al actualizar los datos del cliente.')
      return
    }

    setServicio((prev) => {
      if (!prev?.equipo) return prev
      return {
        ...prev,
        equipo: {
          ...prev.equipo,
          cliente: {
            ...prev.equipo.cliente,
            nombre: data.nombre,
            telefono: data.telefono || '',
            correo: data.correo || '',
          },
        },
      }
    })
    setIsClienteModalOpen(false)
  }

  const handleSaveDispositivo = async (data: {
    tipo: string
    tipoNombre: string
    marca: string | null
    marcaNombre: string | null
    modelo: string
    serie: string | null
  }) => {
    const equipoId = servicio?.equipo?.id_equipo
    if (!equipoId) {
      alert('No se encontró el dispositivo para este servicio.')
      return
    }

    setIsSavingDispositivo(true)
    const { error } = await supabase
      .from('equipos')
      .update({
        tipo: data.tipo,
        marca: data.marca,
        modelo: data.modelo,
        serie: data.serie,
      })
      .eq('id_equipo', equipoId)

    setIsSavingDispositivo(false)

    if (error) {
      console.error('Error updating device:', error)
      alert('Error al actualizar los datos del dispositivo.')
      return
    }

    setServicio((prev) => {
      if (!prev?.equipo) return prev
      return {
        ...prev,
        equipo: {
          ...prev.equipo,
          tipo: data.tipo,
          marca: data.marca ?? undefined,
          modelo: data.modelo,
          serie: data.serie ?? undefined,
          tipos_dispositivo: { id_tipo: data.tipo, nombre: data.tipoNombre },
          marcas: data.marca
            ? { id_marca: data.marca, nombre: data.marcaNombre ?? '' }
            : null,
        },
      }
    })
    setIsDispositivoModalOpen(false)
  }

  if (loading)
    return (
      <div className='min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center'>
        <span className='text-gray-600 dark:text-gray-300'>Cargando...</span>
      </div>
    )

  if (error || !servicio)
    return (
      <div className='min-h-screen bg-gray-100 dark:bg-gray-900'>
        <Navbar />
        <div className='container mx-auto px-4 py-8 text-center'>
          <h2 className='text-2xl font-bold text-gray-800 dark:text-gray-200'>
            Error al cargar el servicio
          </h2>
          <p className='mt-2 text-gray-600 dark:text-gray-400'>
            {error?.message ?? 'Servicio no encontrado'}
          </p>
          <Link
            href='/servicios'
            className='flex items-center text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          >
            <ArrowLeft className='h-5 w-5 mr-2' />
            <span>Volver a servicios</span>
          </Link>
        </div>
      </div>
    )

  return (
    <div className='min-h-screen bg-slate-100 dark:bg-slate-950'>
      <Navbar />
      <main className='container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
        {profile?.empresa?.logo_url && (
          <Image
            src={profile.empresa.logo_url}
            alt=''
            width={0}
            height={0}
            className='w-0 h-0 opacity-0 absolute print:hidden'
          />
        )}

        <div className='mx-auto max-w-6xl space-y-5'>
          <div className='flex items-center justify-between gap-4'>
            <button
              type='button'
              onClick={handleGoBack}
              className='inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
            >
              <ArrowLeft className='h-4 w-4' />
              Volver
            </button>

            {(servicio.estado !== 'Entregado' || profile?.rol === 'Admin') && (
              <button
                type='button'
                className='inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700'
                onClick={() => setIsModalOpen(true)}
              >
                <Edit className='h-4 w-4' />
                Editar servicio
              </button>
            )}
          </div>

          <section className='relative overflow-hidden rounded-2xl border border-blue-200/70 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 px-4 py-3 text-white shadow-lg shadow-blue-900/15 dark:border-blue-900/70 sm:px-5'>
            <div className='absolute -right-12 -top-20 h-36 w-36 rounded-full bg-cyan-300/20 blur-2xl' />
            <div className='absolute bottom-0 right-1/4 h-16 w-40 rounded-full bg-indigo-300/10 blur-2xl' />
            <div className='relative flex items-center justify-between gap-3'>
              <div className='flex min-w-0 items-center gap-3'>
                <span className='hidden shrink-0 rounded-xl border border-white/15 bg-white/10 p-2.5 shadow-inner backdrop-blur-sm sm:inline-flex'>
                  <Wrench className='h-5 w-5 text-blue-100' />
                </span>
                <div className='min-w-0'>
                  <div className='flex min-w-0 items-center gap-2'>
                    <span className='shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-100'>
                      #{servicio.numero_servicio ?? 'sin número'}
                    </span>
                    <h1 className='truncate text-lg font-bold tracking-tight sm:text-xl'>
                      {servicio.equipo?.tipos_dispositivo?.nombre ?? 'Dispositivo'}
                    </h1>
                  </div>
                  <p className='mt-1 truncate text-xs text-blue-100/90'>
                    {servicio.equipo?.marcas?.nombre ?? 'Marca no registrada'} ·{' '}
                    {servicio.equipo?.modelo ?? 'Modelo no registrado'}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ring-1 ring-inset ${getBadgeColor(
                  servicio.estado ?? 'Recibido'
                )}`}
              >
                {servicio.estado ?? 'Recibido'}
              </span>
            </div>
          </section>

          <section className='rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4'>
            <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
              <h2 className='text-sm font-bold text-slate-900 dark:text-white'>Acciones rápidas</h2>
              <div className='flex flex-wrap gap-2'>
                {servicio.estado === 'Recibido' && servicio.equipo?.cliente?.telefono && (
                  <ActionButton onClick={() => handleNotify('recibido')} tone='amber'>
                    <MessageCircle className='h-4 w-4' />
                    Equipo recibido
                  </ActionButton>
                )}
                {servicio.estado === 'En revisión' && servicio.equipo?.cliente?.telefono && (
                  <ActionButton onClick={() => handleNotify('revision')} tone='orange'>
                    <MessageCircle className='h-4 w-4' />
                    Costo estimado
                  </ActionButton>
                )}
                {servicio.estado === 'Listo' && servicio.equipo?.cliente?.telefono && (
                  <ActionButton onClick={() => handleNotify('listo')} tone='emerald'>
                    <MessageCircle className='h-4 w-4' />
                    Equipo listo
                  </ActionButton>
                )}
                {servicio.estado === 'Entregado' && servicio.equipo?.cliente?.telefono && (
                  <ActionButton onClick={() => handleNotify('entregado')} tone='slate'>
                    <MessageCircle className='h-4 w-4' />
                    Confirmar entrega
                  </ActionButton>
                )}
                <Link
                  href={`/servicios/${id}/imprimir?tipo=factura`}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300'
                >
                  <FileText className='h-4 w-4' />
                  Factura
                </Link>
                <Link
                  href={`/servicios/${id}/imprimir?tipo=etiqueta`}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300'
                >
                  <Printer className='h-4 w-4' />
                  Etiqueta
                </Link>
              </div>
            </div>
          </section>

          <div className='grid gap-5 lg:grid-cols-[0.9fr_1.1fr]'>
            <div className='space-y-5'>
              <article className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
                <div className='mb-5 flex items-center justify-between'>
                  <div className='flex items-center gap-3'>
                    <span className='rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300'>
                      <UserRound className='h-5 w-5' />
                    </span>
                    <div>
                      <h2 className='font-bold text-slate-900 dark:text-white'>Cliente</h2>
                      <p className='text-xs text-slate-500 dark:text-slate-400'>
                        Datos de contacto
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => setIsClienteModalOpen(true)}
                    className='inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50'
                  >
                    <Edit className='h-4 w-4' />
                    Editar
                  </button>
                </div>
                <div className='space-y-3'>
                  <DetailRow label='Nombre' value={servicio.equipo?.cliente?.nombre} />
                  <DetailRow
                    label='Teléfono'
                    value={servicio.equipo?.cliente?.telefono}
                    icon={<Phone className='h-4 w-4' />}
                  />
                  <DetailRow
                    label='Correo'
                    value={servicio.equipo?.cliente?.correo}
                    icon={<Mail className='h-4 w-4' />}
                  />
                </div>
              </article>

              <article className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
                <div className='mb-5 flex items-center justify-between'>
                  <div className='flex items-center gap-3'>
                    <span className='rounded-xl bg-violet-50 p-2.5 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300'>
                      <Smartphone className='h-5 w-5' />
                    </span>
                    <div>
                      <h2 className='font-bold text-slate-900 dark:text-white'>Equipo recibido</h2>
                      <p className='text-xs text-slate-500 dark:text-slate-400'>
                        Información del dispositivo
                      </p>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => setIsDispositivoModalOpen(true)}
                    className='inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50'
                  >
                    <Edit className='h-4 w-4' />
                    Editar
                  </button>
                </div>
                <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'>
                  <DetailTile label='Tipo' value={servicio.equipo?.tipos_dispositivo?.nombre} />
                  <DetailTile label='Marca' value={servicio.equipo?.marcas?.nombre} />
                  <DetailTile label='Modelo' value={servicio.equipo?.modelo} />
                  <DetailTile label='Serie' value={servicio.equipo?.serie} />
                </div>
              </article>
            </div>

            <div className='space-y-5'>
              <article className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
                <div className='mb-5 flex items-center gap-3'>
                  <span className='rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'>
                    <Wrench className='h-5 w-5' />
                  </span>
                  <div>
                    <h2 className='font-bold text-slate-900 dark:text-white'>
                      Detalle del servicio
                    </h2>
                    <p className='text-xs text-slate-500 dark:text-slate-400'>
                      Fechas y diagnóstico
                    </p>
                  </div>
                </div>

                <div className='grid gap-3 sm:grid-cols-2'>
                  <DetailTile
                    label='Fecha de ingreso'
                    value={formatFechaSimple(getFechaIngresoMostrada(servicio))}
                    icon={<CalendarDays className='h-4 w-4' />}
                  />
                  <DetailTile
                    label='Fecha de entrega'
                    value={
                      servicio.fecha_entrega
                        ? formatFechaSimple(servicio.fecha_entrega)
                        : 'No establecida'
                    }
                    icon={<CalendarDays className='h-4 w-4' />}
                  />
                </div>

                {profile?.rol === 'Admin' && (
                  <div className='mt-4'>
                    <button
                      type='button'
                      onClick={openFechaEntregaEditor}
                      className='text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400'
                    >
                      {servicio.fecha_entrega
                        ? 'Cambiar fecha de entrega'
                        : 'Agregar fecha de entrega'}
                    </button>
                    {isFechaEntregaEditorOpen && (
                      <div className='mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/40'>
                        <div className='flex items-center justify-between gap-2'>
                          <span className='font-semibold text-slate-800 dark:text-slate-100'>
                            Nueva fecha de entrega
                          </span>
                          <button
                            type='button'
                            onClick={() => setIsFechaEntregaEditorOpen(false)}
                            className='text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400'
                          >
                            Cancelar
                          </button>
                        </div>
                        <input
                          type='datetime-local'
                          value={fechaEntregaDraft}
                          onChange={(e) => setFechaEntregaDraft(e.target.value)}
                          className='mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                        />
                        <button
                          type='button'
                          onClick={handleSaveFechaEntrega}
                          className='mt-3 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700'
                        >
                          Guardar fecha
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className='mt-5 space-y-3'>
                  {servicio.descripcion_falla && (
                    <TextDetail label='Falla reportada' value={servicio.descripcion_falla} />
                  )}
                  {servicio.observaciones && (
                    <TextDetail label='Observaciones' value={servicio.observaciones} />
                  )}
                  {servicio.nota_trabajo && (
                    <TextDetail label='Notas de trabajo' value={servicio.nota_trabajo} />
                  )}
                </div>
              </article>

              <article className='rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6'>
                <div className='mb-5 flex items-center gap-3'>
                  <span className='rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'>
                    <CircleDollarSign className='h-5 w-5' />
                  </span>
                  <div>
                    <h2 className='font-bold text-slate-900 dark:text-white'>Costos</h2>
                    <p className='text-xs text-slate-500 dark:text-slate-400'>Resumen económico</p>
                  </div>
                </div>
                <div className='grid gap-3 sm:grid-cols-2'>
                  <CostTile
                    label='Costo estimado'
                    value={
                      servicio.costo_estimado !== null ? (
                        <FormattedAmount amount={Number(servicio.costo_estimado)} />
                      ) : (
                        'No definido'
                      )
                    }
                  />
                  <CostTile
                    label='Costo final'
                    value={
                      servicio.costo_final !== null ? (
                        <FormattedAmount amount={Number(servicio.costo_final)} />
                      ) : (
                        'Pendiente'
                      )
                    }
                  />
                </div>
              </article>
            </div>
          </div>
        </div>
      </main>

      <ServicioEditModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        servicio={servicio}
        onSave={handleSave}
      />
      <ClienteEditModal
        isOpen={isClienteModalOpen}
        onClose={() => setIsClienteModalOpen(false)}
        cliente={servicio.equipo?.cliente ?? null}
        onSave={handleSaveCliente}
        isSubmitting={isSavingCliente}
      />
      <DispositivoEditModal
        isOpen={isDispositivoModalOpen}
        onClose={() => setIsDispositivoModalOpen(false)}
        equipo={servicio.equipo ?? null}
        empresaId={profile?.empresa_id}
        onSave={handleSaveDispositivo}
        isSubmitting={isSavingDispositivo}
      />
    </div>
  )
}
