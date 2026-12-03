import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import {
  CATEGORIAS_TAXONOMIA,
  OPCIONES_COMPANIA,
  OPCIONES_MOVILIDAD,
  OPCIONES_PRESUPUESTO,
} from '../constants/taxonomia';

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  rol: { type: String, enum: ['user', 'admin'], default: 'user' },
  perfilViajero: {
    gustos: [{ type: String, enum: CATEGORIAS_TAXONOMIA }],
    compania: { type: String, enum: OPCIONES_COMPANIA },
    hijos: { type: Boolean },
    presupuesto: { type: String, enum: OPCIONES_PRESUPUESTO },
    nivelMovilidad: { type: String, enum: OPCIONES_MOVILIDAD }
  }
}, { timestamps: true, strict: false });

usuarioSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

usuarioSchema.methods.compararPassword = async function(passwordRecibida: string): Promise<boolean> {
  return await bcrypt.compare(passwordRecibida, this.password);
};

export const Usuario = mongoose.model('Usuario', usuarioSchema);