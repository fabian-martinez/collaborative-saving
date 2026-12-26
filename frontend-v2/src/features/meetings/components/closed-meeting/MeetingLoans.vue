<template>
  <div class="card bg-base-100 shadow-lg min-w-0">
    <div class="card-body p-4 sm:p-6 min-w-0">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <h2 class="card-title text-lg sm:text-xl min-w-0">Nuevos Préstamos</h2>
        <select
          v-model="selectedMember"
          aria-label="Filtrar préstamos por socio"
          class="select select-bordered min-h-11 w-full sm:w-64 shrink-0"
          data-test="loans-member-filter"
        >
          <option value="">Todos los socios</option>
          <option v-for="member in members" :key="member.id" :value="member.id">
            {{ member.name }}
          </option>
        </select>
      </div>

      <DataTable
        :data="loans"
        :columns="columns"
        empty-message="No hay préstamos entregados"
        table-label="Tabla de nuevos préstamos"
      >
        <template #mobile-card="{ item }">
          <article class="rounded-box border border-outline-variant/60 bg-base-100 p-3.5 flex items-center justify-between gap-3 min-w-0">
            <div class="min-w-0">
              <p class="font-semibold text-on-surface break-words">{{ getMemberName(item.member_id) }}</p>
              <p class="text-xs text-on-surface-variant">{{ formatDate(item.date) }}</p>
            </div>
            <span class="font-bold text-warning tabular-nums shrink-0">
              {{ formatCurrency(getAmount(item)) }}
            </span>
          </article>
        </template>

        <template #cell-member="{ item }">
          <span class="font-medium">{{ getMemberName(item.member_id) }}</span>
        </template>

        <template #cell-amount="{ item }">
          <div class="font-bold text-warning tabular-nums whitespace-nowrap">
            {{ formatCurrency(getAmount(item)) }}
          </div>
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

const loans = computed(() =>
  props.operations.filter((op) => {
    if (op.type !== 'LOAN_DISBURSEMENT') return false
    if (selectedMember.value && op.member_id !== selectedMember.value) return false
    return true
  })
)

const columns = [
  { key: 'date', label: 'Fecha', format: 'date' as const },
  { key: 'member', label: 'Socio' },
  { key: 'amount', label: 'Monto Prestado' },
]

const getMemberName = (id: string | null) => {
  if (!id) return 'Desconocido'
  const member = props.members.find((m) => m.id === id)
  return member ? member.name : id
}

const getAmount = (op: Operation) => {
  if (!op.entries) return 0
  const entry = op.entries.find((e) => e.account_type === 'LOANS_RECEIVABLE')
  return entry ? entry.amount : 0
}

const exportData = async () => {
  const { exportToCSV } = await import('@/shared/utils/export')
  const data = loans.value.map((op) => ({
    Fecha: formatDate(op.date),
    Socio: getMemberName(op.member_id),
    Monto: getAmount(op),
  }))
  exportToCSV(data, `prestamos-reunion-${props.operations[0]?.meeting_id.substring(0, 8)}`)
}

defineExpose({
  exportData,
})
</script>
