import mongoose from 'mongoose';

const resenaSchema = new mongoose.Schema({
  usuario: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Usuario', 
    required: true 
  },
  referenciaId: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: true 
  }, // Aquí guardaremos el ID del Lugar o del Evento
  tipoReferencia: { 
    type: String, 
    enum: ['Lugar', 'Evento'], 
    required: true 
  },
  puntuacion: { 
    type: Number, 
    required: true, 
    min: 1, 
    max: 5 
  },
  comentario: { 
    type: String, 
    required: true 
  }
}, { 
  timestamps: true, 
  strict: false 
});

// Índice compuesto para acelerar las búsquedas cuando filtremos las reseñas de un lugar/evento concreto
resenaSchema.index({ referenciaId: 1, tipoReferencia: 1 });

resenaSchema.index({ usuario: 1, createdAt: -1 });

export const Resena = mongoose.model('Resena', resenaSchema);