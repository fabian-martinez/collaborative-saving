<template>
  <div class="meetings-view space-y-4 sm:space-y-6 w-full max-w-full min-w-0">
    <!-- Header responsive con búsqueda y acción protegida -->
    <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 min-w-0">
      <div class="min-w-0">
        <h1 class="text-2xl sm:text-3xl font-bold text-on-surface m-0">Reuniones</h1>
        <p class="text-sm text-on-surface-variant mt-1">
          {{ store.meetings.length }} {{ store.meetings.length === 1 ? 'reunión registrada' : 'reuniones registradas' }}
        </p>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto min-w-0">
        <!-- Combobox con autocompletado -->
        <div ref="searchContainerRef" class="relative w-full sm:w-64 lg:w-72 min-w-0">
          <div class="relative w-full">
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Buscar por notas o fecha..."
              aria-label="Buscar reuniones por notas o fecha"
              class="input input-bordered w-full min-h-11 pl-10"
              data-test="meetings-search-input"
              @focus="showSearchDropdown = true"
              @input="handleSearchInput"
              @keydown.escape="showSearchDropdown = false"
            />
            <Search
              class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <!-- Dropdown con opciones filtradas -->
          <ul
            v-if="showSearchDropdown && searchQuery.length > 0"
            class="menu bg-base-100 rounded-box absolute left-0 right-0 top-full z-30 p-2 shadow-lg border border-outline-variant max-h-60 overflow-y-auto mt-1 w-full"
            role="listbox"
            aria-label="Sugerencias de reuniones"
            @click.stop
          >
            <li v-if="searchSuggestions.length === 0">
              <button
                type="button"
                class="min-h-11 text-on-surface-variant justify-start"
                @click="showSearchDropdown = false"
              >
                <span class="text-sm truncate">Buscando: "{{ searchQuery }}"</span>
              </button>
            </li>
            <li v-for="meeting in searchSuggestions" :key="meeting.id">
              <button
                type="button"
                class="flex flex-col items-start gap-1 min-h-11 hover:bg-base-200 rounded w-full text-left"
                @click="selectMeetingFromSearch(meeting)"
              >
                <div class="flex items-center justify-between gap-2 w-full">
                  <span class="font-medium">{{ formatDate(meeting.date) }}</span>
                  <span class="badge badge-xs shrink-0" :class="getStatusBadgeClass(meeting.status)">
                    {{ meeting.status === 'active' ? 'Activa' : 'Cerrada' }}
                  </span>
                </div>
                <span v-if="meeting.notes" class="text-xs text-on-surface-variant truncate w-full">
                  {{ meeting.notes }}
                </span>
              </button>
            </li>
            <li v-if="searchSuggestions.length > 0" class="border-t border-outline-variant/60 mt-1 pt-1">
              <button
                type="button"
                class="text-primary text-sm min-h-11 justify-start"
                @click="showSearchDropdown = false"
              >
                <Search class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span class="truncate">Buscar texto libre: "{{ searchQuery }}"</span>
              </button>
            </li>
          </ul>
        </div>

        <!-- Nueva Reunión: bloqueada en Mobile, con confirmación modal en iPad/Desktop -->
        <div class="w-full sm:w-auto shrink-0">
          <OperationGuard operation-name="Crear reunión" mode="replace" compact>
            <button
              type="button"
              class="btn btn-primary min-h-11 w-full sm:w-auto gap-2"
              :disabled="isCreating"
              data-test="create-meeting-trigger"
              @click="requestCreateMeeting"
            >
              <span v-if="isCreating" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
              <CalendarPlus v-else class="w-5 h-5" aria-hidden="true" />
              {{ isCreating ? 'Creando...' : 'Nueva Reunión' }}
            </button>
          </OperationGuard>
        </div>
      </div>
    </div>

    <LoadingSpinner :loading="store.loading && !isCreating" />
    <ErrorMessage :error="store.error" />

    <!-- Alerta si hay reunión activa al intentar crear -->
    <div
      v-if="showActiveMeetingAlert"
      role="alert"
      class="alert alert-warning flex items-center justify-between gap-3"
      data-test="active-meeting-alert"
    >
      <span class="text-sm">
        Ya existe una reunión activa. Debe cerrar la reunión actual antes de crear una nueva.
      </span>
      <button
        type="button"
        class="btn btn-ghost btn-square min-h-11 min-w-11 shrink-0"
        aria-label="Cerrar alerta"
        @click="showActiveMeetingAlert = false"
      >
        <Xmark class="w-5 h-5" aria-hidden="true" />
      </button>
    </div>

    <!-- Listado responsive: tarjetas en Mobile (<768px) y tabla optimizada en iPad/Desktop -->
    <div
      v-if="(!store.loading || isCreating) && !store.error"
      class="card bg-base-100 shadow min-w-0 overflow-hidden"
    >
      <div class="card-body p-3 sm:p-4 md:p-0 min-w-0">
        <DataTable
          :data="sortedAndFilteredMeetings"
          :columns="columns"
          :actions="true"
          :empty-message="getEmptyMessage()"
          row-key="id"
          table-label="Listado de reuniones"
        >
          <!-- Tarjeta informativa táctil para Mobile (<768px) -->
          <template #mobile-card="{ item }">
            <article
              class="rounded-box border border-outline-variant/60 bg-base-100 p-4 shadow-xs space-y-3 min-w-0"
              data-test="meeting-mobile-card"
            >
              <div class="flex items-start justify-between gap-3 min-w-0">
                <div class="min-w-0">
                  <p class="font-semibold text-base text-on-surface leading-snug">
                    {{ formatDate(item.date) }}
                  </p>
                  <p class="text-xs text-on-surface-variant mt-0.5">
                    {{ formatDateTime(item.date) }}
                  </p>
                </div>
                <span
                  class="badge shrink-0"
                  :class="getStatusBadgeClass(item.status)"
                  data-test="meeting-card-status"
                >
                  {{ item.status === 'active' ? 'Activa' : 'Cerrada' }}
                </span>
              </div>

              <div class="grid grid-cols-2 gap-2 rounded-lg bg-surface-container-low p-2.5 text-sm">
                <div class="min-w-0">
                  <p class="text-xs text-on-surface-variant">Recaudado</p>
                  <p class="font-semibold text-on-surface tabular-nums truncate" data-test="meeting-card-collected">
                    {{ formatCurrency(item.summary?.total_collected ?? 0) }}
                  </p>
                </div>
                <div class="min-w-0">
                  <p class="text-xs text-on-surface-variant">Participantes</p>
                  <p class="font-semibold text-on-surface tabular-nums" data-test="meeting-card-participants">
                    {{ formatParticipantsLabel(item.summary?.participants_count) }}
                  </p>
                </div>
              </div>

              <p
                v-if="item.notes"
                class="text-sm text-on-surface-variant line-clamp-2 break-words"
                data-test="meeting-card-notes"
              >
                {{ item.notes }}
              </p>
              <p v-else class="text-xs text-on-surface-variant/70 italic" data-test="meeting-card-notes">
                Sin notas registradas
              </p>

              <div class="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  class="btn btn-outline btn-sm min-h-11 flex-1 gap-1.5"
                  :aria-label="`Ver detalles de la reunión del ${formatDate(item.date)}`"
                  data-test="meeting-card-view-btn"
                  @click="viewMeeting(item.id)"
                >
                  <Eye class="w-4 h-4" aria-hidden="true" />
                  Ver detalles
                </button>
                <button
                  v-if="item.status === 'active'"
                  type="button"
                  class="btn btn-primary btn-sm min-h-11 flex-1 gap-1.5"
                  aria-label="Ver reunión activa en modo monitor"
                  data-test="meeting-card-active-btn"
                  @click="goToActiveMeeting"
                >
                  <ArrowRight class="w-4 h-4" aria-hidden="true" />
                  Ver activa
                </button>
              </div>
            </article>
          </template>

          <!-- Slot para fecha con fecha y hora -->
          <template #cell-date="{ item }">
            <div class="flex flex-col whitespace-nowrap">
              <span class="font-medium">{{ formatDate(item.date) }}</span>
              <span class="text-xs text-on-surface-variant">
                {{ formatDateTime(item.date) }}
              </span>
            </div>
          </template>

          <!-- Slot para estado con badge -->
          <template #cell-status="{ item }">
            <span class="badge whitespace-nowrap" :class="getStatusBadgeClass(item.status)">
              {{ item.status === 'active' ? 'Activa' : 'Cerrada' }}
            </span>
          </template>

          <!-- Slot para resumen financiero -->
          <template #cell-summary="{ item }">
            <div v-if="item.summary" class="flex flex-col gap-0.5 text-sm whitespace-nowrap">
              <span class="font-medium tabular-nums">
                {{ formatCurrency(item.summary.total_collected || 0) }}
              </span>
              <span class="text-xs text-on-surface-variant">
                {{ formatParticipantsLabel(item.summary.participants_count) }}
              </span>
            </div>
            <span v-else class="text-on-surface-variant/60">-</span>
          </template>

          <!-- Slot para notas condensadas en iPad y expandidas en Desktop -->
          <template #cell-notes="{ item }">
            <div v-if="item.notes" class="max-w-[140px] lg:max-w-xs min-w-0">
              <span class="text-sm block truncate" :title="item.notes">
                {{ truncateText(item.notes, 50) }}
              </span>
            </div>
            <span v-else class="text-on-surface-variant/60 italic text-sm">Sin notas</span>
          </template>

          <!-- Slot para acciones con targets táctiles ≥44px -->
          <template #actions="{ item }">
            <div class="flex items-center justify-center gap-1.5 whitespace-nowrap">
              <button
                type="button"
                class="btn btn-ghost btn-square min-h-11 min-w-11"
                title="Ver detalles"
                :aria-label="`Ver detalles de la reunión del ${formatDate(item.date)}`"
                data-test="meeting-table-view-btn"
                @click="viewMeeting(item.id)"
              >
                <Eye class="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                v-if="item.status === 'active'"
                type="button"
                class="btn btn-primary min-h-11 px-3 gap-1"
                title="Continuar reunión"
                data-test="meeting-table-continue-btn"
                @click="goToActiveMeeting"
              >
                <ArrowRight class="w-4 h-4" aria-hidden="true" />
                <span>Continuar</span>
              </button>
            </div>
          </template>
        </DataTable>
      </div>
    </div>

    <!-- Modal de confirmación explícita para crear nueva reunión (iPad & Desktop) -->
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
            <p class="font-semibold text-on-surface">
              ¿Deseas abrir una nueva reunión activa hoy?
            </p>
            <p class="text-on-surface-variant">
              Se iniciará el flujo operativo de recaudos, revaluación, compra de acciones y desembolsos. Esta acción no puede deshacerse una vez creada.
            </p>
          </div>
        </div>

        <div
          v-if="createMeetingError"
          role="alert"
          class="alert alert-error text-sm"
          data-test="create-meeting-error"
        >
          <span>{{ createMeetingError }}</span>
        </div>
      </div>

      <template #footer>
        <div class="flex flex-col-reverse sm:flex-row justify-end gap-2 w-full">
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            autofocus
            :disabled="isCreating"
            data-test="cancel-create-meeting"
            @click="closeCreateMeetingModal"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary min-h-11 gap-2"
            :disabled="isCreating"
            data-test="confirm-create-meeting"
            @click="confirmCreateMeeting"
          >
            <span v-if="isCreating" class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            {{ isCreating ? 'Creando...' : 'Confirmar y crear reunión' }}
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<script setup lang="ts">
// 1. Vue
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

// 2. Librerías externas
import {
  Search,
  CalendarPlus,
  Eye,
  ArrowRight,
  WarningTriangle,
  Xmark,
} from 'iconoir-vue/regular'

// 3. Stores/Composables
import { useMeetingsStore } from '../stores/meetings'
import { useSearchableList } from '@/shared/composables/useSearchableList'

// 4. Componentes
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import ErrorMessage from '@/shared/components/ErrorMessage.vue'
import Modal from '@/shared/components/Modal.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'

// 5. Tipos
import type { Meeting } from '@/api/meetings.api'

// 6. Utils/Formatters
import { formatCurrency, formatDate, formatDateTime } from '@/shared/utils/formatters'

const router = useRouter()
const store = useMeetingsStore()

// Reactive state
const searchContainerRef = ref<HTMLElement | null>(null)
const showActiveMeetingAlert = ref(false)
const showSearchDropdown = ref(false)
const showCreateMeetingModal = ref(false)
const createMeetingError = ref<string | null>(null)
const isCreating = ref(false)
let activeMeetingAlertTimer: ReturnType<typeof setTimeout> | null = null

// Búsqueda usando useSearchableList
const meetingsRef = computed(() => store.meetings)
const { searchQuery, filteredItems } = useSearchableList<Meeting>(meetingsRef, [
  'notes',
  (item) => formatDate(item.date),
])

// Sugerencias de búsqueda (primeras 5 coincidencias)
const searchSuggestions = computed(() => {
  if (!searchQuery.value || searchQuery.value.length < 2) {
    return []
  }
  const query = searchQuery.value.toLowerCase().trim()
  return store.meetings
    .filter((meeting) => {
      const notesMatch = meeting.notes?.toLowerCase().includes(query) || false
      const dateMatch = formatDate(meeting.date).toLowerCase().includes(query)
      return notesMatch || dateMatch
    })
    .slice(0, 5)
})

// Computed properties
const hasActiveMeeting = computed(() => {
  if (store.activeMeeting) {
    return true
  }
  return store.meetings.some((meeting) => meeting.status === 'active')
})

const sortedAndFilteredMeetings = computed(() => {
  return [...filteredItems.value].sort((a, b) => {
    const dateA = new Date(a.date).getTime()
    const dateB = new Date(b.date).getTime()
    return dateB - dateA
  })
})

const columns: Column[] = [
  { key: 'date', label: 'Fecha', format: 'date' },
  { key: 'status', label: 'Estado' },
  { key: 'summary', label: 'Resumen' },
  { key: 'notes', label: 'Notas' },
]

// Methods
function getStatusBadgeClass(status: string): string {
  return status === 'active' ? 'badge-success' : 'badge-ghost'
}

function formatParticipantsLabel(count?: number): string {
  const safeCount = count || 0
  return `${safeCount} ${safeCount === 1 ? 'participante' : 'participantes'}`
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }
  return text.substring(0, maxLength) + '...'
}

function getEmptyMessage(): string {
  if (searchQuery.value) {
    return 'No se encontraron reuniones con los filtros aplicados'
  }
  return 'No hay reuniones registradas'
}

function viewMeeting(id: string): void {
  router.push(`/meetings/${id}`)
}

function goToActiveMeeting(): void {
  router.push('/meetings/active')
}

function requestCreateMeeting(): void {
  if (hasActiveMeeting.value) {
    showActiveMeetingAlert.value = true
    if (activeMeetingAlertTimer) {
      clearTimeout(activeMeetingAlertTimer)
    }
    activeMeetingAlertTimer = setTimeout(() => {
      showActiveMeetingAlert.value = false
    }, 5000)
    return
  }

  createMeetingError.value = null
  showCreateMeetingModal.value = true
}

function closeCreateMeetingModal(): void {
  if (isCreating.value) return
  showCreateMeetingModal.value = false
  createMeetingError.value = null
}

async function confirmCreateMeeting(): Promise<void> {
  try {
    isCreating.value = true
    createMeetingError.value = null
    await store.createMeeting({ date: new Date().toISOString() })
    showCreateMeetingModal.value = false
    router.push('/meetings/active')
  } catch (e) {
    createMeetingError.value =
      e instanceof Error ? e.message : 'No se pudo crear la reunión. Intenta nuevamente.'
  } finally {
    isCreating.value = false
  }
}

function handleSearchInput(): void {
  if (searchQuery.value.length > 0) {
    showSearchDropdown.value = true
  }
}

function selectMeetingFromSearch(meeting: Meeting): void {
  viewMeeting(meeting.id)
  showSearchDropdown.value = false
  searchQuery.value = ''
}

function handleClickOutside(event: MouseEvent): void {
  const target = event.target as Node | null
  if (searchContainerRef.value && target && !searchContainerRef.value.contains(target)) {
    showSearchDropdown.value = false
  }
}

// Lifecycle hooks
onMounted(async () => {
  await store.fetchMeetings()
  await store.fetchActiveMeeting()
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  if (activeMeetingAlertTimer) {
    clearTimeout(activeMeetingAlertTimer)
  }
})
</script>
