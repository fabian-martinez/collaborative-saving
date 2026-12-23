<template>
  <Modal :show="visible" title="Detalle de Pago" max-width="max-w-xl" @close="$emit('close')">
    <div v-if="payment" class="space-y-5 min-w-0">
      <div class="bg-base-200 rounded-lg p-3 sm:p-4 divide-y divide-base-300">
        <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-2.5 first:pt-0 last:pb-0">
          <span class="text-xs sm:text-sm font-semibold text-base-content/70">Operación ID:</span>
          <span class="font-mono text-xs sm:text-sm text-base-content break-all sm:text-right">{{ payment.operation_id }}</span>
        </div>
        <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-2.5 first:pt-0 last:pb-0">
          <span class="text-xs sm:text-sm font-semibold text-base-content/70">Fecha:</span>
          <span class="text-sm sm:text-base tabular-nums text-base-content">{{ formatDate(payment.date) }}</span>
        </div>
        <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-2.5 first:pt-0 last:pb-0">
          <span class="text-xs sm:text-sm font-semibold text-base-content/70">Tipo:</span>
          <span class="text-sm sm:text-base text-base-content break-words">{{ payment.type }}</span>
        </div>
        <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-2.5 first:pt-0 last:pb-0">
          <span class="text-xs sm:text-sm font-semibold text-base-content/70">Total:</span>
          <span class="font-mono font-bold tabular-nums text-sm sm:text-base text-base-content">{{ formatCurrency(displayTotal) }}</span>
        </div>
      </div>

      <div class="min-w-0">
        <h4 class="text-base sm:text-lg font-semibold text-base-content mb-3">Asientos Contables</h4>
        <DataTable
          :data="payment.entries"
          :columns="entryColumns"
          empty-message="No hay asientos registrados"
          table-label="Asientos contables del pago"
        >
          <template #mobile-card="{ item }">
            <div class="rounded-lg border border-base-300 bg-base-100 p-3 space-y-1 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono font-semibold text-base-content break-all">
                  {{ item.account_type || item.type || '-' }}
                </span>
                <span class="font-mono font-bold tabular-nums shrink-0">
                  {{ formatCurrency(item.amount) }}
                </span>
              </div>
              <p v-if="item.description" class="text-base-content/70 break-words">
                {{ item.description }}
              </p>
            </div>
          </template>
          <template #cell-account_type="{ item }">
            <span class="font-mono text-xs break-all">{{ item.account_type || item.type || '-' }}</span>
          </template>
        </DataTable>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Modal from '@/shared/components/Modal.vue'
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import type { MemberPayment } from '@/api/members.api'

const props = defineProps<{
  visible: boolean
  payment: MemberPayment | null
}>()

defineEmits<{
  close: []
}>()

const displayTotal = computed(() => {
  if (!props.payment) return 0
  if (props.payment.total_amount > 0) return props.payment.total_amount
  return (props.payment.entries ?? [])
    .filter(entry => entry.amount > 0)
    .reduce((sum, entry) => sum + entry.amount, 0)
})

const entryColumns: Column[] = [
  { key: 'account_type', label: 'Cuenta' },
  { key: 'amount', label: 'Monto', format: 'currency' },
  { key: 'description', label: 'Descripción' }
]
</script>
