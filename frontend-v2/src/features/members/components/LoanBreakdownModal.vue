<template>
  <Modal
    :show="visible"
    :title="modalTitle"
    max-width="max-w-2xl"
    @close="$emit('close')"
  >
    <p class="text-xs text-base-content/60 -mt-1 mb-4">
      Desglose de abono a capital e intereses
    </p>

    <div v-if="loan" class="space-y-4 min-w-0">
      <!-- Resumen del préstamo -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-base-200/70 rounded-xl p-3.5 text-xs">
        <div class="min-w-0">
          <span class="text-base-content/60">Saldo Pendiente</span>
          <p class="font-bold font-mono tabular-nums text-sm mt-0.5 break-words">
            {{ formatCurrency(loan.outstanding_balance) }}
          </p>
        </div>
        <div class="min-w-0">
          <span class="text-base-content/60">Cuota (Solo Capital)</span>
          <p class="font-bold font-mono tabular-nums text-sm mt-0.5 break-words">
            {{ formatCurrency(loan.monthly_payment_amount) }}
          </p>
        </div>
        <div class="min-w-0">
          <span class="text-base-content/60">Tasa de Interés</span>
          <p class="font-semibold tabular-nums text-sm mt-0.5">{{ formatPercentage(loan.interest_rate, 2) }}</p>
        </div>
        <div class="min-w-0">
          <span class="text-base-content/60">Plazo</span>
          <p class="font-semibold tabular-nums text-sm mt-0.5">{{ loan.term }} meses</p>
        </div>
      </div>

      <!-- Desglose de Próxima Cuota: Capital vs Interés -->
      <div class="border border-base-300 rounded-xl p-4 space-y-2">
        <h4 class="text-xs font-semibold uppercase tracking-wider text-base-content/70">
          Desglose Próxima Cuota
        </h4>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div class="bg-base-200/50 rounded-lg p-3 min-w-0">
            <span class="text-base-content/60">Abono a Capital</span>
            <p class="text-base font-bold font-mono tabular-nums text-success mt-0.5 break-words">
              {{ formatCurrency(nextBreakdown.principal) }}
            </p>
          </div>
          <div class="bg-base-200/50 rounded-lg p-3 min-w-0">
            <span class="text-base-content/60">Intereses</span>
            <p class="text-base font-bold font-mono tabular-nums text-warning mt-0.5 break-words">
              {{ formatCurrency(nextBreakdown.interest) }}
            </p>
          </div>
          <div class="bg-base-200/50 rounded-lg p-3 min-w-0">
            <span class="text-base-content/60">Total a Pagar (Capital + Interés)</span>
            <p class="text-base font-bold font-mono tabular-nums text-base-content mt-0.5 break-words">
              {{ formatCurrency(nextBreakdown.total) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Tabla/Tarjetas de cuotas proyectadas de este préstamo -->
      <div class="space-y-2">
        <h4 class="text-xs font-semibold uppercase tracking-wider text-base-content/70">
          Proyección de Cuotas del Préstamo
        </h4>
        <DataTable
          :data="loanScheduleItems"
          :columns="scheduleColumns"
          empty-message="No hay cuotas proyectadas disponibles para este préstamo"
          table-label="Proyección de cuotas del préstamo"
        >
          <template #mobile-card="{ item }">
            <div class="rounded-lg border border-base-300 bg-base-100 p-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono font-semibold">{{ formatDate(item.date) }}</span>
                <span class="font-mono font-bold tabular-nums text-base-content">
                  {{ formatCurrency(item.total_amount) }}
                </span>
              </div>
              <div class="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span class="text-base-content/60 block">Capital</span>
                  <span class="font-mono tabular-nums text-success">{{ formatCurrency(item.principal_amount) }}</span>
                </div>
                <div>
                  <span class="text-base-content/60 block">Interés</span>
                  <span class="font-mono tabular-nums text-warning">{{ formatCurrency(item.interest_amount) }}</span>
                </div>
                <div class="text-right">
                  <span class="text-base-content/60 block">Saldo</span>
                  <span class="font-mono tabular-nums text-base-content/75">
                    {{ item.remaining_balance !== undefined ? formatCurrency(item.remaining_balance) : '-' }}
                  </span>
                </div>
              </div>
            </div>
          </template>

          <template #cell-date="{ item }">
            <span class="font-mono whitespace-nowrap">{{ formatDate(item.date) }}</span>
          </template>
          <template #cell-principal_amount="{ item }">
            <span class="font-mono tabular-nums text-success">{{ formatCurrency(item.principal_amount) }}</span>
          </template>
          <template #cell-interest_amount="{ item }">
            <span class="font-mono tabular-nums text-warning">{{ formatCurrency(item.interest_amount) }}</span>
          </template>
          <template #cell-total_amount="{ item }">
            <span class="font-mono tabular-nums font-semibold">{{ formatCurrency(item.total_amount) }}</span>
          </template>
          <template #cell-remaining_balance="{ item }">
            <span class="font-mono tabular-nums text-base-content/70">
              {{ item.remaining_balance !== undefined ? formatCurrency(item.remaining_balance) : '-' }}
            </span>
          </template>
        </DataTable>
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn btn-sm min-h-11" @click="$emit('close')">Cerrar</button>
    </template>
  </Modal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Modal from '@/shared/components/Modal.vue'
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate, formatPercentage } from '@/shared/utils/formatters'
import type { Loan, PaymentScheduleItem } from '@/api/members.api'

const props = defineProps<{
  visible: boolean
  loan: Loan | null
  projectedPayments: PaymentScheduleItem[]
}>()

defineEmits<{
  close: []
}>()

const modalTitle = computed(() =>
  props.loan ? `Detalle de Préstamo — ${props.loan.loan_type}` : 'Detalle de Préstamo'
)

const scheduleColumns: Column[] = [
  { key: 'date', label: 'Fecha' },
  { key: 'principal_amount', label: 'Capital' },
  { key: 'interest_amount', label: 'Interés' },
  { key: 'total_amount', label: 'Total' },
  { key: 'remaining_balance', label: 'Saldo' }
]

const loanScheduleItems = computed(() => {
  if (!props.loan) return []
  return props.projectedPayments.filter(item => item.loan_id === props.loan!.id)
})

const nextBreakdown = computed(() => {
  const firstItem = loanScheduleItems.value[0]
  if (firstItem) {
    return {
      principal: firstItem.principal_amount,
      interest: firstItem.interest_amount,
      total: firstItem.total_amount
    }
  }
  if (!props.loan) {
    return { principal: 0, interest: 0, total: 0 }
  }
  const principal = props.loan.monthly_payment_amount
  const interest = Math.round(
    props.loan.outstanding_balance * (props.loan.interest_rate / 100)
  )
  return {
    principal,
    interest,
    total: principal + interest
  }
})
</script>
