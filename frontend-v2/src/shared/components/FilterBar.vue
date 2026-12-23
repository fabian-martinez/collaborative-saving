<template>
  <div
    class="@container w-full max-w-full min-w-0 rounded-box border border-outline-variant/60 bg-surface-container-low p-3 sm:p-4 mb-4"
  >
    <div class="flex flex-col lg:flex-row lg:items-end gap-3 w-full min-w-0">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3 flex-1 min-w-0">
        <slot name="filters">
          <div v-if="filters.type" class="flex flex-col gap-1.5 min-w-0 lg:min-w-40">
            <label :for="typeId" class="text-label-md font-medium text-on-surface-variant">
              Tipo
            </label>
            <select
              :id="typeId"
              v-model="localFilters.type"
              @change="updateFilters"
              class="select select-bordered w-full min-w-0 bg-base-100"
            >
              <option value="">Todos</option>
              <option v-for="option in filterOptions.type" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </div>

          <div v-if="filters.meetingId" class="flex flex-col gap-1.5 min-w-0 lg:min-w-44">
            <label :for="meetingId" class="text-label-md font-medium text-on-surface-variant">
              Reunión
            </label>
            <select
              :id="meetingId"
              v-model="localFilters.meetingId"
              @change="updateFilters"
              class="select select-bordered w-full min-w-0 bg-base-100"
            >
              <option value="">Todas</option>
              <option v-for="meeting in meetings" :key="meeting.id" :value="meeting.id">
                {{ meeting.name || meeting.id }}
              </option>
            </select>
          </div>

          <div v-if="filters.dateRange" class="flex flex-col gap-1.5 min-w-0 sm:col-span-2 lg:col-span-1">
            <span class="text-label-md font-medium text-on-surface-variant">Rango de fechas</span>
            <div class="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 min-w-0">
              <input
                :id="startDateId"
                v-model="localFilters.startDate"
                type="date"
                aria-label="Fecha desde"
                @change="updateFilters"
                class="input input-bordered w-full min-w-0 bg-base-100"
              />
              <span class="hidden sm:inline text-on-surface-variant font-medium text-center" aria-hidden="true">-</span>
              <input
                :id="endDateId"
                v-model="localFilters.endDate"
                type="date"
                aria-label="Fecha hasta"
                @change="updateFilters"
                class="input input-bordered w-full min-w-0 bg-base-100"
              />
            </div>
          </div>

          <div v-if="filters.search" class="flex flex-col gap-1.5 min-w-0 sm:col-span-2 lg:flex-1 lg:min-w-48">
            <label :for="searchId" class="text-label-md font-medium text-on-surface-variant">
              Buscar
            </label>
            <input
              :id="searchId"
              :value="searchQuery"
              type="search"
              enterkeyhint="search"
              @input="onSearchInput"
              class="input input-bordered w-full min-w-0 bg-base-100"
              placeholder="Buscar..."
            />
          </div>
        </slot>
      </div>

      <div v-if="showActions" class="flex items-center justify-end gap-2 shrink-0">
        <slot name="actions">
          <button
            v-if="hasActiveFilters"
            type="button"
            @click="clearFilters"
            class="btn btn-ghost min-h-11 lg:btn-sm"
          >
            Limpiar
          </button>
        </slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, useId } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDebounce } from '@/shared/composables/useDebounce'

export interface FilterOption {
  value: string
  label: string
}

export interface FilterConfig {
  type?: boolean
  meetingId?: boolean
  dateRange?: boolean
  search?: boolean
}

export interface Meeting {
  id: string
  name?: string
}

const props = withDefaults(
  defineProps<{
    filters: FilterConfig
    filterOptions?: {
      type?: FilterOption[]
    }
    meetings?: Meeting[]
    showActions?: boolean
    persistToUrl?: boolean
    debounceMs?: number
  }>(),
  {
    showActions: true,
    persistToUrl: true,
    debounceMs: 300,
    filterOptions: () => ({ type: [] }),
    meetings: () => [],
  }
)

const emit = defineEmits<{
  'update:filters': [filters: Record<string, unknown>]
}>()

const route = useRoute()
const router = useRouter()

const baseId = useId()
const typeId = `${baseId}-type`
const meetingId = `${baseId}-meeting`
const startDateId = `${baseId}-start-date`
const endDateId = `${baseId}-end-date`
const searchId = `${baseId}-search`

const FILTER_KEYS = ['type', 'meetingId', 'startDate', 'endDate', 'search'] as const

const localFilters = ref<Record<string, unknown>>({
  type: '',
  meetingId: '',
  startDate: '',
  endDate: '',
  search: '',
})

const hasActiveFilters = computed(() => {
  return Object.values(localFilters.value).some((value) => value !== '')
})

function updateFilters() {
  const activeFilters: Record<string, unknown> = {}

  Object.entries(localFilters.value).forEach(([key, value]) => {
    if (value && value !== '') {
      activeFilters[key] = value
    }
  })

  emit('update:filters', activeFilters)

  if (props.persistToUrl) {
    updateUrl(activeFilters)
  }
}

function updateUrl(filters: Record<string, unknown>) {
  const query = { ...route.query }

  FILTER_KEYS.forEach((key) => {
    const value = filters[key]
    if (value) {
      query[key] = String(value)
    } else {
      delete query[key]
    }
  })

  router.replace({ query })
}

function clearFilters() {
  searchQuery.value = ''
  localFilters.value = {
    type: '',
    meetingId: '',
    startDate: '',
    endDate: '',
    search: '',
  }
  updateFilters()
}

const searchQuery = ref('')
const debouncedSearchQuery = useDebounce(searchQuery, props.debounceMs)

watch(debouncedSearchQuery, () => {
  localFilters.value.search = debouncedSearchQuery.value
  updateFilters()
})

function onSearchInput(event: Event) {
  const target = event.target as HTMLInputElement
  searchQuery.value = target.value
}

function loadFiltersFromUrl() {
  if (!props.persistToUrl) return

  const query = route.query
  if (query.type) localFilters.value.type = String(query.type)
  if (query.meetingId) localFilters.value.meetingId = String(query.meetingId)
  if (query.startDate) localFilters.value.startDate = String(query.startDate)
  if (query.endDate) localFilters.value.endDate = String(query.endDate)
  if (query.search) {
    searchQuery.value = String(query.search)
    localFilters.value.search = String(query.search)
  }
}

onMounted(() => {
  loadFiltersFromUrl()
  if (hasActiveFilters.value) {
    updateFilters()
  }
})

watch(
  () => route.query,
  () => {
    loadFiltersFromUrl()
  },
  { deep: true }
)
</script>

