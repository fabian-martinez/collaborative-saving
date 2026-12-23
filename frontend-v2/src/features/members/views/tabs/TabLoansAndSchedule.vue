<template>
  <div class="@container py-3 sm:py-4 space-y-5 w-full max-w-full min-w-0">
    <!-- Filtros: Estado (Activos por defecto) + Tipo de préstamo agrupado -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <div class="flex flex-wrap gap-1.5">
          <button
            type="button"
            :class="[
              'btn btn-sm min-h-11 lg:min-h-9',
              selectedLoanType === 'all' ? 'btn-primary' : 'btn-ghost border border-base-300'
            ]"
            :aria-pressed="selectedLoanType === 'all'"
            @click="selectedLoanType = 'all'"
          >
            Todos ({{ statusFilteredLoans.length }})
          </button>
          <button
            v-for="typeGroup in availableLoanTypes"
            :key="typeGroup.type"
            type="button"
            :class="[
              'btn btn-sm min-h-11 lg:min-h-9',
              selectedLoanType === typeGroup.type ? 'btn-primary' : 'btn-ghost border border-base-300'
            ]"
            :aria-pressed="selectedLoanType === typeGroup.type"
            @click="selectedLoanType = typeGroup.type"
          >
            {{ typeGroup.type }} ({{ typeGroup.count }})
          </button>
        </div>

        <select
          v-model="statusFilter"
          aria-label="Filtrar préstamos por estado"
          class="select select-bordered select-sm min-h-11 lg:min-h-9"
        >
          <option value="active">Solo activos</option>
          <option value="closed">Cerrados / Pagados</option>
          <option value="all">Todos los estados</option>
        </select>
      </div>

      <span class="text-xs text-base-content/70 font-mono tabular-nums">
        Saldo consolidado: <strong class="text-base-content">{{ formatCurrency(store.activeLoansTotalAmount) }}</strong>
      </span>
    </div>

    <LoadingSpinner :loading="store.loadingLoans" message="Cargando préstamos..." />

    <div v-if="!store.loadingLoans && displayedLoans.length === 0" class="text-center py-8 text-base-content/60 text-sm">
      No hay préstamos para el filtro seleccionado
    </div>

    <!-- Tarjetas de Préstamos con grid @container -->
    <div
      v-else
      data-test="loans-cards-grid"
      class="grid grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-3 gap-3 min-w-0"
    >
      <div
        v-for="loan in displayedLoans"
        :key="loan.id"
        class="bg-base-200/60 border border-base-300 rounded-xl p-3.5 space-y-2 text-xs min-w-0"
      >
        <div class="flex flex-wrap justify-between items-center gap-2">
          <span class="font-semibold text-base-content break-words">{{ loan.loan_type }}</span>
          <div class="flex items-center gap-1.5 shrink-0">
            <span :class="['font-medium tabular-nums', loan.status === 'active' ? 'text-success' : 'text-base-content/60']">
              {{ loan.status === 'active' ? `${getPaidPercentage(loan)}%` : 'Cerrado' }}
            </span>
            <OperationGuard operation-name="Editar condiciones de préstamo" mode="hide">
              <button
                type="button"
                data-test="loans-edit-btn"
                class="btn btn-sm btn-ghost border border-base-300 text-primary min-h-11 lg:min-h-8 px-2.5"
                @click="$emit('edit-loan', loan)"
              >
                Editar
              </button>
            </OperationGuard>
          </div>
        </div>

        <p class="text-lg font-bold font-mono tabular-nums text-base-content break-words">
          {{ formatCurrency(loan.outstanding_balance) }}
        </p>

        <progress
          class="progress progress-success w-full h-1.5"
          :value="Math.max(0, loan.approved_amount - loan.outstanding_balance)"
          :max="loan.approved_amount || 1"
        ></progress>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <p class="text-[11px] text-base-content/60 font-mono tabular-nums">
            Próx. cuota: {{ formatCurrency(loan.monthly_payment_amount) }}
            <template v-if="nextDueDateLabel"> ({{ nextDueDateLabel }})</template>
          </p>
          <button
            type="button"
            class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1 text-xs"
            @click="$emit('view-loan-detail', loan)"
          >
            Ver detalle →
          </button>
        </div>
      </div>
    </div>

    <!-- Cronograma de Próximas Cuotas -->
    <div class="space-y-2 min-w-0">
      <h3 class="text-sm font-semibold text-base-content">Cronograma de Próximas Cuotas</h3>

      <LoadingSpinner :loading="store.loadingPaymentSchedule" message="Cargando cronograma..." />

      <DataTable
        v-if="!store.loadingPaymentSchedule"
        :data="filteredProjectedPayments"
        :columns="scheduleColumns"
        empty-message="No hay cuotas futuras proyectadas para los préstamos seleccionados"
        table-label="Cronograma de próximas cuotas"
      >
        <template #mobile-card="{ item }">
          <div
            data-test="schedule-mobile-card"
            class="rounded-xl border border-base-300 bg-base-100 p-3.5 space-y-2 text-xs"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold text-base-content break-words">{{ item.loan_type || 'Préstamo' }}</span>
              <span :class="['badge badge-sm shrink-0', item.status === 'overdue' ? 'badge-error' : 'badge-warning']">
                {{ item.status === 'overdue' ? 'Vencida' : 'Próxima' }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-2 font-mono tabular-nums">
              <span class="text-base-content/70">
                {{ formatDate(item.date) }} · {{ item.payment_number ? `Cuota #${item.payment_number}` : '-' }}
              </span>
              <span class="font-bold text-sm text-base-content">{{ formatCurrency(item.total_amount) }}</span>
            </div>
          </div>
        </template>

        <template #cell-date="{ item }">
          <span class="font-mono whitespace-nowrap">{{ formatDate(item.date) }}</span>
        </template>

        <template #cell-loan_type="{ item }">
          <span class="font-medium">{{ item.loan_type || 'Préstamo' }}</span>
        </template>

        <template #cell-payment_number="{ item }">
          <span class="text-base-content/70 font-mono">{{ item.payment_number ? `#${item.payment_number}` : '-' }}</span>
        </template>

        <template #cell-status="{ item }">
          <span :class="['badge badge-xs', item.status === 'overdue' ? 'badge-error' : 'badge-warning']">
            {{ item.status === 'overdue' ? 'Vencida' : 'Próxima' }}
          </span>
        </template>

        <template #cell-total_amount="{ item }">
          <span class="font-semibold font-mono tabular-nums">{{ formatCurrency(item.total_amount) }}</span>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import type { Loan } from '@/api/members.api'
import type { useMemberDetailStore } from '@/features/members/stores/memberDetail'

const props = defineProps<{
  memberId: string
  store: ReturnType<typeof useMemberDetailStore>
}>()

defineEmits<{
  'edit-loan': [loan: Loan]
  'view-loan-detail': [loan: Loan]
}>()

const statusFilter = ref<'active' | 'closed' | 'all'>('active')
const selectedLoanType = ref<string>('all')

const scheduleColumns: Column[] = [
  { key: 'date', label: 'Vencimiento' },
  { key: 'loan_type', label: 'Préstamo' },
  { key: 'payment_number', label: 'Cuota #' },
  { key: 'status', label: 'Estado' },
  { key: 'total_amount', label: 'Valor Cuota' }
]

const statusFilteredLoans = computed(() => {
  if (statusFilter.value === 'all') return props.store.loans
  if (statusFilter.value === 'active') {
    return props.store.loans.filter(l => l.status === 'active')
  }
  return props.store.loans.filter(l => l.status !== 'active')
})

const availableLoanTypes = computed(() => {
  const counts = new Map<string, number>()
  for (const loan of statusFilteredLoans.value) {
    counts.set(loan.loan_type, (counts.get(loan.loan_type) || 0) + 1)
  }
  return Array.from(counts.entries()).map(([type, count]) => ({ type, count }))
})

watch(statusFilter, () => {
  selectedLoanType.value = 'all'
})

const displayedLoans = computed(() => {
  if (selectedLoanType.value === 'all') return statusFilteredLoans.value
  return statusFilteredLoans.value.filter(l => l.loan_type === selectedLoanType.value)
})

const nextDueDateLabel = computed(() => {
  return props.store.nextDueInfo.date ? formatDate(props.store.nextDueInfo.date) : ''
})

const filteredProjectedPayments = computed(() => {
  const projected = props.store.paymentSchedule?.projected_payments || []
  const allowedIds = new Set(displayedLoans.value.map(l => l.id))
  return projected
    .filter(item => !item.loan_id || allowedIds.has(item.loan_id))
    .slice(0, 12)
})

function getPaidPercentage(loan: Loan): number {
  if (!loan.approved_amount || loan.approved_amount <= 0) return 0
  return Math.max(
    0,
    Math.min(100, Math.round(((loan.approved_amount - loan.outstanding_balance) / loan.approved_amount) * 100))
  )
}
</script>
