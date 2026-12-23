<template>
  <Modal
    :show="visible"
    :title="modalTitle"
    max-width="max-w-lg"
    @close="$emit('close')"
  >
    <OperationGuard operation-name="Editar condiciones de préstamo" mode="replace">
      <div v-if="error" role="alert" class="alert alert-error text-sm mb-4">
        <span>{{ error }}</span>
      </div>

      <form v-if="loan" :id="formId" @submit.prevent="handleSubmit" class="space-y-4">
        <div class="form-control">
          <label class="label" :for="`${formId}-interest-rate`">
            <span class="label-text font-medium">Tasa de interés (%)</span>
          </label>
          <input
            :id="`${formId}-interest-rate`"
            v-model.number="form.interest_rate"
            type="number"
            inputmode="decimal"
            step="0.01"
            min="0"
            required
            class="input input-bordered w-full min-h-11"
          />
        </div>

        <div class="form-control">
          <label class="label" :for="`${formId}-monthly-payment`">
            <span class="label-text font-medium">Cuota mensual</span>
          </label>
          <input
            :id="`${formId}-monthly-payment`"
            v-model.number="form.monthly_payment_amount"
            type="number"
            inputmode="numeric"
            step="1"
            min="0"
            required
            class="input input-bordered w-full min-h-11"
          />
        </div>

        <div class="form-control">
          <label class="label" :for="`${formId}-term`">
            <span class="label-text font-medium">Plazo (meses)</span>
          </label>
          <input
            :id="`${formId}-term`"
            v-model.number="form.term"
            type="number"
            inputmode="numeric"
            step="1"
            min="1"
            required
            class="input input-bordered w-full min-h-11"
          />
        </div>
      </form>
    </OperationGuard>

    <template #footer>
      <div class="flex flex-col-reverse sm:flex-row justify-end gap-2 w-full">
        <button
          type="button"
          class="btn btn-ghost min-h-11"
          :disabled="saving"
          @click="$emit('close')"
        >
          Cancelar
        </button>
        <OperationGuard operation-name="Editar condiciones de préstamo" mode="hide">
          <button
            v-if="loan"
            type="submit"
            :form="formId"
            class="btn btn-primary min-h-11"
            :disabled="saving"
          >
            {{ saving ? 'Guardando...' : 'Guardar cambios' }}
          </button>
        </OperationGuard>
      </div>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch, useId } from 'vue'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import { loansApi } from '@/api/loans.api'
import type { Loan } from '@/api/members.api'

const props = defineProps<{
  visible: boolean
  loan: Loan | null
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

const formId = useId()
const saving = ref(false)
const error = ref<string | null>(null)

const modalTitle = computed(() =>
  props.loan ? `Editar Condiciones — ${props.loan.loan_type}` : 'Editar Condiciones'
)

const form = reactive({
  interest_rate: 0,
  monthly_payment_amount: 0,
  term: 1
})

watch(
  () => props.loan,
  (loan) => {
    if (loan) {
      form.interest_rate = loan.interest_rate
      form.monthly_payment_amount = loan.monthly_payment_amount
      form.term = loan.term
      error.value = null
    }
  },
  { immediate: true }
)

async function handleSubmit() {
  if (!props.loan) return
  saving.value = true
  error.value = null
  try {
    await loansApi.updateLoanTerms(props.loan.id, {
      interest_rate: form.interest_rate,
      monthly_payment_amount: form.monthly_payment_amount,
      term: form.term
    })
    emit('saved')
    emit('close')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Error al actualizar las condiciones del préstamo'
  } finally {
    saving.value = false
  }
}
</script>
