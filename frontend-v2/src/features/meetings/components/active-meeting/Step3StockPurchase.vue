<template>
  <div class="lg:h-full flex flex-col min-h-0 lg:overflow-hidden min-w-0">
    <div v-if="loading" class="flex justify-center items-center py-12 flex-1">
      <span class="loading loading-spinner loading-lg text-teal-700"></span>
    </div>

    <div v-if="error && !loading" class="alert alert-error mb-4 shadow-sm shrink-0">
      <WarningTriangle class="shrink-0 h-6 w-6" aria-hidden="true" />
      <span>{{ error }}</span>
    </div>

    <div
      v-if="!loading && !error"
      class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch flex-1 min-h-0 lg:overflow-hidden min-w-0"
    >
      <!-- Panel Izquierdo (Workspace Principal) - 8 Columnas -->
      <div class="lg:col-span-8 card bg-base-100 border border-base-200 shadow-sm rounded-xl p-4 md:p-5 flex flex-col lg:h-full min-h-0 lg:overflow-hidden min-w-0">
        <!-- Caso 1: Detalle de operación seleccionada -->
        <div v-if="selectedOperation" class="space-y-4 flex-1 flex flex-col min-h-0 lg:overflow-hidden min-w-0">
          <div class="flex flex-wrap justify-between items-center gap-3 mb-2 shrink-0">
            <div class="min-w-0">
              <h2 class="text-lg sm:text-xl font-bold">Detalle de Operación</h2>
              <p class="text-xs text-base-content/60 truncate">
                {{ getMemberName(selectedOperation.member_id) }} - {{ formatDate(selectedOperation.date) }}
              </p>
            </div>
            <button type="button" class="btn btn-outline btn-sm min-h-11 rounded-lg" @click="selectedOperation = null">
              Regresar
            </button>
          </div>
          <div class="flex-1 lg:overflow-auto min-w-0">
            <OperationDetails :operation="selectedOperation" />
          </div>
        </div>

        <!-- Caso 2: Vista Principal (Por Socio u Operaciones) -->
        <div v-else class="space-y-3.5 flex-1 flex flex-col min-h-0 lg:overflow-hidden min-w-0">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
            <div class="min-w-0">
              <h2 class="text-lg font-bold text-base-content">Compra de Acciones (Paso 3)</h2>
              <p class="text-xs text-base-content/60 mt-1">
                Registra las acciones compradas por los socios en esta reunión. Cada acción tiene un valor nominal de $10.00.
              </p>
            </div>
            <!-- View switcher -->
            <div class="join border border-base-300 rounded-lg p-0.5 bg-base-200/50 shrink-0">
              <button
                type="button"
                class="btn btn-sm min-h-11 join-item text-xs"
                :class="activeView === 'members' ? 'btn-active bg-base-100 font-bold shadow-xs' : 'btn-ghost text-base-content/70'"
                @click="activeView = 'members'"
              >
                Por Socio
              </button>
              <button
                type="button"
                class="btn btn-sm min-h-11 join-item text-xs"
                :class="activeView === 'operations' ? 'btn-active bg-base-100 font-bold shadow-xs' : 'btn-ghost text-base-content/70'"
                @click="activeView = 'operations'"
              >
                Operaciones ({{ registeredOperations.length }})
              </button>
            </div>
          </div>

          <!-- Search Bar -->
          <div class="relative w-full sm:max-w-sm shrink-0">
            <span class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search class="w-4 h-4 text-base-content/40" aria-hidden="true" />
            </span>
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="activeView === 'members' ? 'Buscar socio...' : 'Buscar operación o socio...'"
              aria-label="Buscar en compra de acciones"
              class="input input-bordered min-h-11 w-full pl-9 rounded-lg text-sm bg-base-100 focus:outline-none focus:border-teal-700"
            />
          </div>

          <!-- Vista Por Socio -->
          <template v-if="activeView === 'members'">
            <!-- Mobile Cards (<768px) -->
            <div class="md:hidden space-y-2.5 min-w-0">
              <article
                v-for="member in paginatedMembers"
                :key="member.id"
                class="rounded-xl border border-base-200 bg-base-100 p-3.5 space-y-2.5 min-w-0"
              >
                <div class="flex items-center justify-between gap-2 min-w-0">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div
                      class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                      :style="{ backgroundColor: getMemberColor(member.id) }"
                    >
                      {{ getInitials(member.name) }}
                    </div>
                    <div class="min-w-0">
                      <p class="font-semibold text-sm text-base-content truncate">{{ member.name }}</p>
                      <p class="text-xs text-base-content/60">
                        {{ getMemberPurchasedShares(member.id) }} compradas · {{ accumulatedSharesByMember[member.id] || 0 }} acum.
                      </p>
                    </div>
                  </div>
                  <span class="font-bold text-sm text-emerald-600 tabular-nums shrink-0">
                    {{ formatCurrency(getMemberTotalInvestment(member.id)) }}
                  </span>
                </div>
                <div v-if="getMemberPurchasedShares(member.id) > 0 || getMemberTotalInvestment(member.id) > 0">
                  <button
                    type="button"
                    class="btn btn-outline btn-sm min-h-11 w-full gap-1.5"
                    @click="viewReceiptForMember(member)"
                  >
                    <Printer class="w-4 h-4" aria-hidden="true" />
                    <span>Ver Recibo</span>
                  </button>
                </div>
              </article>
              <div v-if="filteredMembers.length === 0" class="text-center py-8 text-base-content/50 text-sm">
                No se encontraron socios.
              </div>
            </div>

            <!-- Table iPad/Desktop (>=768px) -->
            <div
              class="hidden md:block overflow-x-auto lg:overflow-auto w-full border border-base-200 rounded-lg flex-1 min-h-0"
              role="region"
              tabindex="0"
              aria-label="Tabla de compra de acciones por socio"
            >
              <table class="table table-zebra w-full text-xs md:text-sm">
                <thead class="sticky top-0 z-10">
                  <tr class="bg-base-200/50 text-base-content/70">
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider">Socio</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-center">Compradas</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-right">Inversión</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-right">Acumulado</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-center">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="member in paginatedMembers"
                    :key="member.id"
                    class="hover:bg-base-200/30 transition-all border-l-4 border-transparent"
                  >
                    <td class="py-2.5 px-3">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <div
                          class="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                          :style="{ backgroundColor: getMemberColor(member.id) }"
                        >
                          {{ getInitials(member.name) }}
                        </div>
                        <span class="font-semibold text-base-content text-xs truncate">{{ member.name }}</span>
                      </div>
                    </td>
                    <td class="py-2.5 px-3 text-center whitespace-nowrap">
                      <span class="font-medium text-xs">{{ getMemberPurchasedShares(member.id) }} acc.</span>
                    </td>
                    <td class="py-2.5 px-3 text-right whitespace-nowrap">
                      <span class="font-bold text-xs text-emerald-600 tabular-nums">
                        {{ formatCurrency(getMemberTotalInvestment(member.id)) }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3 text-right whitespace-nowrap">
                      <span class="text-xs text-base-content/70 tabular-nums">
                        {{ accumulatedSharesByMember[member.id] || 0 }} acum.
                      </span>
                    </td>
                    <td class="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        class="btn btn-ghost btn-square min-h-11 min-w-11"
                        :aria-label="`Opciones para ${member.name}`"
                        :data-test="`step3-actions-btn-${member.id}`"
                        @click="openActionSheet(member)"
                      >
                        <MoreVert class="h-5 w-5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="filteredMembers.length === 0">
                    <td colspan="5" class="text-center py-8 text-base-content/50">
                      No se encontraron socios.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Vista Operaciones -->
          <template v-else>
            <!-- Mobile Cards (<768px) -->
            <div class="md:hidden space-y-2.5 min-w-0">
              <article
                v-for="op in paginatedOperations"
                :key="op.id"
                class="rounded-xl border border-base-200 bg-base-100 p-3.5 space-y-2 min-w-0"
              >
                <div class="flex items-start justify-between gap-2 min-w-0">
                  <div class="min-w-0">
                    <p class="font-semibold text-sm text-base-content truncate">{{ getMemberName(op.member_id) }}</p>
                    <p class="text-xs text-base-content/70 break-words">{{ op.description || op.type }}</p>
                  </div>
                  <span class="font-bold text-sm text-emerald-600 tabular-nums shrink-0">
                    {{ formatCurrency(op.total_amount) }}
                  </span>
                </div>
                <div class="flex gap-2 pt-1">
                  <button type="button" class="btn btn-outline btn-sm min-h-11 flex-1 gap-1.5" @click="selectedOperation = op">
                    <Eye class="w-4 h-4" aria-hidden="true" />
                    <span>Detalle</span>
                  </button>
                  <button type="button" class="btn btn-outline btn-sm min-h-11 flex-1 gap-1.5" @click="viewReceiptForSingleOperation(op)">
                    <Printer class="w-4 h-4" aria-hidden="true" />
                    <span>Recibo</span>
                  </button>
                </div>
              </article>
              <div v-if="filteredOperations.length === 0" class="text-center py-8 text-base-content/50 text-sm">
                No hay operaciones de compra registradas en esta reunión.
              </div>
            </div>

            <!-- Table iPad/Desktop (>=768px) -->
            <div
              class="hidden md:block overflow-x-auto lg:overflow-auto w-full border border-base-200 rounded-lg flex-1 min-h-0"
              role="region"
              tabindex="0"
              aria-label="Tabla de operaciones de compra"
            >
              <table class="table table-zebra w-full text-xs md:text-sm">
                <thead class="sticky top-0 z-10">
                  <tr class="bg-base-200/50 text-base-content/70">
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider">Socio</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider">Descripción</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-center">Acciones</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-right">Inversión</th>
                    <th class="py-2 px-3 font-bold text-[11px] uppercase tracking-wider text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="op in paginatedOperations"
                    :key="op.id"
                    class="hover:bg-base-200/30 transition-all"
                  >
                    <td class="py-2.5 px-3">
                      <span class="font-semibold text-xs text-base-content">{{ getMemberName(op.member_id) }}</span>
                    </td>
                    <td class="py-2.5 px-3 max-w-[180px] truncate">
                      <span class="text-xs text-base-content/85">{{ op.description || op.type }}</span>
                    </td>
                    <td class="py-2.5 px-3 text-center whitespace-nowrap">
                      <span class="font-medium text-xs">{{ getQuantityFromOperation(op) }} uds</span>
                    </td>
                    <td class="py-2.5 px-3 text-right whitespace-nowrap">
                      <span class="font-bold text-xs text-emerald-600 tabular-nums">{{ formatCurrency(op.total_amount) }}</span>
                    </td>
                    <td class="py-2.5 px-3 text-center whitespace-nowrap">
                      <div class="flex justify-center items-center gap-1">
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm min-h-11 text-teal-700"
                          title="Ver detalle"
                          @click="selectedOperation = op"
                        >
                          <Eye class="h-4 w-4" aria-hidden="true" />
                          <span class="hidden lg:inline text-xs">Detalle</span>
                        </button>
                        <button
                          type="button"
                          class="btn btn-ghost btn-square min-h-11 min-w-11 text-teal-700"
                          title="Imprimir Recibo"
                          aria-label="Imprimir Recibo"
                          @click="viewReceiptForSingleOperation(op)"
                        >
                          <Printer class="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="filteredOperations.length === 0">
                    <td colspan="5" class="text-center py-8 text-base-content/50">
                      No hay operaciones de compra registradas en esta reunión.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Pagination Footer -->
          <div class="flex flex-wrap items-center justify-between gap-2 shrink-0 pt-2 border-t border-base-100">
            <span class="text-xs text-base-content/60">
              {{ activeView === 'members' ? `Mostrando ${filteredMembers.length} socios` : `Mostrando ${filteredOperations.length} operaciones` }}
            </span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="btn btn-outline btn-sm min-h-11 font-semibold rounded-lg"
                :disabled="activeView === 'members' ? currentPage === 1 : operationsCurrentPage === 1"
                @click="activeView === 'members' ? currentPage-- : operationsCurrentPage--"
              >
                Anterior
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm min-h-11 font-semibold rounded-lg"
                :disabled="activeView === 'members' ? currentPage >= totalPages : operationsCurrentPage >= totalOperationsPages"
                @click="activeView === 'members' ? currentPage++ : operationsCurrentPage++"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Panel Derecho (Sidebar de Resumen / Gráfico) - 4 Columnas -->
      <div class="lg:col-span-4 card bg-base-100 border border-base-200 shadow-sm rounded-xl p-4 md:p-5 flex flex-col lg:h-full min-h-0 justify-between lg:overflow-auto min-w-0">
        <div class="space-y-4">
          <h3 class="text-sm font-bold text-base-content border-b border-base-200 pb-3 mb-2">Resumen de Compra</h3>

          <div class="space-y-3.5">
            <div class="flex justify-between items-baseline text-xs gap-2">
              <span class="text-base-content/60 font-medium">Total Acciones Compradas:</span>
              <span class="font-bold text-base-content text-sm tabular-nums">{{ totalStocksPurchased }} Acciones</span>
            </div>
            <div class="flex justify-between items-baseline text-xs gap-2">
              <span class="text-base-content/60 font-medium">Capital Recaudado:</span>
              <span class="font-bold text-emerald-600 text-sm tabular-nums">{{ formatCurrency(totalCapitalCollected) }}</span>
            </div>
            <div class="flex justify-between items-baseline text-xs gap-2">
              <span class="text-base-content/60 font-medium">Valor de Acción Nominal:</span>
              <span class="font-bold text-base-content text-sm">$10.00</span>
            </div>
          </div>

          <div class="flex justify-center py-3">
            <div class="relative w-28 h-28 flex items-center justify-center">
              <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle class="text-base-200" stroke-width="8" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
                <circle
                  class="text-teal-700 transition-all duration-500"
                  stroke-width="8"
                  :stroke-dasharray="251.2"
                  :stroke-dashoffset="251.2 - 251.2 * Math.min(totalStocksPurchased / 100, 1)"
                  stroke-linecap="round"
                  stroke="currentColor"
                  fill="transparent"
                  r="40"
                  cx="50"
                  cy="50"
                />
              </svg>
              <div class="absolute flex flex-col items-center justify-center text-center">
                <span class="text-xl font-extrabold text-base-content leading-none tabular-nums">{{ totalStocksPurchased }}</span>
                <span class="text-[9px] text-base-content/50 uppercase font-bold tracking-wider mt-1">Acciones</span>
              </div>
            </div>
          </div>

          <div class="bg-teal-50/40 border border-teal-100 rounded-xl p-4 flex gap-3 text-xs leading-relaxed text-teal-800">
            <InfoCircle class="h-5 w-5 text-teal-600 shrink-0" aria-hidden="true" />
            <p>
              Una vez registradas todas las acciones compradas, haz clic en 'Siguiente Paso' para proceder con el Paso 4 de Modificación.
            </p>
          </div>
        </div>

        <OperationGuard operation-name="Avanzar desde compra de acciones" mode="hide">
          <div class="space-y-2 mt-6">
            <button
              type="button"
              class="btn btn-block min-h-11 bg-black hover:bg-neutral-800 text-white font-semibold rounded-lg text-sm border-0"
              @click="$emit('completed')"
            >
              Siguiente Paso: Modificar
            </button>
            <button
              type="button"
              class="btn btn-block min-h-11 btn-outline border-base-300 hover:bg-base-200 text-base-content font-semibold rounded-lg text-sm"
              @click="saveDraft"
            >
              Guardar Borrador
            </button>
          </div>
        </OperationGuard>
      </div>
    </div>

    <!-- Action Sheet Modal sin recorte para acciones de socio (reemplaza .dropdown-end recortado) -->
    <Modal
      :show="Boolean(actionSheetMember)"
      :title="actionSheetMember ? `Acciones · ${actionSheetMember.name}` : 'Acciones'"
      max-width="max-w-sm"
      @close="actionSheetMember = null"
    >
      <div v-if="actionSheetMember" class="flex flex-col gap-2" data-test="step3-action-sheet">
        <button
          v-if="!isMobile"
          type="button"
          class="btn btn-outline min-h-11 justify-start gap-2.5"
          data-test="step3-action-buy"
          @click="handleActionSheetBuy"
        >
          <PlusCircle class="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Agregar Compra</span>
        </button>
        <button
          v-if="!isMobile"
          type="button"
          class="btn btn-outline min-h-11 justify-start gap-2.5"
          data-test="step3-action-cdt"
          @click="handleActionSheetCdt"
        >
          <Coins class="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Crear CDT</span>
        </button>
        <button
          v-if="getMemberPurchasedShares(actionSheetMember.id) > 0 || getMemberTotalInvestment(actionSheetMember.id) > 0"
          type="button"
          class="btn btn-outline min-h-11 justify-start gap-2.5"
          data-test="step3-action-receipt"
          @click="handleActionSheetReceipt"
        >
          <Printer class="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Imprimir Recibo</span>
        </button>
      </div>
    </Modal>

    <!-- Modals -->
    <EditBuyStockModal
      :visible="showBuyModal"
      :isEditing="isEditingBuy"
      :initialData="buyModalForm"
      :stocks="stocks"
      :members="members"
      @save="handleBuyModalSave"
      @cancel="closeBuyModal"
    />

    <CreateCdtModal
      :visible="showCdtModal"
      :members="members"
      :memberId="selectedMember?.id"
      @save="handleCdtModalSave"
      @cancel="closeCdtModal"
    />

    <PrintReceiptModal
      :is-open="printReceipt.isPrintModalOpen.value"
      :member-name="selectedMemberName"
      :print-date="purchasePrintDate"
      :viewed-operations="viewedPurchaseOperations"
      :viewed-total="purchaseTotal"
      title="Detalle de Compras"
      total-label="Total:"
      modal-id="purchase-receipt-print-modal"
      @close="printReceipt.closePrintModal"
      @print="printReceipt.printReceipt"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { WarningTriangle, Search, InfoCircle, Printer, PlusCircle, Coins, Eye, MoreVert } from 'iconoir-vue/regular'
import { membersApi, type Member, type PurchaseStockRequest } from '@/api/members.api'
import { stocksApi, type Stock } from '@/api/stocks.api'
import { useActiveMeetingStore } from '../../stores/activeMeeting'
import { meetingsApi, type Operation } from '@/api/meetings.api'
import { formatCurrency } from '@/shared/utils/formatters'
import { usePrintReceipt } from '@/shared/composables/usePrintReceipt'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'
import { useToast } from '@/shared/composables/useToast'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import EditBuyStockModal from './EditBuyStockModal.vue'
import CreateCdtModal from './CreateCdtModal.vue'
import PrintReceiptModal from '@/shared/components/PrintReceiptModal.vue'
import OperationDetails from '@/shared/components/OperationDetails.vue'

defineEmits<{
  completed: []
}>()

const toast = useToast()
const { isMobile } = useDeviceCapabilities()
const store = useActiveMeetingStore()
const actionSheetMember = ref<Member | null>(null)

function openActionSheet(member: Member) {
  actionSheetMember.value = member
}

function handleActionSheetBuy() {
  if (!actionSheetMember.value) return
  const member = actionSheetMember.value
  actionSheetMember.value = null
  openBuyModal(member)
}

function handleActionSheetCdt() {
  if (!actionSheetMember.value) return
  const member = actionSheetMember.value
  actionSheetMember.value = null
  openCdtModal(member)
}

function handleActionSheetReceipt() {
  if (!actionSheetMember.value) return
  const member = actionSheetMember.value
  actionSheetMember.value = null
  viewReceiptForMember(member)
}
const members = ref<Member[]>([])
const stocks = ref<Stock[]>([])
const registeredOperations = ref<Operation[]>([])
const accumulatedSharesByMember = ref<Record<string, number>>({})

const loading = ref(false)
const error = ref<string | null>(null)

// View Toggle & Selection
const activeView = ref<'members' | 'operations'>('members')
const selectedOperation = ref<Operation | null>(null)

// Search & Pagination
const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = 5
const operationsCurrentPage = ref(1)
const operationsItemsPerPage = 5

// Modals State
const showBuyModal = ref(false)
const isEditingBuy = ref(false)
const buyModalForm = ref<{
  memberId?: string
  stockId: string
  quantity: number
  cashAmount: number
}>({
  stockId: '',
  quantity: 1,
  cashAmount: 0
})

const showCdtModal = ref(false)

// Print State
const selectedMember = ref<Member | null>(null)
const selectedMemberName = computed(() => selectedMember.value?.name || '')
const purchasePrintDate = ref('')
const viewedPurchaseOperations = ref<any[]>([])
const purchaseTotal = ref(0)

const printReceipt = usePrintReceipt(
  selectedMember,
  'purchase-receipt-print-modal',
  'purchase-receipt-print-container',
  'purchase-receipt-print'
)

// Computed Properties for Summary
const totalStocksPurchased = computed(() => {
  return registeredOperations.value.reduce((sum, op) => sum + getQuantityFromOperation(op), 0)
})

const totalCapitalCollected = computed(() => {
  return registeredOperations.value.reduce((sum, op) => sum + (op.total_amount || 0), 0)
})

// Filtered and Paginated Members
const filteredMembers = computed(() => {
  if (!searchQuery.value) return members.value
  const query = searchQuery.value.toLowerCase()
  return members.value.filter(m => m.name.toLowerCase().includes(query))
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredMembers.value.length / itemsPerPage)))

const paginatedMembers = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredMembers.value.slice(start, start + itemsPerPage)
})

// Filtered and Paginated Operations
const filteredOperations = computed(() => {
  if (!searchQuery.value) return registeredOperations.value
  const query = searchQuery.value.toLowerCase()
  return registeredOperations.value.filter(op => {
    const memberName = getMemberName(op.member_id).toLowerCase()
    const desc = (op.description || '').toLowerCase()
    return memberName.includes(query) || desc.includes(query)
  })
})

const totalOperationsPages = computed(() => Math.max(1, Math.ceil(filteredOperations.value.length / operationsItemsPerPage)))

const paginatedOperations = computed(() => {
  const start = (operationsCurrentPage.value - 1) * operationsItemsPerPage
  return filteredOperations.value.slice(start, start + operationsItemsPerPage)
})

// Reset current pages when query changes
watch(searchQuery, () => {
  currentPage.value = 1
  operationsCurrentPage.value = 1
})

function getMemberPurchasedShares(memberId: string): number {
  return registeredOperations.value
    .filter(op => op.member_id === memberId && !op.description?.includes('CDT'))
    .reduce((sum, op) => sum + getQuantityFromOperation(op), 0)
}

function getMemberTotalInvestment(memberId: string): number {
  return registeredOperations.value
    .filter(op => op.member_id === memberId)
    .reduce((sum, op) => sum + (op.total_amount || 0), 0)
}

function getMemberName(memberId?: string): string {
  if (!memberId) return 'Fondo / General'
  const member = members.value.find(m => m.id === memberId)
  return member ? member.name : memberId
}

function formatDate(date: string | Date): string {
  if (!date) return ''
  return new Date(date).toLocaleDateString()
}

function getQuantityFromOperation(operation: Operation): number {
  if (operation.description?.includes('CDT')) return 0
  const match = operation.description?.match(/(\d+)\s*(?:acciones|uds)/i)
  if (match) {
    return parseInt(match[1], 10)
  }
  return Math.round((operation.total_amount || 0) / 10)
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getMemberColor(memberId: string): string {
  const colors = ['#0d9488', '#0891b2', '#0284c7', '#4f46e5', '#7c3aed', '#db2777', '#ea580c', '#e11d48']
  let hash = 0
  for (let i = 0; i < memberId.length; i++) {
    hash = memberId.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
}

// Fetch Functions
async function loadRegisteredOperations() {
  if (!store.meetingId) return
  try {
    const operations = await meetingsApi.getMeetingPurchases(store.meetingId)
    registeredOperations.value = operations
  } catch (e) {
    console.error('Error loading registered operations:', e)
  }
}

async function loadAccumulatedShares() {
  await Promise.all(
    members.value.map(async (member) => {
      try {
        const subs = await membersApi.getMemberStockSubscriptions(member.id)
        const total = subs.reduce((sum, sub) => sum + (sub.quantity || 0), 0)
        accumulatedSharesByMember.value[member.id] = total
      } catch (e) {
        console.error(`Error loading subscriptions for member ${member.id}:`, e)
        accumulatedSharesByMember.value[member.id] = 0
      }
    })
  )
}

// Modal actions
function openBuyModal(member: Member) {
  selectedMember.value = member
  buyModalForm.value = {
    memberId: member.id,
    stockId: '',
    quantity: 1,
    cashAmount: 0
  }
  isEditingBuy.value = false
  showBuyModal.value = true
}

function closeBuyModal() {
  showBuyModal.value = false
}

function openCdtModal(member: Member) {
  selectedMember.value = member
  showCdtModal.value = true
}

function closeCdtModal() {
  showCdtModal.value = false
}

async function handleBuyModalSave(line: any) {
  if (!store.meetingId) return
  loading.value = true
  try {
    const payload: PurchaseStockRequest = {
      stock_id: line.stockId,
      quantity: line.quantity,
      cash_amount: line.cashAmount,
      meeting_id: store.meetingId,
    }
    
    if (line.loanDetails) {
      payload.loan_details = {
        interest_rate: line.loanDetails.interest_rate,
        loan_type: line.loanDetails.loan_type,
      }
    }
    
    await membersApi.createStockPurchase(line.memberId, payload)
    closeBuyModal()
    
    await loadRegisteredOperations()
    await loadAccumulatedShares()
    toast.success('Compra registrada exitosamente.')
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Error al registrar la compra.')
  } finally {
    loading.value = false
  }
}

async function handleCdtModalSave(line: any) {
  loading.value = true
  try {
    await stocksApi.createCdt({
      member_id: line.memberId,
      amount: line.amount,
      term_months: line.termMonths,
    })
    closeCdtModal()
    
    await loadRegisteredOperations()
    await loadAccumulatedShares()
    toast.success('CDT creado exitosamente.')
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Error al crear el CDT.')
  } finally {
    loading.value = false
  }
}

// Receipt Print View
function viewReceiptForMember(member: Member) {
  selectedMember.value = member
  const memberOps = registeredOperations.value.filter(op => op.member_id === member.id)
  if (memberOps.length === 0) return
  purchasePrintDate.value = new Date(memberOps[0].date).toLocaleDateString()
  viewedPurchaseOperations.value = memberOps.map(op => ({
    id: op.id,
    type: op.type || 'STOCK_PURCHASE',
    description: op.description || (op.description?.includes('CDT') ? 'Creación de CDT' : 'Compra de acciones'),
    total_amount: op.total_amount,
    entries: op.entries || op.ledger_entries || [],
    ledger_entries: op.ledger_entries || op.entries || [],
  }))
  purchaseTotal.value = memberOps.reduce((sum, op) => sum + (op.total_amount || 0), 0)
  printReceipt.openPrintModal()
}

function viewReceiptForSingleOperation(op: Operation) {
  const member = members.value.find(m => m.id === op.member_id)
  selectedMember.value = member || null
  purchasePrintDate.value = new Date(op.date).toLocaleDateString()
  viewedPurchaseOperations.value = [{
    id: op.id,
    type: op.type || 'STOCK_PURCHASE',
    description: op.description || (op.description?.includes('CDT') ? 'Creación de CDT' : 'Compra de acciones'),
    total_amount: op.total_amount,
    entries: op.entries || op.ledger_entries || [],
    ledger_entries: op.ledger_entries || op.entries || [],
  }]
  purchaseTotal.value = op.total_amount || 0
  printReceipt.openPrintModal()
}

function saveDraft() {
  toast.success('Borrador guardado exitosamente.')
}

// Initialization
onMounted(async () => {
  loading.value = true
  try {
    const [fetchedMembers, fetchedStocks] = await Promise.all([
      membersApi.getMembers(),
      stocksApi.getStocks()
    ])
    members.value = fetchedMembers
    stocks.value = fetchedStocks
    
    if (store.meetingId) {
      await Promise.all([
        loadRegisteredOperations(),
        loadAccumulatedShares()
      ])
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Error al cargar los datos'
  } finally {
    loading.value = false
  }
})

// Watcher for meetingId
watch(
  () => store.meetingId,
  async (newMeetingId) => {
    if (newMeetingId && members.value.length > 0) {
      await Promise.all([
        loadRegisteredOperations(),
        loadAccumulatedShares()
      ])
    }
  }
)
</script>
