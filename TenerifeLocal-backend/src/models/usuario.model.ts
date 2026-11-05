import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  perfilViajero: {
    gustos: [{ type: String }],
    presupuesto: { type: String, enum: ['bajo', 'medio', 'alto'] },
    nivelMovilidad: { type: String, enum: ['reducida', 'estandar', 'alta'] }
  }
}, { timestamps: true, strict: false });

export const Usuario = mongoose.model('Usuario', usuarioSchema);