<template>
  <dialog
    v-if="show"
    class="modal modal-bottom sm:modal-middle modal-open"
    :aria-labelledby="titleId"
  >
    <div
      class="modal-box w-full sm:w-11/12 max-w-4xl max-h-[90dvh] flex flex-col p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] overscroll-contain min-w-0"
    >
      <button
        type="button"
        aria-label="Cerrar modal"
        class="btn btn-circle btn-ghost min-h-11 min-w-11 absolute right-2 top-2 no-print"
        @click="$emit('close')"
      >
        <Xmark class="w-5 h-5" aria-hidden="true" />
      </button>

      <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-1">
        <div v-if="loading" class="text-center py-8">
          <span class="loading loading-spinner loading-lg"></span>
          <p class="mt-4 text-on-surface-variant">Cargando recibo...</p>
        </div>

        <div
          v-else-if="receiptData"
          :id="receiptModalId"
          class="bg-base-100 p-3 sm:p-5 rounded-2xl font-sans print-container min-w-0"
        >
          <!-- Encabezado del recibo -->
          <div class="text-center border-b border-outline-variant/60 pb-4 mb-5">
            <h3 :id="titleId" class="text-xl sm:text-2xl font-bold mb-1">RECIBO DE OPERACIONES</h3>
            <p class="text-base sm:text-lg font-semibold break-words">{{ receiptData.member.name }}</p>
            <p class="text-xs sm:text-sm text-on-surface-variant mt-1">
              Reunión #{{ receiptData.meeting.number }} -
              {{ formatDate(receiptData.meeting.date) }}
            </p>
            <p class="text-xs text-on-surface-variant/80 mt-1">
              Emitido: {{ formatDate(new Date()) }}
            </p>
          </div>

          <!-- Lista de operaciones -->
          <div class="space-y-4">
            <div
              v-for="operation in receiptData.operations"
              :key="operation.id"
              class="border border-outline-variant/60 rounded-lg p-3.5 sm:p-4 space-y-3 min-w-0"
            >
              <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 mb-1">
                <div class="flex items-center gap-2 min-w-0">
                  <component
                    :is="getOperationIcon(operation.type)"
                    class="w-5 h-5 text-on-surface-variant shrink-0"
                    aria-hidden="true"
                  />
                  <span class="font-semibold break-words">
                    {{ getOperationTypeLabel(operation.type) }}
                  </span>
                </div>
                <span class="text-xs sm:text-sm text-on-surface-variant shrink-0">
                  {{ formatDateTime(operation.date) }}
                </span>
              </div>

              <p v-if="operation.description" class="text-sm text-on-surface-variant break-words">
                {{ operation.description }}
              </p>

              <!-- Desglose contable -->
              <div
                v-if="operation.entries && operation.entries.length > 0"
                class="bg-base-200 rounded p-3 space-y-1.5"
              >
                <div
                  v-for="entry in operation.entries"
                  :key="entry.id"
                  class="flex justify-between gap-2 text-xs"
                >
                  <span class="text-on-surface-variant break-words">
                    {{ formatAccountType(entry.account_type) }}
                  </span>
                  <span
                    class="font-mono shrink-0 tabular-nums"
                    :class="entry.amount >= 0 ? 'text-success' : 'text-error'"
                  >
                    {{ entry.amount >= 0 ? '+' : '' }}{{ formatCurrency(entry.amount) }}
                  </span>
                </div>
              </div>

              <!-- Total de la operación -->
              <div class="mt-2 pt-2 border-t border-outline-variant/50 flex justify-between gap-2">
                <span class="text-sm font-semibold">Total de la operación:</span>
                <span
                  class="font-mono font-bold tabular-nums shrink-0"
                  :class="operationTotals(operation).netCash >= 0 ? 'text-success' : 'text-error'"
                >
                  {{ formatCurrency(operationTotals(operation).netCash) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Resumen final -->
          <div class="border-t-2 border-dashed border-outline-variant pt-4 mt-6 space-y-2">
            <div class="flex justify-between gap-2">
              <span class="font-semibold">Total Ingresos:</span>
              <span class="font-mono text-success tabular-nums">
                {{ formatCurrency(receiptData.summary.totalCashIn) }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="font-semibold">Total Egresos:</span>
              <span class="font-mono text-error tabular-nums">
                {{ formatCurrency(receiptData.summary.totalCashOut) }}
              </span>
            </div>
            <div class="flex justify-between gap-2 text-base sm:text-lg font-bold pt-2 border-t border-outline-variant/60">
              <span>Saldo Neto:</span>
              <span
                class="font-mono tabular-nums"
                :class="receiptData.summary.netCash >= 0 ? 'text-success' : 'text-error'"
              >
                {{ formatCurrency(receiptData.summary.netCash) }}
              </span>
            </div>
          </div>
        </div>

        <div v-else-if="error" class="text-center py-8">
          <p class="text-error">{{ error }}</p>
        </div>
      </div>

      <!-- Botones de acción -->
      <div class="modal-action shrink-0 mt-4 flex-wrap gap-2 no-print">
        <button type="button" class="btn btn-ghost min-h-11" @click="$emit('close')">
          Cerrar
        </button>
        <button
          v-if="receiptData"
          type="button"
          class="btn btn-primary min-h-11 gap-2"
          data-test="member-receipt-print-btn"
          @click="printReceipt"
        >
          <Printer class="w-5 h-5" aria-hidden="true" />
          <span>Imprimir Recibo</span>
        </button>
      </div>
    </div>

    <form method="dialog" class="modal-backdrop no-print" @submit.prevent="$emit('close')">
      <button aria-label="Cerrar modal" type="submit">cerrar</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted, useId, type Component } from 'vue'
import {
  UserPlus,
  Wallet,
  HandCash,
  GraphUp,
  GraphDown,
  Coins,
  StatsReport,
  Alarm,
  User,
  Printer,
  Xmark,
} from 'iconoir-vue/regular'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatAccountType,
} from '@/shared/utils/formatters'
import { operationsApi, type Operation } from '@/api/operations.api'
import { membersApi, type Member } from '@/api/members.api'
import { meetingsApi, type Meeting } from '@/api/meetings.api'

const props = defineProps<{
  show: boolean
  memberId: string | null
  meetingId: string
  memberName?: string
  meetingNumber?: number
}>()

defineEmits<{
  close: []
}>()

const titleId = useId()
const loading = ref(false)
const error = ref<string | null>(null)
const operations = ref<Operation[]>([])
const member = ref<Member | null>(null)
const meeting = ref<Meeting | null>(null)

const receiptModalId = 'member-receipt-modal'
const PRINT_CONTAINER_ID = 'member-receipt-print-container'
const PRINT_BODY_CLASS = 'printing-member-receipt'

let activePrintCleanup: (() => void) | null = null

const receiptData = computed(() => {
  if (!member.value || !meeting.value || operations.value.length === 0) {
    return null
  }

  const totalCashIn = operations.value.reduce((sum, op) => {
    const opCashIn =
      op.entries
        ?.filter((e) => e.account_type === 'CASH' && e.amount > 0)
        .reduce((s, e) => s + e.amount, 0) || 0
    return sum + opCashIn
  }, 0)

  const totalCashOut = operations.value.reduce((sum, op) => {
    const opCashOut =
      Math.abs(
        op.entries
          ?.filter((e) => e.account_type === 'CASH' && e.amount < 0)
          .reduce((s, e) => s + e.amount, 0) || 0
      ) || 0
    return sum + opCashOut
  }, 0)

  return {
    member: member.value,
    meeting: {
      ...meeting.value,
      number: props.meetingNumber || 0,
    },
    operations: operations.value,
    summary: {
      totalCashIn,
      totalCashOut,
      netCash: totalCashIn - totalCashOut,
    },
  }
})

const operationTotals = (operation: Operation) => {
  if (!operation.entries) return { cashIn: 0, cashOut: 0, netCash: 0 }

  const cashIn =
    operation.entries
      .filter((e) => e.account_type === 'CASH' && e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0) || 0

  const cashOut =
    Math.abs(
      operation.entries
        .filter((e) => e.account_type === 'CASH' && e.amount < 0)
        .reduce((sum, e) => sum + e.amount, 0) || 0
    ) || 0

  return {
    cashIn,
    cashOut,
    netCash: cashIn - cashOut,
  }
}

const getOperationIcon = (type: string): Component => {
  const icons: Record<string, Component> = {
    MONTHLY_PAYMENT: UserPlus,
    LOAN_PAYMENT: Wallet,
    LOAN_DISBURSEMENT: HandCash,
    STOCK_PURCHASE: GraphUp,
    STOCK_WITHDRAWAL: GraphDown,
    DIVIDEND_PAYMENT: Coins,
    ASSET_REVALUATION: StatsReport,
    FEE: Alarm,
  }
  return icons[type] || User
}

const getOperationTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    MONTHLY_PAYMENT: 'Pago Mensual',
    LOAN_PAYMENT: 'Pago de Préstamo',
    LOAN_DISBURSEMENT: 'Desembolso de Préstamo',
    STOCK_PURCHASE: 'Compra de Acciones',
    STOCK_WITHDRAWAL: 'Retiro de Acciones',
    DIVIDEND_PAYMENT: 'Pago de Dividendos',
    ASSET_REVALUATION: 'Revaluación de Activos',
    FEE: 'Multa',
    MANDATORY_CONTRIBUTION: 'Aporte Obligatorio',
    INSURANCE_PAYMENT: 'Pago de Seguro',
  }
  return labels[type] || type
}

const loadReceiptData = async () => {
  if (!props.memberId || !props.meetingId) return

  loading.value = true
  error.value = null

  try {
    const operationsResponse = await operationsApi.getOperations({
      member_id: props.memberId,
      meeting_id: props.meetingId,
      limit: 1000,
      order_by: 'ASC',
    })

    const opsWithEntries = await Promise.all(
      operationsResponse.data.map(async (op) => {
        if (!op.entries || op.entries.length === 0) {
          try {
            return await operationsApi.getOperationById(op.id)
          } catch {
            return op
          }
        }
        return op
      })
    )

    operations.value = opsWithEntries

    if (props.memberName) {
      member.value = {
        id: props.memberId,
        name: props.memberName,
        email: '',
        role: 'member',
        status: 'active',
        registration_date: new Date(),
      } as Member
    } else {
      member.value = await membersApi.getMemberById(props.memberId)
    }

    meeting.value = await meetingsApi.getMeetingById(props.meetingId)
  } catch (e) {
    error.value =
      e instanceof Error
        ? e.message
        : 'Error al cargar los datos del recibo'
    console.error('Error loading receipt data:', e)
  } finally {
    loading.value = false
  }
}

/**
 * Prints the member receipt inside an isolated body-level container so global
 * active-meeting print rules (Step1Collection.print.css) cannot hide `.modal`.
 */
const printReceipt = () => {
  const sourceEl = document.getElementById(receiptModalId)
  if (!sourceEl) {
    window.print()
    return
  }

  activePrintCleanup?.()

  const existing = document.getElementById(PRINT_CONTAINER_ID)
  if (existing) {
    existing.remove()
  }

  const printContainer = document.createElement('div')
  printContainer.id = PRINT_CONTAINER_ID
  printContainer.setAttribute('data-member-receipt-print', 'true')
  const clone = sourceEl.cloneNode(true) as HTMLElement
  clone.id = 'member-receipt-print-clone'
  printContainer.appendChild(clone)

  document.body.appendChild(printContainer)
  document.body.classList.add(PRINT_BODY_CLASS)

  let cleaned = false
  const fallbackTimer = window.setTimeout(() => cleanup(), 5000)

  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    window.clearTimeout(fallbackTimer)
    window.removeEventListener('afterprint', cleanup)
    document.body.classList.remove(PRINT_BODY_CLASS)
    printContainer.remove()
    if (activePrintCleanup === cleanup) {
      activePrintCleanup = null
    }
  }

  activePrintCleanup = cleanup
  window.addEventListener('afterprint', cleanup, { once: true })
  window.print()
}

watch(
  () => props.show,
  (newVal) => {
    if (newVal && props.memberId && props.meetingId) {
      loadReceiptData()
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  activePrintCleanup?.()
})
</script>

<style>
/* Hide isolated print container on screen */
#member-receipt-print-container {
  display: none;
}

@media print {
  /* Triple-ID specificity overrides Step1Collection.print.css global :not() rules */
  html body.printing-member-receipt > *:not(#member-receipt-print-container) {
    display: none !important;
    visibility: hidden !important;
  }

  html
    body.printing-member-receipt
    > #member-receipt-print-container#member-receipt-print-container#member-receipt-print-container {
    display: block !important;
    visibility: visible !important;
    position: static !important;
    width: 100% !important;
    max-width: 800px !important;
    margin: 0 auto !important;
    padding: 16px 24px !important;
    background: #ffffff !important;
    color: #000000 !important;
  }

  html body.printing-member-receipt > #member-receipt-print-container * {
    visibility: visible !important;
  }

  html body.printing-member-receipt > #member-receipt-print-container .no-print {
    display: none !important;
  }
}
</style>
