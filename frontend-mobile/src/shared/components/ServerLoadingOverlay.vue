<!--
  Copyright 2026 Collaborative Saving Project.
  All rights reserved.
-->

<script setup lang="ts">
import { useServerStatusStore } from '@/shared/stores/serverStatus';

const serverStatus = useServerStatusStore();

function handleRetry(): void {
  void serverStatus.retry();
}

function handleDismiss(): void {
  serverStatus.dismiss();
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="serverStatus.shouldShowOverlay"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-server-loading-title"
      aria-describedby="mobile-server-loading-desc"
      @click.stop.prevent
      @keydown.stop
    >
      <div
        class="w-full max-w-sm rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700/80 shadow-2xl p-6 text-center space-y-4"
        @click.stop
      >
        <div class="flex justify-center">
          <progress
            :aria-label="
              serverStatus.isRetrying
                ? 'Comprobando estado del servidor'
                : 'Conectando con el servidor'
            "
            class="overlay-spinner"
          ></progress>
        </div>

        <div class="space-y-1.5">
          <h2
            id="mobile-server-loading-title"
            class="text-base font-bold text-slate-900 dark:text-white"
          >
            {{
              serverStatus.isTimeout
                ? 'El servidor está tardando más de lo esperado'
                : 'Conectando con el servidor en la nube...'
            }}
          </h2>

          <p
            id="mobile-server-loading-desc"
            class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
          >
            <template v-if="serverStatus.isRetrying">
              Comprobando estado del servidor para reconectar...
            </template>
            <template v-else-if="serverStatus.isTimeout">
              El contenedor en la nube puede estar iniciando desde reposo o la conexión es inestable.
            </template>
            <template v-else>
              Por favor espera un momento. Esto puede demorar unos segundos si el servicio estaba en reposo.
            </template>
          </p>
        </div>

        <p
          v-if="serverStatus.retryError"
          role="alert"
          class="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300"
        >
          {{ serverStatus.retryError }}
        </p>

        <div
          v-if="serverStatus.isTimeout"
          class="flex items-center justify-center gap-3 pt-1"
        >
          <button
            type="button"
            class="flex-1 min-h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            :disabled="serverStatus.isRetrying"
            @click="handleRetry"
          >
            {{ serverStatus.isRetrying ? 'Reintentando...' : 'Reintentar' }}
          </button>
          <button
            type="button"
            class="min-h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
            :disabled="serverStatus.isRetrying"
            @click="handleDismiss"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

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
  initial-value: , overlay-progress-dash 3s ease-in-out infinite;
}

progress.overlay-spinner:indeterminate::-webkit-progress-bar {
  display: none;
  background: none;
}
progress.overlay-spinner:indeterminate::-webkit-progress-value {
  display: none;
  background: none;
}
progress.overlay-spinner:indeterminate::-moz-progress-bar {
  display: none;
  background: none;
}
progress.overlay-spinner:indeterminate::slider-fill {
  display: none;
  background: none;
}

progress.overlay-spinner:indeterminate {
  --_from: calc(90deg + var(--arc-start, 0deg));
  --_to: calc(90deg + var(--arc-end, 158deg));
  --size: 36px;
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
    overlay-progress-spin var(--_used-spinner-duration) linear infinite
    var(--progress-dash-animation, );
}

@supports (background-clip: border-area) {
  progress.overlay-spinner:indeterminate {
    background-clip: border-area;
    border: var(--thickness) solid transparent;
    background-origin: border-box;
  }
}

@supports not (background-clip: border-area) {
  progress.overlay-spinner:indeterminate {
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
  progress.overlay-spinner:indeterminate {
    forced-color-adjust: none;
    --spinner-color: CanvasText;
    --track-color: Canvas;
  }
}

@media (prefers-reduced-motion: reduce) {
  progress.overlay-spinner:indeterminate {
    --_used-spinner-duration: 6s;
    --progress-dash-animation: ;
    --arc-end: 158deg;
  }
}

@keyframes overlay-progress-spin {
  to {
    rotate: 1turn;
  }
}

@keyframes overlay-progress-dash {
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
