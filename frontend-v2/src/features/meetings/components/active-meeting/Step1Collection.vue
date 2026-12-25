<template>
  <div class="lg:h-full flex flex-col min-h-0 lg:overflow-hidden min-w-0">
    <div v-if="isLoadingMembers" class="flex justify-center items-center py-12 flex-1">
      <span class="loading loading-spinner loading-lg text-teal-700"></span>
    </div>

    <div v-if="memberError && !isLoadingMembers" class="alert alert-error mb-4 shadow-sm">
      <WarningTriangle class="shrink-0 h-6 w-6" aria-hidden="true" />
      <span>{{ memberError }}</span>
    </div>

    <div
      v-if="!isLoadingMembers && !memberError"
      class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch flex-1 min-h-0 lg:overflow-hidden min-w-0"
    >
      <!-- Panel Izquierdo (Workspace Principal) - 7 Columnas -->
      <div class="lg:col-span-7 card bg-base-100 border border-base-200 shadow-sm rounded-xl p-4 md:p-5 flex flex-col lg:h-full min-h-0 lg:overflow-hidden min-w-0">
        <div class="space-y-3.5 flex-1 flex flex-col min-h-0 lg:overflow-hidden min-w-0">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
            <div class="min-w-0">
              <h2 class="text-lg font-bold text-base-content">Cobranzas (Paso 1)</h2>
              <p class="text-xs text-base-content/60 mt-1">
                Registra los aportes y pagos de préstamos de los socios en esta reunión.
              </p>
            </div>
            <!-- Imprimir Todos los Borradores -->
            <button
              v-if="!isMobile"
              type="button"
              class="btn btn-outline btn-sm min-h-11 gap-2 font-semibold text-xs rounded-lg border-base-300 hover:bg-base-200 hover:text-base-content hover:border-base-400 shrink-0"
              :disabled="membersList.length === 0"
              data-test="step1-print-all-drafts-btn"
              @click="isPrintAllModalOpen = true"
            >
              <Printer class="h-4 w-4" aria-hidden="true" />
              <span>Imprimir Borradores</span>
            </button>
          </div>

          <!-- Search Bar -->
          <div class="relative w-full sm:max-w-sm shrink-0">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search class="w-4 h-4 text-base-content/40" aria-hidden="true" />
            </span>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Buscar socio..."
              aria-label="Buscar socio en cobranzas"
              class="input input-bordered min-h-11 w-full pl-9 rounded-lg text-sm bg-base-100 focus:outline-none focus:border-teal-700"
            />
          </div>

          <!-- Status Filter -->
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              class="btn btn-sm min-h-11 rounded-full font-semibold text-xs"
              :class="statusFilter === 'all' ? 'btn-primary' : 'btn-ghost border border-base-300'"
              @click="statusFilter = 'all'"
            >
              Todos ({{ totalCount }})
            </button>
            <button
              type="button"
              class="btn btn-sm min-h-11 rounded-full font-semibold text-xs"
              :class="statusFilter === 'pending' ? 'btn-warning' : 'btn-ghost border border-base-300'"
              @click="statusFilter = 'pending'"
            >
              Pendientes ({{ pendingCount }})
            </button>
            <button
              type="button"
              class="btn btn-sm min-h-11 rounded-full font-semibold text-xs"
              :class="statusFilter === 'paid' ? 'btn-success' : 'btn-ghost border border-base-300'"
              @click="statusFilter = 'paid'"
            >
              Pagados ({{ paidCount }})
            </button>
          </div>

          <!-- Vista Mobile (<768px): Tarjetas de monitoreo (solo lectura + ver recibos pagados) -->
          <div class="md:hidden space-y-2.5 min-w-0">
            <article
              v-for="member in filteredMembers"
              :key="member.id"
              class="rounded-xl border border-base-200 bg-base-100 p-3.5 space-y-2.5 min-w-0"
              data-test="step1-mobile-member-card"
            >
              <div class="flex items-center justify-between gap-2 min-w-0">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div
                    class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                    :style="{ backgroundColor: memberSelection.getMemberColor(member.id) }"
                  >
                    {{ memberSelection.getInitials(member.name) }}
                  </div>
                  <div class="min-w-0">
                    <p class="font-semibold text-sm text-base-content truncate">{{ member.name }}</p>
                    <p class="text-xs font-bold text-emerald-600 tabular-nums">
                      {{ formatCurrency(getMemberCollected(member.name)) }}
                    </p>
                  </div>
                </div>
                <span
                  v-if="paymentCollection.isMemberPaid(member.id)"
                  class="badge badge-success badge-sm font-semibold shrink-0"
                >
                  Pagado
                </span>
                <span
                  v-else
                  class="badge badge-warning badge-sm font-semibold shrink-0"
                >
                  Pendiente
                </span>
              </div>

              <div v-if="paymentCollection.isMemberPaid(member.id)" class="pt-1">
                <button
                  type="button"
                  class="btn btn-outline btn-sm min-h-11 w-full gap-1.5"
                  :data-test="`step1-mobile-receipt-btn-${member.id}`"
                  @click="handleSelectMember(member)"
                >
                  <Printer class="w-4 h-4" aria-hidden="true" />
                  <span>Ver Recibo</span>
                </button>
              </div>
            </article>

            <div
              v-if="filteredMembers.length === 0"
              class="text-center py-8 text-base-content/50 text-sm border border-base-200 rounded-xl"
            >
              No se encontraron socios.
            </div>
          </div>

          <!-- Vista iPad/Desktop (>=768px): Tabla de socios -->
          <div
            class="hidden md:block overflow-x-auto lg:overflow-auto w-full border border-base-200 rounded-lg flex-1 min-h-0"
            role="region"
            tabindex="0"
            aria-label="Listado de cobranzas por socio"
          >
            <table class="table table-zebra w-full text-xs md:text-sm">
              <thead class="sticky top-0 z-10">
                <tr class="bg-base-200/50 text-base-content/70">
                  <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider">Socio</th>
                  <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-center">Estado</th>
                  <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-right">Total Recaudado</th>
                  <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="member in filteredMembers"
                  :key="member.id"
                  class="hover:bg-base-200/30 transition-all border-l-4 border-transparent"
                  :class="{ 'bg-teal-50/40 hover:bg-teal-50/60 border-l-teal-700': selectedMemberValue?.id === member.id }"
                >
                  <td class="py-2.5 px-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div
                        class="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                        :style="{ backgroundColor: memberSelection.getMemberColor(member.id) }"
                      >
                        {{ memberSelection.getInitials(member.name) }}
                      </div>
                      <span class="font-semibold text-base-content text-xs truncate">{{ member.name }}</span>
                    </div>
                  </td>
                  <td class="py-2.5 px-3 text-center">
                    <span
                      v-if="paymentCollection.isMemberPaid(member.id)"
                      class="badge badge-success badge-sm font-semibold py-2 px-3 text-xs"
                    >
                      Pagado
                    </span>
                    <span
                      v-else
                      class="badge badge-warning badge-sm font-semibold py-2 px-3 text-xs"
                    >
                      Pendiente
                    </span>
                  </td>
                  <td class="py-2.5 px-3 text-right whitespace-nowrap">
                    <span class="font-bold text-xs text-emerald-600 tabular-nums">
                      {{ formatCurrency(getMemberCollected(member.name)) }}
                    </span>
                  </td>
                  <td class="py-2.5 px-3 text-right whitespace-nowrap">
                    <div class="inline-flex items-center justify-end gap-1.5">
                      <button
                        v-if="paymentCollection.isMemberPaid(member.id) && isAdmin && !isMobile"
                        type="button"
                        class="btn btn-square btn-ghost min-h-11 min-w-11 text-error hover:bg-error/10 animate-none"
                        title="Anular Cobro"
                        aria-label="Anular Cobro"
                        :data-test="`step1-undo-btn-${member.id}`"
                        @click="openUndoModalForMember(member)"
                      >
                        <Trash class="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        v-if="!isMobile || paymentCollection.isMemberPaid(member.id)"
                        type="button"
                        class="btn btn-square min-h-11 min-w-11 animate-none"
                        :class="
                          paymentCollection.isMemberPaid(member.id)
                            ? 'btn-ghost text-teal-700 bg-transparent hover:bg-base-200'
                            : selectedMemberValue?.id === member.id
                              ? 'btn-neutral'
                              : 'btn-primary'
                        "
                        :title="
                          paymentCollection.isMemberPaid(member.id)
                            ? 'Ver Recibo'
                            : selectedMemberValue?.id === member.id
                              ? 'Editando...'
                              : 'Registrar Pago'
                        "
                        :aria-label="
                          paymentCollection.isMemberPaid(member.id)
                            ? `Ver recibo de ${member.name}`
                            : `Registrar pago de ${member.name}`
                        "
                        :data-test="`step1-select-btn-${member.id}`"
                        @click="handleSelectMember(member)"
                      >
                        <span
                          v-if="selectedMemberValue?.id === member.id && !paymentCollection.isMemberPaid(member.id)"
                          class="loading loading-spinner loading-xs"
                        ></span>
                        <Printer v-else-if="paymentCollection.isMemberPaid(member.id)" class="h-4 w-4" aria-hidden="true" />
                        <Wallet v-else class="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="filteredMembers.length === 0">
                  <td colspan="4" class="text-center py-8 text-base-content/50">
                    No se encontraron socios.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Modales de edición/anulación -->
        <EditLoanPaymentModal
          :visible="paymentCollection.isLoanModalOpen.value"
          :due="paymentCollection.editingLoanDue.value"
          @close="() => (paymentCollection.isLoanModalOpen.value = false)"
          @save="paymentCollection.handleLoanPaymentUpdate"
        />
        <EditFineModal
          :visible="paymentCollection.isFineModalOpen.value"
          :initial-data="paymentCollection.editingFineData.value"
          @close="() => (paymentCollection.isFineModalOpen.value = false)"
          @save="paymentCollection.handleFineUpdate"
        />
        <NoveltyModal
          v-if="paymentCollection.isNoveltyModalOpen.value"
          :visible="paymentCollection.isNoveltyModalOpen.value"
          :available-dues="paymentCollection.memberDues.value"
          @close="() => (paymentCollection.isNoveltyModalOpen.value = false)"
          @save="paymentCollection.handleNoveltySave"
        />
        <UndoPaymentModal
          :visible="isUndoModalOpen"
          :member-name="undoTarget?.memberName || ''"
          :total-amount="undoTarget?.totalAmount || 0"
          :operation-count="undoTarget?.operationIds.length || 0"
          :is-submitting="paymentCollection.isUndoing.value"
          @close="closeUndoModal"
          @confirm="handleConfirmUndo"
        />
      </div>

      <!-- Panel Derecho (Desktop split-pane y Resumen en iPad/Mobile sin recorte) - 5 Columnas -->
      <div class="lg:col-span-5 card bg-base-100 border border-base-200 shadow-sm rounded-xl p-4 md:p-5 flex flex-col lg:h-full min-h-0 lg:overflow-auto min-w-0">
        <!-- Vista 1 (solo inline en Desktop lg+): Formulario de Pago o Detalle -->
        <div v-if="hasSelectedMember && isDesktop" class="space-y-4">
          <div class="flex items-center justify-between border-b border-base-200 pb-3 mb-2">
            <button
              type="button"
              class="btn btn-ghost min-h-11 gap-2 text-base-content/60 hover:text-base-content font-semibold text-xs normal-case pl-0 bg-transparent hover:bg-transparent"
              @click="memberSelection.clearSelection()"
            >
              <NavArrowLeft class="w-4 h-4" aria-hidden="true" />
              <span>Cerrar Detalles</span>
            </button>
            <span class="text-xs font-bold uppercase tracking-wider text-base-content/40">Registro de Cobro</span>
          </div>

          <PaymentReceiptView
            v-if="hasViewedOperations"
            :member-name="selectedMemberValue?.name || ''"
            :print-date="memberSelection.printDate.value"
            :viewed-operations="memberSelection.viewedOperations.value || []"
            :viewed-total="memberSelection.viewedTotal.value"
            :can-undo="isAdmin && !isMobile"
            @open-print-modal="printReceipt.openPrintModal"
            @undo-all="openUndoModalForSelectedMember"
          />

          <PaymentForm
            v-else-if="!isMobile"
            :member-name="selectedMemberValue?.name || ''"
            :print-date="memberSelection.printDate.value"
            :loading-dues="paymentCollection.loadingDues.value"
            :stock-dues="paymentCollection.stockDues.value"
            :loan-dues="paymentCollection.loanDues.value"
            :other-dues="paymentCollection.otherDues.value"
            :novelty-payments="paymentCollection.noveltyPayments.value"
            :payments="paymentCollection.payments.value"
            :total-to-pay="paymentCollection.totalToPay.value"
            :total-interest="paymentCollection.totalInterest.value"
            :is-submitting="paymentCollection.isSubmitting.value"
            @submit="handlePayment"
            @print="printFormReceipt.printReceipt"
            @edit-payment="paymentCollection.editPayment"
            @delete-payment="paymentCollection.deletePayment"
            @add-fine="paymentCollection.addFine"
            @add-novelty="paymentCollection.addNovelty"
            @delete-novelty="paymentCollection.deleteNovelty"
          />
        </div>

        <!-- Vista 2: Resumen de Cobros -->
        <div v-else class="space-y-4">
          <h3 class="text-sm font-bold text-base-content border-b border-base-200 pb-3 mb-2">
            Resumen de Cobros
          </h3>

          <div class="space-y-3.5">
            <div class="flex justify-between items-baseline text-xs">
              <span class="text-base-content/60 font-medium">Recaudo Total:</span>
              <span class="font-bold text-emerald-600 text-sm tabular-nums">{{ formatCurrency(totalCollected) }}</span>
            </div>
            <div class="flex justify-between items-baseline text-xs">
              <span class="text-base-content/60 font-medium">Socios que Pagaron:</span>
              <span class="font-bold text-base-content text-sm tabular-nums">{{ paidCount }} / {{ totalCount }}</span>
            </div>
            <div class="flex justify-between items-baseline text-xs">
              <span class="text-base-content/60 font-medium">Porcentaje Recaudado:</span>
              <span class="font-bold text-base-content text-sm tabular-nums">
                {{ totalCount > 0 ? ((paidCount / totalCount) * 100).toFixed(0) : 0 }}%
              </span>
            </div>
          </div>

          <!-- Circular Chart -->
          <div class="flex justify-center py-3">
            <div class="relative w-28 h-28 flex items-center justify-center">
              <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle class="text-base-200" stroke-width="8" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
                <circle
                  class="text-teal-700 transition-all duration-500"
                  stroke-width="8"
                  :stroke-dasharray="251.2"
                  :stroke-dashoffset="251.2 - 251.2 * (totalCount > 0 ? paidCount / totalCount : 0)"
                  stroke-linecap="round"
                  stroke="currentColor"
                  fill="transparent"
                  r="40"
                  cx="50"
                  cy="50"
                />
              </svg>
              <div class="absolute flex flex-col items-center justify-center text-center">
                <span class="text-xl font-extrabold text-base-content leading-none tabular-nums">{{ paidCount }}</span>
                <span class="text-[10px] text-base-content/50 uppercase font-bold tracking-wider mt-1">Socios Al Día</span>
              </div>
            </div>
          </div>

          <!-- Info Box -->
          <div class="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-blue-800">
            <InfoCircle class="h-5 w-5 text-blue-600 shrink-0" aria-hidden="true" />
            <p>
              Una vez registrados todos los cobros, haz clic en <strong>'Siguiente Paso'</strong> para proceder con el Paso 2: Cálculo de Revalorización.
            </p>
          </div>

          <!-- Actions (ocultas en Mobile Solo-Monitor) -->
          <OperationGuard operation-name="Avanzar en cobranzas" mode="hide">
            <div class="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                class="btn btn-block min-h-11 bg-teal-850 hover:bg-teal-900 text-white font-semibold rounded-lg text-sm border-0"
                data-test="step1-next-btn"
                @click="goToNextStep"
              >
                Siguiente Paso: Revalorización
              </button>
              <button
                type="button"
                class="btn btn-block min-h-11 btn-outline border-base-300 hover:bg-base-200 hover:text-base-content text-sm font-semibold rounded-lg"
                @click="saveDraft"
              >
                Guardar Borrador
              </button>
            </div>
          </OperationGuard>
        </div>
      </div>
    </div>

    <!-- Drawer/Sheet Modal para iPad y Mobile (<1024px) al seleccionar socio -->
    <Modal
      :show="hasSelectedMember && !isDesktop"
      :title="hasViewedOperations ? 'Recibo de Pago' : 'Registro de Cobro'"
      max-width="max-w-2xl"
      @close="memberSelection.clearSelection()"
    >
      <div data-test="step1-sheet-content">
        <PaymentReceiptView
          v-if="hasViewedOperations"
          :member-name="selectedMemberValue?.name || ''"
          :print-date="memberSelection.printDate.value"
          :viewed-operations="memberSelection.viewedOperations.value || []"
          :viewed-total="memberSelection.viewedTotal.value"
          :can-undo="isAdmin && !isMobile"
          @open-print-modal="printReceipt.openPrintModal"
          @undo-all="openUndoModalForSelectedMember"
        />

        <PaymentForm
          v-else-if="!isMobile"
          :member-name="selectedMemberValue?.name || ''"
          :print-date="memberSelection.printDate.value"
          :loading-dues="paymentCollection.loadingDues.value"
          :stock-dues="paymentCollection.stockDues.value"
          :loan-dues="paymentCollection.loanDues.value"
          :other-dues="paymentCollection.otherDues.value"
          :novelty-payments="paymentCollection.noveltyPayments.value"
          :payments="paymentCollection.payments.value"
          :total-to-pay="paymentCollection.totalToPay.value"
          :total-interest="paymentCollection.totalInterest.value"
          :is-submitting="paymentCollection.isSubmitting.value"
          @submit="handlePayment"
          @print="printFormReceipt.printReceipt"
          @edit-payment="paymentCollection.editPayment"
          @delete-payment="paymentCollection.deletePayment"
          @add-fine="paymentCollection.addFine"
          @add-novelty="paymentCollection.addNovelty"
          @delete-novelty="paymentCollection.deleteNovelty"
        />
      </div>
    </Modal>

    <!-- Modales adicionales de impresión -->
    <PrintReceiptModal
      :is-open="printReceipt.isPrintModalOpen.value"
      :member-name="selectedMemberValue?.name || null"
      :print-date="memberSelection.printDate.value"
      :viewed-operations="memberSelection.viewedOperations.value"
      :viewed-total="memberSelection.viewedTotal.value"
      @close="printReceipt.closePrintModal"
      @print="printReceipt.printReceipt"
    />

    <PrintAllDraftsModal
      :is-open="isPrintAllModalOpen"
      :members="membersList"
      :print-date="memberSelection.printDate.value"
      @close="isPrintAllModalOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
// 1. Imports
import { ref, computed, onMounted, watch } from 'vue'
import { WarningTriangle, NavArrowLeft, Printer, Search, InfoCircle, Wallet, Trash } from 'iconoir-vue/regular'
import type { Member } from '@/api/members.api'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useActiveMeetingStore } from '../../stores/activeMeeting'
import { usePaymentCollection } from '../../composables/usePaymentCollection'
import { useMemberSelection } from '../../composables/useMemberSelection'
import { usePrintReceipt } from '@/shared/composables/usePrintReceipt'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'
import { useToast } from '@/shared/composables/useToast'
import { formatCurrency } from '@/shared/utils/formatters'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import PaymentForm from './collection/PaymentForm.vue'
import PaymentReceiptView from './collection/PaymentReceiptView.vue'
import PrintReceiptModal from '@/shared/components/PrintReceiptModal.vue'
import EditLoanPaymentModal from './EditLoanPaymentModal.vue'
import EditFineModal from './EditFineModal.vue'
import NoveltyModal from './NoveltyModal.vue'
import PrintAllDraftsModal from './collection/PrintAllDraftsModal.vue'
import UndoPaymentModal from './collection/UndoPaymentModal.vue'
import './Step1Collection.print.css'

// 2. Props y emits
defineEmits<{
  completed: []
}>()

// 3. Composables y stores
const toast = useToast()
const authStore = useAuthStore()
const isAdmin = computed(() => authStore.isAdmin)
const { isMobile, isDesktop } = useDeviceCapabilities()
const store = useActiveMeetingStore()
const paymentCollection = usePaymentCollection()
const memberSelection = useMemberSelection(paymentCollection)
const printReceipt = usePrintReceipt(memberSelection.selectedMember)
const printFormReceipt = usePrintReceipt(
  memberSelection.selectedMember,
  'payment-form-receipt',
  'payment-receipt-print-container',
  'payment-receipt-print'
)

// 4. Reactive state
const isPrintAllModalOpen = ref(false)
const isUndoModalOpen = ref(false)
const undoTarget = ref<{
  memberId: string
  memberName: string
  totalAmount: number
  operationIds: string[]
} | null>(null)
const searchQuery = ref('')
const statusFilter = ref<'all' | 'pending' | 'paid'>('all')

// 5. Computed properties
const totalCollected = computed(() =>
  paymentCollection.completedPayments.value.reduce((sum, p) => sum + p.amount, 0)
)

const isLoadingMembers = computed(() => memberSelection.loadingMembers.value)
const memberError = computed(() => memberSelection.error.value)
const membersList = computed(() => memberSelection.members.value)
const selectedMemberValue = computed(() => memberSelection.selectedMember.value)
const hasSelectedMember = computed(() => !!memberSelection.selectedMember.value)
const hasViewedOperations = computed(() => !!memberSelection.viewedOperations.value)

const paidCount = computed(() =>
  membersList.value.filter((m) => paymentCollection.isMemberPaid(m.id)).length
)

const pendingCount = computed(() =>
  membersList.value.filter((m) => !paymentCollection.isMemberPaid(m.id)).length
)

const totalCount = computed(() => membersList.value.length)

const filteredMembers = computed(() => {
  let result = membersList.value

  if (statusFilter.value === 'paid') {
    result = result.filter((m) => paymentCollection.isMemberPaid(m.id))
  } else if (statusFilter.value === 'pending') {
    result = result.filter((m) => !paymentCollection.isMemberPaid(m.id))
  }

  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter((m) => m.name.toLowerCase().includes(query))
  }

  return result
})

function getMemberCollected(memberName: string): number {
  const payment = paymentCollection.completedPayments.value.find(
    (p) => p.memberName === memberName
  )
  return payment?.amount || 0
}

// 6. Methods
async function handleSelectMember(member: Member) {
  if (isMobile.value && !paymentCollection.isMemberPaid(member.id)) {
    return
  }
  await memberSelection.selectMember(member)
}

async function handlePayment() {
  if (isMobile.value) return
  try {
    await paymentCollection.handlePayment()
    memberSelection.clearSelection()
    if (store.meetingId) {
      await paymentCollection.fetchMeetingPayments(
        store.meetingId,
        memberSelection.members.value
      )
    }
    await store.refreshActiveMeeting()
  } catch (error) {
    console.error('Error al registrar pago:', error)
  }
}

function goToNextStep() {
  store.nextStep()
}

function saveDraft() {
  toast.success('Borrador guardado localmente.')
}

function openUndoModalForMember(member: { id: string; name: string }) {
  if (isMobile.value) return
  const operationIds = paymentCollection.paidMemberOperationIds.value.get(member.id) || []
  if (operationIds.length === 0) {
    toast.error('No se encontraron operaciones para anular.')
    return
  }
  undoTarget.value = {
    memberId: member.id,
    memberName: member.name,
    totalAmount: getMemberCollected(member.name),
    operationIds,
  }
  isUndoModalOpen.value = true
}

function openUndoModalForSelectedMember() {
  if (isMobile.value) return
  const member = selectedMemberValue.value
  if (!member) return
  const viewedOps = memberSelection.viewedOperations.value || []
  const operationIds = viewedOps
    .map((op: { id?: string; operation_id?: string }) => op.id || op.operation_id)
    .filter((id): id is string => Boolean(id))

  if (operationIds.length === 0) {
    openUndoModalForMember(member)
    return
  }

  undoTarget.value = {
    memberId: member.id,
    memberName: member.name,
    totalAmount: memberSelection.viewedTotal.value,
    operationIds,
  }
  isUndoModalOpen.value = true
}

function closeUndoModal() {
  if (paymentCollection.isUndoing.value) return
  isUndoModalOpen.value = false
  undoTarget.value = null
}

async function handleConfirmUndo(reason: string) {
  if (!store.meetingId || !undoTarget.value) return

  try {
    await paymentCollection.undoMeetingOperations(
      store.meetingId,
      undoTarget.value.operationIds,
      reason
    )

    if (selectedMemberValue.value?.id === undoTarget.value.memberId) {
      memberSelection.clearSelection()
    }

    await paymentCollection.fetchMeetingPayments(
      store.meetingId,
      memberSelection.members.value
    )
    await store.refreshActiveMeeting()

    isUndoModalOpen.value = false
    undoTarget.value = null
    toast.success('Cobro anulado exitosamente.')
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : 'No se pudo anular el cobro.'
    )
  }
}

// 7. Lifecycle hooks
onMounted(async () => {
  await memberSelection.loadMembers()
})

watch(
  () => store.meetingId,
  async (newMeetingId, oldMeetingId) => {
    if (newMeetingId && newMeetingId !== oldMeetingId && memberSelection.members.value.length > 0) {
      await paymentCollection.fetchMeetingPayments(
        newMeetingId,
        memberSelection.members.value
      )
    }
  }
)
</script>
