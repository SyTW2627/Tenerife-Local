import mongoose, { Schema, Document } from 'mongoose';
import { CATEGORIAS_TAXONOMIA, type CategoriaTaxonomia } from '../constants/taxonomia';

export type EstadoLugar = 'pendiente' | 'aprobado' | 'rechazado';

export interface ILugar extends Document {
  nombre: string;
  descripcion: string;
  etiquetaVisual: 'rojo' | 'turquesa';
  categorias: CategoriaTaxonomia[];
  direccion?: string;
  imagenes?: string[];
  sitioWeb?: string;
  datosLogisticos?: {
    horarioApertura?: string;
    horarioCierre?: string;
    tiempoEstimadoVisita?: number;
  };
  estado: EstadoLugar;
  creadoPor?: mongoose.Types.ObjectId;
}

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

export const Lugar = mongoose.model<ILugar>('Lugar', lugarSchema);