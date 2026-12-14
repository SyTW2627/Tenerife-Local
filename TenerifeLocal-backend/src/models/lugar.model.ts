import mongoose, { Schema, Document } from 'mongoose';
import { CATEGORIAS_TAXONOMIA, type CategoriaTaxonomia, 
  ZONAS_TENERIFE, type ZonaTenerife, OPCIONES_PRESUPUESTO, 
  OPCIONES_ACCESIBILIDAD, type Presupuesto, type AccesibilidadLugar } from '../constants/taxonomia';

export type EstadoLugar = 'pendiente' | 'aprobado' | 'rechazado';

export interface ILugar extends Document {
  nombre: string;
  descripcion: string;
  etiquetaVisual: 'rojo' | 'turquesa';
  categorias: CategoriaTaxonomia[];
  direccion?: string;
  imagenes?: string[];
  sitioWeb?: string;
  zona?: ZonaTenerife;
  /** Coordenadas aproximadas para medir distancias en las rutas y situar el lugar en el mapa */
  coordenadas?: { lat: number; lng: number };
  presupuesto?: Presupuesto;
  accesibilidad?: AccesibilidadLugar;
  datosLogisticos?: {
    horarioApertura?: string;
    horarioCierre?: string;
    tiempoEstimadoVisita?: number;
  };
  estado: EstadoLugar;
  creadoPor?: mongoose.Types.ObjectId;
}

// Límites aproximados de Tenerife: evitan coordenadas de otra isla o invertidas
const coordenadasSchema = new Schema({
  lat: { type: Number, min: 27.98, max: 28.62, required: true },
  lng: { type: Number, min: -16.95, max: -16.1, required: true }
}, { _id: false });

const lugarSchema = new Schema({
  nombre: { type: String, required: true },
  descripcion: { type: String, required: true },
  etiquetaVisual: { type: String, enum: ['rojo', 'turquesa'], required: true, index: true },
  categorias: {
    type: [{ type: String, enum: CATEGORIAS_TAXONOMIA }],
    default: []
  },
  direccion: { type: String },
  imagenes: { type: [String], default: [] },
  sitioWeb: { type: String },
  datosLogisticos: {
    horarioApertura: { type: String },
    horarioCierre: { type: String },
    tiempoEstimadoVisita: { type: Number }
  },
  zona: { type: String, enum: ZONAS_TENERIFE, index: true },
  coordenadas: { type: coordenadasSchema, required: false },
  presupuesto: { type: String, enum: OPCIONES_PRESUPUESTO, index: true },
  accesibilidad: { type: String, enum: OPCIONES_ACCESIBILIDAD, index: true },
  estado: {
    type: String,
    enum: ['pendiente', 'aprobado', 'rechazado'],
    default: 'pendiente',
    index: true
  },
  creadoPor: {
    type: Schema.Types.ObjectId,
    ref: 'Usuario'
  }
}, {
  timestamps: true,
  strict: false
});

lugarSchema.index({ creadoPor: 1, createdAt: -1 });

export const Lugar = mongoose.model<ILugar>('Lugar', lugarSchema);