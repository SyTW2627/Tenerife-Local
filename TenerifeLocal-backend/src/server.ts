import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { lugarRouter } from './routes/lugar.route';
import resenaRouter from './routes/resena.route';
import { authRouter } from './routes/auth.route';
import { eventoRouter } from './routes/evento.route.js';
import { rutaRouter } from './routes/ruta.route';
import { usuarioRouter } from './routes/usuario.route';
import { uploadRouter, UPLOADS_DIR } from './routes/upload.route';


dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const DATABASE_URI = process.env.DATABASE_URI || process.env.ATLAS_URI;

if (!DATABASE_URI) {
  console.error("Error: No se ha definido DATABASE_URI en el archivo .env");
  process.exit(1);
}

// Registrar la ruta importada
app.use("/api/lugares", lugarRouter);
app.use('/api/resenas', resenaRouter);
app.use("/api/auth", authRouter);
app.use('/api/eventos', eventoRouter);
app.use('/api/rutas', rutaRouter);
app.use('/api/usuarios', usuarioRouter);
app.use('/api/uploads', express.static(UPLOADS_DIR));
app.use('/api/uploads', uploadRouter);

async function startServer() {
  try {
    await mongoose.connect(DATABASE_URI);
    console.log('¡Conectado a la base de datos MongoDB con éxito!');
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error conectando a MongoDB:', error);
    process.exitCode = 1;
  }
}

void startServer();
