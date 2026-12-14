import type { TipoEvento } from '../models/evento.model';
import { EVENTOS_AMPLIACION } from './eventos.ampliacion.data';

export interface SeedEvento {
  titulo: string;
  descripcion: string;
  tipo: TipoEvento;
  fechaInicio: string; // Formato ISO YYYY-MM-DD
  fechaFin: string;    // Formato ISO YYYY-MM-DD
  lugarNombre: string; // Debe coincidir exactamente con el nombre en lugares.data.ts
  imagenes: string[];
}

const EVENTOS_ORIGINALES: SeedEvento[] = [
  // ==========================================
  // DICIEMBRE 2026
  // ==========================================
  {
    titulo: 'Spring Surfest Las Américas Pro 2026',
    descripcion: 'Campeonato internacional de surf con pruebas Euromaster, mercado de artesanos junto al mar y música en directo en la ola de La Izquierda.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-01',
    fechaFin: '2026-12-02',
    lugarNombre: 'Playa de Las Américas (La Izquierda)',
    imagenes: ['/img/eventos/spring-surfest-americas-1.jpg']
  },
  {
    titulo: 'III Feria Insular de Voluntariado',
    descripcion: 'Encuentro abierto al público con asociaciones sociales y ambientales de toda la isla, talleres participativos y actividades al aire libre.',
    tipo: 'evento local',
    fechaInicio: '2026-12-01',
    fechaFin: '2026-12-01',
    lugarNombre: 'Parque García Sanabria (Santa Cruz)',
    imagenes: ['/img/eventos/feria-voluntariado-1.jpg']
  },
  {
    titulo: 'Premios Canarios de la Música 2026',
    descripcion: 'Gala anual que reconoce el talento musical del archipiélago con actuaciones en directo de artistas y bandas canarias.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-02',
    fechaFin: '2026-12-02',
    lugarNombre: 'Teatro Leal (La Laguna)',
    imagenes: ['/img/eventos/premios-canarios-musica-1.jpg']
  },
  {
    titulo: 'Noche de Comedia: Solo Palique',
    descripcion: 'Sesión de stand-up comedy y humor canario en formato cercano dentro de uno de los bares culturales de referencia de La Laguna.',
    tipo: 'evento local',
    fechaInicio: '2026-12-02',
    fechaFin: '2026-12-02',
    lugarNombre: 'La Bowie (La Laguna)',
    imagenes: ['/img/eventos/solo-palique-noche-1.jpg']
  },
  {
    titulo: 'Festival de Folclore de Arona',
    descripcion: 'Muestra de música y bailes tradicionales canarios al aire libre junto al mar en la Plaza La Pescadora de Los Cristianos.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-03',
    fechaFin: '2026-12-03',
    lugarNombre: 'Casco y Paseo de Los Cristianos (Arona)',
    imagenes: ['/img/eventos/folclore-arona-1.jpg']
  },
  {
    titulo: 'Concierto Acústico de José Ignacio Lapido',
    descripcion: 'Velada íntima de rock de autor en formato acústico en el Centro Cívico de Las Galletas.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-03',
    fechaFin: '2026-12-03',
    lugarNombre: 'Puerto Pesquero de Las Galletas (Arona)',
    imagenes: ['/img/eventos/concierto-acustico-ignacio-1.jpg']
  },
  {
    titulo: 'XXI Gospel Canarias Festival: Cinque Cullar',
    descripcion: 'Concierto dentro del festival internacional de góspel de Canarias con The International Peace Troupe en el escenario histórico lagunero.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-04',
    fechaFin: '2026-12-04',
    lugarNombre: 'Teatro Leal (La Laguna)',
    imagenes: ['/img/eventos/gospel-festival-canarias-1.jpg']
  },
  {
    titulo: 'Torneo Bocha Silva VIII de Futevolei',
    descripcion: 'Competición abierta de futevolei sobre la arena de la Playa de Los Cristianos con parejas locales e internacionales.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-04',
    fechaFin: '2026-12-04',
    lugarNombre: 'Casco y Paseo de Los Cristianos (Arona)',
    imagenes: ['/img/eventos/torneo-bocha-futevolei-1.jpg']
  },
  {
    titulo: 'K42 Canarias Anaga Marathon 2026',
    descripcion: 'XVI edición de una de las grandes pruebas de trail running del país, con recorridos técnicos por la Reserva de la Biosfera de Anaga.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-04',
    fechaFin: '2026-12-06',
    lugarNombre: 'Parque Rural de Anaga',
    imagenes: ['/img/eventos/k42-canarias-1.jpg']
  },
  {
    titulo: 'CD Tenerife vs CD Eldense (LaLiga Hypermotion)',
    descripcion: 'Partido oficial de liga en el estadio blanquiazul con todo el ambiente de las gradas de Santa Cruz.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-05',
    fechaFin: '2026-12-05',
    lugarNombre: 'Estadio Heliodoro Rodríguez López',
    imagenes: ['/img/eventos/tenerife-eldense-1.jpg']
  },
  {
    titulo: 'Festival Vientos del Atlántico',
    descripcion: 'Concierto de música instrumental y de cámara en el claustro histórico del Ex-Convento de Santo Domingo.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-05',
    fechaFin: '2026-12-05',
    lugarNombre: 'Ex-Convento de Santo Domingo (La Laguna)',
    imagenes: ['/img/eventos/festival-viento-atlantico-1.jpg']
  },
  {
    titulo: 'Belén de la Fundación CajaCanarias 2026',
    descripcion: 'Tradicional exposición navideña de belenismo artesanal abierta al público durante todas las fiestas en el centro capitalino.',
    tipo: 'festividad',
    fechaInicio: '2026-12-05',
    fechaFin: '2027-01-05',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/belen-fundacion-canaria-1.jpg']
  },
  {
    titulo: 'Radar Keroxen: Gaf y la Estrella de la Muerte',
    descripcion: 'Ciclo de música experimental e independiente canaria impulsado por el colectivo Keroxen en La Laguna.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-08',
    fechaFin: '2026-12-08',
    lugarNombre: 'Teatro Leal (La Laguna)',
    imagenes: ['/img/eventos/radar-keroxen-1.jpg']
  },
  {
    titulo: 'LVI Certamen de Belenes de Santa Cruz',
    descripcion: 'Ruta navideña de belenes instalados por colectivos, parroquias y centros culturales por el corazón de Santa Cruz.',
    tipo: 'festividad',
    fechaInicio: '2026-12-10',
    fechaFin: '2027-01-06',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/belenes-santa-cruz-1.jpg']
  },
  {
    titulo: 'Canto de Divinos y Belén de El Barranco',
    descripcion: 'Recorrido nocturno tradicional de villancicos canarios por el casco antiguo de Adeje e inauguración del belén cultural.',
    tipo: 'festividad',
    fechaInicio: '2026-12-11',
    fechaFin: '2026-12-11',
    lugarNombre: 'Casco Histórico de Adeje y Barranco del Infierno',
    imagenes: ['/img/eventos/canto-belen-1.jpg']
  },
  {
    titulo: 'III Cross Navideño Puerto de la Cruz',
    descripcion: 'Carrera popular festiva por el entorno costero y urbano de Puerto de la Cruz abierta a corredores populares y clubes.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-12',
    fechaFin: '2026-12-12',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/cross-navideno-puerto-de-la-cruz-1.jpg']
  },
  {
    titulo: 'Tenerife GastroNavidad Market Fest 2026',
    descripcion: 'Gran mercado gastronómico navideño junto al mar con puestos de cocina canaria, brasas, dulces locales y conciertos gratuitos cada fin de semana.',
    tipo: 'gastronomía',
    fechaInicio: '2026-12-12',
    fechaFin: '2027-01-06',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/gastro-navidad-canarias-1.jpg']
  },
  {
    titulo: 'Los Sabandeños cantan a la Navidad en Adeje',
    descripcion: 'Concierto navideño de la emblemática agrupación folclórica tinerfeña junto a la Banda del Patronato de Adeje.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-12',
    fechaFin: '2026-12-12',
    lugarNombre: 'Auditorio de Adeje',
    imagenes: ['/img/eventos/sabandenos-adeje-1.jpg']
  },
  {
    titulo: 'Chimaque Trail Santa Úrsula',
    descripcion: 'Carrera de montaña de 12 km por pistas forestales y senderos de medianías en el municipio de Santa Úrsula.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-13',
    fechaFin: '2026-12-13',
    lugarNombre: 'Mirador de La Quinta y Medianías de Santa Úrsula',
    imagenes: ['/img/eventos/chimaque-trail-1.jpg']
  },
  {
    titulo: 'Mercadillo de Navidad en el Bosque de Las Nieves',
    descripcion: 'Jornada de artesanía local, repostería y música en directo en un entorno natural con ambiente festivo en Adeje.',
    tipo: 'evento local',
    fechaInicio: '2026-12-13',
    fechaFin: '2026-12-13',
    lugarNombre: 'Casco Histórico de Adeje y Barranco del Infierno',
    imagenes: ['/img/eventos/mercadillo-navidad-las-nieves-1.jpg']
  },
  {
    titulo: 'Arona Folk Fest 2026',
    descripcion: 'Festival de música de raíz y folclore renovado en el paseo marítimo de Los Cristianos con entrada libre.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-17',
    fechaFin: '2026-12-17',
    lugarNombre: 'Casco y Paseo de Los Cristianos (Arona)',
    imagenes: ['/img/eventos/arona-folk-fest-1.jpg']
  },
  {
    titulo: 'IV Trail El Pinalete (La Guancha)',
    descripcion: 'Prueba rápida de trail running entre pinares y caminos tradicionales en las medianías de La Guancha.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-19',
    fechaFin: '2026-12-19',
    lugarNombre: 'Charco del Viento y Costa de La Guancha',
    imagenes: ['/img/eventos/iv-trail-pinalete-guancha-1.jpg']
  },
  {
    titulo: 'Concierto de Góspel "Voices of Soul"',
    descripcion: 'Parada sureña del XXI Festival de Góspel de Canarias con un repertorio de soul y espirituales en directo.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-19',
    fechaFin: '2026-12-19',
    lugarNombre: 'Auditorio de Adeje',
    imagenes: ['/img/eventos/gospel-voice-soul-1.jpg']
  },
  {
    titulo: 'XXXVI Media Maratón Ciudad de Tacoronte',
    descripcion: 'Clásica cita atlética del norte con distancias de 5K, 10K y Media Maratón atravesando las calles y zonas vitivinícolas de Tacoronte.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-20',
    fechaFin: '2026-12-20',
    lugarNombre: 'Mercado del Agricultor de Tacoronte',
    imagenes: ['/img/eventos/media-maraton-tacoronte-1.jpg']
  },
  {
    titulo: 'CD Tenerife vs Real Oviedo (LaLiga Hypermotion)',
    descripcion: 'Último encuentro en casa del año para el CD Tenerife en el Estadio Heliodoro Rodríguez López.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-20',
    fechaFin: '2026-12-20',
    lugarNombre: 'Estadio Heliodoro Rodríguez López',
    imagenes: ['/img/eventos/tenerife-oviedo-1.jpg']
  },
  {
    titulo: 'Isla Baja Trail Los Silos',
    descripcion: 'Carrera de montaña por los senderos verdes y barrancos de Los Silos en el entorno del Parque Rural de Teno.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-22',
    fechaFin: '2026-12-22',
    lugarNombre: 'Charco de La Araña y Casco de Los Silos',
    imagenes: ['/img/eventos/isla-baja-trail-silos-1.jpg']
  },
  {
    titulo: 'Concierto de Navidad de Puertos de Tenerife 2026',
    descripcion: 'Concierto sinfónico al aire libre de la Orquesta Sinfónica de Tenerife en la Dársena de Los Llanos, junto al mar la noche de Navidad.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-25',
    fechaFin: '2026-12-25',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/concierto-navidad-puerto-santa-cruz-1.jpg']
  },
  {
    titulo: 'XIII San Silvestre Candelaria',
    descripcion: 'Carrera popular navideña junto a la costa de Candelaria con modalidades infantil y adulta en un ambiente familiar.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-26',
    fechaFin: '2026-12-26',
    lugarNombre: 'Basílica y Paseo Marítimo de Candelaria',
    imagenes: ['/img/eventos/san-silvestre-calendaria-1.jpg']
  },
  {
    titulo: 'El Fantasma de la Ópera (Teatro Musical)',
    descripcion: 'Gran producción internacional del célebre musical en la Sala Sinfónica del Auditorio de Tenerife durante las fiestas navideñas.',
    tipo: 'actividad cultural',
    fechaInicio: '2026-12-26',
    fechaFin: '2027-01-03',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/fantasma-opera-teatro-1.jpg']
  },
  {
    titulo: 'San Silvestre Lagunera 2026',
    descripcion: 'La carrera popular más multitudinaria de fin de año en Canarias: miles de corredores despiden 2026 por el casco histórico de La Laguna.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-31',
    fechaFin: '2026-12-31',
    lugarNombre: 'Plaza del Cristo y Casco Histórico de La Laguna',
    imagenes: ['/img/eventos/san-silvestre-laguna-1.jpg']
  },
  {
    titulo: 'San Silvestre Garachico 2026',
    descripcion: 'Despedida deportiva del año recorriendo 5 kilómetros por las calles empedradas y la avenida marítima de la Villa y Puerto de Garachico.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-31',
    fechaFin: '2026-12-31',
    lugarNombre: 'Piscinas Naturales de El Caletón y Casco de Garachico',
    imagenes: ['/img/eventos/san-silvestre-garachico-1.jpg']
  },
  {
    titulo: 'San Silvestre Trail Arico',
    descripcion: 'Trail costero de 7 km por los senderos volcánicos del litoral de Arico y Abades para cerrar el año corriendo frente al mar.',
    tipo: 'evento deportivo',
    fechaInicio: '2026-12-31',
    fechaFin: '2026-12-31',
    lugarNombre: 'Pueblo Pesquero de Tajao y Costa de Arico',
    imagenes: ['/img/eventos/trial-arico-1.jpg']
  },

  // ==========================================
  // ENERO 2027
  // ==========================================
  {
    titulo: 'Mercado del Agricultor de Tacoronte (Especial Reyes)',
    descripcion: 'Edición especial de fin de semana con degustaciones de producto local, dulces navideños artesanos, quesos y vinos de la comarca.',
    tipo: 'gastronomía',
    fechaInicio: '2027-01-02',
    fechaFin: '2027-01-03',
    lugarNombre: 'Mercado del Agricultor de Tacoronte',
    imagenes: ['/img/eventos/mercadillo-agricultor-tacoronte-1.jpg']
  },
  {
    titulo: 'Gran Roscón de Reyes de La Orotava',
    descripcion: 'Degustación popular solidaria de un roscón gigante elaborado por pasteleros locales en el centro histórico de La Orotava.',
    tipo: 'gastronomía',
    fechaInicio: '2027-01-04',
    fechaFin: '2027-01-04',
    lugarNombre: 'Casco Histórico y Jardines de La Orotava',
    imagenes: ['/img/eventos/gran-roscon-orotava-1.jpg']
  },
  {
    titulo: 'Cabalgata de los Reyes Magos de La Orotava',
    descripcion: 'Desfile tradicional de carrozas, bandas y entregas de cartas por las calles históricas de la Villa de La Orotava en la víspera de Reyes.',
    tipo: 'festividad',
    fechaInicio: '2027-01-05',
    fechaFin: '2027-01-05',
    lugarNombre: 'Casco Histórico y Jardines de La Orotava',
    imagenes: ['/img/eventos/cabalgata-reyes-orotava-1.jpg']
  },
  {
    titulo: '43º Festival Internacional de Música de Canarias (FIMC)',
    descripcion: 'Cita de referencia de la música clásica europea en invierno con grandes orquestas sinfónicas y solistas internacionales.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-01-09',
    fechaFin: '2027-02-04',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/43-festival-internacional-musica.jpg']
  },
  {
    titulo: 'Tenerguera Trail (El Molledo)',
    descripcion: 'Carrera de montaña de 8 km por caminos rurales y paisajes volcánicos en El Molledo, Santiago del Teide.',
    tipo: 'evento deportivo',
    fechaInicio: '2027-01-10',
    fechaFin: '2027-01-10',
    lugarNombre: 'Valle de Santiago del Teide y Sendero de los Almendros',
    imagenes: ['/img/eventos/trail-terneguera-1.jpg']
  },
  {
    titulo: 'Fiestas de San Antonio Abad en Arona',
    descripcion: 'Celebración tradicional en el casco histórico de Arona con bendición de animales, parrandas, bailes y gastronomía típica canaria.',
    tipo: 'festividad',
    fechaInicio: '2027-01-14',
    fechaFin: '2027-01-17',
    lugarNombre: 'Casco Histórico de Arona',
    imagenes: ['/img/eventos/romeria-san-antonio-abad-arona-1.jpg']
  },
  {
    titulo: 'Mercadillo de Productos Locales de Buenavista del Norte',
    descripcion: 'Mercado sabatino de productores de la Isla Baja con frutas ecológicas, quesos de Teno, panes artesanos y repostería tradicional.',
    tipo: 'gastronomía',
    fechaInicio: '2027-01-16',
    fechaFin: '2027-01-16',
    lugarNombre: 'Restaurante El Burgado y Costa de Buenavista del Norte',
    imagenes: ['/img/eventos/mercadillo-buenavista-1.jpg']
  },
  {
    titulo: 'Gala Inaugural Carnaval de Puerto de la Cruz 2027',
    descripcion: 'Arranque oficial del Carnaval Internacional de Puerto de la Cruz con espectáculo inaugural y presentación de candidatas.',
    tipo: 'festividad',
    fechaInicio: '2027-01-20',
    fechaFin: '2027-01-20',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/carnaval-puerto-de-la-cruz-1.jpg']
  },
  {
    titulo: 'Romería y Festividad de San Sebastián en Adeje',
    descripcion: 'Una de las romerías más singulares del sur: bendición de caballos y ganado junto al mar en La Caleta, con carretas y folclore.',
    tipo: 'festividad',
    fechaInicio: '2027-01-20',
    fechaFin: '2027-01-20',
    lugarNombre: 'La Caleta de Adeje',
    imagenes: ['/img/eventos/romeria-san-sebastian-adeje-1.jpg']
  },
  {
    titulo: 'Gala Inaugural Carnaval de Santa Cruz de Tenerife 2027',
    descripcion: 'Pistoletazo de salida oficial al Carnaval chicharrero 2027, dando paso a los certámenes de agrupaciones musicales, murgas y rondallas.',
    tipo: 'festividad',
    fechaInicio: '2027-01-22',
    fechaFin: '2027-01-22',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/gala-inaugural-carnaval-santa-cruz-1.jpg']
  },
  {
    titulo: 'XIII Carrera Solidaria 5K Descubriendo Fasnia',
    descripcion: 'Carrera popular solidaria de 5 kilómetros por el casco y alrededores de Fasnia para todos los niveles.',
    tipo: 'evento deportivo',
    fechaInicio: '2027-01-23',
    fechaFin: '2027-01-23',
    lugarNombre: 'Sendero de Los Roques de Fasnia',
    imagenes: ['/img/eventos/carrera-solidaria-fasnia-1.jpg']
  },
  {
    titulo: 'Ruta del Almendro en Flor 2027',
    descripcion: 'Programa de rutas guiadas, degustaciones de productos con almendra y actividades locales durante la floración invernal de Santiago del Teide.',
    tipo: 'evento local',
    fechaInicio: '2027-01-23',
    fechaFin: '2027-02-21',
    lugarNombre: 'Valle de Santiago del Teide y Sendero de los Almendros',
    imagenes: ['/img/eventos/ruta-almendro-flor-1.jpg']
  },
  {
    titulo: 'Carrera de Montaña Guía de Isora',
    descripcion: 'Exigente prueba de trail running con modalidades de 10 km, 20 km y 32 km por los barrancos y cumbres del oeste tinerfeño.',
    tipo: 'evento deportivo',
    fechaInicio: '2027-01-24',
    fechaFin: '2027-01-24',
    lugarNombre: 'Casco Histórico de Guía de Isora y Barranco de Erques',
    imagenes: ['/img/eventos/carrera-montana-guia-isora-1.jpg']
  },
  {
    titulo: 'Hovik Keuchkerian: "Grito"',
    descripcion: 'Espectáculo de humor ácido y monólogo teatral en directo en el escenario principal del Teatro Leal.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-01-24',
    fechaFin: '2027-01-24',
    lugarNombre: 'Teatro Leal (La Laguna)',
    imagenes: ['/img/eventos/hovik-grito-1.jpg']
  }
];

export const EVENTOS_SEED: SeedEvento[] = [...EVENTOS_ORIGINALES, ...EVENTOS_AMPLIACION];
