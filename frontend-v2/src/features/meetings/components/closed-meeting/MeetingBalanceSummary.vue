<template>
  <div class="card bg-base-100 shadow-lg min-w-0">
    <div class="card-body p-4 sm:p-6 min-w-0">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <h2 class="card-title text-lg sm:text-xl min-w-0">Resumen de Saldos por Socio</h2>
        <button
          type="button"
          class="btn btn-ghost sm:btn-outline btn-sm min-h-11 w-full sm:w-auto gap-2 shrink-0"
          data-test="balance-export-btn"
          @click="exportData"
        >
          <Download class="w-4 h-4" aria-hidden="true" />
          <span>Descargar CSV</span>
        </button>
      </div>

      <div v-if="summaryData.length === 0" class="text-center py-8 text-on-surface-variant text-sm">
        No hay saldos registrados para esta reunión
      </div>

      <div v-else class="space-y-3 min-w-0">
        <!-- Accordion Item for each member -->
        <div
          v-for="item in summaryData"
          :key="item.memberId"
          class="border border-outline-variant/70 rounded-lg bg-base-100 min-w-0"
          data-test="balance-member-item"
        >
          <!-- Member Summary Row (Accessible Button, zero horizontal clipping) -->
          <button
            type="button"
            :aria-expanded="selectedMemberId === item.memberId"
            class="w-full text-left cursor-pointer hover:bg-base-200/70 transition-colors p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 min-h-11 rounded-lg"
            :class="{ 'bg-primary/10 rounded-b-none': selectedMemberId === item.memberId }"
            :data-test="`balance-member-toggle-${item.memberId}`"
            @click="toggleMember(item.memberId)"
          >
            <div class="flex items-center gap-2 min-w-0">
              <NavArrowRight
                class="w-5 h-5 shrink-0 transition-transform"
                :class="{ 'rotate-90': selectedMemberId === item.memberId }"
                aria-hidden="true"
              />
              <span class="font-semibold text-on-surface break-words">{{ item.memberName }}</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 w-full md:w-auto md:min-w-[340px] lg:min-w-[390px]">
              <div class="flex items-center justify-between sm:block sm:text-right min-w-0">
                <div class="text-xs text-on-surface-variant">Positivo</div>
                <div class="text-success font-semibold tabular-nums whitespace-nowrap">
                  {{ formatCurrency(item.positive) }}
                </div>
              </div>
              <div class="flex items-center justify-between sm:block sm:text-right min-w-0">
                <div class="text-xs text-on-surface-variant">Negativo</div>
                <div class="text-error font-semibold tabular-nums whitespace-nowrap">
                  {{ formatCurrency(item.negative) }}
                </div>
              </div>
              <div class="flex items-center justify-between sm:block sm:text-right min-w-0">
                <div class="text-xs text-on-surface-variant">Diferencia</div>
                <div
                  class="font-bold tabular-nums whitespace-nowrap"
                  :class="item.difference >= 0 ? 'text-success' : 'text-error'"
                >
                  {{ formatCurrency(item.difference) }}
                </div>
              </div>
            </div>
          </button>

          <!-- Expanded Cash Movements Section -->
          <div
            v-if="selectedMemberId === item.memberId"
            class="border-t border-outline-variant/60 bg-surface-container-low/50 p-3.5 sm:p-4 space-y-3 min-w-0 rounded-b-lg"
            data-test="balance-member-details"
          >
            <h3 class="font-semibold text-sm text-on-surface">Movimientos en Efectivo</h3>

            <div
              v-if="getMemberCashEntries(item.memberId).length === 0"
              class="text-center py-4 text-on-surface-variant text-sm"
            >
              No hay movimientos en efectivo registrados para este socio
            </div>

            <div v-else class="space-y-3 min-w-0">
              <DataTable
                :data="getMemberCashEntries(item.memberId)"
                :columns="movementColumns"
                empty-message="No hay movimientos"
                table-label="Movimientos en efectivo del socio"
              >
                <template #mobile-card="{ item: entry }">
                  <div class="rounded-lg border border-outline-variant/60 bg-base-100 p-3 space-y-1.5 text-sm">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs text-on-surface-variant">{{ formatDate(entry.date) }}</span>
                      <span
                        class="font-mono font-bold tabular-nums"
                        :class="entry.amount > 0 ? 'text-success' : 'text-error'"
                      >
                        {{ entry.amount > 0 ? '+' : '-' }}{{ formatCurrency(Math.abs(entry.amount)) }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface break-words">
                      {{ entry.op_description || 'Sin descripción' }}
                    </p>
                  </div>
                </template>

                <template #cell-date="{ item: entry }">
                  <span class="whitespace-nowrap">{{ formatDate(entry.date) }}</span>
                </template>

                <template #cell-type="{ item: entry }">
                  <span class="badge badge-ghost badge-sm max-w-[200px] truncate">
                    {{ entry.op_description || 'Sin descripción' }}
                  </span>
                </template>

                <template #cell-inflow="{ item: entry }">
                  <span v-if="entry.amount > 0" class="text-success font-bold tabular-nums whitespace-nowrap">
                    {{ formatCurrency(entry.amount) }}
                  </span>
                  <span v-else class="text-on-surface-variant/50">-</span>
                </template>

                <template #cell-outflow="{ item: entry }">
                  <span v-if="entry.amount < 0" class="text-error font-bold tabular-nums whitespace-nowrap">
                    {{ formatCurrency(Math.abs(entry.amount)) }}
                  </span>
                  <span v-else class="text-on-surface-variant/50">-</span>
                </template>
              </DataTable>

              <!-- Member Totals (responsive 1 -> 3 cols) -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 bg-base-200 rounded-lg p-3">
                <div class="flex items-center justify-between sm:block sm:text-center">
                  <div class="text-xs text-on-surface-variant">Total Entradas</div>
                  <div class="font-bold text-success tabular-nums">
                    {{ formatCurrency(getMemberTotals(item.memberId).inflow) }}
                  </div>
                </div>
                <div class="flex items-center justify-between sm:block sm:text-center">
                  <div class="text-xs text-on-surface-variant">Total Salidas</div>
                  <div class="font-bold text-error tabular-nums">
                    {{ formatCurrency(getMemberTotals(item.memberId).outflow) }}
                  </div>
                </div>
                <div class="flex items-center justify-between sm:block sm:text-center">
                  <div class="text-xs text-on-surface-variant">Neto</div>
                  <div
                    class="font-bold tabular-nums"
                    :class="getMemberTotals(item.memberId).net >= 0 ? 'text-success' : 'text-error'"
                  >
                    {{ formatCurrency(getMemberTotals(item.memberId).net) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Meeting Totals Footer -->
      <div class="mt-6 border-t border-outline-variant/60 pt-4 bg-base-200 rounded-lg p-4">
        <h3 class="font-bold text-base sm:text-lg mb-3">Totales de la Reunión</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div class="flex justify-between sm:flex-col sm:items-start gap-1">
            <span class="text-sm text-on-surface-variant">Total Positivo</span>
            <span class="text-lg sm:text-xl font-bold text-success tabular-nums">
              {{ formatCurrency(totals.positive) }}
            </span>
          </div>
          <div class="flex justify-between sm:flex-col sm:items-start gap-1">
            <span class="text-sm text-on-surface-variant">Total Negativo</span>
            <span class="text-lg sm:text-xl font-bold text-error tabular-nums">
              {{ formatCurrency(totals.negative) }}
            </span>
          </div>
          <div class="flex justify-between sm:flex-col sm:items-start gap-1">
            <span class="text-sm text-on-surface-variant">Diferencia Total</span>
            <span
              class="text-lg sm:text-xl font-bold tabular-nums"
              :class="totals.difference >= 0 ? 'text-success' : 'text-error'"
            >
              {{ formatCurrency(totals.difference) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, NavArrowRight } from 'iconoir-vue/regular'
import type { Operation, LedgerEntry } from '@/api/operations.api'
import type { Member } from '@/api/members.api'
import DataTable from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'

const props = defineProps<{
  operations: Operation[]
  members: Member[]
}>()

const selectedMemberId = ref<string | null>(null)

interface MemberBalance {
  memberId: string
  memberName: string
  positive: number
  negative: number
  difference: number
}

interface CashEntry extends LedgerEntry {
  date: string | Date
  member_id: string | null
  op_description: string | null
}

const summaryData = computed<MemberBalance[]>(() => {
  return props.members
    .map((member) => {
      let positive = 0
      let negative = 0

      const memberOps = props.operations.filter((op) => op.member_id === member.id)

      memberOps.forEach((op) => {
        if (op.entries) {
          op.entries.forEach((entry) => {
            if (entry.account_type === 'CASH') {
              if (entry.amount > 0) {
                positive += entry.amount
              } else {
                negative += Math.abs(entry.amount)
              }
            }
          })
        }
      })

      return {
        memberId: member.id,
        memberName: member.name,
        positive,
        negative,
        difference: positive - negative,
      }
    })
    .sort((a, b) => b.difference - a.difference)
})

const getMemberCashEntries = (memberId: string): CashEntry[] => {
  const flattened: CashEntry[] = []
  props.operations.forEach((op) => {
    if (op.member_id !== memberId) return

    if (op.entries) {
      op.entries.forEach((entry) => {
        if (entry.account_type === 'CASH') {
          flattened.push({
            ...entry,
            date: op.date,
            member_id: op.member_id,
            op_description: op.description,
          })
        }
      })
    }
  })
  return flattened.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

const getMemberTotals = (memberId: string) => {
  const entries = getMemberCashEntries(memberId)
  return entries.reduce(
    (acc, curr) => {
      if (curr.amount > 0) {
        acc.inflow += curr.amount
      } else {
        acc.outflow += Math.abs(curr.amount)
      }
      acc.net += curr.amount
      return acc
    },
    { inflow: 0, outflow: 0, net: 0 }
  )
}

const totals = computed(() => {
  return summaryData.value.reduce(
    (acc, curr) => {
      acc.positive += curr.positive
      acc.negative += curr.negative
      acc.difference += curr.difference
      return acc
    },
    { positive: 0, negative: 0, difference: 0 }
  )
})

const toggleMember = (memberId: string) => {
  selectedMemberId.value = selectedMemberId.value === memberId ? null : memberId
}

const movementColumns = [
  { key: 'date', label: 'Fecha' },
  { key: 'type', label: 'Concepto' },
  { key: 'inflow', label: 'Entrada' },
  { key: 'outflow', label: 'Salida' },
]

const exportData = async () => {
  const { exportToCSV } = await import('@/shared/utils/export')

  const data = summaryData.value.map((item) => ({
    Socio: item.memberName,
    'Efectivo Positivo': item.positive,
    'Efectivo Negativo': item.negative,
    Diferencia: item.difference,
  }))

  data.push({
    Socio: 'TOTALES',
    'Efectivo Positivo': totals.value.positive,
    'Efectivo Negativo': totals.value.negative,
    Diferencia: totals.value.difference,
  })

  exportToCSV(data, `balance-socios-reunion-${props.operations[0]?.meeting_id.substring(0, 8)}`)
}

defineExpose({
  exportData,
})
</script>
