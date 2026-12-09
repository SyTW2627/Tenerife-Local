import mongoose, { Schema, Document } from 'mongoose';

export type EstadoEvento = 'pendiente' | 'aprobado' | 'rechazado';
export type TipoEvento =
  | 'festividad'
  | 'actividad cultural'
  | 'evento local'
  | 'evento deportivo'
  | 'gastronomía';

export interface IEvento extends Document {
  titulo: string;
  descripcion?: string;
  tipo?: TipoEvento;
  fechaInicio: Date;
  fechaFin: Date;
  lugarReferencia?: mongoose.Types.ObjectId;
  imagenes?: string[];
  estado: EstadoEvento;
  creadoPor?: mongoose.Types.ObjectId;
}

const eventoSchema = new Schema({
  titulo: { type: String, required: true },
  descripcion: { type: String },
  tipo: {
    type: String,
    enum: ['festividad', 'actividad cultural', 'evento local', 'evento deportivo', 'gastronomía']
  },
  fechaInicio: { type: Date, required: true, index: true },
  fechaFin: { type: Date, required: true, index: true },
  lugarReferencia: { type: Schema.Types.ObjectId, ref: 'Lugar' },
  imagenes: { type: [String], default: [] },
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
}, { timestamps: true, strict: false });

eventoSchema.index({ creadoPor: 1, createdAt: -1 });

export const Evento = mongoose.model<IEvento>('Evento', eventoSchema);