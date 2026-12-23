<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Line, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { useDashboardStore } from '../stores/dashboard'
import { meetingsApi } from '@/api/meetings.api'
import MetricCard from '../components/MetricCard.vue'
import ActivityItem from '../components/ActivityItem.vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'
import {
  User,
  Eye,
  EyeClosed,
  Wallet,
  Bank,
  Plus,
  NavArrowLeft,
  NavArrowRight,
  Menu,
  Refresh,
  WarningTriangle
} from 'iconoir-vue/regular'
import { formatCurrency } from '@/shared/utils/formatters'
import {
  useDashboardLayout,
  DEFAULT_METRIC_ORDER,
  DEFAULT_WIDGET_ORDER,
  METRIC_LABELS,
  WIDGET_LABELS,
  type MetricId,
  type WidgetId
} from '../composables/useDashboardLayout'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const router = useRouter()
const store = useDashboardStore()
const { isMobile } = useDeviceCapabilities()
const {
  visibleMetrics,
  visibleWidgets,
  isCustomized,
  isMetricVisible,
  isWidgetVisible,
  toggleMetricVisibility,
  toggleWidgetVisibility,
  moveMetric,
  moveWidget,
  reorderVisibleMetrics,
  reorderVisibleWidgets,
  resetLayout
} = useDashboardLayout()

const isCustomizing = ref(false)
const showCreateMeetingModal = ref(false)
const creatingMeeting = ref(false)
const createMeetingError = ref<string | null>(null)
const liveAnnouncement = ref('')

// Drag-and-drop state
const metricsContainerRef = ref<HTMLElement | null>(null)
const widgetsContainerRef = ref<HTMLElement | null>(null)

interface ActiveDragState {
  group: 'metric' | 'widget'
  id: string
  pointerId: number
  startX: number
  startY: number
  currentX: number
  currentY: number
  element: HTMLElement
  handle: HTMLElement
  dropIndex: number | null
}

const activeDrag = ref<ActiveDragState | null>(null)

onMounted(() => {
  store.fetchDashboardData()
})

function announce(message: string) {
  liveAnnouncement.value = ''
  window.setTimeout(() => {
    liveAnnouncement.value = message
  }, 50)
}

function runWithViewTransition(fn: () => void) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown
  }
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!prefersReducedMotion && typeof doc.startViewTransition === 'function') {
    doc.startViewTransition(fn)
  } else {
    fn()
  }
}

function handleMoveMetric(id: MetricId, direction: -1 | 1) {
  runWithViewTransition(() => {
    moveMetric(id, direction)
  })
  const newIndex = visibleMetrics.value.indexOf(id) + 1
  announce(
    `${METRIC_LABELS[id]} movido a la posición ${newIndex} de ${visibleMetrics.value.length}`
  )
}

function handleMoveWidget(id: WidgetId, direction: -1 | 1) {
  runWithViewTransition(() => {
    moveWidget(id, direction)
  })
  const newIndex = visibleWidgets.value.indexOf(id) + 1
  announce(
    `${WIDGET_LABELS[id]} movido a la posición ${newIndex} de ${visibleWidgets.value.length}`
  )
}

function handleToggleMetric(id: MetricId) {
  const wasVisible = isMetricVisible(id)
  runWithViewTransition(() => {
    toggleMetricVisibility(id)
  })
  announce(`${METRIC_LABELS[id]} ${wasVisible ? 'ocultado' : 'mostrado'}`)
}

function handleToggleWidget(id: WidgetId) {
  const wasVisible = isWidgetVisible(id)
  runWithViewTransition(() => {
    toggleWidgetVisibility(id)
  })
  announce(`${WIDGET_LABELS[id]} ${wasVisible ? 'ocultado' : 'mostrado'}`)
}

function handleResetLayout() {
  runWithViewTransition(() => {
    resetLayout()
  })
  announce('Diseño del panel restaurado al orden predeterminado')
}

function getContainerItems(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('[data-drag-item]'))
}

function computeDropIndex(
  container: HTMLElement,
  clientX: number,
  clientY: number
): number {
  const items = getContainerItems(container)
  if (items.length === 0) return 0

  let closestIndex = 0
  let closestDistance = Number.POSITIVE_INFINITY

  items.forEach((item, index) => {
    const rect = item.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    const distance = Math.hypot(clientX - centerX, clientY - centerY)
    if (distance < closestDistance) {
      closestDistance = distance
      closestIndex = index
    }
  })

  return closestIndex
}

function onHandlePointerDown(
  event: PointerEvent,
  group: 'metric' | 'widget',
  id: string
) {
  if (isMobile.value || event.button !== 0) return
  const handle = event.currentTarget as HTMLElement
  const item = handle.closest<HTMLElement>('[data-drag-item]')
  if (!item) return

  event.preventDefault()
  handle.setPointerCapture(event.pointerId)

  activeDrag.value = {
    group,
    id,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    currentX: event.clientX,
    currentY: event.clientY,
    element: item,
    handle,
    dropIndex: null
  }

  document.documentElement.classList.add('dashboard-dragging')
  window.addEventListener('keydown', onDragKeyDown)
}

function onHandlePointerMove(event: PointerEvent) {
  const drag = activeDrag.value
  if (!drag || event.pointerId !== drag.pointerId) return

  drag.currentX = event.clientX
  drag.currentY = event.clientY

  const dx = drag.currentX - drag.startX
  const dy = drag.currentY - drag.startY
  drag.element.style.translate = `${dx}px ${dy}px`

  const container =
    drag.group === 'metric' ? metricsContainerRef.value : widgetsContainerRef.value
  if (container) {
    drag.dropIndex = computeDropIndex(container, event.clientX, event.clientY)
  }
}

function cleanupDrag(cancelled = false) {
  const drag = activeDrag.value
  if (!drag) return

  drag.element.style.translate = ''
  if (drag.handle.hasPointerCapture(drag.pointerId)) {
    drag.handle.releasePointerCapture(drag.pointerId)
  }
  document.documentElement.classList.remove('dashboard-dragging')
  window.removeEventListener('keydown', onDragKeyDown)

  if (cancelled) {
    const label =
      drag.group === 'metric'
        ? METRIC_LABELS[drag.id as MetricId]
        : WIDGET_LABELS[drag.id as WidgetId]
    announce(`Movimiento de ${label} cancelado`)
  }

  activeDrag.value = null
}

function onDragKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && activeDrag.value) {
    event.preventDefault()
    cleanupDrag(true)
  }
}

function onHandlePointerUp(event: PointerEvent) {
  const drag = activeDrag.value
  if (!drag || event.pointerId !== drag.pointerId) return

  const targetIndex = drag.dropIndex
  const group = drag.group
  const id = drag.id

  cleanupDrag(false)

  if (targetIndex === null) return

  if (group === 'metric') {
    const currentOrder = [...visibleMetrics.value]
    const fromIndex = currentOrder.indexOf(id as MetricId)
    if (fromIndex !== -1 && fromIndex !== targetIndex) {
      const [moved] = currentOrder.splice(fromIndex, 1)
      currentOrder.splice(targetIndex, 0, moved)
      runWithViewTransition(() => {
        reorderVisibleMetrics(currentOrder)
      })
      announce(
        `${METRIC_LABELS[id as MetricId]} movido a la posición ${targetIndex + 1} de ${currentOrder.length}`
      )
    }
  } else {
    const currentOrder = [...visibleWidgets.value]
    const fromIndex = currentOrder.indexOf(id as WidgetId)
    if (fromIndex !== -1 && fromIndex !== targetIndex) {
      const [moved] = currentOrder.splice(fromIndex, 1)
      currentOrder.splice(targetIndex, 0, moved)
      runWithViewTransition(() => {
        reorderVisibleWidgets(currentOrder)
      })
      announce(
        `${WIDGET_LABELS[id as WidgetId]} movido a la posición ${targetIndex + 1} de ${currentOrder.length}`
      )
    }
  }
}

function onHandleLostPointerCapture(event: PointerEvent) {
  if (activeDrag.value && event.pointerId === activeDrag.value.pointerId) {
    cleanupDrag(true)
  }
}

const lineChartData = computed(() => {
  if (!store.monthlyMovements) return null
  return {
    labels: store.monthlyMovements.labels,
    datasets: [
      {
        label: 'Recaudado',
        data: store.monthlyMovements.collected,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'Desembolsado',
        data: store.monthlyMovements.disbursed,
        borderColor: 'rgb(147, 197, 253)',
        backgroundColor: 'rgba(147, 197, 253, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  }
})

const lineChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index' as const,
    intersect: false
  },
  plugins: {
    legend: {
      position: 'top' as const,
      labels: {
        boxWidth: isMobile.value ? 12 : 16,
        padding: isMobile.value ? 10 : 16
      }
    }
  },
  scales: {
    x: {
      ticks: {
        autoSkip: true,
        maxTicksLimit: isMobile.value ? 4 : 12,
        maxRotation: 0
      }
    },
    y: {
      beginAtZero: true,
      ticks: {
        maxTicksLimit: isMobile.value ? 5 : 8,
        callback: function (tickValue: string | number) {
          const value = typeof tickValue === 'number' ? tickValue : Number(tickValue)
          return '$' + (value / 1000000).toFixed(1) + 'M'
        }
      }
    }
  }
}))

const LOAN_TYPE_COLORS = [
  'rgb(59, 130, 246)',
  'rgb(34, 197, 94)',
  'rgb(251, 146, 60)',
  'rgb(168, 85, 247)',
  'rgb(236, 72, 153)',
  'rgb(20, 184, 166)'
]

const doughnutChartData = computed(() => {
  const byType = store.portfolioStatus?.by_type
  if (!byType || byType.length === 0) return null
  return {
    labels: byType.map((item) => item.name),
    datasets: [
      {
        data: byType.map((item) => item.count),
        backgroundColor: byType.map(
          (_, idx) => LOAN_TYPE_COLORS[idx % LOAN_TYPE_COLORS.length]
        ),
        borderWidth: 0
      }
    ]
  }
})

const doughnutChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: (isMobile.value ? 'bottom' : 'right') as 'bottom' | 'right',
      labels: {
        boxWidth: isMobile.value ? 12 : 16,
        padding: isMobile.value ? 12 : 16
      }
    }
  }
}))

const recentActivities = computed(() => store.recentActivity.slice(0, 5))

function handleGoToActiveMeeting() {
  router.push('/meetings/active')
}

function openCreateMeetingModal() {
  if (isMobile.value) return
  createMeetingError.value = null
  showCreateMeetingModal.value = true
}

function closeCreateMeetingModal() {
  if (creatingMeeting.value) return
  showCreateMeetingModal.value = false
}

async function handleCreateMeeting() {
  if (isMobile.value) return
  creatingMeeting.value = true
  createMeetingError.value = null
  try {
    await meetingsApi.createMeeting({ date: new Date().toISOString() })
    showCreateMeetingModal.value = false
    router.push('/meetings/active')
  } catch (err) {
    createMeetingError.value =
      err instanceof Error ? err.message : 'No se pudo crear la reunión'
  } finally {
    creatingMeeting.value = false
  }
}

const activeMeetingDate = computed(() => {
  if (!store.nextMeeting) return ''
  const date = new Date(store.nextMeeting.date)
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)
})
</script>

<template>
  <div class="space-y-4 sm:space-y-6 min-w-0">
    <p role="status" class="visually-hidden">{{ liveAnnouncement }}</p>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-xl sm:text-2xl font-bold">Panel Principal</h1>
      <div class="flex items-center gap-2">
        <button
          v-if="isCustomized"
          type="button"
          class="btn btn-ghost btn-sm min-h-11 lg:min-h-9 gap-1.5"
          @click="handleResetLayout"
        >
          <Refresh class="w-4 h-4" aria-hidden="true" />
          Restaurar
        </button>
        <button
          type="button"
          class="btn btn-sm min-h-11 lg:min-h-9 gap-1.5"
          :class="isCustomizing ? 'btn-primary' : 'btn-outline'"
          :aria-pressed="isCustomizing"
          data-test="customize-dashboard-btn"
          @click="isCustomizing = !isCustomizing"
        >
          <Menu class="w-4 h-4" aria-hidden="true" />
          {{ isCustomizing ? 'Listo' : 'Personalizar' }}
        </button>
      </div>
    </div>

    <!-- Customization visibility panel (Tablet & Desktop inline) -->
    <div
      v-if="isCustomizing && !isMobile"
      data-test="desktop-customize-panel"
      class="card bg-base-200/70 border border-base-300 shadow-sm"
    >
      <div class="card-body py-4 px-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-sm font-medium">
            Arrastra los elementos desde el ícono de agarre, usa las flechas o activa/desactiva su visibilidad.
          </p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider opacity-60 mb-2">
              Tarjetas de métricas
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="metricId in DEFAULT_METRIC_ORDER"
                :key="metricId"
                type="button"
                class="btn btn-sm min-h-11 lg:min-h-9 gap-1.5"
                :class="isMetricVisible(metricId) ? 'btn-primary' : 'btn-ghost border-base-300'"
                :aria-pressed="isMetricVisible(metricId)"
                @click="handleToggleMetric(metricId)"
              >
                <Eye v-if="isMetricVisible(metricId)" class="w-4 h-4" aria-hidden="true" />
                <EyeClosed v-else class="w-4 h-4" aria-hidden="true" />
                {{ METRIC_LABELS[metricId] }}
              </button>
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold uppercase tracking-wider opacity-60 mb-2">
              Secciones
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="widgetId in DEFAULT_WIDGET_ORDER"
                :key="widgetId"
                type="button"
                class="btn btn-sm min-h-11 lg:min-h-9 gap-1.5"
                :class="isWidgetVisible(widgetId) ? 'btn-primary' : 'btn-ghost border-base-300'"
                :aria-pressed="isWidgetVisible(widgetId)"
                @click="handleToggleWidget(widgetId)"
              >
                <Eye v-if="isWidgetVisible(widgetId)" class="w-4 h-4" aria-hidden="true" />
                <EyeClosed v-else class="w-4 h-4" aria-hidden="true" />
                {{ WIDGET_LABELS[widgetId] }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Customization bottom sheet (Mobile: visibility toggles >=44px, no drag-and-drop) -->
    <Modal
      :show="isCustomizing && isMobile"
      title="Personalizar panel"
      max-width="max-w-md"
      @close="isCustomizing = false"
    >
      <div data-test="mobile-customize-sheet" class="space-y-4">
        <p class="text-sm text-base-content/70">
          Activa o desactiva qué métricas y secciones deseas ver en móvil. El reordenamiento por arrastre está disponible en iPad y escritorio.
        </p>

        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            Tarjetas de métricas
          </p>
          <div class="flex flex-col gap-2">
            <button
              v-for="metricId in DEFAULT_METRIC_ORDER"
              :key="metricId"
              type="button"
              class="btn min-h-11 w-full justify-between"
              :class="isMetricVisible(metricId) ? 'btn-primary' : 'btn-ghost border border-base-300'"
              :aria-pressed="isMetricVisible(metricId)"
              @click="handleToggleMetric(metricId)"
            >
              <span>{{ METRIC_LABELS[metricId] }}</span>
              <Eye v-if="isMetricVisible(metricId)" class="w-4 h-4 shrink-0" aria-hidden="true" />
              <EyeClosed v-else class="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div class="space-y-2">
          <p class="text-xs font-semibold uppercase tracking-wider text-base-content/60">
            Secciones
          </p>
          <div class="flex flex-col gap-2">
            <button
              v-for="widgetId in DEFAULT_WIDGET_ORDER"
              :key="widgetId"
              type="button"
              class="btn min-h-11 w-full justify-between"
              :class="isWidgetVisible(widgetId) ? 'btn-primary' : 'btn-ghost border border-base-300'"
              :aria-pressed="isWidgetVisible(widgetId)"
              @click="handleToggleWidget(widgetId)"
            >
              <span>{{ WIDGET_LABELS[widgetId] }}</span>
              <Eye v-if="isWidgetVisible(widgetId)" class="w-4 h-4 shrink-0" aria-hidden="true" />
              <EyeClosed v-else class="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <template #footer>
        <button
          v-if="isCustomized"
          type="button"
          class="btn btn-ghost min-h-11"
          @click="handleResetLayout"
        >
          Restaurar
        </button>
        <button
          type="button"
          class="btn btn-primary min-h-11"
          @click="isCustomizing = false"
        >
          Listo
        </button>
      </template>
    </Modal>

    <LoadingSpinner :loading="store.loading" />
    <ErrorMessage :error="store.error" />

    <!-- Metrics Cards -->
    <div
      v-if="store.metrics && visibleMetrics.length > 0"
      ref="metricsContainerRef"
      data-test="metrics-grid"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0"
    >
      <div
        v-for="(metricId, index) in visibleMetrics"
        :key="metricId"
        data-drag-item
        class="dashboard-item relative min-w-0"
        :class="{
          'md:col-span-2 lg:col-span-1':
            visibleMetrics.length % 2 === 1 && index === visibleMetrics.length - 1,
          'is-dragging': activeDrag?.group === 'metric' && activeDrag?.id === metricId,
          'ring-2 ring-primary ring-offset-2 rounded-2xl':
            activeDrag?.group === 'metric' &&
            activeDrag?.dropIndex === index &&
            activeDrag?.id !== metricId
        }"
      >
        <div
          v-if="isCustomizing && !isMobile"
          class="dashboard-controls absolute top-2 right-2 z-[5] flex items-center gap-1 rounded-lg bg-base-100/95 backdrop-blur px-1.5 py-1 shadow-sm border border-base-300"
        >
          <button
            type="button"
            class="drag-handle btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :aria-label="`Reordenar ${METRIC_LABELS[metricId]}`"
            title="Arrastrar para reordenar"
            @pointerdown="onHandlePointerDown($event, 'metric', metricId)"
            @pointermove="onHandlePointerMove"
            @pointerup="onHandlePointerUp"
            @pointercancel="onHandleLostPointerCapture"
            @lostpointercapture="onHandleLostPointerCapture"
          >
            <Menu class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :disabled="index === 0"
            :aria-label="`Mover ${METRIC_LABELS[metricId]} antes`"
            title="Mover antes"
            @click="handleMoveMetric(metricId, -1)"
          >
            <NavArrowLeft class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :disabled="index === visibleMetrics.length - 1"
            :aria-label="`Mover ${METRIC_LABELS[metricId]} después`"
            title="Mover después"
            @click="handleMoveMetric(metricId, 1)"
          >
            <NavArrowRight class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1 text-error"
            :aria-label="`Ocultar ${METRIC_LABELS[metricId]}`"
            title="Ocultar tarjeta"
            @click="handleToggleMetric(metricId)"
          >
            <EyeClosed class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <MetricCard
          v-if="metricId === 'socios'"
          title="Socios"
          :value="`${store.metrics.active_members.count}/20`"
          :subtitle="`${store.metrics.active_members.total} registrados`"
          :icon="User"
        />
        <MetricCard
          v-else-if="metricId === 'stocks'"
          title="Total Acciones"
          :value="store.metrics.total_stocks.count"
          :subtitle="formatCurrency(store.metrics.total_stocks.value)"
          :icon="Eye"
        />
        <MetricCard
          v-else-if="metricId === 'loans'"
          title="Préstamos Activos"
          :value="store.metrics.active_loans.count"
          subtitle="En cartera"
          :icon="Bank"
        />
        <MetricCard
          v-else-if="metricId === 'portfolio'"
          title="Cartera Total"
          :value="formatCurrency(store.metrics.total_portfolio.value)"
          bg-color="primary"
        />
        <MetricCard
          v-else-if="metricId === 'collected'"
          title="Recaudo del Último Mes"
          :value="formatCurrency(store.metrics.monthly_collected.value)"
          :icon="Wallet"
        />
      </div>
    </div>

    <!-- Main Dashboard Widgets -->
    <div
      v-if="visibleWidgets.length > 0"
      ref="widgetsContainerRef"
      data-test="widgets-grid"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 min-w-0"
    >
      <div
        v-for="(widgetId, index) in visibleWidgets"
        :key="widgetId"
        data-drag-item
        class="dashboard-item relative min-w-0"
        :class="[
          widgetId === 'monthly_movements' ? 'md:col-span-2 lg:col-span-2' : '',
          activeDrag?.group === 'widget' && activeDrag?.id === widgetId ? 'is-dragging' : '',
          activeDrag?.group === 'widget' &&
          activeDrag?.dropIndex === index &&
          activeDrag?.id !== widgetId
            ? 'ring-2 ring-primary ring-offset-2 rounded-2xl'
            : ''
        ]"
      >
        <div
          v-if="isCustomizing && !isMobile"
          class="dashboard-controls absolute top-3 right-3 z-[5] flex items-center gap-1 rounded-lg bg-base-100/95 backdrop-blur px-1.5 py-1 shadow-sm border border-base-300"
        >
          <button
            type="button"
            class="drag-handle btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :aria-label="`Reordenar ${WIDGET_LABELS[widgetId]}`"
            title="Arrastrar para reordenar"
            @pointerdown="onHandlePointerDown($event, 'widget', widgetId)"
            @pointermove="onHandlePointerMove"
            @pointerup="onHandlePointerUp"
            @pointercancel="onHandleLostPointerCapture"
            @lostpointercapture="onHandleLostPointerCapture"
          >
            <Menu class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :disabled="index === 0"
            :aria-label="`Mover ${WIDGET_LABELS[widgetId]} antes`"
            title="Mover antes"
            @click="handleMoveWidget(widgetId, -1)"
          >
            <NavArrowLeft class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1"
            :disabled="index === visibleWidgets.length - 1"
            :aria-label="`Mover ${WIDGET_LABELS[widgetId]} después`"
            title="Mover después"
            @click="handleMoveWidget(widgetId, 1)"
          >
            <NavArrowRight class="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 min-w-11 lg:min-h-9 lg:min-w-9 px-1 text-error"
            :aria-label="`Ocultar ${WIDGET_LABELS[widgetId]}`"
            title="Ocultar sección"
            @click="handleToggleWidget(widgetId)"
          >
            <EyeClosed class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <!-- Monthly Movements Chart -->
        <div v-if="widgetId === 'monthly_movements'" class="card bg-base-100 shadow-lg h-full min-w-0">
          <div class="card-body p-4 sm:p-6 min-w-0">
            <h2 class="card-title text-base sm:text-lg">Movimientos Mensuales</h2>
            <p class="text-sm text-base-content/60 mb-3 sm:mb-4">Recaudos vs Desembolsos</p>
            <div v-if="lineChartData" class="relative w-full h-60 sm:h-[300px] min-w-0">
              <Line
                :key="isMobile ? 'line-mobile' : 'line-wide'"
                :data="lineChartData"
                :options="lineChartOptions"
              />
            </div>
          </div>
        </div>

        <!-- Active Meeting Card -->
        <div v-else-if="widgetId === 'active_meeting'" class="card bg-base-100 shadow-lg h-full min-w-0">
          <div class="card-body p-4 sm:p-6 min-w-0">
            <h2 class="card-title text-base sm:text-lg">Reunión Activa</h2>
            <div v-if="store.nextMeeting" class="space-y-4">
              <div>
                <p class="text-xl sm:text-2xl font-bold capitalize break-words">{{ activeMeetingDate }}</p>
              </div>
              <div class="space-y-2">
                <div class="flex justify-between gap-2">
                  <span class="text-sm">Participantes:</span>
                  <span class="font-semibold tabular-nums text-right">{{ store.nextMeeting.participants }} socios activos</span>
                </div>
                <div class="flex justify-between gap-2">
                  <span class="text-sm">Valor Acción:</span>
                  <span class="font-semibold tabular-nums text-right">{{ formatCurrency(store.nextMeeting.stock_value) }}</span>
                </div>
                <div class="flex justify-between gap-2">
                  <span class="text-sm">Préstamos Activos:</span>
                  <span class="font-semibold tabular-nums text-right">{{ store.nextMeeting.active_loans }}</span>
                </div>
              </div>
              <button
                type="button"
                class="btn btn-primary w-full min-h-11"
                @click="handleGoToActiveMeeting"
              >
                Ir a la Reunión →
              </button>
            </div>
            <div v-else class="flex flex-col justify-between flex-1 gap-4 py-2">
              <p class="text-base-content/60 text-sm">
                No hay ninguna reunión activa en este momento.
              </p>
              <p v-if="createMeetingError && !showCreateMeetingModal" class="text-error text-sm">
                {{ createMeetingError }}
              </p>
              <OperationGuard operation-name="Crear reunión" mode="replace" compact>
                <button
                  type="button"
                  class="btn btn-primary w-full min-h-11 gap-2"
                  :disabled="creatingMeeting"
                  data-test="create-meeting-trigger"
                  @click="openCreateMeetingModal"
                >
                  <Plus class="w-4 h-4" aria-hidden="true" />
                  {{ creatingMeeting ? 'Creando reunión...' : 'Crear Reunión' }}
                </button>
              </OperationGuard>
            </div>
          </div>
        </div>

        <!-- Portfolio Status Chart (by Loan Type) -->
        <div v-else-if="widgetId === 'portfolio_status'" class="card bg-base-100 shadow-lg h-full min-w-0">
          <div class="card-body p-4 sm:p-6 min-w-0">
            <h2 class="card-title text-base sm:text-lg">Estado de Cartera</h2>
            <p class="text-sm text-base-content/60 mb-3 sm:mb-4">Distribución por tipo de préstamo</p>
            <div v-if="doughnutChartData" class="relative w-full h-64 sm:h-[260px] min-w-0">
              <Doughnut
                :key="isMobile ? 'doughnut-mobile' : 'doughnut-wide'"
                :data="doughnutChartData"
                :options="doughnutChartOptions"
              />
            </div>
            <div v-else class="text-base-content/60 py-8 text-center text-sm">
              No hay préstamos activos en cartera.
            </div>
          </div>
        </div>

        <!-- Recent Activity (max 5) -->
        <div v-else-if="widgetId === 'recent_activity'" class="card bg-base-100 shadow-lg h-full min-w-0">
          <div class="card-body p-4 sm:p-6 min-w-0">
            <div class="flex justify-between items-center mb-3 sm:mb-4">
              <h2 class="card-title text-base sm:text-lg">Actividad Reciente</h2>
            </div>
            <div v-if="recentActivities.length > 0" class="space-y-2 min-w-0">
              <ActivityItem
                v-for="activity in recentActivities"
                :key="activity.id"
                :type="activity.type"
                :description="activity.description"
                :amount="activity.amount"
                :timestamp="activity.timestamp"
                :member-name="activity.member_name"
              />
            </div>
            <div v-else class="text-base-content/60 py-8 text-center text-sm">
              No hay actividad reciente registrada.
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Explicit Confirmation Modal for Crear Reunión (iPad & Desktop) -->
    <Modal
      :show="showCreateMeetingModal"
      title="Confirmar creación de reunión"
      max-width="max-w-md"
      @close="closeCreateMeetingModal"
    >
      <div class="space-y-4">
        <div class="flex items-start gap-3 rounded-box border border-warning/40 bg-warning/10 p-3.5 text-sm">
          <WarningTriangle class="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div class="space-y-1 min-w-0">
            <p class="font-semibold text-base-content">¿Deseas abrir una nueva reunión activa hoy?</p>
            <p class="text-base-content/75">
              Se habilitará el ciclo operativo de recaudos, revaluación, compra de acciones y desembolsos. Esta acción no puede deshacerse una vez iniciada.
            </p>
          </div>
        </div>

        <div v-if="createMeetingError" role="alert" class="alert alert-error text-sm">
          <span>{{ createMeetingError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="flex flex-col-reverse sm:flex-row justify-end gap-2 w-full">
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            autofocus
            :disabled="creatingMeeting"
            data-test="cancel-create-meeting"
            @click="closeCreateMeetingModal"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary min-h-11 gap-2"
            :disabled="creatingMeeting"
            data-test="confirm-create-meeting"
            @click="handleCreateMeeting"
          >
            <span v-if="creatingMeeting" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            {{ creatingMeeting ? 'Creando reunión...' : 'Confirmar y crear reunión' }}
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.dashboard-item {
  view-transition-name: match-element;
}

.dashboard-item.is-dragging {
  position: relative;
  z-index: 20;
  scale: 1.02;
  opacity: 0.9;
  pointer-events: none;
}

.drag-handle {
  cursor: grab;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none;
  }
}
</style>

<style>
.dashboard-dragging,
.dashboard-dragging * {
  cursor: grabbing !important;
}
</style>
