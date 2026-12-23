<template>
  <div class="@container py-3 sm:py-4 w-full max-w-full min-w-0">
    <div class="grid grid-cols-1 @2xl:grid-cols-12 gap-4 w-full max-w-full min-w-0">
      <!-- Préstamos Activos (7 cols) -->
      <div class="@2xl:col-span-7 card bg-base-200/60 border border-base-300 min-w-0">
        <div class="card-body p-4 space-y-3 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-base-content">Préstamos Activos</h3>
            <button
              type="button"
              class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1"
              @click="$emit('view-detail', 'loans-schedule', 'all')"
            >
              Ver cronograma →
            </button>
          </div>

          <LoadingSpinner :loading="store.loadingLoans" message="Cargando préstamos..." />

          <div
            v-if="!store.loadingLoans && store.activeLoans.length === 0"
            class="text-center py-6 text-xs text-base-content/60"
          >
            No hay préstamos activos
          </div>

          <div v-else class="space-y-3">
            <div
              v-for="loan in store.activeLoans.slice(0, 3)"
              :key="loan.id"
              class="bg-base-100 border border-base-300 rounded-lg p-3 space-y-2 min-w-0"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span class="font-semibold text-base-content break-words">{{ loan.loan_type }}</span>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="text-success font-medium tabular-nums">{{ getPaidPercentage(loan) }}% pagado</span>
                  <OperationGuard operation-name="Editar condiciones de préstamo" mode="hide">
                    <button
                      type="button"
                      data-test="resumen-edit-loan-btn"
                      class="btn btn-sm btn-ghost min-h-11 lg:min-h-8 text-primary px-2"
                      @click="$emit('edit-loan', loan)"
                    >
                      Editar
                    </button>
                  </OperationGuard>
                </div>
              </div>
              <progress
                class="progress progress-success w-full h-1.5"
                :value="Math.max(0, loan.approved_amount - loan.outstanding_balance)"
                :max="loan.approved_amount || 1"
              ></progress>
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span class="text-base-content/70 tabular-nums">
                  Saldo: <strong class="text-base-content">{{ formatCurrency(loan.outstanding_balance) }}</strong>
                </span>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[11px] text-base-content/60 tabular-nums">
                    Próx. cuota: {{ formatCurrency(loan.monthly_payment_amount) }}
                    <template v-if="nextDueDateLabel"> ({{ nextDueDateLabel }})</template>
                  </span>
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

            <button
              v-if="store.activeLoans.length > 3"
              type="button"
              class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1"
              @click="$emit('view-detail', 'loans-schedule', 'all')"
            >
              Ver todos ({{ store.activeLoans.length }}) →
            </button>
          </div>
        </div>
      </div>

      <!-- Exigible Hoy (5 cols) -->
      <div class="@2xl:col-span-5 card bg-base-200/60 border border-base-300 min-w-0">
        <div class="card-body p-4 space-y-3 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <h3 class="text-sm font-semibold text-base-content break-words">
                {{ store.isNextMeetingEstimate ? 'Estimado Próxima Reunión' : 'Exigible Hoy' }}
              </h3>
              <span
                v-if="store.hasPaidInActiveMeeting"
                class="badge badge-success badge-xs shrink-0"
              >
                Pagado
              </span>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-link no-underline font-mono tabular-nums min-h-11 lg:min-h-8 px-1 shrink-0"
              @click="$emit('view-detail', 'stocks-dues', 'all')"
            >
              {{ formatCurrency(store.totalPendingDues) }} →
            </button>
          </div>

          <div v-if="store.dues.length === 0" class="text-center py-6 text-xs text-base-content/60">
            No hay cuotas pendientes
          </div>

          <div v-else class="space-y-2 text-xs">
            <div
              v-for="due in store.dues.slice(0, 4)"
              :key="due.reference_id || due.description"
              class="bg-base-100 border border-base-300 rounded-lg p-2.5 flex items-center justify-between gap-2 min-w-0"
            >
              <div class="min-w-0">
                <p class="font-medium text-base-content break-words">{{ due.description }}</p>
                <span :class="['text-xs', due.type === 'stock_fee' ? 'text-warning' : 'text-base-content/60']">
                  {{ formatDueOrPaymentType(due.type) }}
                </span>
              </div>
              <span class="font-semibold font-mono tabular-nums shrink-0">{{ formatCurrency(due.amount) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Portafolio de Acciones (5 cols) -->
      <div class="@2xl:col-span-5 card bg-base-200/60 border border-base-300 min-w-0">
        <div class="card-body p-4 space-y-3 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-base-content">Portafolio de Acciones</h3>
            <button
              type="button"
              class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1"
              @click="$emit('view-detail', 'stocks-dues', 'all')"
            >
              Gestionar →
            </button>
          </div>

          <LoadingSpinner :loading="store.loadingSubscriptions" message="Cargando acciones..." />

          <div
            v-if="!store.loadingSubscriptions && activeSubscriptions.length === 0"
            class="text-center py-4 text-xs text-base-content/60"
          >
            No hay acciones registradas
          </div>

          <div v-else class="space-y-2.5 text-xs">
            <div
              v-for="sub in activeSubscriptions"
              :key="sub.id"
              class="flex justify-between items-center gap-2"
            >
              <span class="text-base-content break-words min-w-0">{{ sub.stock_type }}</span>
              <span class="font-medium font-mono tabular-nums shrink-0">{{ sub.quantity }} {{ sub.quantity === 1 ? 'unidad' : 'unidades' }}</span>
            </div>
            <div class="border-t border-base-300 pt-2 flex justify-between items-center gap-2 font-semibold">
              <span>Total invertido</span>
              <span class="font-mono tabular-nums">{{ formatCurrency(store.totalInStocks) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Últimos Movimientos (7 cols) -->
      <div class="@2xl:col-span-7 card bg-base-200/60 border border-base-300 min-w-0">
        <div class="card-body p-4 space-y-3 min-w-0">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-base-content">Últimos Movimientos</h3>
            <button
              type="button"
              class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1"
              @click="$emit('view-detail', 'movements', 'all')"
            >
              Ver historial →
            </button>
          </div>

          <div v-if="recentPayments.length === 0" class="text-center py-4 text-xs text-base-content/60">
            No hay movimientos registrados
          </div>

          <div v-else class="divide-y divide-base-300 text-xs">
            <button
              v-for="payment in recentPayments"
              :key="payment.operation_id"
              type="button"
              class="w-full text-left py-2.5 min-h-11 flex items-center justify-between gap-2 cursor-pointer hover:bg-base-100/60 px-2 rounded transition-colors"
              @click="$emit('view-detail', 'movements', payment.operation_id)"
            >
              <div class="min-w-0">
                <p class="font-medium text-base-content break-words">{{ formatDueOrPaymentType(payment.type) }}</p>
                <p class="text-base-content/60 tabular-nums">{{ formatDate(payment.date) }}</p>
              </div>
              <span class="font-semibold font-mono tabular-nums shrink-0">{{ formatCurrency(payment.total_amount) }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import { formatDueOrPaymentType } from '@/features/members/utils/memberLabels'
import type { Loan, Member } from '@/api/members.api'
import type { useMemberDetailStore } from '@/features/members/stores/memberDetail'

const props = defineProps<{
  member: Member
  store: ReturnType<typeof useMemberDetailStore>
}>()

defineEmits<{
  'view-detail': [type: string, id: string]
  'edit-loan': [loan: Loan]
  'view-loan-detail': [loan: Loan]
}>()

const activeSubscriptions = computed(() => {
  return props.store.stockSubscriptions.filter(sub => sub.status === 'active').slice(0, 5)
})

const recentPayments = computed(() => {
  return [...props.store.payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4)
})

const nextDueDateLabel = computed(() => {
  return props.store.nextDueInfo.date ? formatDate(props.store.nextDueInfo.date) : ''
})

function getPaidPercentage(loan: Loan): number {
  if (!loan.approved_amount || loan.approved_amount <= 0) return 0
  return Math.max(
    0,
    Math.min(100, Math.round(((loan.approved_amount - loan.outstanding_balance) / loan.approved_amount) * 100))
  )
}
</script>
