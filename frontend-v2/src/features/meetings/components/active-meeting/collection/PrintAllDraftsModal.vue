<template>
  <dialog v-if="isOpen" class="modal modal-bottom sm:modal-middle modal-open">
    <div class="modal-box max-w-4xl w-full sm:w-11/12 max-h-[90dvh] flex flex-col p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] overscroll-contain relative min-w-0">
      <div class="flex justify-between items-center gap-3 mb-4 shrink-0 no-print">
        <h3 class="font-bold text-lg sm:text-xl min-w-0">Vista Previa: Todos los Borradores</h3>
        <button
          type="button"
          class="btn btn-circle btn-ghost min-h-11 min-w-11 shrink-0"
          aria-label="Cerrar modal"
          @click="$emit('close')"
        >
          ✕
        </button>
      </div>

      <div class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        <div v-if="isLoading" class="flex justify-center py-12">
          <div class="flex flex-col items-center gap-4">
            <span class="loading loading-spinner loading-lg text-primary"></span>
            <p class="text-sm">Generando borradores ({{ progress }}/{{ total }})...</p>
          </div>
        </div>

        <div v-else>
          <div v-if="allReceipts.length === 0" class="text-center py-8 text-on-surface-variant">
            <p>No hay recibos pendientes por generar.</p>
          </div>

          <div id="print-all-drafts-content" class="bg-base-100 font-sans">
            <!-- Iterate over each member's form/receipt (never apply .no-print to receipt pages!) -->
            <div
              v-for="(receipt, index) in allReceipts"
              :key="receipt.member.id"
              class="receipt-page print-container relative overflow-hidden"
              :class="{ 'mb-10 border-b-4 border-base-200 pb-8 print:mb-0 print:border-0 print:pb-0': index !== allReceipts.length - 1 }"
              data-test="draft-receipt-page"
            >
              <div class="watermark-draft">BORRADOR</div>

              <div class="text-center mb-6 relative z-10">
                <h2 class="text-xl sm:text-2xl font-bold">Recibo de Pago</h2>
                <p class="text-base sm:text-lg text-base-content/80 break-words">{{ receipt.member.name }}</p>
                <p class="text-sm text-center text-base-content/70">{{ printDate }}</p>
              </div>

              <div class="space-y-4 relative z-10 px-2">
                <!-- Acciones -->
                <div v-if="receipt.stockDues.length > 0">
                  <h4 class="text-base sm:text-lg font-semibold border-b-2 border-base-300 pb-2">Acciones</h4>
                  <div v-for="due in receipt.stockDues" :key="due.description" class="flex justify-between items-baseline gap-2 py-2">
                    <div class="min-w-0">
                      <p class="font-semibold break-words">{{ due.description }}</p>
                      <p class="text-sm text-base-content/70" v-if="due.stock_quantity">
                        {{ formatNumber(Number(due.stock_quantity || 0)) }} uds. x {{ formatCurrency(due.monthly_contribution || 0) }} c/u
                      </p>
                    </div>
                    <div class="hidden sm:block grow border-b-2 border-dotted border-base-300 mx-4"></div>
                    <p class="font-mono text-base sm:text-lg shrink-0">{{ formatCurrency(due.amount) }}</p>
                  </div>
                </div>

                <!-- Préstamos -->
                <div v-if="receipt.loanDues.length > 0">
                  <h4 class="text-base sm:text-lg font-semibold border-b-2 border-base-300 pb-2 mt-4">Préstamos</h4>
                  <div v-for="due in receipt.loanDues" :key="due.description" class="py-2">
                    <div class="flex items-baseline justify-between gap-2">
                      <p class="font-semibold break-words">{{ due.description }}</p>
                      <div class="hidden sm:block grow border-b-2 border-dotted border-base-300 mx-4"></div>
                      <p class="font-mono text-base sm:text-lg shrink-0">{{ formatCurrency(due.amount) }}</p>
                    </div>
                    <div v-if="due.details" class="pl-4 mt-2 text-sm text-base-content/80 border-l-2 border-base-300 space-y-1">
                      <div class="flex justify-between w-64 max-w-full"><span>Saldo actual:</span><span class="font-mono">{{ formatCurrency(due.details.outstanding_balance ?? 0) }}</span></div>
                      <div class="flex justify-between w-64 max-w-full"><span>Abono Capital:</span><span class="font-mono">{{ formatCurrency(due.amount - (due.details.interest || 0)) }}</span></div>
                      <div class="flex justify-between w-64 max-w-full"><span>Intereses:</span><span class="font-mono font-semibold text-accent">{{ formatCurrency(due.details.interest || 0) }}</span></div>
                    </div>
                  </div>
                </div>

                <!-- Otros -->
                <div v-if="receipt.otherDues.length > 0">
                  <h4 class="text-base sm:text-lg font-semibold border-b-2 border-base-300 pb-2 mt-4">Otros Aportes</h4>
                  <div v-for="due in receipt.otherDues" :key="due.description" class="flex justify-between items-baseline gap-2 py-2">
                    <p class="font-semibold break-words">{{ due.description }}</p>
                    <div class="hidden sm:block grow border-b-2 border-dotted border-base-300 mx-4"></div>
                    <p class="font-mono text-base sm:text-lg shrink-0">{{ formatCurrency(due.amount) }}</p>
                  </div>
                </div>

                <!-- Total -->
                <div class="mt-6 pt-4 border-t-2 border-dashed flex justify-between gap-2 font-bold text-lg sm:text-2xl">
                  <span>Total a Pagar:</span>
                  <span class="font-mono text-primary shrink-0">{{ formatCurrency(receipt.total) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-action shrink-0 mt-4 flex-wrap gap-2 no-print" v-if="!isLoading && allReceipts.length > 0">
        <button type="button" class="btn btn-ghost min-h-11" @click="$emit('close')">Cancelar</button>
        <button type="button" class="btn btn-primary min-h-11 gap-2" data-test="print-all-drafts-btn" @click="printAll">
          <Printer class="w-5 h-5" aria-hidden="true" />
          <span>Imprimir Todo</span>
        </button>
      </div>
    </div>
    <form method="dialog" class="modal-backdrop no-print" @submit.prevent="$emit('close')">
      <button type="submit" aria-label="Cerrar modal">cerrar</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { Printer } from 'iconoir-vue/regular'
import { membersApi, type Member, type MemberDue } from '@/api/members.api'
import { formatCurrency, formatNumber } from '@/shared/utils/formatters'
import { usePrintReceipt } from '@/shared/composables/usePrintReceipt'

const props = defineProps<{
  isOpen: boolean
  members: Member[]
  printDate: string
}>()

defineEmits<{
  close: []
}>()

interface DraftReceipt {
  member: Member
  stockDues: MemberDue[]
  loanDues: MemberDue[]
  otherDues: MemberDue[]
  total: number
}

const isLoading = ref(false)
const progress = ref(0)
const total = ref(0)
const allReceipts = ref<DraftReceipt[]>([])

const dummyMember = ref({ name: 'Todos_los_Borradores' } as Member)

const printHelpers = usePrintReceipt(
  dummyMember,
  'print-all-drafts-content',
  'payment-receipt-print-container',
  'payment-receipt-print'
)

watch(() => props.isOpen, async (newVal) => {
  if (newVal) {
    await loadAllDrafts()
  }
})

async function loadAllDrafts() {
  isLoading.value = true
  progress.value = 0
  total.value = props.members.length
  allReceipts.value = []

  for (const member of props.members) {
    try {
      const dues = await membersApi.getMemberDues(member.id)
      const capitalPayment = dues
        .filter((due) => due.type === 'loan_payment')
        .reduce((sum, due) => sum + (due.details?.principal || 0), 0)

      const { insurance_amount } = await membersApi.getMemberInsurance(member.id, capitalPayment)
      if (insurance_amount > 0) {
        dues.push({
          type: 'insurance',
          description: 'Seguro de deuda',
          amount: insurance_amount,
        })
      }

      const stockDues = dues.filter((d) => d.type === 'stock_fee')
      const loanDues = dues.filter((d) => d.type === 'loan_payment')
      const otherDues = dues.filter(
        (d) => ['mandatory_contribution', 'fee', 'insurance'].includes(d.type) && d.amount > 0
      )

      const totalAmount = dues.reduce((sum, d) => sum + Number(d.amount || 0), 0)

      if (totalAmount > 0) {
        allReceipts.value.push({
          member,
          stockDues,
          loanDues,
          otherDues,
          total: totalAmount,
        })
      }
    } catch (e) {
      console.error(`Error loading dues for member ${member.name}`, e)
    }
    progress.value++
  }

  isLoading.value = false
}

function printAll() {
  printHelpers.printReceipt()
}
</script>

<style scoped>
.watermark-draft {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-45deg);
  font-size: 6rem;
  font-weight: bold;
  color: #9ca3af !important;
  opacity: 0.15 !important;
  pointer-events: none;
  z-index: 0;
  user-select: none;
  white-space: nowrap;
}

@media print {
  .watermark-draft {
    color: #9ca3af !important;
    opacity: 0.2 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .receipt-page {
    page-break-after: always;
    break-after: page;
  }
  .receipt-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
}
</style>
