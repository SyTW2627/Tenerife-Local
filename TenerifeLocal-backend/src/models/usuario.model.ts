import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const usuarioSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    rol: { type: String, enum: ['user', 'admin'], default: 'user' },
    perfilViajero: {
        gustos: [{ type: String }],
        presupuesto: { type: String, enum: ['bajo', 'medio', 'alto'] },
        nivelMovilidad: { type: String, enum: ['reducida', 'estandar', 'alta'] }
    }
}, { timestamps: true, strict: false });

// Encriptar la contraseña justo antes de guardar en la BD (sin parámetro next)
usuarioSchema.pre('save', async function() {
    if (!this.isModified('password')) return;
    
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Método personalizado para comparar contraseñas al hacer Sign In
usuarioSchema.methods.compararPassword = async function(passwordRecibida: string): Promise<boolean> {
    return await bcrypt.compare(passwordRecibida, this.password);
};

export const Usuario = mongoose.model('Usuario', usuarioSchema);
