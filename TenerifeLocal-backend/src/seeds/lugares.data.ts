import { type ZonaTenerife, type Presupuesto, type AccesibilidadLugar } from '../constants/taxonomia';
import { LUGARES_AMPLIACION } from './lugares.ampliacion.data';

export interface SeedLugar {
  nombre: string;
  descripcion: string;
  etiquetaVisual: 'rojo' | 'turquesa';
  categorias: string[];
  direccion: string;
  sitioWeb?: string;
  imagenes: string[];
  datosLogisticos: {
    horarioApertura: string;
    horarioCierre: string;
    tiempoEstimadoVisita: number;
  };
  zona: ZonaTenerife;
  /** Coordenadas aproximadas (±200 m) para medir distancias reales en las rutas */
  coordenadas: { lat: number; lng: number };
  presupuesto: Presupuesto;
  accesibilidad: AccesibilidadLugar;
}

const LUGARES_BASE: Omit<SeedLugar, 'presupuesto' | 'accesibilidad' | 'coordenadas'>[] = [
  // ==========================================
  // ANAGA Y ÁREA METROPOLITANA
  // ==========================================
  {
    nombre: 'Parque Rural de Anaga',
    descripcion: 'Reserva de la Biosfera con bosques de laurisilva milenarios, barrancos profundos y senderos entre niebla y océano.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Monumentos y Naturaleza', 'Deportes', 'Relax'],
    direccion: 'Cruz del Carmen, Carretera TF-12, San Cristóbal de La Laguna',
    imagenes: [
      '/img/lugares/parque-rural-anaga-1.jpg',
      '/img/lugares/parque-rural-anaga-2.jpg',
      '/img/lugares/parque-rural-anaga-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '18:30', tiempoEstimadoVisita: 210 },
    zona: 'Anaga'
  },
  {
    nombre: 'Caserío de Taganana',
    descripcion: 'Uno de los asentamientos más antiguos del macizo de Anaga, rodeado de viñedos en pendiente y vistas salvajes al Atlántico.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Monumentos y Naturaleza', 'Gastronomía', 'Relax'],
    direccion: 'Taganana, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/caserio-taganana-1.jpg',
      '/img/lugares/caserio-taganana-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '20:00', tiempoEstimadoVisita: 120 },
    zona: 'Anaga'
  },
  {
    nombre: 'Bar-Restaurante Casa África (Taganana)',
    descripcion: 'Clásico bar local frente a la playa de Roque de las Bodegas, famoso por su pescado fresco del día, pulpo guisado y papas con mojo.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Playa', 'Relax'],
    direccion: 'Ctra. Roque de las Bodegas, Taganana, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/bar-casa-africa-1.jpg',
      '/img/lugares/bar-casa-africa-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '12:00', horarioCierre: '20:00', tiempoEstimadoVisita: 90 },
    zona: 'Anaga'
  },
  {
    nombre: 'Plaza del Cristo y Casco Histórico de La Laguna',
    descripcion: 'Ciudad Patrimonio de la Humanidad con calles peatonales coloniales, patios canarios y el ambiente universitario y tradicional de Aguere.',
    etiquetaVisual: 'rojo',
    categorias: ['Cultura', 'Monumentos y Naturaleza', 'Gastronomía'],
    direccion: 'Plaza del Cristo, San Cristóbal de La Laguna',
    imagenes: [
      '/img/lugares/plaza-cristo-casco-laguna-1.jpg',
      '/img/lugares/plaza-cristo-casco-laguna-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '22:00', tiempoEstimadoVisita: 150 },
    zona: 'Anaga'
  },
  {
    nombre: 'Teatro Leal (La Laguna)',
    descripcion: 'Teatro histórico modernista inaugurado en 1915, epicentro de la música en directo, danza, humor y artes escénicas en La Laguna.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Ocio Temático'],
    direccion: 'Calle Obispo Rey Redondo, 50, San Cristóbal de La Laguna',
    sitioWeb: 'https://www.teatroleal.es',
    imagenes: [
      '/img/lugares/teatro-leal-laguna-1.jpg',
      '/img/lugares/teatro-leal-laguna-2.jpg',
      '/img/lugares/teatro-leal-laguna-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '11:00', horarioCierre: '22:30', tiempoEstimadoVisita: 120 },
    zona: 'Anaga'
  },
  {
    nombre: 'Ex-Convento de Santo Domingo (La Laguna)',
    descripcion: 'Antiguo convento del siglo XVI reconvertido en espacio cultural de exposiciones, música de cámara y patrimonio histórico.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Monumentos y Naturaleza'],
    direccion: 'Calle Santo Domingo, 7, San Cristóbal de La Laguna',
    imagenes: [
      '/img/lugares/ex-convento-santo-domingo-1.jpg',
      '/img/lugares/ex-convento-santo-domingo-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '20:00', tiempoEstimadoVisita: 75 },
    zona: 'Anaga'
  },
  {
    nombre: 'La Bowie (La Laguna)',
    descripcion: 'Bar cultural y sala de ambiente alternativo en pleno centro lagunero, habitual de monólogos de comedia, conciertos acústicos y copas.',
    etiquetaVisual: 'turquesa',
    categorias: ['Ocio Temático', 'Cultura', 'Gastronomía'],
    direccion: 'Calle Antonio González, 21, San Cristóbal de La Laguna',
    imagenes: [
      '/img/lugares/la-bowie-laguna-1.jpg',
      '/img/lugares/la-bowie-laguna-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '18:00', horarioCierre: '02:00', tiempoEstimadoVisita: 120 },
    zona: 'Anaga'
  },
  {
    nombre: 'Tasca El Obispado (La Laguna)',
    descripcion: 'Tasca con encanto en una casona histórica lagunera, especializada en tapas canarias elaboradas y vinos de las denominaciones de la isla.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Cultura', 'Relax'],
    direccion: 'Calle San Agustín, 20, San Cristóbal de La Laguna',
    imagenes: [
      '/img/lugares/restaurante-el-obispado-laguna-1.jpg',
      '/img/lugares/restaurante-el-obispado-laguna-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '13:00', horarioCierre: '23:00', tiempoEstimadoVisita: 90 },
    zona: 'Anaga'
  },
  {
    nombre: 'Auditorio de Tenerife Adán Martín',
    descripcion: 'Icono arquitectónico frente al Atlántico que acoge la temporada de ópera, musicales, sinfónica y grandes festivales internacionales.',
    etiquetaVisual: 'rojo',
    categorias: ['Cultura', 'Monumentos y Naturaleza'],
    direccion: 'Avenida de la Constitución, 1, Santa Cruz de Tenerife',
    sitioWeb: 'https://www.auditoriodetenerife.com',
    imagenes: [
      '/img/lugares/auditorio-tenerife-1.jpg',
      '/img/lugares/auditorio-tenerife-2.jpg',
      '/img/lugares/auditorio-tenerife-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '22:00', tiempoEstimadoVisita: 120 },
    zona: 'Anaga'
  },
  {
    nombre: 'Plaza de España y Alameda (Santa Cruz)',
    descripcion: 'Gran espacio abierto junto al mar y al puerto capitalino, punto de encuentro para conciertos al aire libre, ferias y fiestas populares.',
    etiquetaVisual: 'rojo',
    categorias: ['Cultura', 'Ocio Temático', 'Gastronomía'],
    direccion: 'Plaza de España, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/plaza-espana-1.jpg',
      '/img/lugares/plaza-espana-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '23:30', tiempoEstimadoVisita: 90 },
    zona: 'Anaga'
  },
  {
    nombre: 'Parque García Sanabria (Santa Cruz)',
    descripcion: 'Pulmón verde y museo de esculturas al aire libre en el centro de Santa Cruz, rodeado de palmeras, fuentes y caminos sombreados.',
    etiquetaVisual: 'turquesa',
    categorias: ['Relax', 'Monumentos y Naturaleza', 'Cultura'],
    direccion: 'Calle Méndez Núñez, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/parque-garcia-sanabria-1.jpg',
      '/img/lugares/parque-garcia-sanabria-2.jpg',
      '/img/lugares/parque-garcia-sanabria-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '07:00', horarioCierre: '22:00', tiempoEstimadoVisita: 75 },
    zona: 'Anaga'
  },
  {
    nombre: 'Mercado de Nuestra Señora de África (La Recova)',
    descripcion: 'Mercado tradicional de arquitectura neocolonial donde comprar fruta tropical, quesos artesanos y tapear en sus puestos y patios interiores.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Cultura'],
    direccion: 'Avenida de San Sebastián, 51, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/mercado-nuestra-senora-africa-1.jpg',
      '/img/lugares/mercado-nuestra-senora-africa-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '06:00', horarioCierre: '14:30', tiempoEstimadoVisita: 90 },
    zona: 'Anaga'
  },
  {
    nombre: 'Estadio Heliodoro Rodríguez López',
    descripcion: 'Histórico estadio del Club Deportivo Tenerife, referente del ambiente futbolístico y deportivo en el corazón de Santa Cruz.',
    etiquetaVisual: 'rojo',
    categorias: ['Deportes', 'Ocio Temático'],
    direccion: 'Callejón del Combate, 1, Santa Cruz de Tenerife',
    imagenes: [
      '/img/lugares/estadio-heliodoro-1.jpg',
      '/img/lugares/estadio-heliodoro-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '22:30', tiempoEstimadoVisita: 120 },
    zona: 'Anaga'
  },

  // ==========================================
  // NORTE (ACENTEJO, VALLE DE LA OROTAVA Y LA GUANCHA)
  // ==========================================
  {
    nombre: 'Mercado del Agricultor de Tacoronte',
    descripcion: 'Uno de los mercados agrícolas más auténticos del norte, con producto kilómetro cero, mieles, panes de leña, quesos y vinos de Tacoronte-Acentejo.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Cultura', 'Relax'],
    direccion: 'Carretera General del Norte, Km 18, Tacoronte',
    imagenes: [
      '/img/lugares/mercado-agricultor-tacoronte-1.jpg',
      '/img/lugares/mercado-agricultor-tacoronte-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '14:00', tiempoEstimadoVisita: 90 },
    zona: 'Norte'
  },
  {
    nombre: 'Bodegas Monje (El Sauzal)',
    descripcion: 'Bodega familiar rodeada de viñedos volcánicos con terraza panorámica al Teide y al mar, ideal para catas, brunch y cocina de producto.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Relax', 'Montaña'],
    direccion: 'Camino Cruz de Leandro, 36, El Sauzal',
    sitioWeb: 'https://bodegasmonje.com',
    imagenes: [
      '/img/lugares/bodegas-monje-sauzal-1.jpg',
      '/img/lugares/bodegas-monje-sauzal-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '18:00', tiempoEstimadoVisita: 120 },
    zona: 'Norte'
  },
  {
    nombre: 'Guachinche La Huerta de Ana y Eva (La Matanza)',
    descripcion: 'Guachinche tradicional entre parras y huertas donde probar vino del país, garbanzas, queso asado y carne fiesta a precios populares.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Cultura'],
    direccion: 'Calle Obispo Pérez Cáceres, 25, La Matanza de Acentejo',
    imagenes: [
      '/img/lugares/guachinche-la-huerta-matanza-1.jpg',
      '/img/lugares/guachinche-la-huerta-matanza-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '13:00', horarioCierre: '22:30', tiempoEstimadoVisita: 100 },
    zona: 'Norte'
  },
  {
    nombre: 'Guachinche El Primero (Santa Úrsula)',
    descripcion: 'Guachinche de referencia en el norte de Tenerife, famoso por su ambiente local, escaldón de gofio, ropa vieja y vino tinto de cosecha propia.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Montaña'],
    direccion: 'Calle Malpaís, 10, Santa Úrsula',
    imagenes: [
      '/img/lugares/guachinche-el-primero-1.jpg',
      '/img/lugares/guachinche-el-primero-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '13:00', horarioCierre: '22:00', tiempoEstimadoVisita: 95 },
    zona: 'Norte'
  },
  {
    nombre: 'Mirador de La Quinta y Medianías de Santa Úrsula',
    descripcion: 'Balcón natural sobre la costa norte y puerta de entrada a los senderos rurales y barrancos de las medianías de Santa Úrsula.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'Urbanización La Quinta, Santa Úrsula',
    imagenes: [
      '/img/lugares/mirador-la-quinta-santa-ursula-1.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '20:00', tiempoEstimadoVisita: 90 },
    zona: 'Norte'
  },
  {
    nombre: 'Casco Histórico y Jardines de La Orotava',
    descripcion: 'Villa histórica de balcones de tea, casas señoriales, molinos de gofio y los jardines escalonados de la Hijuela del Botánico y Victoria.',
    etiquetaVisual: 'rojo',
    categorias: ['Cultura', 'Monumentos y Naturaleza', 'Gastronomía'],
    direccion: 'Plaza del Ayuntamiento, La Orotava',
    imagenes: [
      '/img/lugares/casco-jardines-la-orotava-1.jpg',
      '/img/lugares/casco-jardines-la-orotava-2.jpg',
      '/img/lugares/casco-jardines-la-orotava-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '20:30', tiempoEstimadoVisita: 150 },
    zona: 'Norte'
  },
  {
    nombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    descripcion: 'Antiguo barrio marinero lleno de arte urbano, tascas tradicionales, comercios independientes y paseos junto al muelle pesquero.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Gastronomía', 'Playa', 'Ocio Temático'],
    direccion: 'Calle Mequinez, Puerto de la Cruz',
    imagenes: [
      '/img/lugares/barrio-la-ranilla-puerto-de-la-cruz-1.jpg',
      '/img/lugares/barrio-la-ranilla-puerto-de-la-cruz-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '23:00', tiempoEstimadoVisita: 150 },
    zona: 'Norte'
  },
  {
    nombre: 'Charco del Viento y Costa de La Guancha',
    descripcion: 'Cala natural formada por antiguas coladas volcánicas con aguas cristalinas y senderos entre pinares en las medianías de El Pinalete.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Deportes', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'Barrio de Santa Catalina, La Guancha',
    imagenes: [
      '/img/lugares/charco-del-viento-costa-guancha-1.jpg',
      '/img/lugares/charco-del-viento-costa-guancha-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '19:30', tiempoEstimadoVisita: 120 },
    zona: 'Norte'
  },

  // ==========================================
  // ISLA BAJA Y OESTE
  // ==========================================
  {
    nombre: 'Piscinas Naturales de El Caletón y Casco de Garachico',
    descripcion: 'Piscinas de lava junto al castillo de San Miguel en una villa reconstruida tras la erupción de 1706, con plazas empedradas y heladerías artesanas.',
    etiquetaVisual: 'rojo',
    categorias: ['Playa', 'Cultura', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'Avenida Tomé Cano, Garachico',
    imagenes: [
      '/img/lugares/piscinas-el-caleton-garachico-1.jpg',
      '/img/lugares/piscinas-el-caleton-garachico-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '20:00', tiempoEstimadoVisita: 150 },
    zona: 'Oeste'
  },
  {
    nombre: 'Charco de La Araña y Casco de Los Silos',
    descripcion: 'Rincón tranquilo de la Isla Baja que combina baños en piscina natural volcánica con rutas hacia el Monte del Agua y un casco tradicional sereno.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Deportes', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'Calle La Caleta, Los Silos',
    imagenes: [
      '/img/lugares/charco-la-arana-silos-1.jpg',
      '/img/lugares/charco-la-arana-silos-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '19:30', tiempoEstimadoVisita: 120 },
    zona: 'Oeste'
  },
  {
    nombre: 'Restaurante El Burgado y Costa de Buenavista del Norte',
    descripcion: 'Restaurante marinero junto a los acantilados de Buenavista, perfecto tras recorrer el mercadillo local y los senderos costeros del noroeste.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Playa', 'Relax'],
    direccion: 'Carretera de la Costa, Buenavista del Norte',
    imagenes: [
      '/img/lugares/restaurante-el-burgador-buenavista-1.jpg',
      '/img/lugares/restaurante-el-burgador-buenavista-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '12:30', horarioCierre: '20:30', tiempoEstimadoVisita: 100 },
    zona: 'Oeste'
  },
  {
    nombre: 'Punta de Teno',
    descripcion: 'Extremo noroccidental de Tenerife con un faro rojiblanco icónico, aguas turquesas tranquilas y vistas imponentes a los acantilados de Los Gigantes.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'Carretera TF-445, Buenavista del Norte',
    imagenes: [
      '/img/lugares/punta-teno-1.jpg',
      '/img/lugares/punta-teno-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '19:00', tiempoEstimadoVisita: 120 },
    zona: 'Oeste'
  },
  {
    nombre: 'Valle de Santiago del Teide y Sendero de los Almendros',
    descripcion: 'Paisaje volcánico salpicado de almendros que florecen en invierno entre Arguayo, El Molledo y el volcán Chinyero.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Monumentos y Naturaleza'],
    direccion: 'Plaza de Santiago del Teide, Santiago del Teide',
    imagenes: [
      '/img/lugares/sendero-almendros-santiago-del-teide-1.jpg',
      '/img/lugares/sendero-almendros-santiago-del-teide-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '18:30', tiempoEstimadoVisita: 180 },
    zona: 'Oeste'
  },
  {
    nombre: 'Casco Histórico de Guía de Isora y Barranco de Erques',
    descripcion: 'Pueblo de medianías con arquitectura tradicional canaria y acceso a impresionantes rutas de montaña hacia los pinares y barrancos del oeste.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Cultura'],
    direccion: 'Plaza de Nuestra Señora de la Luz, Guía de Isora',
    imagenes: [
      '/img/lugares/barranco-erques-centro-guia-isora-1.jpg',
      '/img/lugares/barranco-erques-centro-guia-isora-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '19:30', tiempoEstimadoVisita: 120 },
    zona: 'Oeste'
  },

  // ==========================================
  // CUMBRES Y CENTRO
  // ==========================================
  {
    nombre: 'P.N. del Teide',
    descripcion: 'El pico más alto de España y Patrimonio de la Humanidad, con paisajes lunares de lavas, Roques de García y uno de los mejores cielos del mundo.',
    etiquetaVisual: 'rojo',
    categorias: ['Montaña', 'Monumentos y Naturaleza', 'Deportes'],
    direccion: 'Carretera TF-21, Las Cañadas del Teide',
    imagenes: [
      '/img/lugares/p-n-teide-1.jpg',
      '/img/lugares/p-n-teide-2.jpg',
      '/img/lugares/p-n-teide-3.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '19:00', tiempoEstimadoVisita: 240 },
    zona: 'Teide'
  },
  {
    nombre: 'Vilaflor de Chasna y Paisaje Lunar',
    descripcion: 'El municipio más alto de Tenerife, rodeado de pinos canarios centenarios, bodegas de altura y la singular formación volcánica del Paisaje Lunar.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Gastronomía', 'Relax'],
    direccion: 'Plaza de San Pedro, Vilaflor de Chasna',
    imagenes: [
      '/img/lugares/vilaflor-paisaje-lunar-1.jpg',
      '/img/lugares/vilaflor-paisaje-lunar-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '19:00', tiempoEstimadoVisita: 180 },
    zona: 'Teide'
  },

  // ==========================================
  // ESTE Y SURESTE
  // ==========================================
  {
    nombre: 'Basílica y Paseo Marítimo de Candelaria',
    descripcion: 'Enclave histórico junto al mar con las estatuas de los nueve menceyes guanches, tradición cultural y terrazas frente a la costa este.',
    etiquetaVisual: 'rojo',
    categorias: ['Cultura', 'Monumentos y Naturaleza', 'Playa'],
    direccion: 'Plaza de la Patrona de Canarias, Candelaria',
    imagenes: [
      '/img/lugares/basilica-paseo-candelaria-1.jpg',
      '/img/lugares/basilica-paseo-candelaria-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '21:00', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'Malpaís de Güímar y El Puertito',
    descripcion: 'Reserva Natural Especial de paisaje volcánico costero junto a un tranquilo núcleo marinero perfecto para caminar junto al mar y comer pescado.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Deportes', 'Monumentos y Naturaleza', 'Relax'],
    direccion: 'El Puertito de Güímar, Güímar',
    imagenes: [
      '/img/lugares/malpais-puertito-guimar-1.jpg',
      '/img/lugares/malpais-puertito-guimar-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '19:30', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'Sendero de Los Roques de Fasnia',
    descripcion: 'Ruta poco transitada del sureste que une el casco rural de Fasnia con calas volcánicas y formaciones basálticas frente al Atlántico.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Relax', 'Monumentos y Naturaleza'],
    direccion: 'Calle Los Roques, Fasnia',
    imagenes: [
      '/img/lugares/sendero-roques-fasnia-1.jpg',
      '/img/lugares/sendero-roques-fasnia-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '18:30', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'Pueblo Pesquero de Tajao y Costa de Arico',
    descripcion: 'Pequeño enclave marinero célebre por sus restaurantes de pescado fresco al peso y cercano a los senderos costeros y escalada de Arico y Abades.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Playa', 'Deportes'],
    direccion: 'Calle Callao Hondo, San Miguel de Tajao, Arico',
    imagenes: [
      '/img/lugares/tajao-costa-arico-1.jpg',
      '/img/lugares/tajao-costa-arico-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '11:00', horarioCierre: '21:30', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'Tasca Tierras del Sur (Granadilla de Abona)',
    descripcion: 'Tasca familiar muy querida por locales, centrada en quesos canarios, vinos de Abona y platos caseros elaborados con producto de la comarca.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Cultura'],
    direccion: 'Calle Arquitecto Marrero Regalado, 14, Granadilla de Abona',
    imagenes: [
      '/img/lugares/tasca-tierras-del-sur-granadilla-1.jpg',
      '/img/lugares/tasca-tierras-del-sur-granadilla-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '13:00', horarioCierre: '22:30', tiempoEstimadoVisita: 95 },
    zona: 'Sur'
  },
  {
    nombre: 'Playa de La Tejita y Montaña Roja (El Médano)',
    descripcion: 'Extenso arenal virgen protegido bajo el cono volcánico de Montaña Roja, paraíso del windsurf, kitesurf y paseos al atardecer.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Deportes', 'Relax', 'Monumentos y Naturaleza'],
    direccion: 'Carretera TF-643, El Médano, Granadilla de Abona',
    imagenes: [
      '/img/lugares/playa-tejita-montana-medano-1.jpg',
      '/img/lugares/playa-tejita-montana-medano-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '20:00', tiempoEstimadoVisita: 150 },
    zona: 'Sur'
  },

  // ==========================================
  // SUR (ARONA Y ADEJE)
  // ==========================================
  {
    nombre: 'Casco Histórico de Arona',
    descripcion: 'Pueblo de medianías del sur alejado del bullicio costero, declarado Bien de Interés Cultural con plazas tranquilas y tradiciones vivas.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Monumentos y Naturaleza', 'Gastronomía'],
    direccion: 'Plaza del Santísimo Cristo de la Salud, Arona',
    imagenes: [
      '/img/lugares/casco-historico-arona-1.jpg',
      '/img/lugares/casco-historico-arona-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '20:30', tiempoEstimadoVisita: 100 },
    zona: 'Sur'
  },
  {
    nombre: 'Casco y Paseo de Los Cristianos (Arona)',
    descripcion: 'Núcleo pesquero y paseo marítimo de aguas tranquilas, con ambiente local en la Plaza La Pescadora, deportes de playa y vida cultural.',
    etiquetaVisual: 'rojo',
    categorias: ['Playa', 'Gastronomía', 'Ocio Temático', 'Deportes'],
    direccion: 'Paseo Marítimo y Plaza La Pescadora, Los Cristianos, Arona',
    imagenes: [
      '/img/lugares/casco-paseo-los-cristianos-1.jpg',
      '/img/lugares/casco-paseo-los-cristianos-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '23:00', tiempoEstimadoVisita: 150 },
    zona: 'Sur'
  },
  {
    nombre: 'Restaurante El Cine (Los Cristianos)',
    descripcion: 'Bar-restaurante sin pretensiones en un callejón de Los Cristianos, famoso entre locales por su pulpo a la gallega, sardinas y pescado fresco.',
    etiquetaVisual: 'turquesa',
    categorias: ['Gastronomía', 'Playa'],
    direccion: 'Calle Juan Bariajo, 8, Los Cristianos, Arona',
    imagenes: [
      '/img/lugares/restaurante-el-cine-los-cristianos-1.jpg',
      '/img/lugares/restaurante-el-cine-los-cristianos-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '12:00', horarioCierre: '22:30', tiempoEstimadoVisita: 80 },
    zona: 'Sur'
  },
  {
    nombre: 'Puerto Pesquero de Las Galletas (Arona)',
    descripcion: 'Pueblo costero auténtico con lonja de pescado fresco cada mañana, paseo junto al muelle y programación cultural en su centro cívico.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Gastronomía', 'Cultura', 'Relax'],
    direccion: 'Paseo Marítimo Dionisio González, Las Galletas, Arona',
    imagenes: [
      '/img/lugares/puerto-las-galletas-1.jpg',
      '/img/lugares/puerto-las-galletas-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '21:30', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'Playa de Las Américas (La Izquierda)',
    descripcion: 'Spot icónico de surf de fama internacional con olas volcánicas todo el año, paseo costero y competiciones europeas de surf.',
    etiquetaVisual: 'rojo',
    categorias: ['Playa', 'Deportes', 'Ocio Temático'],
    direccion: 'Avenida Las Américas, Playa de Las Américas, Arona',
    imagenes: [
      '/img/lugares/playa-las-americas-1.jpg',
      '/img/lugares/playa-las-americas-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:00', horarioCierre: '22:00', tiempoEstimadoVisita: 150 },
    zona: 'Sur'
  },
  {
    nombre: 'Casco Histórico de Adeje y Barranco del Infierno',
    descripcion: 'Casco antiguo con la Calle Grande, iglesia de Santa Úrsula y acceso a la reserva natural del Barranco del Infierno y el Bosque de Las Nieves.',
    etiquetaVisual: 'turquesa',
    categorias: ['Montaña', 'Deportes', 'Cultura', 'Monumentos y Naturaleza'],
    direccion: 'Plaza de España, Adeje',
    imagenes: [
      '/img/lugares/casco-barranco-del-infierno-adeje-1.jpg',
      '/img/lugares/casco-barranco-del-infierno-adeje-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '08:30', horarioCierre: '19:30', tiempoEstimadoVisita: 180 },
    zona: 'Sur'
  },
  {
    nombre: 'Auditorio de Adeje',
    descripcion: 'Espacio escénico moderno en el sur de la isla con una activa agenda de conciertos de música canaria, jazz, góspel y teatro familiar.',
    etiquetaVisual: 'turquesa',
    categorias: ['Cultura', 'Ocio Temático'],
    direccion: 'Calle Universidad de La Laguna, 16, Adeje',
    imagenes: [
      '/img/lugares/auditorio-adeje-1.jpg',
      '/img/lugares/auditorio-adeje-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '10:00', horarioCierre: '22:00', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  },
  {
    nombre: 'La Caleta de Adeje',
    descripcion: 'Antigua cala marinera de aguas limpias junto a la ermita de San Sebastián, apreciada por sus atardeceres, sendero costero y gastronomía marina.',
    etiquetaVisual: 'turquesa',
    categorias: ['Playa', 'Gastronomía', 'Cultura', 'Relax'],
    direccion: 'Plaza de San Sebastián, La Caleta, Adeje',
    imagenes: [
      '/img/lugares/la-caleta-adeje-1.jpg',
      '/img/lugares/la-caleta-adeje-2.jpg'
    ],
    datosLogisticos: { horarioApertura: '09:00', horarioCierre: '22:30', tiempoEstimadoVisita: 120 },
    zona: 'Sur'
  }
];

const METADATOS_LUGARES: Record<
  string,
  { presupuesto: Presupuesto; accesibilidad: AccesibilidadLugar }
> = {
  // Anaga y Área Metropolitana
  'Parque Rural de Anaga': { presupuesto: 'bajo', accesibilidad: 'baja' },
  'Caserío de Taganana': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Bar-Restaurante Casa África (Taganana)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Plaza del Cristo y Casco Histórico de La Laguna': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Teatro Leal (La Laguna)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Ex-Convento de Santo Domingo (La Laguna)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'La Bowie (La Laguna)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Tasca El Obispado (La Laguna)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Auditorio de Tenerife Adán Martín': { presupuesto: 'alto', accesibilidad: 'alta' },
  'Plaza de España y Alameda (Santa Cruz)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Parque García Sanabria (Santa Cruz)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Mercado de Nuestra Señora de África (La Recova)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Estadio Heliodoro Rodríguez López': { presupuesto: 'medio', accesibilidad: 'alta' },

  // Norte
  'Mercado del Agricultor de Tacoronte': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Bodegas Monje (El Sauzal)': { presupuesto: 'alto', accesibilidad: 'alta' },
  'Guachinche La Huerta de Ana y Eva (La Matanza)': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Guachinche El Primero (Santa Úrsula)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Mirador de La Quinta y Medianías de Santa Úrsula': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Casco Histórico y Jardines de La Orotava': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Barrio de La Ranilla y Costa de Puerto de la Cruz': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Charco del Viento y Costa de La Guancha': { presupuesto: 'bajo', accesibilidad: 'baja' },

  // Oeste
  'Piscinas Naturales de El Caletón y Casco de Garachico': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Charco de La Araña y Casco de Los Silos': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Restaurante El Burgado y Costa de Buenavista del Norte': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Punta de Teno': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Valle de Santiago del Teide y Sendero de los Almendros': { presupuesto: 'bajo', accesibilidad: 'baja' },
  'Casco Histórico de Guía de Isora y Barranco de Erques': { presupuesto: 'bajo', accesibilidad: 'baja' },

  // Teide
  'P.N. del Teide': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Vilaflor de Chasna y Paisaje Lunar': { presupuesto: 'bajo', accesibilidad: 'baja' },

  // Sur
  'Basílica y Paseo Marítimo de Candelaria': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Malpaís de Güímar y El Puertito': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Sendero de Los Roques de Fasnia': { presupuesto: 'bajo', accesibilidad: 'baja' },
  'Pueblo Pesquero de Tajao y Costa de Arico': { presupuesto: 'medio', accesibilidad: 'media' },
  'Tasca Tierras del Sur (Granadilla de Abona)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Playa de La Tejita y Montaña Roja (El Médano)': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Casco Histórico de Arona': { presupuesto: 'bajo', accesibilidad: 'media' },
  'Casco y Paseo de Los Cristianos (Arona)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Restaurante El Cine (Los Cristianos)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Puerto Pesquero de Las Galletas (Arona)': { presupuesto: 'bajo', accesibilidad: 'alta' },
  'Playa de Las Américas (La Izquierda)': { presupuesto: 'medio', accesibilidad: 'alta' },
  'Casco Histórico de Adeje y Barranco del Infierno': { presupuesto: 'medio', accesibilidad: 'baja' },
  'Auditorio de Adeje': { presupuesto: 'medio', accesibilidad: 'alta' },
  'La Caleta de Adeje': { presupuesto: 'alto', accesibilidad: 'alta' }
};

const COORDENADAS_LUGARES: Record<string, { lat: number; lng: number }> = {
  'Parque Rural de Anaga': { lat: 28.531, lng: -16.28 },
  'Caserío de Taganana': { lat: 28.568, lng: -16.218 },
  'Bar-Restaurante Casa África (Taganana)': { lat: 28.5694, lng: -16.2043 },
  'Plaza del Cristo y Casco Histórico de La Laguna': { lat: 28.4925, lng: -16.313 },
  'Teatro Leal (La Laguna)': { lat: 28.4875, lng: -16.3135 },
  'Ex-Convento de Santo Domingo (La Laguna)': { lat: 28.4864, lng: -16.3106 },
  'La Bowie (La Laguna)': { lat: 28.4876, lng: -16.3173 },
  'Tasca El Obispado (La Laguna)': { lat: 28.4892, lng: -16.3156 },
  'Auditorio de Tenerife Adán Martín': { lat: 28.456, lng: -16.251 },
  'Plaza de España y Alameda (Santa Cruz)': { lat: 28.468, lng: -16.248 },
  'Parque García Sanabria (Santa Cruz)': { lat: 28.472, lng: -16.252 },
  'Mercado de Nuestra Señora de África (La Recova)': { lat: 28.4631, lng: -16.256 },
  'Estadio Heliodoro Rodríguez López': { lat: 28.4631, lng: -16.2606 },
  'Mercado del Agricultor de Tacoronte': { lat: 28.4806, lng: -16.4163 },
  'Bodegas Monje (El Sauzal)': { lat: 28.4774, lng: -16.4256 },
  'Guachinche La Huerta de Ana y Eva (La Matanza)': { lat: 28.4452, lng: -16.4533 },
  'Guachinche El Primero (Santa Úrsula)': { lat: 28.4255, lng: -16.4912 },
  'Mirador de La Quinta y Medianías de Santa Úrsula': { lat: 28.4268, lng: -16.4959 },
  'Casco Histórico y Jardines de La Orotava': { lat: 28.3906, lng: -16.5236 },
  'Barrio de La Ranilla y Costa de Puerto de la Cruz': { lat: 28.4163, lng: -16.5529 },
  'Charco del Viento y Costa de La Guancha': { lat: 28.3992, lng: -16.6733 },
  'Piscinas Naturales de El Caletón y Casco de Garachico': { lat: 28.3735, lng: -16.7646 },
  'Charco de La Araña y Casco de Los Silos': { lat: 28.3746, lng: -16.8178 },
  'Restaurante El Burgado y Costa de Buenavista del Norte': { lat: 28.3755, lng: -16.8632 },
  'Punta de Teno': { lat: 28.3424, lng: -16.9203 },
  'Valle de Santiago del Teide y Sendero de los Almendros': { lat: 28.2967, lng: -16.815 },
  'Casco Histórico de Guía de Isora y Barranco de Erques': { lat: 28.211, lng: -16.779 },
  'P.N. del Teide': { lat: 28.2724, lng: -16.6425 },
  'Vilaflor de Chasna y Paisaje Lunar': { lat: 28.157, lng: -16.636 },
  'Basílica y Paseo Marítimo de Candelaria': { lat: 28.3524, lng: -16.3711 },
  'Malpaís de Güímar y El Puertito': { lat: 28.2992, lng: -16.373 },
  'Sendero de Los Roques de Fasnia': { lat: 28.2345, lng: -16.4152 },
  'Pueblo Pesquero de Tajao y Costa de Arico': { lat: 28.1178, lng: -16.4832 },
  'Tasca Tierras del Sur (Granadilla de Abona)': { lat: 28.1225, lng: -16.5767 },
  'Playa de La Tejita y Montaña Roja (El Médano)': { lat: 28.0337, lng: -16.55 },
  'Casco Histórico de Arona': { lat: 28.099, lng: -16.68 },
  'Casco y Paseo de Los Cristianos (Arona)': { lat: 28.051, lng: -16.717 },
  'Restaurante El Cine (Los Cristianos)': { lat: 28.0509, lng: -16.7197 },
  'Puerto Pesquero de Las Galletas (Arona)': { lat: 28.0085, lng: -16.6539 },
  'Playa de Las Américas (La Izquierda)': { lat: 28.059, lng: -16.73 },
  'Casco Histórico de Adeje y Barranco del Infierno': { lat: 28.1225, lng: -16.7258 },
  'Auditorio de Adeje': { lat: 28.1204, lng: -16.729 },
  'La Caleta de Adeje': { lat: 28.0998, lng: -16.7518 },
};

const LUGARES_ORIGINALES: SeedLugar[] = LUGARES_BASE.map((lugar) => {
  const meta = METADATOS_LUGARES[lugar.nombre] ?? { presupuesto: 'bajo', accesibilidad: 'media' };
  const coordenadas = COORDENADAS_LUGARES[lugar.nombre];
  if (!coordenadas) throw new Error(`Faltan las coordenadas de "${lugar.nombre}" en lugares.data.ts`);
  return { ...lugar, ...meta, coordenadas };
});

export const LUGARES_SEED: SeedLugar[] = [...LUGARES_ORIGINALES, ...LUGARES_AMPLIACION];