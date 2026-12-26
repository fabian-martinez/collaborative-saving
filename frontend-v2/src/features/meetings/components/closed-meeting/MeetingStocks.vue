<template>
  <div class="card bg-base-100 shadow-lg min-w-0">
    <div class="card-body p-4 sm:p-6 min-w-0">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <h2 class="card-title text-lg sm:text-xl min-w-0">Movimientos de Acciones</h2>
        <select
          v-model="selectedMember"
          aria-label="Filtrar movimientos de acciones por socio"
          class="select select-bordered min-h-11 w-full sm:w-64 shrink-0"
          data-test="stocks-member-filter"
        >
          <option value="">Todos los socios</option>
          <option v-for="member in members" :key="member.id" :value="member.id">
            {{ member.name }}
          </option>
        </select>
      </div>

      <DataTable
        :data="stockOperations"
        :columns="columns"
        empty-message="No hay movimientos de acciones registrados"
        table-label="Tabla de movimientos de acciones"
      >
        <template #mobile-card="{ item }">
          <article class="rounded-box border border-outline-variant/60 bg-base-100 p-3.5 space-y-2 min-w-0">
            <div class="flex items-start justify-between gap-2 min-w-0">
              <div class="min-w-0">
                <p class="font-semibold text-on-surface break-words">{{ getMemberName(item.member_id) }}</p>
                <p class="text-xs text-on-surface-variant">{{ formatDate(item.date) }}</p>
              </div>
              <span :class="getTypeClass(item.type)" class="shrink-0">
                {{ formatType(item.type) }}
              </span>
            </div>
            <div class="flex justify-between items-center text-sm pt-1 border-t border-outline-variant/40">
              <span class="text-xs text-on-surface-variant">Valor</span>
              <span class="font-bold tabular-nums">{{ formatCurrency(getAmount(item)) }}</span>
            </div>
          </article>
        </template>

        <template #cell-member="{ item }">
          <span class="font-medium">{{ getMemberName(item.member_id) }}</span>
        </template>

        <template #cell-type="{ item }">
          <span :class="getTypeClass(item.type)">
            {{ formatType(item.type) }}
          </span>
        </template>

        <template #cell-amount="{ item }">
          <span class="tabular-nums whitespace-nowrap">{{ formatCurrency(getAmount(item)) }}</span>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Operation } from '@/api/operations.api'
import type { Member } from '@/api/members.api'
import DataTable from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'

const props = defineProps<{
  operations: Operation[]
  members: Member[]
}>()

const selectedMember = ref('')

const stockOperations = computed(() =>
  props.operations.filter((op) => {
    if (!['STOCK_PURCHASE', 'STOCK_WITHDRAWAL', 'STOCK_TRANSFER'].includes(op.type)) return false
    if (selectedMember.value && op.member_id !== selectedMember.value) return false
    return true
  })
)

const columns = [
  { key: 'date', label: 'Fecha', format: 'date' as const },
  { key: 'member', label: 'Socio' },
  { key: 'type', label: 'Tipo' },
  { key: 'amount', label: 'Valor' },
]

const getMemberName = (id: string | null) => {
  if (!id) return 'Desconocido'
  const member = props.members.find((m) => m.id === id)
  return member ? member.name : id
}

const formatType = (type: string) => {
  const map: Record<string, string> = {
    STOCK_PURCHASE: 'Compra',
    STOCK_WITHDRAWAL: 'Liquidación',
    STOCK_TRANSFER: 'Transferencia',
  }
  return map[type] || type
}

const getTypeClass = (type: string) => {
  if (type === 'STOCK_PURCHASE') return 'badge badge-success badge-outline'
  if (type === 'STOCK_WITHDRAWAL') return 'badge badge-error badge-outline'
  return 'badge badge-outline'
}

const getAmount = (op: Operation) => {
  if (!op.entries) return 0
  const entry = op.entries.find((e) => e.account_type === 'CASH')
  return entry ? Math.abs(entry.amount) : 0
}

const exportData = async () => {
  const { exportToCSV } = await import('@/shared/utils/export')
  const data = stockOperations.value.map((op) => ({
    Fecha: formatDate(op.date),
    Socio: getMemberName(op.member_id),
    Tipo: formatType(op.type),
    Monto: getAmount(op),
  }))
  exportToCSV(data, `acciones-reunion-${props.operations[0]?.meeting_id.substring(0, 8)}`)
}

defineExpose({
  exportData,
})
</script>
