<template>
  <div class="p-4 sm:p-6 lg:p-8 space-y-6">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">Pagos Pendientes</h1>
        <p class="text-base-content/70">Gestiona los pagos pendientes, aprobados o rechazados.</p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-primary"
          :disabled="store.isLoading"
          :aria-busy="store.isLoading"
          @click="loadData"
        >
          <Refresh
            class="w-5 h-5"
            :class="{ 'animate-spin': store.isLoading }"
            aria-hidden="true"
          />
          {{ store.isLoading ? 'Actualizando...' : 'Actualizar' }}
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="bg-base-200 p-4 rounded-lg flex flex-col sm:flex-row gap-4">
      <div class="form-control w-full sm:max-w-xs">
        <label for="pending-payments-status-filter" class="label">
          <span class="label-text">Estado</span>
        </label>
        <select
          id="pending-payments-status-filter"
          v-model="filters.status"
          class="select select-bordered w-full"
          @change="loadData"
        >
          <option value="">Todos</option>
          <option value="pending">Pendientes</option>
          <option value="approved">Aprobados</option>
          <option value="rejected">Rechazados</option>
          <option value="paid">Pagados</option>
        </select>
      </div>

      <div class="form-control w-full sm:max-w-xs">
        <label for="pending-payments-type-filter" class="label">
          <span class="label-text">Tipo</span>
        </label>
        <select
          id="pending-payments-type-filter"
          v-model="filters.type"
          class="select select-bordered w-full"
          @change="loadData"
        >
          <option value="">Todos</option>
          <option value="dividend">Dividendo</option>
          <option value="stock_withdrawal">Retiro de Acciones</option>
          <option value="loan">Préstamo</option>
          <option value="partial_settlement">Liquidación Parcial</option>
          <option value="other">Otro</option>
        </select>
      </div>
    </div>

    <!-- Error state -->
    <ErrorMessage
      v-if="store.error"
      :error="store.error"
      title="No se pudieron cargar los pagos pendientes"
      :retry="loadData"
    />

    <!-- Loading state -->
    <div
      v-if="store.isLoading && store.payments.length === 0"
      role="status"
      class="flex justify-center p-8"
    >
      <span class="loading loading-spinner loading-lg text-primary" aria-hidden="true"></span>
      <span class="sr-only">Cargando pagos pendientes...</span>
    </div>

    <!-- Table -->
    <div
      v-else-if="!store.error"
      class="overflow-x-auto bg-base-100 rounded-box border border-base-200"
    >
      <table class="table w-full">
        <caption class="sr-only">
          Listado de pagos pendientes
        </caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Miembro</th>
            <th scope="col">Tipo</th>
            <th scope="col">Monto</th>
            <th scope="col">Estado</th>
            <th scope="col">Notas</th>
            <th scope="col" class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="store.payments.length === 0">
            <td colspan="7" class="text-center py-8 text-base-content/70">
              <p>No hay pagos que coincidan con los filtros actuales.</p>
              <button
                v-if="hasActiveFilters"
                type="button"
                class="btn btn-sm btn-ghost mt-2"
                @click="resetFilters"
              >
                Ver todos los pagos
              </button>
            </td>
          </tr>
          <tr v-for="payment in store.payments" :key="payment.id" class="hover">
            <td class="whitespace-nowrap">{{ formatDate(payment.createdAt) }}</td>
            <td>
              <div class="font-bold">{{ getMemberDisplayName(payment) }}</div>
            </td>
            <td>{{ formatType(payment.type) }}</td>
            <td class="font-semibold text-base-content tabular-nums whitespace-nowrap">
              {{ formatCurrency(payment.amount) }}
            </td>
            <td>
              <span class="badge" :class="getStatusBadgeClass(payment.status)">
                {{ formatStatus(payment.status) }}
              </span>
            </td>
            <td class="max-w-xs truncate" :title="payment.notes || ''">
              {{ payment.notes || '-' }}
            </td>
            <td class="text-right">
              <div class="flex justify-end gap-2">
                <span class="tooltip tooltip-left" data-tip="Editar">
                  <button
                    type="button"
                    class="btn btn-ghost btn-square min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 sm:btn-sm"
                    :aria-label="`Editar pago de ${getMemberDisplayName(payment)}`"
                    @click="openEditModal(payment)"
                  >
                    <Edit class="w-4 h-4 text-primary" aria-hidden="true" />
                  </button>
                </span>
                <span
                  class="tooltip tooltip-left"
                  :data-tip="
                    payment.status === 'paid'
                      ? 'No se puede eliminar un pago pagado'
                      : 'Eliminar'
                  "
                >
                  <button
                    type="button"
                    class="btn btn-ghost btn-square min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 sm:btn-sm"
                    :disabled="payment.status === 'paid'"
                    :aria-label="`Eliminar pago de ${getMemberDisplayName(payment)}`"
                    @click="openDeleteModal(payment)"
                  >
                    <Trash class="w-4 h-4 text-error" aria-hidden="true" />
                  </button>
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Edit Modal -->
    <EditPendingPaymentModal
      ref="editModalRef"
      modal-id="edit-payment-modal"
      :payment="selectedPayment"
      @close="selectedPayment = null"
      @updated="loadData"
    />

    <!-- Delete Confirmation Modal -->
    <dialog
      id="delete-payment-modal"
      ref="deleteDialogRef"
      class="modal"
      aria-labelledby="delete-payment-dialog-title"
      @close="handleDeleteDialogClose"
      @cancel="handleDeleteDialogCancel"
    >
      <div class="modal-box max-w-md">
        <div class="flex items-start justify-between gap-3 mb-3">
          <h3 id="delete-payment-dialog-title" class="font-bold text-lg text-error">
            Eliminar pago pendiente
          </h3>
          <button
            type="button"
            class="btn btn-sm btn-circle btn-ghost min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
            aria-label="Cerrar modal"
            :disabled="isDeleting"
            @click="closeDeleteModal"
          >
            ✕
          </button>
        </div>

        <div v-if="paymentToDelete" class="space-y-3">
          <p class="text-sm text-base-content/80">
            ¿Estás seguro de eliminar el pago pendiente de
            <strong class="text-base-content">{{ getMemberDisplayName(paymentToDelete) }}</strong>
            ({{ formatType(paymentToDelete.type) }}) por
            <strong class="text-base-content tabular-nums">{{
              formatCurrency(paymentToDelete.amount)
            }}</strong
            >? Esta acción no se puede deshacer.
          </p>

          <div v-if="deleteError" role="alert" class="alert alert-error text-sm">
            <span>{{ deleteError }}</span>
          </div>
        </div>

        <div class="modal-action">
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="isDeleting"
            autofocus
            @click="closeDeleteModal"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-error"
            :disabled="isDeleting"
            @click="executeDelete"
          >
            <span
              v-if="isDeleting"
              class="loading loading-spinner loading-sm"
              aria-hidden="true"
            ></span>
            {{ isDeleting ? 'Eliminando...' : 'Eliminar pago' }}
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button type="submit" aria-label="Cerrar modal" :disabled="isDeleting">Cerrar</button>
      </form>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { usePendingPaymentsStore } from '../stores/pendingPaymentsStore'
import { Refresh, Edit, Trash } from 'iconoir-vue/regular'
import type { PendingPayment } from '@/api/pending-payments.api'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import EditPendingPaymentModal from '../components/EditPendingPaymentModal.vue'

const store = usePendingPaymentsStore()

const filters = ref({
  status: 'pending',
  type: ''
})

const selectedPayment = ref<PendingPayment | null>(null)
const paymentToDelete = ref<PendingPayment | null>(null)
const isDeleting = ref(false)
const deleteError = ref<string | null>(null)

const editModalRef = ref<InstanceType<typeof EditPendingPaymentModal> | null>(null)
const deleteDialogRef = ref<HTMLDialogElement | null>(null)

const hasActiveFilters = computed(() => Boolean(filters.value.status || filters.value.type))

const getMemberDisplayName = (payment: PendingPayment) =>
  payment.memberName?.trim() || 'Usuario desconocido'

const loadData = () => {
  store.fetchPayments({
    status: filters.value.status || undefined,
    type: filters.value.type || undefined
  })
}

const resetFilters = () => {
  filters.value.status = ''
  filters.value.type = ''
  loadData()
}

onMounted(() => {
  loadData()
})

const openEditModal = async (payment: PendingPayment) => {
  selectedPayment.value = payment
  await nextTick()
  editModalRef.value?.open()
}

const openDeleteModal = async (payment: PendingPayment) => {
  paymentToDelete.value = payment
  deleteError.value = null
  await nextTick()
  if (deleteDialogRef.value && !deleteDialogRef.value.open) {
    deleteDialogRef.value.showModal()
  }
}

const closeDeleteModal = () => {
  if (isDeleting.value) return
  if (deleteDialogRef.value?.open) {
    deleteDialogRef.value.close()
  } else {
    paymentToDelete.value = null
    deleteError.value = null
  }
}

const handleDeleteDialogClose = () => {
  paymentToDelete.value = null
  deleteError.value = null
}

const handleDeleteDialogCancel = (event: Event) => {
  if (isDeleting.value) {
    event.preventDefault()
  }
}

const executeDelete = async () => {
  if (!paymentToDelete.value || isDeleting.value) return

  isDeleting.value = true
  deleteError.value = null
  try {
    await store.deletePayment(paymentToDelete.value.id)
    if (deleteDialogRef.value?.open) {
      deleteDialogRef.value.close()
    } else {
      paymentToDelete.value = null
    }
  } catch (err) {
    deleteError.value =
      err instanceof Error && err.message
        ? err.message
        : 'No se pudo eliminar el pago pendiente. Intenta de nuevo.'
  } finally {
    isDeleting.value = false
  }
}

const formatType = (type: string) => {
  const map: Record<string, string> = {
    dividend: 'Dividendo',
    stock_withdrawal: 'Retiro de Acciones',
    loan: 'Préstamo',
    other: 'Otro',
    partial_settlement: 'Liquidación Parcial'
  }
  return map[type] || type
}

const formatStatus = (status: string) => {
  const map: Record<string, string> = {
    pending: 'Pendiente',
    approved: 'Aprobado',
    rejected: 'Rechazado',
    paid: 'Pagado'
  }
  return map[status] || status
}

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'pending':
      return 'badge-warning'
    case 'approved':
      return 'badge-info'
    case 'paid':
      return 'badge-success'
    case 'rejected':
      return 'badge-error'
    default:
      return 'badge-ghost'
  }
}
</script>
