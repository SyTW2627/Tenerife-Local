import type { AxiosResponse } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/api'
import type { PrevisionTrafico as Prevision } from '@/stores/rutas'
import PrevisionTrafico from '../PrevisionTrafico.vue'

vi.mock('@/api', () => ({ default: { get: vi.fn() } }))

const prevision: Prevision = {
  fuente: { tipo: 'estimacion', descripcion: 'Estimación' },
  dias: [
    {
      fecha: '2026-12-12',
      tipoDia: 'sabado',
      nivel: 'moderado',
      franjas: [
        {
          zona: 'Sur',
          horaInicio: '10:00',
          horaFin: '13:00',
          nivel: 'moderado',
          motivo: 'TF-1 hacia las playas del Sur',
        },
      ],
      consejo: 'Consejo de sábado',
    },
    {
      fecha: '2026-12-13',
      tipoDia: 'festivo',
      nivel: 'denso',
      franjas: [
        {
          zona: 'Teide',
          horaInicio: '09:30',
          horaFin: '13:30',
          nivel: 'denso',
          motivo: 'Subida al Teide',
        },
      ],
      consejo: 'Consejo de festivo',
    },
    {
      fecha: '2026-12-20',
      tipoDia: 'festivo',
      nivel: 'fluido',
      franjas: [],
      consejo: 'Consejo de festivo',
    },
  ],
}

const respuesta = <T>(data: T) => ({ data }) as AxiosResponse<T>

function montar(fechaInicio = '2026-12-12', fechaFin = '2026-12-13') {
  return mount(PrevisionTrafico, { props: { fechaInicio, fechaFin } })
}

describe('PrevisionTrafico', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    setActivePinia(createPinia())
  })

  it('no consulta nada ni se muestra hasta tener un rango de fechas', () => {
    const wrapper = montar('', '')
    expect(api.get).not.toHaveBeenCalled()
    expect(wrapper.find('.prevision-trafico').exists()).toBe(false)
  })

  it('muestra por día el tipo de día, el nivel y las franjas cargadas, y avisa de que es una estimación', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta(prevision))
    const wrapper = montar()
    expect(wrapper.get('[role="status"]').text()).toContain('Calculando')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith('/rutas/trafico', {
      params: { fechaInicio: '2026-12-12', fechaFin: '2026-12-13' },
    })
    expect(wrapper.get('.fuente').text()).toMatch(/no tráfico en tiempo real/)
    const dias = wrapper.findAll('.dia')
    expect(dias).toHaveLength(3)
    expect(dias[0]!.get('.chip-tipo').text()).toBe('Sábado')
    expect(dias[0]!.get('.nivel').classes()).toContain('nivel-moderado')
    expect(dias[0]!.get('details').attributes('open')).toBeDefined()
    expect(dias[1]!.get('details').attributes('open')).toBeUndefined()
    expect(dias[1]!.get('.chip-tipo').text()).toBe('Domingo o festivo')
    expect(dias[1]!.get('.franjas').text()).toContain('09:30–13:30')
    expect(dias[1]!.get('.franjas').text()).toContain('Subida al Teide')
    expect(dias[2]!.find('.sin-franjas').exists()).toBe(true)
    // Los consejos no se repiten por cada día del mismo tipo
    expect(wrapper.findAll('.consejos li').map((c) => c.text())).toEqual([
      'Consejo de sábado',
      'Consejo de festivo',
    ])
  })

  it('si falla muestra el error sin bloquear el formulario y permite reintentar', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('Sin conexión'))
    const wrapper = montar()
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('.estado-error').text()).toContain('Sin conexión')

    vi.mocked(api.get).mockResolvedValue(respuesta(prevision))
    await wrapper.get('.reintentar').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.dia')).toHaveLength(3)
  })

  it('rechaza respuestas sin el formato esperado', async () => {
    vi.mocked(api.get).mockResolvedValue(respuesta({ dias: 'nada' }))
    const wrapper = montar()
    await flushPromises()
    expect(wrapper.get('.estado-error').text()).toContain('formato válido')
  })

  it('ignora la respuesta de una consulta anterior si las fechas cambian', async () => {
    let resolverVieja: (v: AxiosResponse<Prevision>) => void = () => {}
    vi.mocked(api.get)
      .mockImplementationOnce(() => new Promise((r) => (resolverVieja = r)))
      .mockResolvedValueOnce(respuesta({ ...prevision, dias: [prevision.dias[1]!] }))
    const wrapper = montar()
    await wrapper.setProps({ fechaInicio: '2026-12-13', fechaFin: '2026-12-13' })
    await flushPromises()
    resolverVieja(respuesta(prevision))
    await flushPromises()

    expect(wrapper.findAll('.dia')).toHaveLength(1)
    expect(wrapper.get('.chip-tipo').text()).toBe('Domingo o festivo')
  })
})
