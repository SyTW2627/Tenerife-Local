import { vi } from 'vitest'

// jsdom no puede cargar teselas: en los tests Leaflet se sustituye por un doble controlable
vi.mock('leaflet', () => import('./leafletFalso'))
