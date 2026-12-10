<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

interface ImagenPreview {
  id: string
  file: File
  url: string
  ancho: number
  alto: number
  esVertical: boolean
}

const props = withDefaults(
  defineProps<{
    modelValue: File[]
    label?: string
    max?: number
  }>(),
  {
    max: 5,
  },
)

const emit = defineEmits<{
  'update:modelValue': [files: File[]]
}>()

const TIPOS_VALIDOS = ['image/jpeg', 'image/png', 'image/webp']
const TAMANO_MAX_BYTES = 8 * 1024 * 1024

const inputRef = ref<HTMLInputElement | null>(null)
const items = ref<ImagenPreview[]>([])
const verCompletas = ref(false)
const errorLocal = ref('')

const restantes = computed(() => Math.max(0, props.max - items.value.length))
const portadaEsVertical = computed(() => items.value[0]?.esVertical ?? false)

function emitirArchivos() {
  emit(
    'update:modelValue',
    items.value.map((item) => item.file),
  )
}

function limpiarTodo() {
  for (const item of items.value) {
    URL.revokeObjectURL(item.url)
  }
  items.value = []
  verCompletas.value = false
  if (inputRef.value) inputRef.value.value = ''
}

// Si el formulario padre resetea el array a vacío tras enviar, limpiamos las previsualizaciones
watch(
  () => props.modelValue.length,
  (len) => {
    if (len === 0 && items.value.length > 0) {
      limpiarTodo()
      errorLocal.value = ''
    }
  },
)

onUnmounted(limpiarTodo)

function leerDimensiones(url: string): Promise<{ ancho: number; alto: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ ancho: img.naturalWidth, alto: img.naturalHeight })
    img.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    img.src = url
  })
}

async function alSeleccionar(evento: Event) {
  errorLocal.value = ''
  const input = evento.target as HTMLInputElement
  const seleccionados = Array.from(input.files ?? [])
  input.value = ''
  if (seleccionados.length === 0) return

  const errores: string[] = []
  const cupo = restantes.value

  if (seleccionados.length > cupo) {
    errores.push(
      `Solo puedes subir hasta ${props.max} fotos (se procesarán las ${cupo} primeras que caben).`,
    )
  }

  const lote = seleccionados.slice(0, cupo)
  const nuevos: ImagenPreview[] = []

  for (const archivo of lote) {
    if (!TIPOS_VALIDOS.includes(archivo.type)) {
      errores.push(`"${archivo.name}": formato no admitido (usa JPG, PNG o WebP).`)
      continue
    }
    if (archivo.size > TAMANO_MAX_BYTES) {
      errores.push(`"${archivo.name}": supera el máximo de 8 MB.`)
      continue
    }

    const urlTemporal = URL.createObjectURL(archivo)
    try {
      const dims = await leerDimensiones(urlTemporal)
      const ladoLargo = Math.max(dims.ancho, dims.alto)
      const ladoCorto = Math.min(dims.ancho, dims.alto)

      if (ladoLargo < 600 || ladoCorto < 400) {
        URL.revokeObjectURL(urlTemporal)
        errores.push(
          `"${archivo.name}": resolución demasiado pequeña (${dims.ancho}×${dims.alto} px, mínimo 600 px).`,
        )
        continue
      }

      nuevos.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file: archivo,
        url: urlTemporal,
        ancho: dims.ancho,
        alto: dims.alto,
        esVertical: dims.alto > dims.ancho,
      })
    } catch {
      URL.revokeObjectURL(urlTemporal)
      errores.push(`"${archivo.name}": no se pudo leer la imagen.`)
    }
  }

  if (nuevos.length > 0) {
    items.value = [...items.value, ...nuevos]
    emitirArchivos()
  }

  if (errores.length > 0) {
    errorLocal.value = errores.join(' ')
  }
}

function quitarImagen(id: string) {
  const objetivo = items.value.find((i) => i.id === id)
  if (objetivo) URL.revokeObjectURL(objetivo.url)
  items.value = items.value.filter((i) => i.id !== id)
  errorLocal.value = ''
  emitirArchivos()
}

function hacerPortada(index: number) {
  if (index <= 0 || index >= items.value.length) return
  const copia = [...items.value]
  const [elegida] = copia.splice(index, 1)
  if (!elegida) return
  copia.unshift(elegida)
  items.value = copia
  emitirArchivos()
}
</script>

<template>
  <div class="selector-imagen">
    <div class="selector-header">
      <label for="input-imagen-propuesta" class="selector-label">
        {{ label ?? `Fotografías (opcional, máx. ${max})` }}
      </label>
      <span class="contador">{{ items.length }} / {{ max }}</span>
    </div>

    <div v-if="restantes > 0" class="drop-box" :class="{ compacto: items.length > 0 }">
      <input
        id="input-imagen-propuesta"
        ref="inputRef"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        class="file-input"
        @change="alSeleccionar"
      />
      <p class="drop-title">
        {{
          items.length === 0
            ? 'Haz clic para subir fotos desde tu dispositivo'
            : `+ Añadir más fotos (puedes añadir ${restantes} más)`
        }}
      </p>
      <p class="drop-hint">
        JPG, PNG o WebP (máx. 8 MB cada una). Se optimizarán automáticamente a máx. 1280 px.
      </p>
    </div>

    <div v-if="items.length > 0" class="preview-wrapper">
      <div class="preview-toolbar">
        <span class="toolbar-info">La primera foto se usará como portada en el listado.</span>
        <button type="button" class="btn-link" @click="verCompletas = !verCompletas">
          {{ verCompletas ? 'Ver recorte de tarjeta' : 'Ver fotos completas' }}
        </button>
      </div>

      <ul class="preview-grid">
        <li v-for="(item, idx) in items" :key="item.id" class="preview-card">
          <div class="preview-frame" :class="{ 'modo-completa': verCompletas }">
            <img :src="item.url" :alt="`Vista previa ${idx + 1}`" />
            <span v-if="idx === 0" class="badge-portada">Portada</span>
            <span v-if="item.esVertical" class="badge-vertical">Vertical</span>
          </div>

          <div class="preview-footer">
            <span class="meta-dims">
              {{ item.ancho }}×{{ item.alto }} px
            </span>
            <div class="preview-actions">
              <button
                v-if="idx > 0"
                type="button"
                class="btn-link"
                @click="hacerPortada(idx)"
              >
                Portada
              </button>
              <button type="button" class="btn-quitar" @click="quitarImagen(item.id)">
                Quitar
              </button>
            </div>
          </div>
        </li>
      </ul>

      <p v-if="portadaEsVertical" class="aviso-vertical" role="note">
        Tu foto de portada es vertical y se recortará en las tarjetas del listado. Si tienes una
        foto horizontal, puedes marcarla como portada para que luzca mejor.
      </p>
    </div>

    <p v-if="errorLocal" class="error-imagen" role="alert">{{ errorLocal }}</p>
  </div>
</template>

<style scoped>
.selector-imagen {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.selector-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.selector-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}

.contador {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-muted);
}

.drop-box {
  position: relative;
  padding: 1.35rem 1rem;
  border: 1.5px dashed var(--color-border-strong, #c5d1d4);
  border-radius: 10px;
  background: #f8faf9;
  text-align: center;
  transition: border-color 150ms ease, background-color 150ms ease;
}

.drop-box.compacto {
  padding: 0.85rem 1rem;
}

.drop-box:hover {
  border-color: var(--color-primary);
  background: #f1f8f7;
}

.file-input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.drop-title {
  margin: 0 0 0.2rem;
  color: var(--color-ink);
  font-size: 0.9rem;
  font-weight: 650;
}

.drop-hint {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.78rem;
}

.preview-wrapper {
  display: grid;
  gap: 0.65rem;
}

.preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
}

.toolbar-info {
  color: var(--color-muted);
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.preview-card {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: #fbfdfd;
}

.preview-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: 7px;
  background: #eaf0f1;
}

.preview-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.preview-frame.modo-completa img {
  object-fit: contain;
}

.badge-portada,
.badge-vertical {
  position: absolute;
  top: 0.35rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
}

.badge-portada {
  left: 0.35rem;
  background: var(--color-primary);
  color: #fff;
}

.badge-vertical {
  right: 0.35rem;
  background: rgb(15 23 42 / 72%);
  color: #fff;
}

.preview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.76rem;
}

.meta-dims {
  color: var(--color-muted);
}

.preview-actions {
  display: flex;
  gap: 0.55rem;
}

.btn-link,
.btn-quitar {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}

.btn-link {
  color: var(--color-primary);
}

.btn-quitar {
  color: var(--color-error, #b91c1c);
}

.aviso-vertical {
  margin: 0;
  padding: 0.6rem 0.8rem;
  border: 1px solid #f0d7a7;
  border-radius: 8px;
  background: #fff9eb;
  color: #7c5210;
  font-size: 0.82rem;
  line-height: 1.45;
}

.error-imagen {
  margin: 0;
  color: var(--color-error, #b91c1c);
  font-size: 0.83rem;
  font-weight: 600;
  line-height: 1.4;
}
</style>