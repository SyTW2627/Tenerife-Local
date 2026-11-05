import mongoose from 'mongoose';

const lugarSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  descripcion: { type: String, required: true },
  etiquetaVisual: { type: String, enum: ['rojo', 'turquesa'], required: true, index: true },
  datosLogisticos: {
    horarioApertura: { type: String },
    horarioCierre: { type: String },
    tiempoEstimadoVisita: { type: Number }
  }
}, { 
  timestamps: true,
  strict: false 
});

export const Lugar = mongoose.model('Lugar', lugarSchema);