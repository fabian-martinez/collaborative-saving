<template>
  <div class="card bg-base-100 shadow-lg min-w-0">
    <div class="card-body p-4 sm:p-6 min-w-0">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <h2 class="card-title text-lg sm:text-xl min-w-0">Asientos Contables</h2>
        <select
          v-model="selectedMember"
          aria-label="Filtrar asientos por socio"
          class="select select-bordered min-h-11 w-full sm:w-64 shrink-0"
          data-test="entries-member-filter"
        >
          <option value="">Todos los socios</option>
          <option v-for="member in members" :key="member.id" :value="member.id">
            {{ member.name }}
          </option>
        </select>
      </div>

      <DataTable
        :data="entries"
        :columns="columns"
        empty-message="No hay asientos registrados"
        table-label="Tabla de asientos contables"
      >
        <template #mobile-card="{ item }">
          <article
            class="rounded-box border border-outline-variant/60 bg-base-100 p-3.5 space-y-2 min-w-0"
            data-test="entry-mobile-card"
          >
            <div class="flex items-start justify-between gap-2 min-w-0">
              <span class="font-mono text-xs font-semibold badge badge-ghost break-all">
                {{ item.account_type }}
              </span>
              <span class="text-xs text-on-surface-variant shrink-0">
                {{ formatDate(item.date) }}
              </span>
            </div>

            <p class="text-sm text-on-surface break-words">
              {{ item.description || item.op_description || 'Sin descripción' }}
            </p>

            <div class="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant/40 text-xs">
              <span class="text-on-surface-variant truncate">
                Socio: <strong class="text-on-surface">{{ getMemberName(item.member_id) }}</strong>
              </span>
              <span
                v-if="item.amount > 0"
                class="font-mono font-bold text-success shrink-0 tabular-nums"
              >
                Débito: {{ formatCurrency(item.amount) }}
              </span>
              <span
                v-else-if="item.amount < 0"
                class="font-mono font-bold text-error shrink-0 tabular-nums"
              >
                Crédito: {{ formatCurrency(Math.abs(item.amount)) }}
              </span>
              <span v-else class="font-mono text-on-surface-variant shrink-0">-</span>
            </div>
          </article>
        </template>

        <template #cell-date="{ item }">
          <span class="whitespace-nowrap text-xs sm:text-sm">{{ formatDate(item.date) }}</span>
        </template>

        <template #cell-account="{ item }">
          <span class="font-mono text-xs sm:text-sm break-all">{{ item.account_type }}</span>
        </template>

        <template #cell-description="{ item }">
          <span class="block max-w-[140px] lg:max-w-xs truncate text-xs sm:text-sm" :title="item.description || ''">
            {{ item.description || '-' }}
          </span>
        </template>

        <template #cell-member="{ item }">
          <span class="block max-w-[120px] lg:max-w-[180px] truncate text-xs sm:text-sm">
            {{ getMemberName(item.member_id) }}
          </span>
        </template>

        <template #cell-debit="{ item }">
          <span v-if="item.amount > 0" class="text-success font-medium tabular-nums whitespace-nowrap text-xs sm:text-sm">
            {{ formatCurrency(item.amount) }}
          </span>
          <span v-else class="text-on-surface-variant/50">-</span>
        </template>

        <template #cell-credit="{ item }">
          <span v-if="item.amount < 0" class="text-error font-medium tabular-nums whitespace-nowrap text-xs sm:text-sm">
            {{ formatCurrency(Math.abs(item.amount)) }}
          </span>
          <span v-else class="text-on-surface-variant/50">-</span>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Operation, LedgerEntry } from '@/api/operations.api'
import type { Member } from '@/api/members.api'
import DataTable from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'

const props = defineProps<{
  operations: Operation[]
  members: Member[]
}>()

const selectedMember = ref('')

interface FlatEntry extends LedgerEntry {
  date: string | Date
  member_id: string | null
  op_description: string | null
}

const entries = computed<FlatEntry[]>(() => {
  const flattened: FlatEntry[] = []
  props.operations.forEach((op) => {
    if (selectedMember.value && op.member_id !== selectedMember.value) return

    if (op.entries) {
      op.entries.forEach((entry) => {
        flattened.push({
          ...entry,
          date: op.date,
          member_id: op.member_id,
          op_description: op.description,
        })
      })
    }
  })
  return flattened.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
})

const columns = [
  { key: 'date', label: 'Fecha' },
  { key: 'account', label: 'Cuenta' },
  { key: 'description', label: 'Descripción' },
  { key: 'member', label: 'Socio' },
  { key: 'debit', label: 'Débito' },
  { key: 'credit', label: 'Crédito' },
]

const getMemberName = (id: string | null) => {
  if (!id) return '-'
  const member = props.members.find((m) => m.id === id)
  return member ? member.name : id
}

const exportData = async () => {
  const { exportToCSV } = await import('@/shared/utils/export')
  const data = entries.value.map((entry) => ({
    Fecha: formatDate(entry.date),
    Cuenta: entry.account_type,
    Descripción: entry.description,
    Socio: getMemberName(entry.member_id),
    Débito: entry.amount > 0 ? entry.amount : 0,
    Crédito: entry.amount < 0 ? Math.abs(entry.amount) : 0,
  }))
  exportToCSV(data, `asientos-reunion-${props.operations[0]?.meeting_id.substring(0, 8)}`)
}

defineExpose({
  exportData,
})
</script>
