<template>
  <dialog
    :id="modalId"
    ref="dialogRef"
    class="modal"
    :aria-labelledby="titleId"
    @close="handleDialogClose"
    @cancel="handleDialogCancel"
  >
    <div class="modal-box">
      <div class="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 :id="titleId" class="font-bold text-lg">Editar Pago Pendiente</h3>
          <p v-if="payment" class="text-sm text-base-content/70 mt-0.5">
            Socio:
            <span class="font-semibold text-base-content">
              {{ payment.memberName?.trim() || 'Usuario desconocido' }}
            </span>
          </p>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-circle btn-ghost min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
          aria-label="Cerrar modal"
          :disabled="isLoading"
          @click="closeModal"
        >
          ✕
        </button>
      </div>

      <form v-if="payment" novalidate @submit.prevent="handleSubmit">
        <div v-if="submitError" role="alert" class="alert alert-error text-sm mb-4">
          <span>{{ submitError }}</span>
        </div>

        <div class="form-control mb-4">
          <label :for="amountInputId" class="label">
            <span class="label-text">Monto</span>
          </label>
          <input
            :id="amountInputId"
            ref="amountInputRef"
            v-model.number="form.amount"
            type="number"
            min="0.01"
            step="0.01"
            class="input input-bordered w-full tabular-nums"
            :class="{ 'input-error': amountError }"
            :aria-invalid="Boolean(amountError)"
            :aria-describedby="amountError ? amountErrorId : undefined"
            :disabled="isLoading"
            required
            @input="clearAmountError"
          />
          <p v-if="amountError" :id="amountErrorId" class="text-error text-xs mt-1">
            {{ amountError }}
          </p>
        </div>

        <div class="form-control mb-4">
          <label :for="statusSelectId" class="label">
            <span class="label-text">Estado</span>
          </label>
          <select
            :id="statusSelectId"
            v-model="form.status"
            class="select select-bordered w-full"
            :disabled="isLoading"
            required
          >
            <option value="pending">Pendiente</option>
            <option value="approved">Aprobado</option>
            <option value="rejected">Rechazado</option>
            <option value="paid">Pagado</option>
          </select>
        </div>

        <div class="form-control mb-6">
          <label :for="notesTextareaId" class="label">
            <span class="label-text">Notas</span>
          </label>
          <textarea
            :id="notesTextareaId"
            v-model="form.notes"
            rows="3"
            class="textarea textarea-bordered w-full"
            placeholder="Observaciones opcionales"
            :disabled="isLoading"
          ></textarea>
        </div>

        <div class="modal-action">
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="isLoading"
            @click="closeModal"
          >
            Cancelar
          </button>
          <button type="submit" class="btn btn-primary" :disabled="isLoading">
            <span
              v-if="isLoading"
              class="loading loading-spinner loading-sm"
              aria-hidden="true"
            ></span>
            {{ isLoading ? 'Guardando...' : 'Guardar Cambios' }}
          </button>
        </div>
      </form>
    </div>
    <form method="dialog" class="modal-backdrop">
      <button type="submit" aria-label="Cerrar modal" :disabled="isLoading">Cerrar</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { PendingPayment } from '@/api/pending-payments.api'
import { usePendingPaymentsStore } from '../stores/pendingPaymentsStore'

const props = defineProps<{
  modalId: string
  payment: PendingPayment | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated'): void
}>()

const store = usePendingPaymentsStore()

const dialogRef = ref<HTMLDialogElement | null>(null)
const amountInputRef = ref<HTMLInputElement | null>(null)

const titleId = computed(() => `${props.modalId}-title`)
const amountInputId = computed(() => `${props.modalId}-amount`)
const amountErrorId = computed(() => `${props.modalId}-amount-error`)
const statusSelectId = computed(() => `${props.modalId}-status`)
const notesTextareaId = computed(() => `${props.modalId}-notes`)

const form = ref({
  amount: 0,
  status: 'pending' as 'pending' | 'approved' | 'rejected' | 'paid',
  notes: '' as string | null
})

const isLoading = ref(false)
const amountError = ref<string | null>(null)
const submitError = ref<string | null>(null)

const resetFeedback = () => {
  amountError.value = null
  submitError.value = null
}

watch(
  () => props.payment,
  (newVal) => {
    resetFeedback()
    if (newVal) {
      form.value = {
        amount: newVal.amount,
        status: newVal.status,
        notes: newVal.notes || ''
      }
    }
  },
  { immediate: true }
)

const clearAmountError = () => {
  if (amountError.value && Number.isFinite(form.value.amount) && form.value.amount > 0) {
    amountError.value = null
  }
}

const closeModal = () => {
  if (isLoading.value) return
  if (dialogRef.value?.open) {
    dialogRef.value.close()
  } else {
    resetFeedback()
    emit('close')
  }
}

const handleDialogClose = () => {
  resetFeedback()
  emit('close')
}

const handleDialogCancel = (event: Event) => {
  if (isLoading.value) {
    event.preventDefault()
  }
}

const handleSubmit = async () => {
  if (!props.payment || isLoading.value) return

  submitError.value = null
  if (!Number.isFinite(form.value.amount) || form.value.amount <= 0) {
    amountError.value = 'Ingresa un monto mayor a 0.'
    amountInputRef.value?.focus()
    return
  }

  amountError.value = null
  isLoading.value = true
  try {
    await store.updatePayment(props.payment.id, {
      amount: form.value.amount,
      status: form.value.status,
      notes: form.value.notes?.trim() ? form.value.notes.trim() : null
    })
    if (dialogRef.value?.open) {
      dialogRef.value.close()
    } else {
      resetFeedback()
      emit('close')
    }
    emit('updated')
  } catch (err) {
    submitError.value =
      err instanceof Error && err.message
        ? err.message
        : 'No se pudieron guardar los cambios. Intenta de nuevo.'
  } finally {
    isLoading.value = false
  }
}

defineExpose({
  open() {
    resetFeedback()
    if (dialogRef.value && !dialogRef.value.open) {
      dialogRef.value.showModal()
    }
  }
})
</script>
