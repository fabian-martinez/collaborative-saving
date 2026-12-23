<template>
  <div class="@container py-3 sm:py-4 space-y-5 w-full max-w-full min-w-0">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="min-w-0">
        <h3 class="text-sm font-semibold text-base-content">Cuentas Contables del Socio</h3>
        <p class="text-xs text-base-content/70">
          Acumulado por cuenta según las entradas registradas por el socio.
        </p>
      </div>
      <span class="badge badge-ghost text-xs self-start sm:self-auto shrink-0">
        {{ store.memberAccountsSummary.length }} cuentas con movimientos
      </span>
    </div>

    <LoadingSpinner :loading="store.loadingLedger" message="Cargando cuentas del socio..." />

    <div
      v-if="!store.loadingLedger && store.memberAccountsSummary.length === 0"
      class="text-center py-8 border border-base-300 rounded-xl text-xs text-base-content/60"
    >
      No hay entradas contables registradas para este socio
    </div>

    <template v-else-if="!store.loadingLedger">
      <!-- Tarjetas por cuenta con grid @container -->
      <div
        data-test="accounts-cards-grid"
        class="grid grid-cols-1 @md:grid-cols-2 @3xl:grid-cols-3 gap-3 text-xs min-w-0"
      >
        <button
          v-for="account in store.memberAccountsSummary"
          :key="account.accountType"
          type="button"
          :aria-pressed="selectedAccountType === account.accountType"
          :class="[
            'text-left w-full rounded-xl p-4 space-y-2 border cursor-pointer transition-colors min-w-0',
            selectedAccountType === account.accountType
              ? 'bg-primary/10 border-primary'
              : 'bg-base-200/60 border-base-300 hover:border-base-content/30'
          ]"
          @click="selectedAccountType = account.accountType"
        >
          <div class="flex items-center justify-between gap-2 min-w-0">
            <span class="font-semibold text-sm text-base-content break-words">{{ account.accountName }}</span>
            <span class="badge badge-sm badge-ghost shrink-0">
              {{ account.entriesCount }} {{ account.entriesCount === 1 ? 'entrada' : 'entradas' }}
            </span>
          </div>
          <p class="text-xl font-bold font-mono tabular-nums text-base-content break-words">
            {{ formatCurrency(account.balance) }}
          </p>
          <p class="text-base-content/60 tabular-nums">
            Último movimiento: {{ account.lastDate ? formatDate(account.lastDate) : '-' }}
          </p>
        </button>
      </div>

      <!-- Desglose de entradas de la cuenta seleccionada -->
      <div v-if="activeAccount" class="space-y-2 pt-2 min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h4 class="text-xs font-semibold uppercase tracking-wider text-base-content/70">
            Detalle de Entradas · {{ activeAccount.accountName }}
          </h4>
          <select
            v-model="selectedAccountType"
            aria-label="Seleccionar cuenta contable"
            class="select select-bordered select-sm min-h-11 lg:min-h-9 w-full sm:w-auto"
          >
            <option
              v-for="acc in store.memberAccountsSummary"
              :key="acc.accountType"
              :value="acc.accountType"
            >
              {{ acc.accountName }}
            </option>
          </select>
        </div>

        <DataTable
          :data="activeAccount.entries"
          :columns="entryColumns"
          empty-message="No hay entradas registradas en esta cuenta"
          table-label="Detalle de entradas contables"
          row-key="id"
        >
          <template #mobile-card="{ item }">
            <div
              data-test="account-entry-mobile-card"
              class="rounded-xl border border-base-300 bg-base-100 p-3.5 space-y-1.5 text-xs"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-base-content/70 tabular-nums">
                  {{ formatDate(item.operation_date || item.created_at) }}
                </span>
                <span class="font-bold font-mono tabular-nums text-sm text-base-content">
                  {{ formatCurrency(getEntryDisplayAmount(activeAccount.accountType, item.amount)) }}
                </span>
              </div>
              <p class="font-medium text-base-content break-words">
                {{ item.description || item.operation_description || activeAccount.accountName }}
              </p>
            </div>
          </template>

          <template #cell-date="{ item }">
            <span class="font-mono text-base-content/70 whitespace-nowrap">
              {{ formatDate(item.operation_date || item.created_at) }}
            </span>
          </template>
          <template #cell-description="{ item }">
            <span class="font-medium text-base-content">
              {{ item.description || item.operation_description || activeAccount.accountName }}
            </span>
          </template>
          <template #cell-amount="{ item }">
            <span class="font-semibold font-mono tabular-nums">
              {{ formatCurrency(getEntryDisplayAmount(activeAccount.accountType, item.amount)) }}
            </span>
          </template>
        </DataTable>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'
import DataTable, { type Column } from '@/shared/components/DataTable.vue'
import { formatCurrency, formatDate } from '@/shared/utils/formatters'
import { isCreditNormalAccount } from '@/features/members/utils/memberLabels'
import type { useMemberDetailStore } from '@/features/members/stores/memberDetail'

const props = defineProps<{
  memberId: string
  store: ReturnType<typeof useMemberDetailStore>
}>()

const selectedAccountType = ref<string>('')

const entryColumns: Column[] = [
  { key: 'date', label: 'Fecha' },
  { key: 'description', label: 'Descripción' },
  { key: 'amount', label: 'Monto' }
]

watch(
  () => props.store.memberAccountsSummary,
  (accounts) => {
    if (accounts.length > 0 && !accounts.some(a => a.accountType === selectedAccountType.value)) {
      selectedAccountType.value = accounts[0].accountType
    }
  },
  { immediate: true }
)

const activeAccount = computed(() => {
  return (
    props.store.memberAccountsSummary.find(a => a.accountType === selectedAccountType.value) ||
    props.store.memberAccountsSummary[0] ||
    null
  )
})

function getEntryDisplayAmount(accountType: string, rawAmount: number): number {
  return isCreditNormalAccount(accountType) ? -rawAmount : rawAmount
}
</script>
