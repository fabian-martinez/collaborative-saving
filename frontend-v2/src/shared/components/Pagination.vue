<template>
  <nav
    v-if="totalPages > 1"
    aria-label="Paginación"
    class="flex flex-col items-center gap-2 w-full max-w-full min-w-0"
  >
    <div class="join max-w-full">
      <button
        type="button"
        @click="$emit('page-change', page - 1)"
        :disabled="page <= 1"
        aria-label="Página anterior"
        class="join-item btn min-h-11 px-3 sm:px-4 gap-1"
      >
        <NavArrowLeft class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Anterior</span>
      </button>

      <span
        class="join-item btn btn-disabled min-h-11 px-3 sm:px-4 text-on-surface! bg-surface-container-low! border-outline-variant/60! tabular-nums"
        aria-live="polite"
      >
        <span class="sm:hidden">{{ page }} / {{ totalPages }}</span>
        <span class="hidden sm:inline">
          Página {{ page }} de {{ totalPages }} ({{ startIndex }}-{{ endIndex }} de {{ total }})
        </span>
      </span>

      <button
        type="button"
        @click="$emit('page-change', page + 1)"
        :disabled="page >= totalPages"
        aria-label="Página siguiente"
        class="join-item btn min-h-11 px-3 sm:px-4 gap-1"
      >
        <span>Siguiente</span>
        <NavArrowRight class="w-4 h-4 shrink-0" aria-hidden="true" />
      </button>
    </div>

    <p class="text-xs text-on-surface-variant sm:hidden tabular-nums">
      Mostrando {{ startIndex }}–{{ endIndex }} de {{ total }}
    </p>
  </nav>
</template>

<script setup lang="ts">
import { NavArrowLeft, NavArrowRight } from 'iconoir-vue/regular'

defineProps<{
  page: number
  totalPages: number
  total: number
  startIndex: number
  endIndex: number
}>()

defineEmits<{
  'page-change': [page: number]
}>()
</script>

