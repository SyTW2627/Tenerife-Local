/**
 * Exportación de una ruta: enlaces de Google Maps y documento imprimible (PDF).
 *
 * Las paradas no tienen coordenadas en el modelo, así que cada una se localiza por texto:
 * "título, ubicación" o, si no hay ubicación, "título, zona del día, Tenerife".
 *
 * El PDF se genera sin dependencias: un documento HTML autocontenido, maquetado para
 * imprimir (A4), que el navegador guarda como PDF desde su diálogo de impresión.
 */
import type { ActividadRuta, DiaRuta, Ruta } from '@/stores/rutas'

const URL_DIRECCIONES = 'https://www.google.com/maps/dir/?api=1'
const URL_BUSQUEDA = 'https://www.google.com/maps/search/?api=1'

/** Google Maps admite origen + destino + 9 puntos intermedios por enlace en navegador */
export const MAX_PARADAS_POR_ENLACE = 11

const ETIQUETAS_TIPO: Record<string, string> = {
  lugar: 'Lugar',
  comida: 'Comida',
  evento: 'Evento',
}

export interface EnlaceMaps {
  url: string
  /** "Tramo 1 de 2", solo si el día se ha tenido que partir */
  etiqueta?: string
  paradas: number
}

/** Texto con el que se busca la parada en Google Maps */
export function consultaParada(actividad: ActividadRuta, zona?: string) {
  const titulo = actividad.titulo.trim()
  // No se repite un dato que ya forma parte del título (p. ej. parada "Anaga" en zona Anaga)
  const aporta = (texto?: string) =>
    texto?.trim() && !titulo.toLowerCase().includes(texto.trim().toLowerCase())
  const partes = [titulo]
  if (aporta(actividad.ubicacion)) partes.push(actividad.ubicacion!.trim())
  else if (aporta(zona)) partes.push(zona!.trim())
  const consulta = partes.join(', ')
  return /tenerife|canarias/i.test(consulta) ? consulta : `${consulta}, Tenerife`
}

function enlaceTramo(consultas: string[]) {
  if (consultas.length === 1) {
    return `${URL_BUSQUEDA}&query=${encodeURIComponent(consultas[0]!)}`
  }
  const origen = consultas[0]!
  const destino = consultas[consultas.length - 1]!
  const intermedios = consultas.slice(1, -1)
  const params = [
    `origin=${encodeURIComponent(origen)}`,
    `destination=${encodeURIComponent(destino)}`,
    ...(intermedios.length ? [`waypoints=${encodeURIComponent(intermedios.join('|'))}`] : []),
    'travelmode=driving',
  ]
  return `${URL_DIRECCIONES}&${params.join('&')}`
}

/**
 * Enlaces de Google Maps para un día, en el orden del itinerario. Si hay más paradas de
 * las que admite un enlace, se parte en tramos que se solapan en una parada (el destino
 * de un tramo es el origen del siguiente) para no perder ningún trayecto.
 */
export function enlacesMapsDia(dia: DiaRuta): EnlaceMaps[] {
  const consultas = dia.actividades.map((a) => consultaParada(a, dia.zona))
  if (consultas.length === 0) return []

  const tramos: string[][] = []
  let inicio = 0
  while (inicio < consultas.length) {
    const tramo = consultas.slice(inicio, inicio + MAX_PARADAS_POR_ENLACE)
    tramos.push(tramo)
    if (inicio + MAX_PARADAS_POR_ENLACE >= consultas.length) break
    inicio += MAX_PARADAS_POR_ENLACE - 1
  }

  return tramos.map((tramo, i) => ({
    url: enlaceTramo(tramo),
    paradas: tramo.length,
    etiqueta: tramos.length > 1 ? `Tramo ${i + 1} de ${tramos.length}` : undefined,
  }))
}

// ---------------------------------------------------------------- Documento imprimible

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escaparHtml(texto: string) {
  return texto.replace(/[&<>"']/g, (c) => ESCAPES[c]!)
}

function formatearFecha(fecha: string, estilo: 'full' | 'long' = 'full') {
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('es-ES', { dateStyle: estilo, timeZone: 'UTC' }).format(d)
}

function capitalizar(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

const ESTILOS_IMPRESION = `
  @page { size: A4; margin: 16mm 14mm 18mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #2b3a42; font: 11pt/1.5 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
    -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1, h2 { font-family: 'Fraunces', Georgia, 'Times New Roman', serif; color: #0f1e26; margin: 0; }
  .marca { color: #0e7490; font-size: 8.5pt; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
  header.portada { padding-bottom: 10pt; margin-bottom: 14pt; border-bottom: 2pt solid #0e7490; }
  header.portada h1 { font-size: 24pt; line-height: 1.1; margin: 4pt 0 6pt; }
  .fechas { margin: 0; color: #59666d; }
  .resumen { margin: 6pt 0 0; font-size: 10pt; color: #59666d; }
  .resumen strong { color: #e2592b; font-family: Georgia, serif; font-size: 13pt; }
  section.dia { margin-top: 14pt; break-inside: auto; }
  section.dia + section.dia { padding-top: 10pt; border-top: 1px solid #e8e2d8; }
  .dia-cabecera { break-after: avoid; page-break-after: avoid; margin-bottom: 6pt; }
  .dia-cabecera h2 { font-size: 15pt; }
  .dia-cabecera p { margin: 2pt 0 0; color: #59666d; font-size: 9.5pt; }
  ol.paradas { list-style: none; margin: 0; padding: 0; }
  li.parada { display: grid; grid-template-columns: 22pt 62pt 1fr; gap: 0 8pt; padding: 6pt 0;
    border-bottom: 1px dashed #d4ccbf; break-inside: avoid; page-break-inside: avoid; }
  .num { width: 18pt; height: 18pt; border-radius: 50%; border: 1.5pt solid #0e7490; color: #0e7490;
    font-weight: 700; font-size: 9pt; display: flex; align-items: center; justify-content: center; }
  .parada-comida .num { border-color: #b45309; color: #b45309; }
  .parada-evento .num { border-color: #7c3aed; color: #7c3aed; }
  .hora { font-weight: 700; color: #0f1e26; font-variant-numeric: tabular-nums; }
  .titulo { font-weight: 700; color: #0f1e26; }
  .tipo { margin-left: 4pt; font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #6b7672; }
  .ubicacion, .descripcion { margin: 1pt 0 0; font-size: 9.5pt; color: #59666d; }
  .vacio { color: #59666d; font-style: italic; }
  .maps { margin: 4pt 0 0; font-size: 9pt; }
  .maps a { color: #0e7490; }
  footer { margin-top: 18pt; padding-top: 6pt; border-top: 1px solid #e8e2d8; color: #6b7672; font-size: 8.5pt; }
  @media screen { body { max-width: 760px; margin: 24px auto; padding: 0 16px; } }
`

/**
 * Documento HTML completo y autocontenido con el itinerario, listo para imprimir o
 * guardar como PDF. Todo el texto de la ruta se escapa.
 */
export function generarDocumentoImprimible(ruta: Ruta, generadoEn = new Date()) {
  const totalParadas = ruta.dias.reduce((t, d) => t + d.actividades.length, 0)
  const inicio = formatearFecha(ruta.fechaInicio)
  const fin = formatearFecha(ruta.fechaFin)
  const fechas = capitalizar(inicio && fin && inicio !== fin ? `${inicio} – ${fin}` : inicio)

  const dias = ruta.dias
    .map((dia) => {
      const paradas = dia.actividades
        .map((a, i) => {
          const tipo = ETIQUETAS_TIPO[a.tipo] ?? a.tipo
          return `<li class="parada parada-${escaparHtml(a.tipo)}">
          <span class="num">${i + 1}</span>
          <span class="hora">${escaparHtml(a.horaInicio)}–${escaparHtml(a.horaFin)}</span>
          <div>
            <span class="titulo">${escaparHtml(a.titulo)}</span><span class="tipo">${escaparHtml(tipo)}</span>
            ${a.ubicacion ? `<p class="ubicacion">📍 ${escaparHtml(a.ubicacion)}</p>` : ''}
            ${a.descripcion ? `<p class="descripcion">${escaparHtml(a.descripcion)}</p>` : ''}
          </div>
        </li>`
        })
        .join('\n')

      const enlaces = enlacesMapsDia(dia)
        .map(
          (e) =>
            `<a href="${escaparHtml(e.url)}">${escaparHtml(e.etiqueta ? `Ver en Google Maps (${e.etiqueta.toLowerCase()})` : 'Ver el día en Google Maps')}</a>`,
        )
        .join(' · ')

      const resumen = [
        `${dia.actividades.length} ${dia.actividades.length === 1 ? 'parada' : 'paradas'}`,
        dia.zona ? `Zona ${dia.zona}` : '',
      ]
        .filter(Boolean)
        .join(' · ')

      return `<section class="dia">
      <div class="dia-cabecera">
        <h2>Día ${dia.diaNumero} · ${escaparHtml(capitalizar(formatearFecha(dia.fecha)))}</h2>
        <p>${escaparHtml(resumen)}</p>
      </div>
      ${
        dia.actividades.length
          ? `<ol class="paradas">${paradas}</ol>`
          : '<p class="vacio">Día libre: no hay actividades planificadas.</p>'
      }
      ${enlaces ? `<p class="maps">${enlaces}</p>` : ''}
    </section>`
    })
    .join('\n')

  const generado = new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(generadoEn)

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escaparHtml(ruta.titulo)} · TenerifeLocal</title>
<style>${ESTILOS_IMPRESION}</style>
</head>
<body>
<header class="portada">
  <span class="marca">TenerifeLocal · Tu itinerario</span>
  <h1>${escaparHtml(ruta.titulo)}</h1>
  <p class="fechas">${escaparHtml(fechas)}</p>
  <p class="resumen"><strong>${ruta.dias.length}</strong> ${ruta.dias.length === 1 ? 'día' : 'días'} · <strong>${totalParadas}</strong> ${totalParadas === 1 ? 'parada' : 'paradas'}</p>
</header>
${dias || '<p class="vacio">Esta ruta todavía no tiene días planificados.</p>'}
<footer>Generado con TenerifeLocal el ${escaparHtml(generado)}. Comprueba horarios y accesos antes de salir.</footer>
</body>
</html>`
}

/**
 * Imprime un documento HTML desde un iframe oculto (sin ventanas emergentes que el
 * navegador pueda bloquear). En el diálogo, "Guardar como PDF" genera el archivo; el
 * título del documento se usa como nombre sugerido.
 */
export function imprimirDocumento(
  html: string,
  opciones: { imprimir?: (ventana: Window) => void; documento?: Document } = {},
) {
  const documento = opciones.documento ?? document
  const iframe = documento.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.setAttribute('tabindex', '-1')
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  documento.body.appendChild(iframe)

  const ventana = iframe.contentWindow
  const doc = iframe.contentDocument
  if (!ventana || !doc) {
    iframe.remove()
    throw new Error('Tu navegador no permite preparar la impresión.')
  }

  doc.open()
  doc.write(html)
  doc.close()

  const limpiar = () => setTimeout(() => iframe.remove(), 1000)
  ventana.addEventListener('afterprint', limpiar, { once: true })
  try {
    ventana.focus()
    ;(opciones.imprimir ?? ((v: Window) => v.print()))(ventana)
  } catch (error) {
    iframe.remove()
    throw error
  }
  // Por si el navegador no emite "afterprint"
  setTimeout(() => iframe.isConnected && iframe.remove(), 60_000)
  return iframe
}

/** Texto con los enlaces de todos los días, para copiar y compartir */
export function textoEnlacesRuta(ruta: Ruta) {
  const lineas = ruta.dias.flatMap((dia) =>
    enlacesMapsDia(dia).map(
      (e) => `Día ${dia.diaNumero}${e.etiqueta ? ` (${e.etiqueta.toLowerCase()})` : ''}: ${e.url}`,
    ),
  )
  return lineas.length ? `${ruta.titulo}\n${lineas.join('\n')}` : ''
}
