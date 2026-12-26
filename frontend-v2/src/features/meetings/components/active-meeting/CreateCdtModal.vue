<template>
  <dialog v-if="visible" class="modal modal-bottom sm:modal-middle" :class="{ 'modal-open': visible }">
    <div class="modal-box w-full sm:w-11/12 max-h-[90dvh] overflow-y-auto overscroll-contain relative">
      <button type="button" class="btn btn-circle btn-ghost min-h-11 min-w-11 absolute right-2 top-2" @click="$emit('cancel')" aria-label="Cerrar modal">✕</button>
      <h3 class="font-bold text-xl sm:text-2xl mb-2 text-center pr-10">Crear CDT</h3>
      <p class="mb-6 text-sm sm:text-base text-base-content/70 text-center">
        Selecciona el socio, ingresa el monto del CDT y el plazo en meses.
      </p>
      <form @submit.prevent="handleSave" class="space-y-4">
        <!-- Socio (Solo lectura) -->
        <div class="form-control">
          <label class="label">
            <span class="label-text text-base sm:text-lg">Socio</span>
          </label>
          <input
            :value="memberName"
            type="text"
            class="input input-bordered input-lg w-full"
            disabled
            required
          />
        </div>

        <!-- Monto -->
        <div class="form-control">
          <label class="label">
            <span class="label-text text-base sm:text-lg">Monto</span>
          </label>
          <input
            :value="amountDisplay"
            @input="onAmountInput"
            @blur="onAmountBlur"
            type="text"
            class="input input-bordered input-lg w-full font-mono text-right"
            placeholder="Monto a invertir"
            required
          />
        </div>
        <!-- Plazo -->
        <div class="form-control">
          <label class="label">
            <span class="label-text text-base sm:text-lg">Plazo (meses)</span>
          </label>
          <input v-model.number="form.termMonths" type="number" min="1" max="60" step="1" class="input input-bordered input-lg w-full font-mono text-right" required />
          <label class="label">
            <span class="label-text-alt text-warning flex items-center gap-1"><span class="font-bold">1.5% interés fijo</span> de rendimiento.</span>
          </label>
        </div>
        <!-- Feedback de error -->
        <div v-if="errorMsg" class="alert alert-error mt-2">{{ errorMsg }}</div>
        <!-- Acciones -->
        <div class="modal-action flex flex-wrap justify-end gap-2 mt-6">
          <button type="button" class="btn btn-ghost min-h-11" @click="$emit('cancel')">Cancelar</button>
          <button type="submit" class="btn btn-primary min-h-11" :disabled="!canSave">
            Crear
          </button>
        </div>
      </form>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button aria-label="Cerrar modal" @click="$emit('cancel')">close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { Member } from '@/api/members.api'
import { formatMoneyInput, parseMoneyInput } from '@/shared/utils/formatters'

interface LocalLineCdt {
  isCdt: true
  memberId: string
  amount: number
  termMonths: number
  stockId: 'CDT'
  quantity: 1
}

const props = defineProps<{
  visible: boolean
  members: Member[]
  memberId?: string
}>()

const emit = defineEmits<{
  save: [line: LocalLineCdt]
  cancel: []
}>()

const form = ref<{
  memberId: string
  amount: number
  termMonths: number
}>({
  memberId: '',
  amount: 0,
  termMonths: 6,
})

const amountDisplay = ref('')
const errorMsg = ref('')

const memberName = computed(() => {
  const m = props.members.find(member => member.id === props.memberId)
  return m ? m.name : ''
})

watch(() => props.memberId, (newId) => {
  form.value.memberId = newId || ''
}, { immediate: true })

watch(() => props.visible, (val) => {
  if (val) {
    form.value = {
      memberId: props.memberId || '',
      amount: 0,
      termMonths: 6,
    }
    amountDisplay.value = ''
    errorMsg.value = ''
  }
})

watch(() => form.value.amount, (newValue) => {
  amountDisplay.value = formatMoneyInput(newValue || 0);
});

function onAmountInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const rawValue = target.value;
  
  if (rawValue === '') {
    amountDisplay.value = '';
    form.value.amount = 0;
    return;
  }

  const cleaned = rawValue.replace(/[^\d.,]/g, '');
  amountDisplay.value = cleaned;
  
  const parsed = parseMoneyInput(cleaned);
  form.value.amount = parsed;
}

function onAmountBlur() {
  const parsed = parseMoneyInput(amountDisplay.value);
  form.value.amount = parsed;
  amountDisplay.value = formatMoneyInput(parsed);
}

const canSave = computed(() => {
  return (
    form.value.memberId &&
    form.value.amount > 0 &&
    form.value.termMonths > 0 &&
    Number.isInteger(form.value.termMonths)
  )
})

function handleSave() {
  errorMsg.value = ''
  if (!canSave.value) {
    errorMsg.value = 'Completa todos los campos correctamente.'
    return
  }
  
  const line: LocalLineCdt = {
    isCdt: true,
    memberId: form.value.memberId,
    amount: form.value.amount,
    termMonths: form.value.termMonths,
    stockId: 'CDT',
    quantity: 1,
  }
  
  emit('save', line)
}
</script>
