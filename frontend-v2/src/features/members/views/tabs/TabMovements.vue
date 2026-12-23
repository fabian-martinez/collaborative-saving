<template>
  <div class="@container py-3 sm:py-4 space-y-4 w-full max-w-full min-w-0">
    <!-- Controles: búsqueda, filtro por tipo, switch Pagos / Detalle contable, exportar (oculto en móvil) -->
    <div class="flex flex-col gap-3">
      <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
        <div class="flex flex-col sm:flex-row flex-wrap gap-2 w-full sm:w-auto">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Buscar movimiento..."
            aria-label="Buscar movimiento"
            class="input input-bordered input-sm min-h-11 lg:min-h-9 w-full sm:w-56"
          />
          <select
            v-model="selectedType"
            aria-label="Filtrar movimientos por tipo"
            class="select select-bordered select-sm min-h-11 lg:min-h-9 w-full sm:w-auto"
          >
            <option value="all">Todos los tipos</option>
            <option v-for="typeOpt in availableTypes" :key="typeOpt" :value="typeOpt">
              {{ formatDueOrPaymentType(typeOpt) }}
            </option>
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div class="join flex-1 sm:flex-initial">
            <button
              type="button"
              :aria-pressed="viewMode === 'payments'"
              :class="[
                'btn btn-sm min-h-11 lg:min-h-9 join-item flex-1 sm:flex-initial',
                viewMode === 'payments' ? 'btn-primary' : 'btn-ghost border border-base-300'
              ]"
              @click="viewMode = 'payments'"
            >
              Pagos
            </button>
            <button
              type="button"
              :aria-pressed="viewMode === 'accounting'"
              :class="[
                'btn btn-sm min-h-11 lg:min-h-9 join-item flex-1 sm:flex-initial',
                viewMode === 'accounting' ? 'btn-primary' : 'btn-ghost border border-base-300'
              ]"
              @click="viewMode = 'accounting'"
            >
              Detalle contable
            </button>
          </div>

          <OperationGuard operation-name="Exportar CSV" mode="hide">
            <button
              type="button"
              data-test="movements-export-csv-btn"
              class="btn btn-sm btn-outline min-h-11 lg:min-h-9 shrink-0"
              :disabled="filteredPayments.length === 0"
              @click="handleExportCSV"
            >
              Exportar CSV
            </button>
          </OperationGuard>
        </div>
      </div>
    </div>

    <DataTable
      :data="filteredPayments"
      :columns="movementColumns"
      :actions="true"
      empty-message="No hay movimientos que coincidan con los filtros"
      table-label="Movimientos del socio"
      row-key="operation_id"
    >
      <template #mobile-card="{ item }">
        <div
          data-test="movement-mobile-card"
          class="rounded-xl border border-base-300 bg-base-100 p-3.5 space-y-2 text-xs"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <p class="font-semibold text-sm text-base-content break-words">
                {{ formatDueOrPaymentType(item.type) }}
              </p>
              <p class="font-mono text-base-content/60 tabular-nums mt-0.5">
                {{ formatDate(item.date) }}
              </p>
            </div>
            <span class="font-bold font-mono tabular-nums text-sm text-base-content shrink-0">
              {{ formatCurrency(item.total_amount) }}
            </span>
          </div>

          <p class="text-base-content/70 break-words">
            <template v-if="viewMode === 'accounting'">
              {{ item.operation_id.slice(0, 8) }} · {{ item.entries?.length || 0 }} asientos
            </template>
            <template v-else>
              {{ item.description || '-' }}
            </template>
          </p>

          <div class="pt-1 border-t border-base-300/60 flex justify-end">
            <button
              type="button"
              class="btn btn-sm btn-link no-underline min-h-11 px-1"
              @click="$emit('view-payment-detail', item.operation_id)"
            >
              Ver detalle →
            </button>
          </div>
        </div>
      </template>

      <template #cell-date="{ item }">
        <span class="font-mono text-base-content/70 whitespace-nowrap">{{ formatDate(item.date) }}</span>
      </template>

      <template #cell-type="{ item }">
        <span class="font-medium text-base-content">{{ formatDueOrPaymentType(item.type) }}</span>
      </template>

      <template #cell-detail="{ item }">
        <span class="text-base-content/70">
          <template v-if="viewMode === 'accounting'">
            {{ item.operation_id.slice(0, 8) }} · {{ item.entries?.length || 0 }} asientos
          </template>
          <template v-else>
            {{ item.description || '-' }}
          </template>
        </span>
      </template>

      <template #cell-total_amount="{ item }">
        <span class="font-semibold font-mono tabular-nums">{{ formatCurrency(item.total_amount) }}</span>
      </template>

      <template #actions="{ item }">
        <button
          type="button"
          class="btn btn-sm btn-link no-underline min-h-11 lg:min-h-8"
          @click="$emit('view-payment-detail', item.operation_id)"
        >
          Ver detalle
        </button>
      </template>
    </DataTable>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import OperationGuard from '@/shared/components/OperationGuard.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import { exportToCSV } from '@/shared/utils/export'
import { formatDueOrPaymentType } from '@/features/members/utils/memberLabels'
import type { useMemberDetailStore } from '@/features/members/stores/memberDetail'

const props = defineProps<{
  memberId: string
  store: ReturnType<typeof useMemberDetailStore>
}>()

defineEmits<{
  'view-payment-detail': [paymentId: string]
}>()

const searchQuery = ref('')
const selectedType = ref('all')
const viewMode = ref<'payments' | 'accounting'>('payments')

const movementColumns = computed<Column[]>(() => [
  { key: 'date', label: 'Fecha' },
  { key: 'type', label: 'Concepto' },
  {
    key: 'detail',
    label: viewMode.value === 'accounting' ? 'Operación / Asientos' : 'Descripción'
  },
  { key: 'total_amount', label: 'Monto' }
])

const availableTypes = computed(() => {
  const set = new Set<string>()
  for (const p of props.store.payments) {
    if (p.type) set.add(p.type)
  }
  return Array.from(set)
})

const filteredPayments = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return [...props.store.payments]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .filter(p => {
      if (selectedType.value !== 'all' && p.type !== selectedType.value) return false
      if (!query) return true
      const label = formatDueOrPaymentType(p.type).toLowerCase()
      const desc = (p.description || '').toLowerCase()
      return label.includes(query) || desc.includes(query)
    })
})

function handleExportCSV() {
  const rows = filteredPayments.value.map(p => ({
    Fecha: formatDate(p.date),
    Concepto: formatDueOrPaymentType(p.type),
    Descripcion: p.description || '',
    Operacion: p.operation_id,
    Monto: p.total_amount
  }))
  exportToCSV(rows, `movimientos-${props.memberId}`)
}
</script>
