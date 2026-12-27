<!--
  Copyright 2026 Collaborative Saving Project.
  All rights reserved.
-->

<script setup lang="ts">
import { computed } from 'vue';
import {
  useSystemReadinessStore,
  type ServiceCheckStatus,
} from '@/shared/stores/systemReadiness';

const emit = defineEmits<{
  (e: 'retry'): void;
}>();

const readiness = useSystemReadinessStore();

const headingText = computed<string>(() => {
  if (readiness.hasError) {
    return 'Sin conexión temporal';
  }
  if (readiness.phase === 'ready-hold') {
    return '¡Todo listo!';
  }
  return 'Preparando servicios...';
});

const subtitleText = computed<string>(() => {
  if (readiness.hasError) {
    return 'Alguno de los servicios en la nube no respondió a tiempo.';
  }
  if (readiness.phase === 'ready-hold') {
    return 'Ambos servicios respondieron correctamente.';
  }
  return 'Comprobando servidor y base de datos antes de abrir la aplicación.';
});

const backendStatusText = computed<string>(() => {
  switch (readiness.backend.status) {
    case 'checking':
      return 'Conectando / despertando servidor...';
    case 'ready':
      return 'En línea';
    case 'error':
      return readiness.backend.errorMessage || 'Error al conectar con el servidor';
    default:
      return 'Pendiente de verificación';
  }
});

const databaseStatusText = computed<string>(() => {
  switch (readiness.database.status) {
    case 'checking':
      return 'Verificando conexión...';
    case 'ready':
      return 'Conexión verificada';
    case 'error':
      return readiness.database.errorMessage || 'Error al conectar con la base de datos';
    default:
      return 'En espera del servidor...';
  }
});

const activeErrorMessage = computed<string>(() => {
  return (
    readiness.backend.errorMessage ||
    readiness.database.errorMessage ||
    'Verifica tu conexión a internet e intenta nuevamente.'
  );
});

function stepCardClass(status: ServiceCheckStatus): string {
  switch (status) {
    case 'ready':
      return 'border-emerald-500/40 bg-emerald-500/10';
    case 'checking':
      return 'border-emerald-500/30 bg-white dark:bg-slate-950/70';
    case 'error':
      return 'border-rose-500/45 bg-rose-500/10';
    default:
      return 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50';
  }
}

function formatLatency(ms: number): string {
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(1)} s`;
  }
  return `${Math.round(ms)} ms`;
}
</script>

<template>
  <main
    class="min-h-dvh w-full flex flex-col items-center justify-center p-5 pt-safe pb-safe bg-[#f4f6fa] dark:bg-[#080e22] text-slate-900 dark:text-slate-100"
    aria-labelledby="mobile-startup-title"
  >
    <div class="w-full max-w-sm space-y-6">
      <!-- Brand / Header -->
      <div class="text-center space-y-2">
        <div
          class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5 mx-auto shadow-xl shadow-emerald-950/30 dark:shadow-emerald-950/60 flex items-center justify-center"
          aria-hidden="true"
        >
          <div class="w-full h-full bg-white dark:bg-slate-950 rounded-[14px] flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-8 h-8 text-emerald-600 dark:text-emerald-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>
        <h1
          id="mobile-startup-title"
          class="text-2xl font-black text-slate-900 dark:text-white tracking-tight"
        >
          Mi Fondo
        </h1>
        <p class="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {{ headingText }}
        </p>
        <p class="text-xs text-slate-500 dark:text-slate-400">
          {{ subtitleText }}
        </p>
      </div>

      <!-- Status Checklist Card -->
      <div class="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 shadow-xl shadow-slate-900/5 dark:shadow-black/30 space-y-3">
        <ol class="space-y-2.5" aria-label="Estado de servicios de inicio">
          <!-- Step 1: Backend API -->
          <li
            class="flex items-start gap-3 p-3 rounded-xl border transition-colors"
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
                class="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center"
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
                class="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-xs"
                aria-hidden="true"
              >
                !
              </span>
              <span
                v-else
                class="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600"
                aria-hidden="true"
              ></span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Servidor Backend
                </p>
                <span
                  v-if="readiness.backend.status === 'ready' && readiness.backend.latencyMs !== null"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0"
                >
                  {{ formatLatency(readiness.backend.latencyMs) }}
                </span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{ backendStatusText }}
              </p>
            </div>
          </li>

          <!-- Step 2: Database -->
          <li
            class="flex items-start gap-3 p-3 rounded-xl border transition-colors"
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
                class="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center"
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
                class="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-xs"
                aria-hidden="true"
              >
                !
              </span>
              <span
                v-else
                class="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-slate-600"
                aria-hidden="true"
              ></span>
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Base de Datos
                </p>
                <span
                  v-if="readiness.database.status === 'ready' && readiness.database.latencyMs !== null"
                  class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0"
                >
                  {{ formatLatency(readiness.database.latencyMs) }}
                </span>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {{ databaseStatusText }}
              </p>
            </div>
          </li>
        </ol>

        <p
          v-if="readiness.isChecking && readiness.elapsedSeconds >= 2"
          class="text-xs text-slate-500 dark:text-slate-400 text-center py-1.5 rounded-lg bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
        >
          Tiempo transcurrido: {{ readiness.elapsedSeconds }} s
        </p>

        <div
          v-if="readiness.phase === 'ready-hold'"
          class="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          role="status"
        >
          ¡Servicios listos! Abriendo inicio de sesión...
        </div>

        <div v-if="readiness.hasError" class="space-y-3" role="alert">
          <p class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 text-center">
            {{ activeErrorMessage }}
          </p>
          <button
            type="button"
            class="w-full min-h-12 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold text-sm shadow-lg shadow-emerald-950/30 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            @click="emit('retry')"
          >
            Reintentar conexión
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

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
  initial-value: , mobile-startup-dash 3s ease-in-out infinite;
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
  --spinner-color: #10b981;
  --track-color: rgba(16, 185, 129, 0.2);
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
    mobile-startup-spin var(--_used-spinner-duration) linear infinite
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

@keyframes mobile-startup-spin {
  to {
    rotate: 1turn;
  }
}

@keyframes mobile-startup-dash {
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
