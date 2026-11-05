import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Lugar } from './models/lugar.model';

dotenv.config();

const DATABASE_URI = process.env.DATABASE_URI;

if (!DATABASE_URI) {
  console.error("Error: No se ha definido DATABASE_URI en el archivo .env");
  process.exit(1);
}

const seedLugares = async () => {
  try {
    await mongoose.connect(DATABASE_URI);
    console.log('Conectado a la base de datos para inserción...');

    // Limpiar la colección antes de insertar
    await Lugar.deleteMany({});
    console.log('Colección de lugares limpiada.');

    // Insertar los lugares del mockup del anteproyecto
    const lugares = [
      {
        nombre: 'P.N. del Teide',
        descripcion: 'El pico más alto de España y patrimonio de la humanidad.',
        etiquetaVisual: 'rojo',
        datosLogisticos: { tiempoEstimadoVisita: 240 }
      },
      {
        nombre: 'Parque Rural de Anaga',
        descripcion: 'Bosque de laurisilva milenario y senderos mágicos.',
        etiquetaVisual: 'turquesa',
        datosLogisticos: { tiempoEstimadoVisita: 180 }
      },
      {
        nombre: 'Ocio Temático',
        descripcion: 'Siam Park y Loro Parque, diversión garantizada todo el año.',
        etiquetaVisual: 'rojo',
        datosLogisticos: { tiempoEstimadoVisita: 360 }
      },
      {
        nombre: 'Caserío de Taganana',
        descripcion: 'Arquitectura tradicional e historia frente al Océano Atlántico.',
        etiquetaVisual: 'turquesa',
        datosLogisticos: { tiempoEstimadoVisita: 120 }
      },
      {
        nombre: 'Charcos Volcánicos',
        descripcion: 'Piscinas naturales moldeadas por la lava y el mar.',
        etiquetaVisual: 'turquesa',
        datosLogisticos: { tiempoEstimadoVisita: 90 }
      }
    ];

    await Lugar.insertMany(lugares);
    console.log('¡Destinos insertados correctamente en la base de datos!');

    process.exit(0);
  } catch (error) {
    console.error('Error insertando los datos:', error);
    process.exit(1);
  }
};

seedLugares();