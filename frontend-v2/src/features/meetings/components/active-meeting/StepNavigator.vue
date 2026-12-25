<template>
  <nav
    aria-label="Pasos de la reunión activa"
    class="step-navigator card bg-base-100 border border-outline-variant/50 shadow-xs rounded-xl min-w-0"
  >
    <div class="card-body p-1.5 min-w-0">
      <div class="flex flex-nowrap items-center gap-1 overflow-x-auto w-full min-w-0 step-nav-scroller">
        <button
          v-for="step in steps"
          :key="step.number"
          type="button"
          :aria-current="currentStep === step.number ? 'step' : undefined"
          class="flex-1 min-w-fit min-h-11 px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          :class="getStepButtonClass(step.number)"
          :data-test="`step-nav-btn-${step.number}`"
          @click="handleStepClick(step.number)"
        >
          <span
            v-if="currentStep === step.number"
            class="w-5 h-5 rounded-full bg-white text-teal-700 flex items-center justify-center text-[11px] font-bold shrink-0"
          >
            {{ step.number }}
          </span>
          <Check
            v-else-if="isStepCompleted(step.number)"
            class="w-4 h-4 text-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <span
            v-else
            class="w-5 h-5 rounded-full border border-current/30 flex items-center justify-center text-[10px] font-bold shrink-0"
          >
            {{ step.number }}
          </span>
          <span>{{ step.name }}</span>
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check } from 'iconoir-vue/regular'

const props = defineProps<{
  currentStep: number
}>()

const emit = defineEmits<{
  stepChange: [step: number]
}>()

const steps = computed(() => [
  { number: 1, name: 'Cobranzas' },
  { number: 2, name: 'Revalorización' },
  { number: 3, name: 'Compra Acciones' },
  { number: 4, name: 'Modificar Acciones' },
  { number: 5, name: 'Desembolsos' },
])

function isStepCompleted(stepNumber: number): boolean {
  return stepNumber < props.currentStep
}

function getStepButtonClass(stepNumber: number): string {
  if (props.currentStep === stepNumber) {
    return 'bg-teal-700 text-white shadow-xs'
  }
  if (isStepCompleted(stepNumber)) {
    return 'text-emerald-700 hover:bg-emerald-50'
  }
  return 'text-on-surface-variant hover:text-on-surface hover:bg-base-200/70'
}

function handleStepClick(stepNumber: number) {
  emit('stepChange', stepNumber)
}
</script>

<style scoped>
.step-nav-scroller {
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.step-nav-scroller::-webkit-scrollbar {
  display: none;
}
</style>
