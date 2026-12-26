<template>
  <dialog class="modal modal-bottom sm:modal-middle" :class="{ 'modal-open': visible }">
    <div class="modal-box w-full sm:w-11/12 max-h-[90dvh] overflow-y-auto overscroll-contain relative">
      <button type="button" class="btn btn-circle btn-ghost min-h-11 min-w-11 absolute right-2 top-2" @click="closeModal" aria-label="Cerrar modal">✕</button>
      <h3 class="font-bold text-xl sm:text-2xl mb-2 pr-10">{{ title }}</h3>
      <p class="mb-6 text-sm sm:text-base text-base-content/70">{{ subtitle }}</p>

      <div class="space-y-4">
        <!-- Description -->
        <div class="form-control">
          <label class="label">
            <span class="label-text text-base sm:text-lg">Descripción</span>
          </label>
          <input type="text" v-model="editableDescription" class="input input-bordered input-lg w-full" />
        </div>

        <!-- Amount -->
        <div class="form-control">
          <label class="label">
            <span class="label-text text-base sm:text-lg">Monto</span>
          </label>
          <input
            type="text"
            :value="amountDisplay"
            @input="onAmountInput"
            @blur="onAmountBlur"
            class="input input-bordered input-lg w-full font-mono text-right"
          />
        </div>
      </div>

      <div class="modal-action flex flex-wrap justify-end gap-2">
        <button type="button" class="btn btn-ghost min-h-11" @click="closeModal">Cancelar</button>
        <button type="button" class="btn btn-primary min-h-11" @click="saveChanges" :disabled="!isFormValid">
          Guardar Cambios
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button @click="closeModal" aria-label="Cerrar modal">close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { formatMoneyInput, parseMoneyInput } from '@/shared/utils/formatters'

const props = defineProps<{
  visible: boolean
  initialData: { description: string; amount: number } | null
}>()

const emit = defineEmits<{
  close: []
  save: [data: { description: string; amount: number }]
}>()

const editableDescription = ref('')
const editableAmount = ref(0)
const amountDisplay = ref('')

const isFormValid = computed(() => {
  return editableDescription.value.trim() !== '' && editableAmount.value > 0
})

const title = computed(() => props.initialData ? 'Editar Aporte' : 'Añadir Otro Pago')
const subtitle = computed(() => props.initialData ? 'Ajuste la descripción o el monto.' : 'Ingrese los detalles del nuevo pago.')

watch(() => props.initialData, (newData) => {
  if (newData) {
    editableDescription.value = newData.description
    editableAmount.value = newData.amount
    amountDisplay.value = formatMoneyInput(newData.amount)
  } else {
    // Reset for creation
    editableDescription.value = ''
    editableAmount.value = 0
    amountDisplay.value = formatMoneyInput(0)
  }
}, { immediate: true, deep: true })

watch(editableAmount, (newValue) => {
  amountDisplay.value = formatMoneyInput(newValue)
})

function onAmountInput(event: Event) {
  const target = event.target as HTMLInputElement
  const rawValue = target.value
  
  if (rawValue === '') {
    amountDisplay.value = ''
    editableAmount.value = 0
    return
  }

  const cleaned = rawValue.replace(/[^\d.,]/g, '')
  amountDisplay.value = cleaned
  
  const parsed = parseMoneyInput(cleaned)
  editableAmount.value = parsed
}

function onAmountBlur() {
  const parsed = parseMoneyInput(amountDisplay.value)
  editableAmount.value = parsed
  amountDisplay.value = formatMoneyInput(parsed)
}

function closeModal() {
  emit('close')
}

function saveChanges() {
  if (!isFormValid.value) return
  emit('save', { 
    description: editableDescription.value, 
    amount: Number(editableAmount.value) || 0 
  })
  closeModal()
}
</script>

