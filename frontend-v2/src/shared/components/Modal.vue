<template>
  <dialog
    v-if="show"
    class="modal modal-bottom sm:modal-middle"
    :class="{ 'modal-open': show }"
    :aria-labelledby="titleId"
    @click.self="$emit('close')"
  >
    <div
      :class="[
        'modal-box w-full sm:w-11/12 min-w-0 max-h-[90dvh] flex flex-col p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] overscroll-contain',
        maxWidth,
      ]"
      @click.stop
    >
      <button
        type="button"
        @click="$emit('close')"
        class="btn btn-circle btn-ghost min-h-11 min-w-11 absolute right-2 top-2 text-on-surface-variant"
        aria-label="Cerrar modal"
      >
        <Xmark class="w-5 h-5" aria-hidden="true" />
      </button>

      <h3 :id="titleId" class="font-bold text-lg text-on-surface pr-12 mb-3 shrink-0">
        {{ title }}
      </h3>

      <div class="w-full max-w-full min-w-0 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <slot></slot>
      </div>

      <div v-if="$slots.footer" class="modal-action shrink-0 mt-4 flex-wrap gap-2">
        <slot name="footer"></slot>
      </div>
    </div>

    <form method="dialog" class="modal-backdrop" @click="$emit('close')">
      <button type="button" aria-label="Cerrar modal">Cerrar</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { watch, onUnmounted, useId } from 'vue'
import { Xmark } from 'iconoir-vue/regular'

const props = withDefaults(
  defineProps<{
    show: boolean
    title: string
    maxWidth?: string
  }>(),
  {
    maxWidth: 'max-w-2xl',
  }
)

const emit = defineEmits<{
  close: []
}>()

const titleId = useId()

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.show) {
    emit('close')
  }
}

watch(
  () => props.show,
  (val: boolean) => {
    if (typeof window === 'undefined') return
    if (val) {
      window.addEventListener('keydown', handleKeydown)
    } else {
      window.removeEventListener('keydown', handleKeydown)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>
