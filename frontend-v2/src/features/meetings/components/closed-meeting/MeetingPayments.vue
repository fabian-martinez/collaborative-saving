<template>
  <div class="card bg-base-100 shadow-lg min-w-0">
    <div class="card-body p-4 sm:p-6 min-w-0">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <h2 class="card-title text-lg sm:text-xl min-w-0">Pagos de Préstamos</h2>
        <select
          v-model="selectedMember"
          aria-label="Filtrar pagos por socio"
          class="select select-bordered min-h-11 w-full sm:w-64 shrink-0"
          data-test="payments-member-filter"
        >
          <option value="">Todos los socios</option>
          <option v-for="member in members" :key="member.id" :value="member.id">
            {{ member.name }}
          </option>
        </select>
      </div>

      <DataTable
        :data="payments"
        :columns="columns"
        empty-message="No hay pagos registrados"
        table-label="Tabla de pagos de préstamos"
      >
        <template #mobile-card="{ item }">
          <article
            class="rounded-box border border-outline-variant/60 bg-base-100 p-3.5 space-y-2.5 min-w-0"
            data-test="payment-mobile-card"
          >
            <div class="flex items-start justify-between gap-2 min-w-0">
              <span class="font-semibold text-on-surface break-words">
                {{ getMemberName(item.member_id) }}
              </span>
              <span class="text-xs text-on-surface-variant shrink-0">
                {{ formatDate(item.date) }}
              </span>
            </div>

            <div class="grid grid-cols-3 gap-2 rounded-lg bg-surface-container-low p-2.5 text-xs">
              <div class="min-w-0">
                <span class="text-on-surface-variant block">Capital</span>
                <span class="font-semibold text-on-surface tabular-nums">
                  {{ formatCurrency(getPrincipal(item)) }}
                </span>
              </div>
              <div class="min-w-0">
                <span class="text-on-surface-variant block">Interés</span>
                <span class="font-semibold text-on-surface tabular-nums">
                  {{ formatCurrency(getInterest(item)) }}
                </span>
              </div>
              <div class="min-w-0 text-right">
                <span class="text-on-surface-variant block">Total</span>
                <span class="font-bold text-success tabular-nums">
                  {{ formatCurrency(getTotal(item)) }}
                </span>
              </div>
            </div>
          </article>
        </template>

        <template #cell-member="{ item }">
          <span class="font-medium">{{ getMemberName(item.member_id) }}</span>
        </template>

        <template #cell-principal="{ item }">
          <span class="tabular-nums whitespace-nowrap">{{ formatCurrency(getPrincipal(item)) }}</span>
        </template>

        <template #cell-interest="{ item }">
          <span class="tabular-nums whitespace-nowrap">{{ formatCurrency(getInterest(item)) }}</span>
        </template>

        <template #cell-total="{ item }">
          <div class="font-bold text-success tabular-nums whitespace-nowrap">
            {{ formatCurrency(getTotal(item)) }}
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

const payments = computed(() =>
  props.operations.filter((op) => {
    if (op.type !== 'LOAN_PAYMENT') return false
    if (selectedMember.value && op.member_id !== selectedMember.value) return false
    return true
  })
)

const columns = [
  { key: 'date', label: 'Fecha', format: 'date' as const },
  { key: 'member', label: 'Socio' },
  { key: 'principal', label: 'Capital' },
  { key: 'interest', label: 'Interés' },
  { key: 'total', label: 'Total Pagado' },
]

const getMemberName = (id: string | null) => {
  if (!id) return 'Desconocido'
  const member = props.members.find((m) => m.id === id)
  return member ? member.name : id
}

const getPrincipal = (op: Operation) => {
  if (!op.entries) return 0
  const entry = op.entries.find((e) => e.account_type === 'LOANS_RECEIVABLE')
  return entry ? Math.abs(entry.amount) : 0
}

const getInterest = (op: Operation) => {
  if (!op.entries) return 0
  const entry = op.entries.find((e) => e.account_type === 'INTEREST_INCOME')
  return entry ? Math.abs(entry.amount) : 0
}

const getTotal = (op: Operation) => {
  if (!op.entries) return 0
  const entry = op.entries.find((e) => e.account_type === 'CASH')
  return entry ? entry.amount : 0
}

const exportData = async () => {
  const { exportToCSV } = await import('@/shared/utils/export')
  const data = payments.value.map((op) => ({
    Fecha: formatDate(op.date),
    Socio: getMemberName(op.member_id),
    Capital: getPrincipal(op),
    Interés: getInterest(op),
    Total: getTotal(op),
  }))
  exportToCSV(data, `pagos-reunion-${props.operations[0]?.meeting_id.substring(0, 8)}`)
}

defineExpose({
  exportData,
})
</script>
