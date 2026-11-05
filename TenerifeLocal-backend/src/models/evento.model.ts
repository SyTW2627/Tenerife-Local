import mongoose from 'mongoose';

const eventoSchema = new mongoose.Schema({
  titulo: { type: String, required: true },
  tipo: { type: String, enum: ['festividad', 'actividad cultural', 'evento local'] },
  fechaInicio: { type: Date, required: true, index: true },
  fechaFin: { type: Date, required: true, index: true },
  lugarReferencia: { type: mongoose.Schema.Types.ObjectId, ref: 'Lugar' }
}, { timestamps: true, strict: false });

export const Evento = mongoose.model('Evento', eventoSchema);