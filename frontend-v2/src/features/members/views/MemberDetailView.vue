<template>
  <div class="w-full max-w-full min-w-0 box-border">
    <LoadingSpinner :loading="store.loading && !store.member" message="Cargando miembro..." />
    <ErrorMessage :error="store.error" />

    <div v-if="store.member && !store.loading" class="w-full max-w-full min-w-0 space-y-4 box-border">
      <!-- Barra superior -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
        <button
          type="button"
          aria-label="Volver a miembros"
          @click="$router.push('/members')"
          class="btn btn-ghost btn-sm min-h-11 lg:min-h-9 px-2.5"
        >
          ← Volver
        </button>
        <span v-if="store.lastPaymentDate" class="font-mono tabular-nums">
          Último pago: {{ formatDate(store.lastPaymentDate) }}
        </span>
      </div>

      <!-- Aviso de modo consulta en móvil (<768px) -->
      <OperationGuard
        operation-name="Edición de socio y condiciones de préstamo"
        mode="banner"
        compact
        reason="En móvil esta ficha opera en modo solo consulta. Para editar el perfil o modificar condiciones de préstamo utiliza iPad/Tablet o escritorio."
      />

      <!-- Layout Principal: 2 Columnas en Desktop (Sidebar colapsable en <1024px + Área Financiera) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        <!-- Sidebar Izquierdo: Perfil + Información Personal + Seguro Acumulado -->
        <aside class="lg:col-span-4 xl:col-span-3 space-y-4 min-w-0">
          <div class="card bg-base-100 border border-base-300 shadow-sm min-w-0">
            <div class="card-body p-4 sm:p-5 space-y-3 sm:space-y-4 min-w-0">
              <!-- Cabecera siempre visible + Toggle colapsable en <1024px -->
              <div class="flex items-start justify-between gap-3 min-w-0">
                <div class="flex items-center gap-3 min-w-0">
                  <div
                    class="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-primary text-primary-content flex items-center justify-center font-bold text-sm sm:text-base shrink-0"
                    aria-hidden="true"
                  >
                    {{ getInitials(store.member.name) }}
                  </div>
                  <div class="min-w-0">
                    <h1 class="font-semibold text-base text-base-content break-words leading-snug">
                      {{ store.member.name }}
                    </h1>
                    <div class="flex items-center gap-2 mt-1 flex-wrap">
                      <span :class="['badge badge-sm', store.member.status === 'active' ? 'badge-success' : 'badge-neutral']">
                        {{ store.member.status === 'active' ? 'ACTIVO' : store.member.status.toUpperCase() }}
                      </span>
                      <span class="text-xs text-base-content/60">
                        Desde {{ formatDate(store.member.registration_date || store.member.created_at || '') }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Botón colapsable solo en <1024px para subir KPIs y tabs arriba del fold -->
                <button
                  type="button"
                  data-test="toggle-profile-btn"
                  class="btn btn-ghost btn-sm min-h-11 lg:hidden shrink-0 gap-1"
                  :aria-expanded="isProfileExpanded"
                  :aria-controls="profileDetailsId"
                  @click="isProfileExpanded = !isProfileExpanded"
                >
                  <span>{{ isProfileExpanded ? 'Ocultar' : 'Ficha' }}</span>
                  <NavArrowUp v-if="isProfileExpanded" class="w-4 h-4" aria-hidden="true" />
                  <NavArrowDown v-else class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <!-- Resumen compacto de Seguro en <1024px cuando la ficha está colapsada -->
              <div
                v-if="!isProfileExpanded"
                class="flex items-center justify-between gap-2 pt-2 border-t border-base-300/70 text-xs lg:hidden"
              >
                <span class="text-base-content/70">Seguro Acumulado</span>
                <span class="font-bold font-mono tabular-nums text-base-content">
                  {{ formatCurrency(store.accumulatedInsurance) }}
                </span>
              </div>

              <!-- Información Personal (colapsable <1024px, siempre visible >=1024px) -->
              <div
                :id="profileDetailsId"
                data-test="profile-details-panel"
                :class="[
                  'border-t border-base-300 pt-3.5 space-y-3 text-xs',
                  isProfileExpanded ? 'block' : 'hidden lg:block'
                ]"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-base-content">Información Personal</span>
                  <OperationGuard operation-name="Editar socio" mode="hide">
                    <button
                      type="button"
                      data-test="edit-member-profile-btn"
                      class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-2"
                      @click="openEditMemberModal"
                    >
                      Editar
                    </button>
                  </OperationGuard>
                </div>
                <dl class="space-y-2.5">
                  <div>
                    <dt class="text-base-content/60">Email</dt>
                    <dd class="font-medium text-base-content break-words">{{ store.member.email }}</dd>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <dt class="text-base-content/60">Identificación</dt>
                      <dd :class="store.member.identification_number ? 'text-base-content font-mono' : 'text-base-content/50 italic'">
                        {{ store.member.identification_number || 'Sin registrar' }}
                      </dd>
                    </div>
                    <div>
                      <dt class="text-base-content/60">Teléfono</dt>
                      <dd :class="store.member.phone ? 'text-base-content font-mono' : 'text-base-content/50 italic'">
                        {{ store.member.phone || 'Sin registrar' }}
                      </dd>
                    </div>
                  </div>
                  <div>
                    <dt class="text-base-content/60">Dirección</dt>
                    <dd :class="store.member.address ? 'text-base-content break-words' : 'text-base-content/50 italic'">
                      {{ store.member.address || 'Sin registrar' }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-base-content/60">Beneficiario</dt>
                    <dd :class="store.member.beneficiary ? 'text-base-content break-words' : 'text-base-content/50 italic'">
                      {{ store.member.beneficiary || 'Sin registrar' }}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <!-- Card de Seguro Acumulado (colapsable en <1024px junto a la ficha, siempre visible en Desktop) -->
          <div
            :class="[
              'card bg-base-100 border border-base-300 shadow-sm min-w-0',
              isProfileExpanded ? 'block' : 'hidden lg:block'
            ]"
          >
            <div class="card-body p-4 space-y-1 min-w-0">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="text-base-content/70">Seguro Acumulado</span>
                <button
                  type="button"
                  class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8 px-1"
                  @click="activeTab = 'accounts'"
                >
                  Ver cuentas →
                </button>
              </div>
              <p class="text-xl font-bold font-mono tabular-nums text-base-content break-words">
                {{ formatCurrency(store.accumulatedInsurance) }}
              </p>
              <p class="text-xs text-base-content/60">Entradas registradas del socio</p>
            </div>
          </div>
        </aside>

        <!-- Columna Derecha: 3 KPIs (@container) + 5 Pestañas -->
        <section
          aria-label="Información financiera del socio"
          class="@container lg:col-span-8 xl:col-span-9 space-y-4 min-w-0"
        >
          <!-- 3 KPIs Principales con grid @container -->
          <div
            data-test="member-kpis-grid"
            class="grid grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-3 gap-3 sm:gap-4 min-w-0"
          >
            <button
              type="button"
              class="card bg-base-100 border border-base-300 shadow-sm text-left w-full min-w-0 cursor-pointer hover:border-primary/50 transition-colors"
              @click="activeTab = 'stocks-dues'"
            >
              <div class="card-body p-4 w-full min-w-0">
                <div class="flex items-center justify-between gap-2 text-xs text-base-content/70">
                  <span class="truncate">Total en Acciones</span>
                  <span class="badge badge-sm badge-success badge-outline font-mono shrink-0">
                    {{ store.totalStockUnits }} {{ store.totalStockUnits === 1 ? 'unidad' : 'unidades' }}
                  </span>
                </div>
                <p class="text-xl sm:text-2xl font-bold font-mono tabular-nums text-primary mt-1 break-words">
                  {{ formatCurrency(store.totalInStocks) }}
                </p>
                <p class="text-xs text-base-content/60">
                  {{ activeSubscriptionsCount }} {{ activeSubscriptionsCount === 1 ? 'suscripción activa' : 'suscripciones activas' }}
                </p>
              </div>
            </button>

            <button
              type="button"
              class="card bg-base-100 border border-base-300 shadow-sm text-left w-full min-w-0 cursor-pointer hover:border-primary/50 transition-colors"
              @click="activeTab = 'loans-schedule'"
            >
              <div class="card-body p-4 w-full min-w-0">
                <div class="flex items-center justify-between gap-2 text-xs text-base-content/70">
                  <span class="truncate">Préstamos Activos</span>
                  <span class="badge badge-sm badge-warning badge-outline font-mono shrink-0">
                    {{ store.activeLoansCount }} {{ store.activeLoansCount === 1 ? 'préstamo' : 'préstamos' }}
                  </span>
                </div>
                <p class="text-xl sm:text-2xl font-bold font-mono tabular-nums text-primary mt-1 break-words">
                  {{ formatCurrency(store.activeLoansTotalAmount) }}
                </p>
                <p class="text-xs text-base-content/60">Saldo pendiente total</p>
              </div>
            </button>

            <button
              type="button"
              class="card bg-base-100 border border-base-300 shadow-sm text-left w-full min-w-0 @md:col-span-2 @3xl:col-span-1 cursor-pointer hover:border-primary/50 transition-colors"
              @click="activeTab = 'loans-schedule'"
            >
              <div class="card-body p-4 w-full min-w-0">
                <div class="flex items-center justify-between gap-2 text-xs text-base-content/70">
                  <span class="truncate">Próxima Cuota</span>
                  <span v-if="store.nextDueInfo.date" class="badge badge-sm badge-ghost font-mono shrink-0">
                    {{ formatDate(store.nextDueInfo.date) }}
                  </span>
                </div>
                <p class="text-xl sm:text-2xl font-bold font-mono tabular-nums text-primary mt-1 break-words">
                  {{ formatCurrency(store.nextDueInfo.amount) }}
                </p>
                <p class="text-xs text-base-content/60 break-words">
                  {{ store.nextDueInfo.loanType ? `${store.nextDueInfo.loanType} · 1 mes tras último pago` : 'Sin cuotas programadas' }}
                </p>
              </div>
            </button>
          </div>

          <!-- Sistema de 5 Pestañas -->
          <div class="card bg-base-100 border border-base-300 shadow-sm w-full max-w-full min-w-0">
            <div class="card-body p-3 sm:p-4 w-full max-w-full min-w-0">
              <Tabs
                :tabs="tabs"
                :model-value="activeTab"
                :lazy="true"
                :scrollable="true"
                aria-label="Secciones de detalle del socio"
                @update:model-value="activeTab = $event"
              >
                <template #content-resumen>
                  <TabResumen
                    :member="store.member!"
                    :store="store"
                    @view-detail="handleViewDetail"
                    @edit-loan="handleEditLoan"
                    @view-loan-detail="handleViewLoanBreakdown"
                  />
                </template>

                <template #content-loans-schedule>
                  <TabLoansAndSchedule
                    :member-id="memberId"
                    :store="store"
                    @edit-loan="handleEditLoan"
                    @view-loan-detail="handleViewLoanBreakdown"
                  />
                </template>

                <template #content-stocks-dues>
                  <TabStocksAndDues
                    :member-id="memberId"
                    :store="store"
                  />
                </template>

                <template #content-accounts>
                  <TabMemberAccounts
                    :member-id="memberId"
                    :store="store"
                  />
                </template>

                <template #content-movements>
                  <TabMovements
                    :member-id="memberId"
                    :store="store"
                    @view-payment-detail="handleViewPaymentDetail"
                  />
                </template>
              </Tabs>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Modals -->
    <RegisterPaymentModal
      :visible="showRegisterPaymentModal"
      :member-id="memberId"
      :dues="store.dues"
      :meeting-id="activeMeetingId || undefined"
      @close="showRegisterPaymentModal = false"
      @success="handlePaymentSuccess"
    />

    <PaymentDetailModal
      :visible="selectedPaymentId !== null"
      :payment="selectedPayment"
      @close="selectedPaymentId = null"
    />

    <EditLoanTermsModal
      :visible="editingLoan !== null"
      :loan="editingLoan"
      @close="editingLoan = null"
      @saved="handleLoanEdited"
    />

    <LoanBreakdownModal
      :visible="detailLoan !== null"
      :loan="detailLoan"
      :projected-payments="store.paymentSchedule?.projected_payments || []"
      @close="detailLoan = null"
    />

    <Modal :show="showEditMemberModal" title="Editar Socio" @close="showEditMemberModal = false">
      <MemberForm
        v-if="store.member"
        :initial-data="{
          name: store.member.name,
          email: store.member.email,
          identification_number: store.member.identification_number,
          phone: store.member.phone,
          address: store.member.address,
          beneficiary: store.member.beneficiary
        }"
        @submit="handleUpdateMember"
        @cancel="showEditMemberModal = false"
      />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, useId } from 'vue'
import { useRoute } from 'vue-router'
import { NavArrowDown, NavArrowUp } from 'iconoir-vue/regular'
import { useMemberDetailStore } from '../stores/memberDetail'
import { useActiveMeetingStore } from '@/features/meetings/stores/activeMeeting'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import Tabs from '@/shared/components/Tabs.vue'
import type { Tab } from '@/shared/components/Tabs.vue'
import RegisterPaymentModal from '../components/RegisterPaymentModal.vue'
import PaymentDetailModal from '../components/PaymentDetailModal.vue'
import EditLoanTermsModal from '../components/EditLoanTermsModal.vue'
import LoanBreakdownModal from '../components/LoanBreakdownModal.vue'
import MemberForm from '../components/MemberForm.vue'
import Modal from '@/shared/components/Modal.vue'
import TabResumen from './tabs/TabResumen.vue'
import TabLoansAndSchedule from './tabs/TabLoansAndSchedule.vue'
import TabStocksAndDues from './tabs/TabStocksAndDues.vue'
import TabMemberAccounts from './tabs/TabMemberAccounts.vue'
import TabMovements from './tabs/TabMovements.vue'
import { formatDate, formatCurrency } from '@/shared/utils/formatters'
import { membersApi, type CreateMemberRequest, type Loan } from '@/api/members.api'

const route = useRoute()
const store = useMemberDetailStore()
const activeMeetingStore = useActiveMeetingStore()
const { isMobile } = useDeviceCapabilities()

const profileDetailsId = useId()
const isProfileExpanded = ref(false)

const memberId = computed(() => route.params.id as string)
const activeMeetingId = computed(() => activeMeetingStore.meetingId)

const activeTab = ref('resumen')

const showRegisterPaymentModal = ref(false)
const showEditMemberModal = ref(false)
const selectedPaymentId = ref<string | null>(null)
const editingLoan = ref<Loan | null>(null)
const detailLoan = ref<Loan | null>(null)

const selectedPayment = computed(() => {
  if (!selectedPaymentId.value) return null
  return store.payments.find(p => p.operation_id === selectedPaymentId.value) || null
})

const activeSubscriptionsCount = computed(() => {
  return store.stockSubscriptions.filter(s => s.status === 'active').length
})

const tabs = computed<Tab[]>(() => [
  { id: 'resumen', label: 'Resumen' },
  { id: 'loans-schedule', label: 'Préstamos y Cronograma', badge: store.activeLoansCount },
  { id: 'stocks-dues', label: 'Acciones' },
  { id: 'accounts', label: 'Cuentas' },
  { id: 'movements', label: 'Movimientos' }
])

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

async function loadInitialData() {
  const id = memberId.value
  if (!id) return

  await store.fetchMember(id)

  try {
    await Promise.all([
      store.fetchDues(id),
      store.fetchPayments(id),
      store.fetchPurchases(id),
      store.fetchLoans(id),
      store.fetchStockSubscriptions(id),
      store.fetchMemberLedgerEntries(id)
    ])
  } catch (error) {
    console.error('Error cargando datos iniciales:', error)
  }
}

function handlePaymentSuccess() {
  const id = memberId.value
  Promise.all([
    store.fetchDues(id),
    store.fetchPayments(id),
    store.fetchLoans(id),
    store.fetchPaymentSchedule(id),
    store.fetchMemberLedgerEntries(id)
  ])
}

function handleLoanEdited() {
  const id = memberId.value
  Promise.all([
    store.fetchLoans(id),
    store.fetchDues(id),
    store.fetchPaymentSchedule(id, { months: 12 })
  ])
}

function openEditMemberModal() {
  if (isMobile.value) return
  showEditMemberModal.value = true
}

function handleEditLoan(loan: Loan) {
  if (isMobile.value) return
  editingLoan.value = loan
}

function handleViewLoanBreakdown(loan: Loan) {
  detailLoan.value = loan
  if (!store.paymentSchedule && memberId.value) {
    store.fetchPaymentSchedule(memberId.value, { months: 12 }).catch(() => {})
  }
}

async function handleUpdateMember(data: CreateMemberRequest) {
  if (!memberId.value || isMobile.value) return
  await membersApi.updateMember(memberId.value, {
    name: data.name,
    email: data.email,
    identification_number: data.identification_number,
    phone: data.phone,
    address: data.address,
    beneficiary: data.beneficiary
  })
  showEditMemberModal.value = false
  await store.fetchMember(memberId.value)
}

function handleViewDetail(type: string, id: string) {
  if (type === 'movements' && id !== 'all') {
    handleViewPaymentDetail(id)
  } else {
    activeTab.value = type
  }
}

function handleViewPaymentDetail(paymentId: string) {
  activeTab.value = 'movements'
  selectedPaymentId.value = paymentId
}

watch(
  activeTab,
  (newTab) => {
    const id = memberId.value
    if (!id || !store.member) return

    if (newTab === 'loans-schedule' && !store.paymentSchedule) {
      store.fetchPaymentSchedule(id, { months: 12 }).catch(() => {})
    } else if (newTab === 'accounts' && store.ledgerEntries.length === 0) {
      store.fetchMemberLedgerEntries(id).catch(() => {})
    }
  },
  { flush: 'post' }
)

onMounted(async () => {
  await activeMeetingStore.fetchActiveMeeting()
  await loadInitialData()
})
</script>
