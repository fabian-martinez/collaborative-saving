<template>
  <dialog class="modal modal-bottom sm:modal-middle" :class="{ 'modal-open': visible }">
    <div class="modal-box w-full sm:w-11/12 max-h-[90dvh] overflow-y-auto overscroll-contain relative">
      <button type="button" class="btn btn-circle btn-ghost min-h-11 min-w-11 absolute right-2 top-2" @click="closeModal" aria-label="Cerrar modal">✕</button>
      <h3 class="font-bold text-xl sm:text-2xl mb-2 pr-10">Editar Pago de Préstamo</h3>
      <p class="mb-6 text-sm sm:text-base text-base-content/70">Ajuste el abono a capital para recalcular el pago total.</p>

      <div v-if="due && due.details">
        <div class="space-y-4">
          <!-- Abono a Capital (Editable) -->
          <div class="form-control">
            <div class="flex flex-wrap justify-between items-center gap-2 mb-1">
              <label class="label p-0">
                <span class="label-text text-base sm:text-lg">Abono a Capital</span>
              </label>
              <button
                type="button"
                @click="liquidateTotal"
                class="btn btn-sm min-h-11 btn-outline btn-secondary font-semibold"
                :disabled="editablePrincipal >= originalOutstandingBalance"
              >
                Liquidar saldo total
              </button>
            </div>
            <input
              type="text"
              :value="principalDisplay"
              @input="onPrincipalInput"
              @blur="onPrincipalBlur"
              class="input input-bordered input-lg w-full font-mono text-right"
            />
          </div>

          <!-- Intereses (Fijo) -->
          <div class="form-control">
            <label class="label">
              <span class="label-text text-base sm:text-lg">Intereses (Fijo)</span>
            </label>
            <input type="text" :value="due.details.interest?.toFixed(2) || '0.00'" class="input input-bordered input-lg w-full bg-base-200 font-mono text-right" readonly />
          </div>
        </div>

        <!-- Alerta de saldo residual insignificante -->
        <div
          v-if="hasInsignificantResidual"
          class="alert alert-warning text-xs py-2 px-3 flex flex-wrap justify-between items-center gap-2 mt-3 shadow-sm"
        >
          <div class="flex items-center gap-1.5">
            <span>⚠️</span>
            <span>
              Quedará un saldo residual de
              <strong>{{ formatCurrency(newOutstandingBalance) }}</strong>.
            </span>
          </div>
          <button
            type="button"
            class="btn btn-sm min-h-11 btn-warning font-semibold shrink-0"
            @click="liquidateTotal"
          >
            Liquidar total
          </button>
        </div>

        <!-- Recalculo -->
        <div class="mt-6 p-4 bg-primary/10 rounded-box text-center">
          <p class="text-sm opacity-70">El nuevo saldo del préstamo será:</p>
          <p class="font-bold text-2xl font-mono text-primary tabular-nums">{{ formatCurrency(newOutstandingBalance) }}</p>
        </div>
      </div>

      <div class="modal-action flex flex-wrap justify-end gap-2">
        <button type="button" class="btn btn-ghost min-h-11" @click="closeModal">Cancelar</button>
        <button type="button" class="btn btn-primary min-h-11" @click="saveChanges">
          Guardar Cambios ({{ formatCurrency(totalPayment) }})
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button aria-label="Cerrar modal" @click="closeModal">close</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed, toRefs } from 'vue'
import type { MemberDue } from '@/api/members.api'
import { formatCurrency, formatMoneyInput, parseMoneyInput } from '@/shared/utils/formatters'

const props = defineProps<{
  visible: boolean
  due: MemberDue | null
}>()

const emit = defineEmits<{
  close: []
  save: [amount: number]
}>()

const { due } = toRefs(props)
const editablePrincipal = ref(0)
const principalDisplay = ref('')

const originalOutstandingBalance = computed(() => {
  if (!due.value || !due.value.details) return 0
  return due.value.details.outstanding_balance || 0
})

watch(due, (newDue) => {
  if (newDue && newDue.details) {
    editablePrincipal.value = newDue.details.principal || 0
    principalDisplay.value = formatMoneyInput(newDue.details.principal || 0)
  }
}, { immediate: true })

watch(editablePrincipal, (newValue) => {
  principalDisplay.value = formatMoneyInput(newValue);
});

function onPrincipalInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const rawValue = target.value;
  
  if (rawValue === '') {
    principalDisplay.value = '';
    editablePrincipal.value = 0;
    return;
  }

  const cleaned = rawValue.replace(/[^\d.,]/g, '');
  principalDisplay.value = cleaned;
  
  const parsed = parseMoneyInput(cleaned);
  editablePrincipal.value = parsed;
}

function onPrincipalBlur() {
  const parsed = parseMoneyInput(principalDisplay.value);
  editablePrincipal.value = parsed;
  principalDisplay.value = formatMoneyInput(parsed);
}

watch(editablePrincipal, (newValue) => {
  if (newValue < 0) {
    editablePrincipal.value = 0
  }
  if (newValue > originalOutstandingBalance.value) {
    editablePrincipal.value = originalOutstandingBalance.value
  }
})

const interest = computed(() => {
  return due.value?.details?.interest || 0
})

const totalPayment = computed(() => {
  return (Number(editablePrincipal.value) || 0) + interest.value
})

const newOutstandingBalance = computed(() => {
  if (!due.value || !due.value.details) return 0
  return originalOutstandingBalance.value - (Number(editablePrincipal.value) || 0)
})

const hasInsignificantResidual = computed(() => {
  return newOutstandingBalance.value > 0.001 && newOutstandingBalance.value <= 10
})

function liquidateTotal() {
  editablePrincipal.value = originalOutstandingBalance.value
  principalDisplay.value = formatMoneyInput(originalOutstandingBalance.value)
}

function closeModal() {
  emit('close')
}

function saveChanges() {
  emit('save', totalPayment.value)
  closeModal()
}
</script>

