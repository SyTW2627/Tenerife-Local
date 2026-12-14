import type { SeedEvento } from './eventos.data';

/*
 * Ampliación de eventos reales y recurrentes de Tenerife durante 2027.
 * Las fechas siguen el calendario tradicional de cada fiesta (las que dependen de la Pascua
 * están calculadas para 2027: Pascua el 28 de marzo, Corpus el 27 de mayo). Conviene
 * revisarlas cuando se publique el programa oficial de cada edición.
 */
export const EVENTOS_AMPLIACION: SeedEvento[] = [
  {
    titulo: 'Fiesta de la Virgen de Candelaria (2 de febrero) 2027',
    descripcion: 'Festividad de la Patrona de Canarias con misa solemne, procesión por la plaza de la Basílica y peregrinos llegados de toda la isla.',
    tipo: 'festividad',
    fechaInicio: '2027-02-01',
    fechaFin: '2027-02-02',
    lugarNombre: 'Basílica y Paseo Marítimo de Candelaria',
    imagenes: ['/img/eventos/fiesta-candelaria-febrero-1.jpg']
  },
  {
    titulo: 'Carnaval de Día de Santa Cruz 2027',
    descripcion: 'El gran sábado del Carnaval: miles de personas disfrazadas llenan las calles del centro con orquestas y escenarios al aire libre.',
    tipo: 'festividad',
    fechaInicio: '2027-02-06',
    fechaFin: '2027-02-06',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/carnaval-de-dia-santa-cruz-1.jpg']
  },
  {
    titulo: 'Coso Apoteosis del Carnaval de Santa Cruz 2027',
    descripcion: 'Desfile de carrozas, comparsas, murgas y reinas del Carnaval por la Avenida Marítima de Santa Cruz.',
    tipo: 'festividad',
    fechaInicio: '2027-02-09',
    fechaFin: '2027-02-09',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/coso-apoteosis-carnaval-1.jpg']
  },
  {
    titulo: 'Entierro de la Sardina de Santa Cruz 2027',
    descripcion: 'Cortejo fúnebre burlesco del Miércoles de Ceniza con viudas desconsoladas, quema de la sardina y fuegos artificiales.',
    tipo: 'festividad',
    fechaInicio: '2027-02-10',
    fechaFin: '2027-02-10',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/entierro-sardina-santa-cruz-1.jpg']
  },
  {
    titulo: 'Mascarita Ponte Tacón 2027 (Carnaval de Puerto de la Cruz)',
    descripcion: 'Carrera de tacones disfrazados, uno de los actos más populares y desenfadados del Carnaval de Puerto de la Cruz.',
    tipo: 'festividad',
    fechaInicio: '2027-02-13',
    fechaFin: '2027-02-13',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/mascarita-ponte-tacon-1.jpg']
  },
  {
    titulo: 'Gran Coso del Carnaval de Puerto de la Cruz 2027',
    descripcion: 'Desfile de carrozas y grupos del Carnaval por el litoral de Puerto de la Cruz, con ambiente festivo hasta la noche.',
    tipo: 'festividad',
    fechaInicio: '2027-02-20',
    fechaFin: '2027-02-20',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/coso-carnaval-puerto-1.jpg']
  },
  {
    titulo: 'Coso del Carnaval de Los Cristianos 2027',
    descripcion: 'El Carnaval de Arona cierra la temporada carnavalera de la isla con su coso junto al paseo marítimo de Los Cristianos.',
    tipo: 'festividad',
    fechaInicio: '2027-03-06',
    fechaFin: '2027-03-06',
    lugarNombre: 'Casco y Paseo de Los Cristianos (Arona)',
    imagenes: ['/img/eventos/carnaval-los-cristianos-1.jpg']
  },
  {
    titulo: 'Semana Santa en La Laguna 2027',
    descripcion: 'Procesiones de imágenes históricas por el casco Patrimonio de la Humanidad, una de las Semanas Santas más solemnes de Canarias.',
    tipo: 'festividad',
    fechaInicio: '2027-03-21',
    fechaFin: '2027-03-28',
    lugarNombre: 'Catedral de La Laguna',
    imagenes: ['/img/eventos/semana-santa-la-laguna-1.jpg']
  },
  {
    titulo: 'Procesión Magna del Viernes Santo en La Laguna',
    descripcion: 'Procesión con todas las cofradías y pasos de la ciudad en la tarde del Viernes Santo por las calles del casco antiguo.',
    tipo: 'festividad',
    fechaInicio: '2027-03-26',
    fechaFin: '2027-03-26',
    lugarNombre: 'Iglesia de la Concepción (La Laguna)',
    imagenes: ['/img/eventos/procesion-magna-laguna-1.jpg']
  },
  {
    titulo: 'Representación de la Pasión de Adeje 2027',
    descripcion: 'Representación en vivo de la Pasión de Cristo con cientos de vecinos como actores por las calles del casco de Adeje.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-03-26',
    fechaFin: '2027-03-26',
    lugarNombre: 'Casco Histórico de Adeje y Barranco del Infierno',
    imagenes: ['/img/eventos/pasion-adeje-1.jpg']
  },
  {
    titulo: 'Fiestas de San Marcos en Icod de los Vinos 2027',
    descripcion: 'Fiestas del patrón de Icod de los Vinos con procesión, actos religiosos y verbenas junto al Drago Milenario.',
    tipo: 'festividad',
    fechaInicio: '2027-04-24',
    fechaFin: '2027-04-25',
    lugarNombre: 'Drago Milenario y Parque del Drago (Icod de los Vinos)',
    imagenes: ['/img/eventos/fiestas-san-marcos-icod-1.jpg']
  },
  {
    titulo: 'Baile de Magos de las Fiestas de Mayo 2027',
    descripcion: 'Gran verbena con trajes tradicionales canarios, ventorrillos y música folclórica para celebrar la fundación de Santa Cruz.',
    tipo: 'festividad',
    fechaInicio: '2027-05-01',
    fechaFin: '2027-05-01',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/baile-magos-santa-cruz-1.jpg']
  },
  {
    titulo: 'Festival Mueca 2027',
    descripcion: 'Festival internacional de artes de calle: teatro, circo, danza y música en plazas y rincones de Puerto de la Cruz.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-05-13',
    fechaFin: '2027-05-16',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/festival-mueca-1.jpg']
  },
  {
    titulo: 'Día Internacional de los Museos en el MUNA',
    descripcion: 'Jornada de puertas abiertas con visitas guiadas y talleres en el Museo de la Naturaleza y Arqueología.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-05-18',
    fechaFin: '2027-05-18',
    lugarNombre: 'Museo de la Naturaleza y Arqueología (MUNA)',
    imagenes: ['/img/eventos/dia-museos-muna-1.jpg']
  },
  {
    titulo: 'Corpus Christi y alfombras de La Laguna 2027',
    descripcion: 'Las calles del casco de La Laguna se cubren de alfombras de flores y sal coloreada al paso de la procesión del Corpus.',
    tipo: 'festividad',
    fechaInicio: '2027-05-27',
    fechaFin: '2027-05-27',
    lugarNombre: 'Catedral de La Laguna',
    imagenes: ['/img/eventos/corpus-la-laguna-1.jpg']
  },
  {
    titulo: 'Alfombras del Corpus Christi de La Orotava 2027',
    descripcion: 'Tapices efímeros de flores y el gran tapiz de tierras volcánicas del Teide en la plaza del Ayuntamiento de La Orotava.',
    tipo: 'festividad',
    fechaInicio: '2027-06-03',
    fechaFin: '2027-06-03',
    lugarNombre: 'Casco Histórico y Jardines de La Orotava',
    imagenes: ['/img/eventos/alfombras-corpus-orotava-1.jpg']
  },
  {
    titulo: 'Romería de San Isidro Labrador de La Orotava 2027',
    descripcion: 'Una de las romerías más antiguas de Canarias, con carretas engalanadas, yuntas y grupos folclóricos por las calles de la Villa.',
    tipo: 'festividad',
    fechaInicio: '2027-06-13',
    fechaFin: '2027-06-13',
    lugarNombre: 'Casco Histórico y Jardines de La Orotava',
    imagenes: ['/img/eventos/romeria-san-isidro-orotava-1.jpg']
  },
  {
    titulo: 'Noche de San Juan en Playa Jardín',
    descripcion: 'Hogueras, música y baño a medianoche en la noche más corta del año en la costa de Puerto de la Cruz.',
    tipo: 'festividad',
    fechaInicio: '2027-06-23',
    fechaFin: '2027-06-23',
    lugarNombre: 'Playa Jardín',
    imagenes: ['/img/eventos/noche-san-juan-puerto-1.jpg']
  },
  {
    titulo: 'Baño de las Cabras en el muelle de Puerto de la Cruz',
    descripcion: 'Tradición pastoril única en la que los cabreros bañan a sus cabras en el mar del muelle pesquero la mañana de San Juan.',
    tipo: 'festividad',
    fechaInicio: '2027-06-24',
    fechaFin: '2027-06-24',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/bano-cabras-puerto-1.jpg']
  },
  {
    titulo: 'Fiestas de San Pedro en Vilaflor 2027',
    descripcion: 'Fiestas patronales del pueblo más alto de España con procesión, música tradicional y ventorrillos.',
    tipo: 'festividad',
    fechaInicio: '2027-06-29',
    fechaFin: '2027-06-29',
    lugarNombre: 'Vilaflor de Chasna y Paisaje Lunar',
    imagenes: ['/img/eventos/fiestas-san-pedro-vilaflor-1.jpg']
  },
  {
    titulo: 'Festival Canarias Jazz & Más 2027 (Santa Cruz)',
    descripcion: 'Concierto al aire libre del festival de jazz del archipiélago, con artistas internacionales frente al mar.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-07-09',
    fechaFin: '2027-07-09',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/jazz-mas-santa-cruz-1.jpg']
  },
  {
    titulo: 'Romería de San Benito Abad 2027',
    descripcion: 'Gran romería de La Laguna con carretas, ganado y grupos folclóricos que recorre la ciudad hasta la ermita de San Benito.',
    tipo: 'festividad',
    fechaInicio: '2027-07-11',
    fechaFin: '2027-07-11',
    lugarNombre: 'Plaza del Cristo y Casco Histórico de La Laguna',
    imagenes: ['/img/eventos/romeria-san-benito-laguna-1.jpg']
  },
  {
    titulo: 'Embarcación de la Virgen del Carmen en Puerto de la Cruz',
    descripcion: 'Los pescadores embarcan a la Virgen del Carmen y al Gran Poder de Dios en una procesión marítima por la bahía.',
    tipo: 'festividad',
    fechaInicio: '2027-07-20',
    fechaFin: '2027-07-20',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/embarcacion-carmen-puerto-1.jpg']
  },
  {
    titulo: 'Recreación de la Gesta del 25 de Julio 2027',
    descripcion: 'Recreación histórica de la defensa de Santa Cruz frente a la escuadra de Nelson en 1797, con desfiles y salvas.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-07-24',
    fechaFin: '2027-07-25',
    lugarNombre: 'Castillo de San Juan Bautista (Castillo Negro)',
    imagenes: ['/img/eventos/gesta-25-julio-1.jpg']
  },
  {
    titulo: 'Fiesta de Nuestra Señora de las Nieves en Taganana',
    descripcion: 'Fiestas patronales del caserío de Taganana con procesión, música y gastronomía local en el corazón de Anaga.',
    tipo: 'festividad',
    fechaInicio: '2027-08-05',
    fechaFin: '2027-08-05',
    lugarNombre: 'Caserío de Taganana',
    imagenes: ['/img/eventos/fiesta-nieves-taganana-1.jpg']
  },
  {
    titulo: 'Observación de las Perseidas en el Parque Nacional del Teide',
    descripcion: 'Noche de observación de la lluvia de estrellas de las Perseidas bajo uno de los cielos más limpios del mundo.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-08-12',
    fechaFin: '2027-08-12',
    lugarNombre: 'P.N. del Teide',
    imagenes: ['/img/eventos/perseidas-teide-1.jpg']
  },
  {
    titulo: 'Fiesta de la Virgen de Candelaria (15 de agosto) 2027',
    descripcion: 'Peregrinación nocturna a pie desde toda la isla y representación de la aparición de la Virgen a los guanches.',
    tipo: 'festividad',
    fechaInicio: '2027-08-14',
    fechaFin: '2027-08-15',
    lugarNombre: 'Basílica y Paseo Marítimo de Candelaria',
    imagenes: ['/img/eventos/fiesta-candelaria-agosto-1.jpg']
  },
  {
    titulo: 'Romería de San Roque en Garachico 2027',
    descripcion: 'Romería con carretas, ofrendas y bailes tradicionales por las calles de la villa y puerto de Garachico.',
    tipo: 'festividad',
    fechaInicio: '2027-08-16',
    fechaFin: '2027-08-16',
    lugarNombre: 'Piscinas Naturales de El Caletón y Casco de Garachico',
    imagenes: ['/img/eventos/romeria-san-roque-garachico-1.jpg']
  },
  {
    titulo: 'Feria de Artesanía de Pinolere 2027',
    descripcion: 'Feria de oficios tradicionales y artesanía canaria en el caserío de Pinolere, en las medianías de La Orotava.',
    tipo: 'evento local',
    fechaInicio: '2027-09-04',
    fechaFin: '2027-09-05',
    lugarNombre: 'Casco Histórico y Jardines de La Orotava',
    imagenes: ['/img/eventos/feria-artesania-pinolere-1.jpg']
  },
  {
    titulo: 'Bajada de la Virgen del Socorro 2027',
    descripcion: 'Romería de Güímar hasta la ermita de El Socorro, junto al mar, donde se recrea la aparición de la Virgen de Candelaria.',
    tipo: 'festividad',
    fechaInicio: '2027-09-07',
    fechaFin: '2027-09-07',
    lugarNombre: 'Malpaís de Güímar y El Puertito',
    imagenes: ['/img/eventos/bajada-socorro-guimar-1.jpg']
  },
  {
    titulo: 'Fiestas del Carmen en Los Cristianos 2027',
    descripcion: 'Procesión marítima de la Virgen del Carmen por la bahía de Los Cristianos acompañada de embarcaciones engalanadas.',
    tipo: 'festividad',
    fechaInicio: '2027-09-12',
    fechaFin: '2027-09-12',
    lugarNombre: 'Casco y Paseo de Los Cristianos (Arona)',
    imagenes: ['/img/eventos/fiestas-carmen-los-cristianos-1.jpg']
  },
  {
    titulo: 'Fiestas de Nuestra Señora de la Luz en Guía de Isora 2027',
    descripcion: 'Fiestas patronales de Guía de Isora con procesión, alfombras y actos culturales en la plaza de la iglesia.',
    tipo: 'festividad',
    fechaInicio: '2027-09-18',
    fechaFin: '2027-09-19',
    lugarNombre: 'Casco Histórico de Guía de Isora y Barranco de Erques',
    imagenes: ['/img/eventos/fiestas-luz-guia-isora-1.jpg']
  },
  {
    titulo: 'Fuegos del Cristo de La Laguna 2027',
    descripcion: 'Espectáculo pirotécnico de las Fiestas del Santísimo Cristo, una de las grandes citas festivas de la isla.',
    tipo: 'festividad',
    fechaInicio: '2027-09-14',
    fechaFin: '2027-09-14',
    lugarNombre: 'Plaza del Cristo y Casco Histórico de La Laguna',
    imagenes: ['/img/eventos/fuegos-cristo-laguna-1.jpg']
  },
  {
    titulo: 'Noche Europea de los Investigadores 2027',
    descripcion: 'Experimentos, charlas y observaciones para todos los públicos con investigadores de la Universidad de La Laguna y el IAC.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-09-24',
    fechaFin: '2027-09-24',
    lugarNombre: 'Museo de la Ciencia y el Cosmos',
    imagenes: ['/img/eventos/noche-investigadores-1.jpg']
  },
  {
    titulo: 'Tenerife Bluetrail 2027',
    descripcion: 'Carrera de montaña que cruza la isla de mar a cumbre por el Parque Nacional del Teide, con varias distancias.',
    tipo: 'evento deportivo',
    fechaInicio: '2027-10-08',
    fechaFin: '2027-10-09',
    lugarNombre: 'P.N. del Teide',
    imagenes: ['/img/eventos/tenerife-bluetrail-1.jpg']
  },
  {
    titulo: 'Festival Internacional del Cuento de Los Silos 2027',
    descripcion: 'Narradores orales de varios países llenan de cuentos las plazas y el convento de Los Silos.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-10-28',
    fechaFin: '2027-10-31',
    lugarNombre: 'Charco de La Araña y Casco de Los Silos',
    imagenes: ['/img/eventos/festival-cuento-los-silos-1.jpg']
  },
  {
    titulo: 'Semana de la Ciencia en el Museo de la Ciencia y el Cosmos',
    descripcion: 'Talleres, sesiones de planetario y actividades de divulgación científica para familias y escolares.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-11-08',
    fechaFin: '2027-11-14',
    lugarNombre: 'Museo de la Ciencia y el Cosmos',
    imagenes: ['/img/eventos/semana-ciencia-cosmos-1.jpg']
  },
  {
    titulo: 'Isla Calavera · Festival de Cine Fantástico de Canarias 2027',
    descripcion: 'Proyecciones de cine fantástico y de terror, invitados y actividades paralelas en La Laguna.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-11-18',
    fechaFin: '2027-11-21',
    lugarNombre: 'Teatro Leal (La Laguna)',
    imagenes: ['/img/eventos/isla-calavera-1.jpg']
  },
  {
    titulo: 'Maratón Internacional de Santa Cruz de Tenerife 2027',
    descripcion: 'Maratón, media maratón y 10K por las calles de Santa Cruz con salida y meta junto a la Plaza de España.',
    tipo: 'evento deportivo',
    fechaInicio: '2027-11-21',
    fechaFin: '2027-11-21',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/maraton-santa-cruz-1.jpg']
  },
  {
    titulo: 'Arrastre de tablas de San Andrés en Icod de los Vinos',
    descripcion: 'Tradición en la que los jóvenes se lanzan calle abajo sobre tablas de madera engrasadas, coincidiendo con la apertura de bodegas.',
    tipo: 'festividad',
    fechaInicio: '2027-11-29',
    fechaFin: '2027-11-29',
    lugarNombre: 'Drago Milenario y Parque del Drago (Icod de los Vinos)',
    imagenes: ['/img/eventos/arrastre-tablas-icod-1.jpg']
  },
  {
    titulo: 'Fiesta de los Cacharros de San Andrés (Puerto de la Cruz)',
    descripcion: 'Los niños arrastran latas y cacharros por las calles para anunciar el vino nuevo en la víspera de San Andrés.',
    tipo: 'festividad',
    fechaInicio: '2027-11-29',
    fechaFin: '2027-11-29',
    lugarNombre: 'Barrio de La Ranilla y Costa de Puerto de la Cruz',
    imagenes: ['/img/eventos/cacharros-puerto-1.jpg']
  },
  {
    titulo: 'Fiesta de San Andrés en San Andrés (Santa Cruz)',
    descripcion: 'Fiestas patronales del pueblo marinero de San Andrés, con procesión y degustación de castañas y vino nuevo.',
    tipo: 'festividad',
    fechaInicio: '2027-11-30',
    fechaFin: '2027-11-30',
    lugarNombre: 'Playa de Las Teresitas (San Andrés)',
    imagenes: ['/img/eventos/fiesta-san-andres-1.jpg']
  },
  {
    titulo: 'Belén de la Fundación CajaCanarias 2027',
    descripcion: 'Gran belén artesanal de temática canaria instalado en el centro de Santa Cruz durante las fiestas navideñas.',
    tipo: 'festividad',
    fechaInicio: '2027-12-04',
    fechaFin: '2027-12-31',
    lugarNombre: 'Plaza de España y Alameda (Santa Cruz)',
    imagenes: ['/img/eventos/belen-fundacion-2027-1.jpg']
  },
  {
    titulo: 'Certamen de Belenes de Santa Cruz 2027',
    descripcion: 'Ruta por los belenes de iglesias, comercios y asociaciones de Santa Cruz que participan en el certamen anual.',
    tipo: 'festividad',
    fechaInicio: '2027-12-10',
    fechaFin: '2027-12-31',
    lugarNombre: 'Iglesia de la Concepción (Santa Cruz)',
    imagenes: ['/img/eventos/certamen-belenes-2027-1.jpg']
  },
  {
    titulo: 'El Rastro de Santa Cruz (domingo de marzo)',
    descripcion: 'Mercadillo dominical junto a La Recova con antigüedades, artesanía, ropa y productos locales.',
    tipo: 'gastronomía',
    fechaInicio: '2027-03-07',
    fechaFin: '2027-03-07',
    lugarNombre: 'Mercado de Nuestra Señora de África (La Recova)',
    imagenes: ['/img/eventos/rastro-santa-cruz-1.jpg']
  },
  {
    titulo: 'El Rastro de Santa Cruz (domingo de octubre)',
    descripcion: 'Mercadillo dominical junto a La Recova con antigüedades, artesanía, ropa y productos locales.',
    tipo: 'gastronomía',
    fechaInicio: '2027-10-03',
    fechaFin: '2027-10-03',
    lugarNombre: 'Mercado de Nuestra Señora de África (La Recova)',
    imagenes: ['/img/eventos/rastro-santa-cruz-octubre-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (febrero 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-02-19',
    fechaFin: '2027-02-19',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-febrero-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (marzo 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-03-12',
    fechaFin: '2027-03-12',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-marzo-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (abril 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-04-16',
    fechaFin: '2027-04-16',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-abril-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (mayo 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-05-21',
    fechaFin: '2027-05-21',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-mayo-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (junio 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-06-11',
    fechaFin: '2027-06-11',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-junio-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (octubre 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-10-22',
    fechaFin: '2027-10-22',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-octubre-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (noviembre 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-11-19',
    fechaFin: '2027-11-19',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-noviembre-1.jpg']
  },
  {
    titulo: 'Orquesta Sinfónica de Tenerife · Concierto de temporada (diciembre 2027)',
    descripcion: 'Concierto de abono de la temporada de la Orquesta Sinfónica de Tenerife en la sala sinfónica del Auditorio Adán Martín.',
    tipo: 'actividad cultural',
    fechaInicio: '2027-12-17',
    fechaFin: '2027-12-17',
    lugarNombre: 'Auditorio de Tenerife Adán Martín',
    imagenes: ['/img/eventos/orquesta-sinfonica-diciembre-1.jpg']
  },
];
