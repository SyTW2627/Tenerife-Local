import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { lugarRouter } from './routes/lugar.route';
import { authRouter } from './routes/auth.route';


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
app.use("/api/auth", authRouter);

mongoose.connect(DATABASE_URI)
  .then(() => console.log('¡Conectado a la base de datos MongoDB con éxito!'))
  .catch((error) => console.error('Error conectando a MongoDB:', error));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
