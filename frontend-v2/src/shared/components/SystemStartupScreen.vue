<!--
  Copyright 2026 Collaborative Saving Project.
  All rights reserved.
-->

<template>
  <main
    class="min-h-dvh w-full bg-base-200 flex items-center justify-center p-4"
    aria-labelledby="startup-screen-title"
  >
    <div
      class="card bg-base-100 shadow-xl border border-base-content/10 max-w-md w-full"
    >
      <div class="card-body p-6 sm:p-8 gap-5">
        <div class="text-center space-y-2">
          <div
            class="w-12 h-12 rounded-xl bg-primary text-primary-content mx-auto flex items-center justify-center shadow-md font-bold text-xl"
            aria-hidden="true"
          >
            CS
          </div>
          <h1
            id="startup-screen-title"
            class="text-xl font-bold text-base-content tracking-tight"
          >
            {{ headingText }}
          </h1>
          <p class="text-sm text-base-content/70">
            {{ subtitleText }}
          </p>
        </div>

        <ol class="space-y-3" aria-label="Estado de servicios de inicio">
          <!-- Step 1: Backend API -->
          <li
            class="flex items-start gap-3 p-3.5 rounded-xl border transition-colors"
            :class="stepCardClass(readiness.backend.status)"
          >
            <div class="shrink-0 mt-0.5 flex items-center justify-center w-6 h-6">
              <progress
                v-if="readiness.backend.status === 'checking'"
                aria-label="Verificando Servidor Backend"
                class="startup-spinner"
              ></progress>
              <span
                v-else-if="readiness.backend.status === 'ready'"
                class="w-6 h-6 rounded-full bg-success text-success-content flex items-center justify-center"
                aria-hidden="true"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clip-rule="evenodd"
                  />
                </svg>
              </span>
              <span
                v-else-if="readiness.backend.status === 'error'"
                class="w-6 h-6 rounded-full bg-error text-error-content flex items-center justify-center font-bold text-xs"
                aria-hidden="true"
              >
                !
              </span>
              <span
                v-else
                class="w-5 h-5 rounded-full border-2 border-base-content/20"
                aria-hidden="true"
              ></span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-base-content">
                  Servidor Backend (API)
                </p>
                <span
                  v-if="readiness.backend.status === 'ready' && readiness.backend.latencyMs !== null"
                  class="badge badge-success badge-soft badge-sm shrink-0 font-medium"
                >
                  {{ formatLatency(readiness.backend.latencyMs) }}
                </span>
              </div>
              <p class="text-xs text-base-content/70 mt-0.5">
                {{ backendStatusText }}
              </p>
            </div>
          </li>

          <!-- Step 2: Database -->
          <li
            class="flex items-start gap-3 p-3.5 rounded-xl border transition-colors"
            :class="stepCardClass(readiness.database.status)"
          >
            <div class="shrink-0 mt-0.5 flex items-center justify-center w-6 h-6">
              <progress
                v-if="readiness.database.status === 'checking'"
                aria-label="Verificando Base de Datos"
                class="startup-spinner"
              ></progress>
              <span
                v-else-if="readiness.database.status === 'ready'"
                class="w-6 h-6 rounded-full bg-success text-success-content flex items-center justify-center"
                aria-hidden="true"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clip-rule="evenodd"
                  />
                </svg>
              </span>
              <span
                v-else-if="readiness.database.status === 'error'"
                class="w-6 h-6 rounded-full bg-error text-error-content flex items-center justify-center font-bold text-xs"
                aria-hidden="true"
              >
                !
              </span>
              <span
                v-else
                class="w-5 h-5 rounded-full border-2 border-base-content/20"
                aria-hidden="true"
              ></span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-base-content">
                  Base de Datos
                </p>
                <span
                  v-if="readiness.database.status === 'ready' && readiness.database.latencyMs !== null"
                  class="badge badge-success badge-soft badge-sm shrink-0 font-medium"
                >
                  {{ formatLatency(readiness.database.latencyMs) }}
                </span>
              </div>
              <p class="text-xs text-base-content/70 mt-0.5">
                {{ databaseStatusText }}
              </p>
            </div>
          </li>
        </ol>

        <p
          v-if="readiness.isChecking && readiness.elapsedSeconds >= 2"
          class="text-xs text-base-content/60 text-center"
        >
          Tiempo transcurrido: {{ readiness.elapsedSeconds }} s
        </p>

        <div
          v-if="readiness.phase === 'ready-hold'"
          class="rounded-xl border border-success/40 bg-success/10 px-4 py-2.5 text-center text-sm font-medium text-base-content"
          role="status"
        >
          ¡Servicios listos! Abriendo inicio de sesión...
        </div>

        <div
          v-if="readiness.hasError"
          class="space-y-3"
          role="alert"
        >
          <p class="text-xs text-error text-center">
            {{ activeErrorMessage }}
          </p>
          <button
            type="button"
            class="btn btn-primary w-full min-h-12"
            @click="emit('retry')"
          >
            Reintentar conexión
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  useSystemReadinessStore,
  type ServiceCheckStatus
} from '@/shared/stores/systemReadiness'

const emit = defineEmits<{
  (e: 'retry'): void
}>()

const readiness = useSystemReadinessStore()

const headingText = computed<string>(() => {
  if (readiness.hasError) {
    return 'No se pudo conectar'
  }
  if (readiness.phase === 'ready-hold') {
    return '¡Todo listo!'
  }
  return 'Preparando la aplicación'
})

const subtitleText = computed<string>(() => {
  if (readiness.hasError) {
    return 'Alguno de los servicios en la nube no respondió a tiempo.'
  }
  if (readiness.phase === 'ready-hold') {
    return 'Ambos servicios respondieron correctamente.'
  }
  return 'Verificando disponibilidad de los servicios en la nube antes de iniciar sesión.'
})

const backendStatusText = computed<string>(() => {
  switch (readiness.backend.status) {
    case 'checking':
      return 'Conectando / despertando servidor...'
    case 'ready':
      return 'Servicio disponible'
    case 'error':
      return readiness.backend.errorMessage || 'Error al conectar con el servidor'
    default:
      return 'Pendiente de verificación'
  }
})

const databaseStatusText = computed<string>(() => {
  switch (readiness.database.status) {
    case 'checking':
      return 'Verificando conexión...'
    case 'ready':
      return 'Conexión verificada'
    case 'error':
      return readiness.database.errorMessage || 'Error al conectar con la base de datos'
    default:
      return 'En espera del servidor...'
  }
})

const activeErrorMessage = computed<string>(() => {
  return (
    readiness.backend.errorMessage ||
    readiness.database.errorMessage ||
    'Verifica tu conexión a internet e intenta nuevamente.'
  )
})

function stepCardClass(status: ServiceCheckStatus): string {
  switch (status) {
    case 'ready':
      return 'border-success/40 bg-success/10'
    case 'checking':
      return 'border-primary/40 bg-primary/5'
    case 'error':
      return 'border-error/40 bg-error/10'
    default:
      return 'border-base-content/10 bg-base-200/50'
  }
}

function formatLatency(ms: number): string {
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(1)} s`
  }
  return `${Math.round(ms)} ms`
}
</script>

<style scoped>
@property --arc-start {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}
@property --arc-end {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}
@property --progress-dash-animation {
  syntax: '*';
  inherits: false;
  initial-value: , startup-progress-dash 3s ease-in-out infinite;
}

progress.startup-spinner:indeterminate::-webkit-progress-bar {
  display: none;
  background: none;
}
progress.startup-spinner:indeterminate::-webkit-progress-value {
  display: none;
  background: none;
}
progress.startup-spinner:indeterminate::-moz-progress-bar {
  display: none;
  background: none;
}
progress.startup-spinner:indeterminate::slider-fill {
  display: none;
  background: none;
}

progress.startup-spinner:indeterminate {
  --_from: calc(90deg + var(--arc-start, 0deg));
  --_to: calc(90deg + var(--arc-end, 158deg));
  --size: 22px;
  --thickness: 3px;
  --spinner-color: var(--color-primary, #4b0082);
  --track-color: color-mix(in oklab, var(--spinner-color) 20%, transparent);
  --spinner-duration: 1.4s;
  --_used-spinner-duration: var(--spinner-duration);

  position: relative;
  display: block;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  appearance: none;
  background: conic-gradient(
      from var(--_from),
      var(--spinner-color) calc(var(--_to) - var(--_from)),
      transparent 0
    )
    var(--track-color);
  animation:
    startup-progress-spin var(--_used-spinner-duration) linear infinite
    var(--progress-dash-animation, );
}

@supports (background-clip: border-area) {
  progress.startup-spinner:indeterminate {
    background-clip: border-area;
    border: var(--thickness) solid transparent;
    background-origin: border-box;
  }
}

@supports not (background-clip: border-area) {
  progress.startup-spinner:indeterminate {
    --clip-boundary: calc(100% - var(--thickness));
    mask-image: radial-gradient(
      farthest-side,
      transparent var(--clip-boundary),
      black var(--clip-boundary)
    );
    border: 0;
  }
}

@media (forced-colors: active) {
  progress.startup-spinner:indeterminate {
    forced-color-adjust: none;
    --spinner-color: CanvasText;
    --track-color: Canvas;
  }
}

@media (prefers-reduced-motion: reduce) {
  progress.startup-spinner:indeterminate {
    --_used-spinner-duration: 6s;
    --progress-dash-animation: ;
    --arc-end: 158deg;
  }
}

@keyframes startup-progress-spin {
  to {
    rotate: 1turn;
  }
}

@keyframes startup-progress-dash {
  from {
    --arc-start: 0deg;
    --arc-end: 3deg;
  }
  50% {
    --arc-start: 100deg;
    --arc-end: 358deg;
  }
  to {
    --arc-start: 360deg;
    --arc-end: 363deg;
  }
}
</style>
