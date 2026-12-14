import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Lugar } from './models/lugar.model';
import { Evento } from './models/evento.model';
import { LUGARES_SEED } from './seeds/lugares.data';
import { EVENTOS_SEED } from './seeds/eventos.data';

dotenv.config();

const DATABASE_URI = process.env.DATABASE_URI;

if (!DATABASE_URI) {
  console.error('Error: No se ha definido DATABASE_URI en el archivo .env');
  process.exit(1);
}

const modoReset = process.argv.includes('--reset');

const ejecutarSeed = async () => {
  try {
    await mongoose.connect(DATABASE_URI);
    console.log('Conectado a MongoDB para ejecutar la inyección de datos...');

    if (modoReset) {
      await Evento.deleteMany({});
      await Lugar.deleteMany({});
      console.log('Modo --reset: colecciones de lugares y eventos limpiadas.');
    }

    // 1. Insertar o actualizar LUGARES y guardar mapa nombre -> _id
    const mapaLugares = new Map<string, mongoose.Types.ObjectId>();
    let lugaresInsertados = 0;
    let lugaresActualizados = 0;

    for (const lugarData of LUGARES_SEED) {
      const existente = await Lugar.findOne({ nombre: lugarData.nombre });

      const doc = await Lugar.findOneAndUpdate(
        { nombre: lugarData.nombre },
        {
          $set: {
            ...lugarData,
            estado: 'aprobado'
          }
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );

      mapaLugares.set(lugarData.nombre, doc._id as mongoose.Types.ObjectId);
      if (existente) lugaresActualizados++;
      else lugaresInsertados++;
    }

    console.log(
      `Lugares procesados: ${LUGARES_SEED.length} (${lugaresInsertados} nuevos, ${lugaresActualizados} actualizados).`
    );

    // 2. Insertar o actualizar EVENTOS enlazados con su lugarReferencia
    let eventosInsertados = 0;
    let eventosActualizados = 0;

    for (const eventoData of EVENTOS_SEED) {
      const lugarId = mapaLugares.get(eventoData.lugarNombre);
      if (!lugarId) {
        throw new Error(
          `No se encontró el lugar "${eventoData.lugarNombre}" para el evento "${eventoData.titulo}". Revisa que coincida exactamente con lugares.data.ts.`
        );
      }

      const existente = await Evento.findOne({ titulo: eventoData.titulo });

      await Evento.findOneAndUpdate(
        { titulo: eventoData.titulo },
        {
          $set: {
            titulo: eventoData.titulo,
            descripcion: eventoData.descripcion,
            tipo: eventoData.tipo,
            fechaInicio: new Date(`${eventoData.fechaInicio}T00:00:00.000Z`),
            fechaFin: new Date(`${eventoData.fechaFin}T23:59:59.000Z`),
            lugarReferencia: lugarId,
            imagenes: eventoData.imagenes ?? [],
            estado: 'aprobado'
          }
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );

      if (existente) eventosActualizados++;
      else eventosInsertados++;
    }

    console.log(
      `Eventos procesados: ${EVENTOS_SEED.length} (${eventosInsertados} nuevos, ${eventosActualizados} actualizados).`
    );
    console.log('Inyección completada con éxito.');
    process.exit(0);
  } catch (error) {
    console.error('Error ejecutando el seed:', error);
    process.exit(1);
  }
};

ejecutarSeed();