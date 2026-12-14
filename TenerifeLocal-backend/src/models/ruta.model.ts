import mongoose, { Schema, Document } from 'mongoose';
import { ZONAS_TENERIFE, type ZonaTenerife } from '../constants/taxonomia';

export type TipoActividad = 'lugar' | 'evento' | 'comida';

export interface IActividad {
  horaInicio: string; // "HH:mm" (hora local de Canarias)
  horaFin: string;    // "HH:mm"
  tipo: TipoActividad;
  titulo: string;
  descripcion?: string;
  ubicacion?: string;
  referenciaId?: mongoose.Types.ObjectId;
  etiquetaVisual?: 'rojo' | 'turquesa';
  coordenadas?: { lat: number; lng: number };
}

export interface ITraficoDia {
  nivel: 'fluido' | 'moderado' | 'denso';
  aviso?: string;
}

export interface IDiaRuta {
  diaNumero: number;
  fecha: Date;
  actividades: IActividad[];
  zona?: ZonaTenerife;
  /** Tráfico estimado en los desplazamientos del día (no es tiempo real) */
  trafico?: ITraficoDia;
}

export interface IRuta extends Document {
  usuario: mongoose.Types.ObjectId;
  titulo: string;
  fechaInicio: Date;
  fechaFin: Date;
  gustosAplicados: string[];
  dias: IDiaRuta[];
}

const actividadSchema = new Schema({
  horaInicio: { type: String, required: true },
  horaFin: { type: String, required: true },
  tipo: { type: String, enum: ['lugar', 'evento', 'comida'], required: true },
  titulo: { type: String, required: true },
  descripcion: { type: String },
  ubicacion: { type: String },
  referenciaId: { type: Schema.Types.ObjectId },
  etiquetaVisual: { type: String, enum: ['rojo', 'turquesa'] },
  coordenadas: { type: new Schema({ lat: Number, lng: Number }, { _id: false }), required: false }
}, { _id: false });

const traficoSchema = new Schema({
  nivel: { type: String, enum: ['fluido', 'moderado', 'denso'], required: true },
  aviso: { type: String }
}, { _id: false });

const diaSchema = new Schema({
  diaNumero: { type: Number, required: true },
  fecha: { type: Date, required: true },
  zona: { type: String, enum: ZONAS_TENERIFE },
  actividades: { type: [actividadSchema], default: [] },
  trafico: { type: traficoSchema }
}, { _id: false });

const rutaSchema = new Schema({
  usuario: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
  titulo: { type: String },
  fechaInicio: { type: Date, required: true },
  fechaFin: { type: Date, required: true },
  // Gustos usados en la generación (perfil guardado o sobreescritura puntual del body)
  gustosAplicados: { type: [String], default: [] },
  dias: { type: [diaSchema], default: [] }
}, { timestamps: true });

export const Ruta = mongoose.model<IRuta>('Ruta', rutaSchema);
