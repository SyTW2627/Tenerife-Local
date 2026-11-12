import mongoose, { Schema, Document } from 'mongoose';

export interface ILugar extends Document {
  nombre: string;
  descripcion: string;
  etiquetaVisual: 'rojo' | 'turquesa';
  categorias: string[]; // <-- Nuevo campo para el match
  datosLogisticos?: {
    horarioApertura?: string;
    horarioCierre?: string;
    tiempoEstimadoVisita?: number;
  };
}

const lugarSchema = new Schema({
  nombre: { type: String, required: true },
  descripcion: { type: String, required: true },
  etiquetaVisual: { type: String, enum: ['rojo', 'turquesa'], required: true, index: true },
  categorias: { type: [String], default: [] },
  datosLogisticos: {
    horarioApertura: { type: String },
    horarioCierre: { type: String },
    tiempoEstimadoVisita: { type: Number }
  }
}, { 
  timestamps: true,
  strict: false 
});

export const Lugar = mongoose.model<ILugar>('Lugar', lugarSchema);