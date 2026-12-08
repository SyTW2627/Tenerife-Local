import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { Lugar } from './models/lugar.model';
import { Evento } from './models/evento.model';
import { Usuario } from './models/usuario.model';
import { Resena } from './models/resena.model';
import {
  CATEGORIAS_TAXONOMIA,
  OPCIONES_COMPANIA,
  OPCIONES_MOVILIDAD,
  OPCIONES_PRESUPUESTO,
  type CategoriaTaxonomia,
  type Compania,
  type NivelMovilidad,
  type Presupuesto
} from './constants/taxonomia';

dotenv.config();

const DATABASE_URI = process.env.DATABASE_URI;
if (!DATABASE_URI) {
  console.error('Error: No se ha definido DATABASE_URI en el archivo .env');
  process.exit(1);
}

const modoReset = process.argv.includes('--reset');
const PASSWORD_DEMO = 'Tenerife2026!';

// ------------------------------------------------------------------ PRNG determinista

function hashTexto(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function crearRng(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function enteroEntre(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function barajar<T>(lista: readonly T[], rng: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copia[i]!;
    copia[i] = copia[j]!;
    copia[j] = tmp;
  }
  return copia;
}

function elegir<T>(lista: readonly T[], rng: () => number): T {
  return lista[Math.floor(rng() * lista.length)]!;
}

// ------------------------------------------------------------------ Usuarios (6 demo + 44 comunidad)

interface UsuarioDemoSeed {
  nombre: string;
  email: string;
  gustosPreferidos: string[];
  compania: Compania;
  hijos: boolean;
  presupuesto: Presupuesto;
  nivelMovilidad: NivelMovilidad;
}

function gustosValidos(preferidos: string[]): CategoriaTaxonomia[] {
  const validos = preferidos.filter((g): g is CategoriaTaxonomia =>
    (CATEGORIAS_TAXONOMIA as readonly string[]).includes(g)
  );
  if (validos.length > 0) return validos;
  return CATEGORIAS_TAXONOMIA.slice(0, 3);
}

const USUARIOS_DEMO: UsuarioDemoSeed[] = [
  {
    nombre: 'Paco González',
    email: 'pacogonzalez@gmail.com',
    gustosPreferidos: ['Gastronomía', 'Cultura', 'Playa'],
    compania: OPCIONES_COMPANIA[1] ?? OPCIONES_COMPANIA[0]!,
    hijos: false,
    presupuesto: 'medio',
    nivelMovilidad: 'estandar'
  },
  {
    nombre: 'Marta Morales',
    email: 'martamorales@gmail.com',
    gustosPreferidos: ['Montaña', 'Deportes', 'Playa'],
    compania: OPCIONES_COMPANIA[0]!,
    hijos: false,
    presupuesto: 'bajo',
    nivelMovilidad: 'alta'
  },
  {
    nombre: 'Aday Rodríguez',
    email: 'adayrodriguez@gmail.com',
    gustosPreferidos: ['Gastronomía', 'Montaña', 'Relax'],
    compania: OPCIONES_COMPANIA[2] ?? OPCIONES_COMPANIA[0]!,
    hijos: false,
    presupuesto: 'medio',
    nivelMovilidad: 'alta'
  },
  {
    nombre: 'Laura Pérez',
    email: 'lauraperez@gmail.com',
    gustosPreferidos: ['Cultura', 'Gastronomía', 'Relax'],
    compania: OPCIONES_COMPANIA[1] ?? OPCIONES_COMPANIA[0]!,
    hijos: false,
    presupuesto: 'alto',
    nivelMovilidad: 'estandar'
  },
  {
    nombre: 'Carlos Hernández',
    email: 'carloshernandez@gmail.com',
    gustosPreferidos: ['Cultura', 'Playa', 'Gastronomía'],
    compania: OPCIONES_COMPANIA[3] ?? OPCIONES_COMPANIA[0]!,
    hijos: true,
    presupuesto: 'bajo',
    nivelMovilidad: 'reducida'
  },
  {
    nombre: 'Nerea Santana',
    email: 'nereasantana@gmail.com',
    gustosPreferidos: ['Playa', 'Relax', 'Cultura'],
    compania: OPCIONES_COMPANIA[1] ?? OPCIONES_COMPANIA[0]!,
    hijos: false,
    presupuesto: 'medio',
    nivelMovilidad: 'estandar'
  }
];

const NOMBRES_COMUNIDAD: string[] = [
  'Yeray Medina',
  'Guacimara Afonso',
  'Echedey Armas',
  'Iballa Cabrera',
  'Airam Suárez',
  'Nayra Delgado',
  'Jonay Marrero',
  'Yaiza Expósito',
  'Javier Martín',
  'Sofía Navarro',
  'Lucía Torres',
  'David Romero',
  'Elena Domínguez',
  'Sergio Ramos',
  'Alba Serrano',
  'Raúl Castro',
  'Cristina Ortega',
  'Marcos Rubio',
  'Irene Molina',
  'Hugo Vargas',
  'Paula Iglesias',
  'Adrián Gil',
  'Claudia Herrera',
  'Rubén Cano',
  'Andrea Méndez',
  'Diego Prieto',
  'Beatriz Lozano',
  'Óscar Blanco',
  'Patricia Reyes',
  'Iván Peña',
  'Raquel Calvo',
  'Álvaro León',
  'Carmen Díaz',
  'Daniel Vega',
  'Sara Fuentes',
  'Víctor Cabrera',
  'Natalia Soto',
  'Jorge Pardo',
  'Noelia Lorenzo',
  'Emma Clarke',
  'Liam Murphy',
  'Lukas Weber',
  'Claire Moreau',
  'Matteo Conti'
];

// ------------------------------------------------------------------ Bancos de comentarios

type TemaLugar = 'gastronomia' | 'playa' | 'montana' | 'cultura' | 'general';

const COMENTARIOS_LUGAR: Record<TemaLugar, Record<2 | 3 | 4 | 5, string[]>> = {
  gastronomia: {
    5: [
      'Comida espectacular y producto fresquísimo. El trato fue súper cercano y las raciones muy generosas.',
      'De los mejores sitios para comer por esta zona. Probamos varios platos locales y no falló ni uno.',
      'Repetimos cada vez que venimos a Tenerife. Buena relación calidad-precio y ambiente auténtico.',
      'Imprescindible si buscas sabor canario de verdad. Todo salió recién hecho y el mojo estaba increíble.',
      'Nos lo recomendó un local y acertó de lleno. Servicio rápido incluso estando lleno.',
      'Sitio con muchísimo encanto para comer sin prisas. Salimos encantados con todo lo que pedimos.'
    ],
    4: [
      'Muy buena comida y precios razonables. Recomiendo ir pronto porque a mediodía se llena bastante.',
      'Todo estaba riquísimo, aunque tuvimos que esperar unos minutos por mesa. Mereció la pena.',
      'Gran ambiente y platos caseros muy bien elaborados. El aparcamiento cuesta un poco, pero se come genial.',
      'Buena experiencia en general, raciones abundantes y personal muy amable.',
      'Nos gustó mucho, especialmente los platos tradicionales. Conviene reservar si vas en fin de semana.'
    ],
    3: [
      'La comida está rica, pero el servicio fue algo lento al estar el local hasta arriba.',
      'Correcto sin más. Buenos productos, aunque me esperaba algo más por la fama que tiene.',
      'Agradable para picar algo por la zona, pero en hora punta se hace un poco caótico.'
    ],
    2: [
      'Tuvimos mala suerte con el día: mucha espera y ya no quedaban varios platos de la carta.'
    ]
  },
  playa: {
    5: [
      'Agua cristalina y unas vistas brutales. Pasamos prácticamente todo el día aquí y no queríamos irnos.',
      'Un rincón precioso para desconectar junto al mar. Al atardecer la luz es una pasada.',
      'Superó nuestras expectativas. Ideal para darse un baño tranquilo y pasear por la costa.',
      'De las paradas más bonitas de la isla. Llevar escarpines y gafas de snorkel merece muchísimo la pena.',
      'Ambiente muy agradable y entorno cuidado. Perfecto tanto para relajarse como para echar buenas fotos.',
      'Increíble el contraste del paisaje volcánico con el Atlántico. Volvería mañana mismo.'
    ],
    4: [
      'Precioso lugar junto al mar. Mejor ir temprano si quieres aparcar sin dar muchas vueltas.',
      'Muy recomendable para pasar la mañana. Cuando sube el viento se nota, pero sigue siendo un espectáculo.',
      'Nos encantó el entorno y el paseo por la zona. En horas centrales había bastante gente, pero se disfruta igual.',
      'Sitio muy cómodo y con bares cerca para tomar algo después del baño.',
      'Buen plan costero para pasar un par de horas tranquilas mirando el océano.'
    ],
    3: [
      'El sitio es bonito, pero el día que fuimos había bastante oleaje y apenas pudimos bañarnos.',
      'Está bien para una visita rápida, aunque estaba más masificado de lo que imaginaba.',
      'Bonito paisaje, pero encontrar sitio para dejar el coche en fin de semana fue complicado.'
    ],
    2: [
      'Muchísimo viento y demasiada gente cuando fuimos. Quizá en otra época del año se disfrute más.'
    ]
  },
  montana: {
    5: [
      'Paisaje de otro planeta. Cada mirador sorprende más que el anterior, imprescindible en Tenerife.',
      'Ruta espectacular y muy bien cuidada. Merece la pena madrugar para verlo con calma y sin niebla.',
      'Naturaleza en estado puro. Traed algo de abrigo porque arriba refresca, pero las vistas lo compensan todo.',
      'Sin duda lo mejor de nuestro viaje. El aire limpio, la vegetación y el silencio son impagables.',
      'Un lugar mágico que hay que visitar al menos una vez. Llevar buen calzado hace la experiencia de diez.',
      'Increíble cómo cambia el paisaje en pocos kilómetros. Hicimos paradas constantes porque todo es de postal.'
    ],
    4: [
      'Vistas impresionantes y senderos bien señalizados. Recomiendo salir temprano para evitar aglomeraciones.',
      'Muy buena experiencia, aunque conviene revisar el tiempo antes de subir porque las nubes aparecen rápido.',
      'Precioso recorrido. La carretera tiene bastantes curvas, pero al llegar arriba se te olvida todo.',
      'Entorno espectacular para amantes de la naturaleza. Se agradece llevar agua y calzado cómodo.',
      'Nos encantó la visita, aunque con un poco menos de gente en los miradores habría sido perfecto.'
    ],
    3: [
      'El lugar tiene mucho potencial, pero pillamos bastante bruma y apenas pudimos ver las vistas.',
      'Bonito, aunque algunos tramos se hacen exigentes si no estás acostumbrado a caminar por desnivel.',
      'Aparcamos bastante lejos porque estaba lleno. La zona es preciosa, pero mejor evitar horas punta.'
    ],
    2: [
      'Demasiado tráfico en los accesos y niebla cerrada todo el rato; no pudimos aprovecharlo bien.'
    ]
  },
  cultura: {
    5: [
      'Un sitio con muchísima historia y un ambiente precioso para pasear sin mirar el reloj.',
      'Me sorprendió lo bien conservado que está todo. Totalmente recomendable para conocer la identidad de la isla.',
      'Arquitectura preciosa y calles con mucha vida. Da gusto perderse por aquí y entrar en los comercios locales.',
      'Visita obligatoria si te interesa la cultura canaria. Muy bien cuidado y fácil de recorrer.',
      'Tiene un encanto especial tanto de mañana como al caer la tarde. Volveremos seguro.',
      'Una maravilla. Se nota el cariño con el que se mantiene este lugar y la programación que tiene.'
    ],
    4: [
      'Muy agradable para pasear y hacer fotos. Conviene consultar horarios antes para no pillarte alguna sala cerrada.',
      'Lugar con mucha personalidad y buen ambiente. Ideal para combinar con una parada a comer cerca.',
      'Nos gustó bastante la visita, bien señalizado y muy accesible.',
      'Bonito y muy tranquilo entre semana. En fin de semana hay más movimiento pero sigue mereciendo la pena.',
      'Interesante y diferente al típico turismo de sol y playa. Muy buena parada.'
    ],
    3: [
      'Interesante para dar una vuelta corta, aunque se ve bastante rápido si no hay actividad especial.',
      'Bonito por fuera, pero el día que pasamos estaba parcialmente cerrado y nos quedamos con ganas de más.',
      'Agradable, pero algo justo en cartelería informativa para entender toda su historia.'
    ],
    2: [
      'Esperaba algo más amplio; cuando fuimos había obras alrededor que deslucían bastante la visita.'
    ]
  },
  general: {
    5: [
      'Un descubrimiento total en Tenerife. Muy bien cuidado y con un ambiente estupendo.',
      'Superó con creces lo que esperábamos. Fácil de disfrutar y súper recomendable.',
      'De esas paradas que hacen que el viaje merezca la pena. Volvería sin pensarlo.',
      'Precioso y muy auténtico. Ideal para pasar un par de horas descubriendo otra cara de la isla.',
      'Nos encantó a todo el grupo. Buena ubicación y experiencia de diez.',
      'Un rincón con muchísimo encanto que no te puedes perder si pasas por la zona.'
    ],
    4: [
      'Muy recomendable. Mejor visitarlo con algo de margen para disfrutarlo sin prisas.',
      'Nos gustó mucho, aunque en horas punta suele haber bastante movimiento.',
      'Buena parada dentro de una ruta por la zona. Cumple de sobra con lo que promete.',
      'Agradable y bien cuidado. Quizá faltaría algo más de aparcamiento cerca, pero todo genial.',
      'Experiencia muy positiva, perfecto para combinar con otros sitios cercanos.'
    ],
    3: [
      'Está bien para pasar un rato, aunque no diría que es imprescindible si vas justo de días.',
      'Correcto y agradable, pero nada fuera de lo común respecto a otros puntos de la isla.',
      'Buena opción si ya estás por la zona, aunque no haría un desvío muy largo solo por esto.'
    ],
    2: [
      'Algo descuidado el día que fuimos y con bastante dificultad para aparcar.'
    ]
  }
};

const COMENTARIOS_EVENTO: Record<3 | 4 | 5, string[]> = {
  5: [
    'Ya fui a este evento el año pasado y me gustó muchísimo el ambiente; este año repito seguro.',
    'Estuve en la edición anterior con unos amigos y la organización estuvo de diez. Muy recomendable.',
    'Fui el año pasado casi por casualidad y acabé encantado. Merece mucho la pena acercarse.',
    'Llevo dos ediciones seguidas viniendo y cada año se superan. Un planazo en Tenerife.',
    'Asistí la última vez que se celebró y disfruté muchísimo, tanto por la programación como por la gente.',
    'El año pasado lo pasamos genial aquí. Si estás por la isla en estas fechas, ni te lo pienses.',
    'Ya estuve en la edición pasada y se nota el cariño con el que lo organizan. Ambiente de lujo.',
    'Fui hace un año y guardo un recuerdo increíble. Este año vuelvo con familia para que lo conozcan.',
    'Una cita fija en mi calendario desde que fui por primera vez el año pasado. Nunca decepciona.',
    'Estuve en la edición anterior y me sorprendió lo bien montado que estaba todo. De 10.'
  ],
  4: [
    'Fui el año pasado y me gustó bastante. Recomiendo llegar con algo de antelación para aparcar y coger buen sitio.',
    'Estuve en la edición anterior y el ambiente fue muy bueno, aunque en los momentos clave había bastante gente.',
    'Buena experiencia la última vez que asistí. Muy entretenido y bien organizado en general.',
    'Ya fui el año pasado y lo disfruté mucho; lo único mejorable fueron las colas en los puestos, pero repetiré.',
    'Estuve la edición pasada con pareja y nos encantó el plan. Merece la pena ir con tiempo.',
    'Me gustó mucho cuando fui el año pasado, especialmente el entorno donde se celebra.',
    'Buen plan local. Fui en la última edición y la verdad es que se agradece que haya propuestas así.'
  ],
  3: [
    'Estuve el año pasado y estuvo entretenido, aunque se llenó tanto que costaba moverse un poco.',
    'Fui a la edición anterior y estuvo bien para pasar el rato, aunque me esperaba algo más de duración.',
    'Correcto cuando asistí la última vez; buen ambiente, pero conviene mejorar un poco los horarios y accesos.',
    'Estuve hace un año y no estuvo mal, pero recomendaría ir temprano porque luego se masifica bastante.'
  ]
};

const COMENTARIOS_EVENTO_POR_TIPO: Record<string, string[]> = {
  festividad: [
    'El año pasado viví esta fiesta por primera vez y la tradición y la música en la calle me pusieron los pelos de punta.',
    'Fui en la última edición y es increíble cómo se vuelca todo el pueblo. Auténtica cultura canaria.'
  ],
  'actividad cultural': [
    'Estuve en la edición anterior y la calidad artística fue altísima. Un lujo tener esta programación aquí.',
    'Ya vine el año pasado y salí encantado con la puesta en escena y la acústica del lugar.'
  ],
  gastronomía: [
    'Fui el año pasado y probamos vinos y tapas locales espectaculares. Este año volvemos con hambre.',
    'En la edición anterior estuvo genial para descubrir productores locales y probar cosas diferentes.'
  ],
  'evento deportivo': [
    'Participé el año pasado y el recorrido y el apoyo del público fueron una pasada. Repito seguro.',
    'Estuve animando en la edición anterior y la organización y el ambiente deportivo estuvieron sobresalientes.'
  ],
  'evento local': [
    'Ya pasé por aquí el año pasado y el ambiente cercano de barrio hace que merezca muchísimo la pena.',
    'Estuve en la última edición y se agradece muchísimo ver tanta vida local y buen rollo.'
  ]
};

function detectarTemaLugar(nombre: string, categorias: string[]): TemaLugar {
  const texto = `${nombre} ${categorias.join(' ')}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (/(restaurante|guachinche|tasca|bodega|bar|mercado|gastronomia)/.test(texto)) {
    return 'gastronomia';
  }
  if (/(playa|charco|piscina|costa|puerto|maritimo|caleta|teno)/.test(texto)) {
    return 'playa';
  }
  if (/(montana|senderismo|teide|anaga|barranco|mirador|valle|malpais|paisaje lunar)/.test(texto)) {
    return 'montana';
  }
  if (/(cultura|teatro|auditorio|convento|basilica|casco|plaza|estadio|historia|monumento)/.test(texto)) {
    return 'cultura';
  }
  return 'general';
}

function elegirPuntuacionLugar(rng: () => number, perfilCalidad: number): 2 | 3 | 4 | 5 {
  // perfilCalidad en [0, 1] permite medias realistas variadas (3.8 a 4.9)
  const r = rng();
  const prob5 = 0.38 + perfilCalidad * 0.42; // 38% a 80%
  const prob4 = prob5 + 0.34 - perfilCalidad * 0.16;
  const prob3 = prob4 + 0.18 - perfilCalidad * 0.08;
  if (r < prob5) return 5;
  if (r < prob4) return 4;
  if (r < prob3) return 3;
  return 2;
}

function elegirPuntuacionEvento(rng: () => number): 3 | 4 | 5 {
  const r = rng();
  if (r < 0.58) return 5;
  if (r < 0.88) return 4;
  return 3;
}

function fechaAleatoriaReciente(rng: () => number, maxDiasAtras = 180): Date {
  const ahora = Date.now();
  const diasAtras = enteroEntre(rng, 2, maxDiasAtras);
  const horas = enteroEntre(rng, 8, 22);
  const minutos = enteroEntre(rng, 0, 59);
  const fecha = new Date(ahora - diasAtras * 24 * 60 * 60 * 1000);
  fecha.setUTCHours(horas, minutos, 0, 0);
  return fecha;
}

// ------------------------------------------------------------------ Ejecución principal

async function asegurarUsuarios(): Promise<{
  demoIds: mongoose.Types.ObjectId[];
  comunidadIds: mongoose.Types.ObjectId[];
}> {
  const demoIds: mongoose.Types.ObjectId[] = [];
  const comunidadIds: mongoose.Types.ObjectId[] = [];
  let creados = 0;

  // 1. 6 usuarios utilizables (se pasan por .save() para aplicar el hash bcrypt del modelo)
  for (const u of USUARIOS_DEMO) {
    let doc = await Usuario.findOne({ email: u.email });
    if (!doc) {
      doc = new Usuario({
        nombre: u.nombre,
        email: u.email,
        password: PASSWORD_DEMO,
        rol: 'user',
        perfilViajero: {
          gustos: gustosValidos(u.gustosPreferidos),
          compania: u.compania,
          hijos: u.hijos,
          presupuesto: u.presupuesto,
          nivelMovilidad: u.nivelMovilidad
        },
        esSeed: true
      });
      await doc.save();
      creados++;
    }
    demoIds.push(doc._id as mongoose.Types.ObjectId);
  }

  // 2. 44 usuarios secundarios (1 solo hash bcrypt compartido para ejecución instantánea)
  const hashBloqueado = await bcrypt.hash(`seed_locked_${Date.now()}_no_login`, 10);
  const rngUsers = crearRng(20261208);

  for (let i = 0; i < NOMBRES_COMUNIDAD.length; i++) {
    const nombre = NOMBRES_COMUNIDAD[i]!;
    const slug = nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.');
    const email = `${slug}.${i + 1}@demo.tenerifelocal.es`;

    let doc = await Usuario.findOne({ email });
    if (!doc) {
      const gustosSample = barajar(CATEGORIAS_TAXONOMIA, rngUsers).slice(0, enteroEntre(rngUsers, 2, 4));
      doc = await Usuario.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            nombre,
            email,
            password: hashBloqueado,
            rol: 'user',
            perfilViajero: {
              gustos: gustosSample,
              compania: elegir(OPCIONES_COMPANIA, rngUsers),
              hijos: rngUsers() < 0.25,
              presupuesto: elegir(OPCIONES_PRESUPUESTO, rngUsers),
              nivelMovilidad: elegir(OPCIONES_MOVILIDAD, rngUsers)
            },
            esSeed: true
          }
        },
        { upsert: true, new: true }
      );
      creados++;
    }
    comunidadIds.push(doc._id as mongoose.Types.ObjectId);
  }

  console.log(
    `Usuarios listos: ${demoIds.length} cuentas demo + ${comunidadIds.length} comunidad (${creados} nuevos).`
  );
  return { demoIds, comunidadIds };
}

const ejecutarSeedResenas = async () => {
  try {
    await mongoose.connect(DATABASE_URI);
    console.log('Conectado a MongoDB para inyectar reseñas...');

    if (modoReset) {
      const eliminadas = await Resena.deleteMany({ esSeed: true });
      console.log(`Modo --reset: eliminadas ${eliminadas.deletedCount} reseñas de seed.`);
    }

    const { demoIds, comunidadIds } = await asegurarUsuarios();
    const todosUsuarios = [...demoIds, ...comunidadIds];

    const lugares = await Lugar.find({
      $or: [{ estado: 'aprobado' }, { estado: { $exists: false } }]
    }).lean();

    const eventos = await Evento.find({
      $or: [{ estado: 'aprobado' }, { estado: { $exists: false } }]
    }).lean();

    if (lugares.length === 0) {
      console.warn('No hay lugares en la base de datos. Ejecuta primero: npx ts-node src/seed.ts');
    }

    // Precargar pares (usuario:referenciaId:tipo) existentes para evitar duplicados
    const existentes = await Resena.find({}, 'usuario referenciaId tipoReferencia').lean();
    const clavesExistentes = new Set(
      existentes.map((r) => `${String(r.usuario)}:${String(r.referenciaId)}:${r.tipoReferencia}`)
    );

    const aInsertar: Record<string, unknown>[] = [];

    // 1. Reseñas de LUGARES (5-9 en turquesa / menos conocidos; 11-15 en rojo / más conocidos)
    const ICONICOS = [
      'P.N. del Teide',
      'Parque Rural de Anaga',
      'Auditorio de Tenerife Adán Martín',
      'Plaza del Cristo y Casco Histórico de La Laguna',
      'Basílica y Paseo Marítimo de Candelaria',
      'Piscinas Naturales de El Caletón y Casco de Garachico',
      'Casco y Paseo de Los Cristianos (Arona)'
    ];

    for (const lugar of lugares) {
      const rng = crearRng(hashTexto(`lugar:${lugar.nombre}`));
      const esIconico = ICONICOS.includes(lugar.nombre);
      const esMuyConocido = lugar.etiquetaVisual === 'rojo';

      const objetivo = esIconico
        ? enteroEntre(rng, 13, 15)
        : esMuyConocido
          ? enteroEntre(rng, 11, 14)
          : enteroEntre(rng, 5, 8);

      const tema = detectarTemaLugar(lugar.nombre, Array.isArray(lugar.categorias) ? lugar.categorias : []);
      const perfilCalidad = 0.25 + rng() * 0.7; // genera medias variadas

      // Garantizamos presencia habitual de los 6 usuarios demo (1 o 2 por lugar)
      const demosBarajados = barajar(demoIds, rng);
      const comunidadBarajada = barajar(comunidadIds, rng);
      const numDemos = esMuyConocido ? enteroEntre(rng, 2, 3) : enteroEntre(rng, 1, 2);
      const autores = [
        ...demosBarajados.slice(0, numDemos),
        ...comunidadBarajada.slice(0, objetivo - numDemos)
      ];

      const usadosComentarios = new Set<string>();

      for (const autorId of autores) {
        const clave = `${String(autorId)}:${String(lugar._id)}:Lugar`;
        if (clavesExistentes.has(clave)) continue;

        const puntuacion = elegirPuntuacionLugar(rng, perfilCalidad);
        const poolTema = COMENTARIOS_LUGAR[tema][puntuacion];
        const poolGeneral = COMENTARIOS_LUGAR.general[puntuacion];
        const combinado = [...poolTema, ...poolGeneral];

        const disponibles = combinado.filter((c) => !usadosComentarios.has(c));
        const comentario = elegir(disponibles.length > 0 ? disponibles : combinado, rng);
        usadosComentarios.add(comentario);

        const fecha = fechaAleatoriaReciente(rng, 180);

        aInsertar.push({
          usuario: autorId,
          referenciaId: lugar._id,
          tipoReferencia: 'Lugar',
          puntuacion,
          comentario,
          esSeed: true,
          createdAt: fecha,
          updatedAt: fecha
        });
        clavesExistentes.add(clave);
      }
    }

    // 2. Reseñas de EVENTOS (5-9 por evento, tono ediciones pasadas)
    for (const evento of eventos) {
      const rng = crearRng(hashTexto(`evento:${evento.titulo}`));
      const objetivo = enteroEntre(rng, 5, 9);

      const demosBarajados = barajar(demoIds, rng);
      const comunidadBarajada = barajar(comunidadIds, rng);
      const numDemos = enteroEntre(rng, 1, 2);
      const autores = [
        ...demosBarajados.slice(0, numDemos),
        ...comunidadBarajada.slice(0, objetivo - numDemos)
      ];

      const tipoKey = (evento.tipo ?? '').toLowerCase().trim();
      const extrasTipo = COMENTARIOS_EVENTO_POR_TIPO[tipoKey] ?? [];
      const usadosComentarios = new Set<string>();

      for (const autorId of autores) {
        const clave = `${String(autorId)}:${String(evento._id)}:Evento`;
        if (clavesExistentes.has(clave)) continue;

        const puntuacion = elegirPuntuacionEvento(rng);
        const base = COMENTARIOS_EVENTO[puntuacion];
        const combinado = puntuacion >= 4 ? [...extrasTipo, ...base] : base;

        const disponibles = combinado.filter((c) => !usadosComentarios.has(c));
        const comentario = elegir(disponibles.length > 0 ? disponibles : combinado, rng);
        usadosComentarios.add(comentario);

        const fecha = fechaAleatoriaReciente(rng, 120);

        aInsertar.push({
          usuario: autorId,
          referenciaId: evento._id,
          tipoReferencia: 'Evento',
          puntuacion,
          comentario,
          esSeed: true,
          createdAt: fecha,
          updatedAt: fecha
        });
        clavesExistentes.add(clave);
      }
    }

    if (aInsertar.length > 0) {
      await Resena.insertMany(aInsertar);
    }

    const totalLugares = aInsertar.filter((r) => r.tipoReferencia === 'Lugar').length;
    const totalEventos = aInsertar.filter((r) => r.tipoReferencia === 'Evento').length;

    console.log(
      `Reseñas insertadas: ${aInsertar.length} en total (${totalLugares} en ${lugares.length} lugares, ${totalEventos} en ${eventos.length} eventos) con ${todosUsuarios.length} usuarios.`
    );
    console.log('Puedes iniciar sesión con pacogonzalez@gmail.com / Tenerife2026! (y las otras 5 cuentas demo).');
    process.exit(0);
  } catch (error) {
    console.error('Error ejecutando el seed de reseñas:', error);
    process.exit(1);
  }
};

ejecutarSeedResenas();