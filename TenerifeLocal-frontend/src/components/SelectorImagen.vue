<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'

const props = defineProps<{
  modelValue: File | null
  label?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [file: File | null]
}>()

const TIPOS_VALIDOS = ['image/jpeg', 'image/png', 'image/webp']
const TAMANO_MAX_BYTES = 8 * 1024 * 1024

const inputRef = ref<HTMLInputElement | null>(null)
const previewUrl = ref<string | null>(null)
const dimensiones = ref<{ ancho: number; alto: number } | null>(null)
const esVertical = ref(false)
const verCompleta = ref(false)
const errorLocal = ref('')

function limpiarPreview() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = null
  }
  dimensiones.value = null
  esVertical.value = false
  verCompleta.value = false
}

// Si el padre resetea el formulario (modelValue -> null), limpiamos la vista previa
watch(
  () => props.modelValue,
  (nuevo) => {
    if (!nuevo) {
      limpiarPreview()
      errorLocal.value = ''
      if (inputRef.value) inputRef.value.value = ''
    }
  },
)

onUnmounted(limpiarPreview)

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
  const archivo = input.files?.[0]
  if (!archivo) return

  if (!TIPOS_VALIDOS.includes(archivo.type)) {
    errorLocal.value = 'Formato no admitido. Selecciona una imagen JPG, PNG o WebP.'
    input.value = ''
    return
  }

  if (archivo.size > TAMANO_MAX_BYTES) {
    errorLocal.value = 'La imagen supera el máximo permitido de 8 MB.'
    input.value = ''
    return
  }

  const urlTemporal = URL.createObjectURL(archivo)
  try {
    const dims = await leerDimensiones(urlTemporal)
    const ladoLargo = Math.max(dims.ancho, dims.alto)
    const ladoCorto = Math.min(dims.ancho, dims.alto)

    if (ladoLargo < 600 || ladoCorto < 400) {
      URL.revokeObjectURL(urlTemporal)
      errorLocal.value = `La imagen es demasiado pequeña (${dims.ancho}×${dims.alto} px). Usa una de al menos 600 px para que no se vea pixelada.`
      input.value = ''
      return
    }

    limpiarPreview()
    previewUrl.value = urlTemporal
    dimensiones.value = dims
    esVertical.value = dims.alto > dims.ancho
    emit('update:modelValue', archivo)
  } catch {
    URL.revokeObjectURL(urlTemporal)
    errorLocal.value = 'No se pudo cargar la vista previa. Prueba con otro archivo.'
    input.value = ''
  }
}

function quitarImagen() {
  limpiarPreview()
  errorLocal.value = ''
  if (inputRef.value) inputRef.value.value = ''
  emit('update:modelValue', null)
}
</script>

<template>
  <div class="selector-imagen">
    <label for="input-imagen-propuesta" class="selector-label">
      {{ label ?? 'Fotografía (opcional)' }}
    </label>

    <div v-if="!previewUrl" class="drop-box">
      <input
        id="input-imagen-propuesta"
        ref="inputRef"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="file-input"
        @change="alSeleccionar"
      />
      <p class="drop-title">Haz clic para subir una foto desde tu dispositivo</p>
      <p class="drop-hint">
        JPG, PNG o WebP (máx. 8 MB). Si supera los 1280 px, la optimizaremos automáticamente.
      </p>
    </div>

    <div v-else class="preview-card">
      <div class="preview-frame" :class="{ 'modo-completa': verCompleta }">
        <img :src="previewUrl" alt="Vista previa de la imagen seleccionada" />
      </div>

      <div class="preview-meta">
        <span v-if="dimensiones" class="meta-dims">
          {{ dimensiones.ancho }} × {{ dimensiones.alto }} px
          <template v-if="Math.max(dimensiones.ancho, dimensiones.alto) > 1280">
            · Se ajustará a máx. 1280 px
          </template>
        </span>

        <div class="preview-actions">
          <button type="button" class="btn-link" @click="verCompleta = !verCompleta">
            {{ verCompleta ? 'Ver recorte de tarjeta' : 'Ver foto completa' }}
          </button>
          <button type="button" class="btn-quitar" @click="quitarImagen">Quitar foto</button>
        </div>
      </div>

      <p v-if="esVertical" class="aviso-vertical" role="note">
        Esta foto es vertical y se recortará en la portada de las tarjetas (arriba ves cómo quedará).
        Si tienes una foto horizontal, suele lucir mejor.
      </p>
    </div>

    <p v-if="errorLocal" class="error-imagen" role="alert">{{ errorLocal }}</p>
  </div>
</template>

<style scoped>
.selector-imagen {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.selector-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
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
  margin: 0 0 0.25rem;
  color: var(--color-ink);
  font-size: 0.92rem;
  font-weight: 650;
}

.drop-hint {
  margin: 0;
  color: var(--color-muted);
  font-size: 0.8rem;
}

.preview-card {
  display: grid;
  gap: 0.65rem;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: #fbfdfd;
}

.preview-frame {
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px;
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

.preview-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
}

.meta-dims {
  color: var(--color-muted);
}

.preview-actions {
  display: flex;
  gap: 0.85rem;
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
  font-size: 0.84rem;
  font-weight: 600;
}
</style>