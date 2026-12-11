<!-- Copyright 2026 Collaborative Saving Project. All rights reserved. -->
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import {
  Coins,
  CreditCard,
  ShieldCheck,
  RefreshDouble,
  WarningCircle,
} from 'iconoir-vue/regular';
import SummaryCard from '@/shared/components/ui/SummaryCard.vue';
import AmountDisplay from '@/shared/components/ui/AmountDisplay.vue';
import Badge from '@/shared/components/ui/Badge.vue';
import BottomSheet from '@/shared/components/overlays/BottomSheet.vue';
import { usePrivacyMode } from '@/shared/composables/usePrivacyMode';
import { formatCurrency } from '@/shared/utils/currency';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useFundStore } from '../stores/fundStore';

const authStore = useAuthStore();
const fundStore = useFundStore();
const { isHidden } = usePrivacyMode();

const isOwnersSheetOpen = ref(false);
const isDebtorsSheetOpen = ref(false);

const summary = computed(() => fundStore.fundSummary);
const currentMemberId = computed(() => authStore.memberProfile?.id || null);

const solvencyPercentage = computed(
  () => summary.value?.solvency_percentage ?? 100
);

const solvencyBadgeVariant = computed<'success' | 'warning' | 'danger'>(() => {
  if (summary.value?.is_solvent ?? solvencyPercentage.value >= 90) {
    return 'success';
  }
  if (solvencyPercentage.value >= 75) {
    return 'warning';
  }
  return 'danger';
});

const solvencyDotClass = computed(() => {
  if (solvencyBadgeVariant.value === 'success') return 'bg-emerald-500';
  if (solvencyBadgeVariant.value === 'warning') return 'bg-amber-500';
  return 'bg-rose-500';
});

const solvencyLabel = computed(() => {
  const pct = solvencyPercentage.value;
  const formatted = Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  return `${formatted} Solvente`;
});

const sharesBadgeText = computed(() => {
  const count = summary.value?.total_shares_count ?? 0;
  return `${count} ${count === 1 ? 'acción' : 'acciones'}`;
});

const loansBadgeText = computed(() => {
  const count = summary.value?.active_loans_count ?? 0;
  return `${count} ${count === 1 ? 'préstamo' : 'préstamos'}`;
});

function formatRate(rate: number): string {
  const numRate = Number(rate) || 0;
  const pct = numRate <= 1 ? numRate * 100 : numRate;
  return `${pct.toFixed(1)}% mensual`;
}

function formatNominalValue(value: number): string {
  if (isHidden.value) return '••••••';
  return formatCurrency(value);
}

async function loadData(force = false) {
  try {
    await fundStore.fetchFundSummary(force);
  } catch {
    // Error is stored in fundStore.errorFund and rendered in the UI
  }
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="space-y-4">
    <!-- Quick Refresh Toolbar -->
    <div class="flex items-center justify-between px-1">
      <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">
        Transparencia del Fondo
      </span>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer py-1 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
        :disabled="fundStore.loadingFund"
        @click="loadData(true)"
      >
        <RefreshDouble
          class="w-3.5 h-3.5"
          :class="{ 'animate-spin': fundStore.loadingFund }"
        />
        <span>Actualizar</span>
      </button>
    </div>

    <!-- Error Banner with Retry -->
    <div
      v-if="fundStore.errorFund && !summary"
      class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-3"
    >
      <WarningCircle class="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
      <div class="min-w-0 flex-1">
        <h4 class="text-xs font-bold text-rose-800 dark:text-rose-200">
          No pudimos cargar las métricas del fondo
        </h4>
        <p class="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
          {{ fundStore.errorFund }}
        </p>
        <button
          type="button"
          class="mt-2 text-xs font-bold text-rose-700 dark:text-rose-300 underline cursor-pointer"
          @click="loadData(true)"
        >
          Reintentar ahora
        </button>
      </div>
    </div>

    <!-- Skeleton Loading State -->
    <template v-else-if="fundStore.loadingFund && !summary">
      <div class="space-y-4 animate-pulse">
        <div class="p-6 rounded-3xl bg-slate-200/80 dark:bg-slate-800/80 h-32" />
        <div class="p-5 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 h-44" />
        <div class="p-5 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 h-44" />
        <div class="p-5 rounded-2xl bg-slate-200/70 dark:bg-slate-800/60 h-32" />
      </div>
    </template>

    <!-- Connected Collective Fund Content -->
    <template v-else-if="summary">
      <!-- Header Summary of the Fund -->
      <div class="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-100 to-white dark:from-[#0e1838] dark:to-[#080e22] border border-slate-200 dark:border-[#1a2750] shadow-sm dark:shadow-md dark:shadow-[#05091a]/60 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="solvencyDotClass" />
            <span class="text-xs uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider truncate">
              Estado Global del Fondo
            </span>
          </div>
          <Badge :variant="solvencyBadgeVariant">{{ solvencyLabel }}</Badge>
        </div>
        <div>
          <span class="text-xs text-slate-500 dark:text-slate-400 block mb-0.5 font-medium">
            Patrimonio Total en Circulación
          </span>
          <AmountDisplay :amount="summary.total_patrimony" size="hero" variant="default" />
        </div>
      </div>

      <!-- 2.1 Capital Global del Fondo -->
      <SummaryCard
        :icon="Coins"
        icon-color="emerald"
        title="Capital Social"
        subtitle="Total acciones suscritas"
        :badge-text="sharesBadgeText"
        badge-variant="success"
        :amount="summary.total_social_capital"
        amount-label="Total ahorrado en el fondo"
      >
        <div
          v-if="summary.shares_by_type.length === 0"
          class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] text-center text-xs text-slate-500 dark:text-slate-400"
        >
          Aún no hay acciones suscritas en el fondo.
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="share in summary.shares_by_type"
            :key="share.type"
            class="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] space-y-1.5"
          >
            <div class="flex justify-between items-center gap-2">
              <span class="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {{ share.type }}
              </span>
              <AmountDisplay :amount="share.total_amount" size="sm" variant="default" />
            </div>
            <div class="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/50 dark:border-[#152042] gap-2">
              <span class="truncate">
                {{ share.total_shares }} emitidas ({{ formatNominalValue(share.nominal_value) }} c/u)
              </span>
              <button
                type="button"
                class="text-emerald-600 dark:text-emerald-400 font-semibold active:scale-95 shrink-0 cursor-pointer"
                @click="isOwnersSheetOpen = true"
              >
                Ver aportantes →
              </button>
            </div>
          </div>
        </div>
      </SummaryCard>

      <!-- 2.2 Deuda y Cartera Global -->
      <SummaryCard
        :icon="CreditCard"
        icon-color="rose"
        title="Cartera de Préstamos"
        subtitle="Total colocado entre los socios"
        :badge-text="loansBadgeText"
        badge-variant="warning"
        :amount="summary.total_loans_balance"
        amount-label="Saldo total colocado"
      >
        <div
          v-if="summary.loans_by_type.length === 0"
          class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] text-center text-xs text-slate-500 dark:text-slate-400"
        >
          No hay préstamos activos colocados actualmente.
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="loanGroup in summary.loans_by_type"
            :key="loanGroup.loan_type"
            class="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] space-y-1.5"
          >
            <div class="flex justify-between items-center gap-2">
              <span class="text-xs font-semibold text-slate-900 dark:text-white truncate">
                Préstamos {{ loanGroup.loan_type }}
              </span>
              <AmountDisplay :amount="loanGroup.total_amount" size="sm" variant="default" />
            </div>
            <div class="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/50 dark:border-[#152042] gap-2">
              <span class="truncate">
                {{ formatRate(loanGroup.monthly_interest_rate) }}
                ({{ loanGroup.active_loans_count }} {{ loanGroup.active_loans_count === 1 ? 'activo' : 'activos' }})
              </span>
              <button
                type="button"
                class="text-rose-600 dark:text-rose-400 font-semibold active:scale-95 shrink-0 cursor-pointer"
                @click="isDebtorsSheetOpen = true"
              >
                Ver deudores →
              </button>
            </div>
          </div>
        </div>
      </SummaryCard>

      <!-- 2.3 Fondos & Actividades Globales -->
      <SummaryCard
        :icon="ShieldCheck"
        icon-color="indigo"
        title="Fondos de Reserva"
        subtitle="Solidaridad y eventos comunitarios"
        :amount="summary.total_reserve_funds"
        amount-label="Total fondos comunitarios"
      >
        <div
          v-if="summary.reserve_funds.length === 0"
          class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] text-center text-xs text-slate-500 dark:text-slate-400"
        >
          No hay saldos registrados en fondos de reserva.
        </div>

        <div v-else class="grid grid-cols-2 gap-2.5 text-xs">
          <div
            v-for="reserve in summary.reserve_funds"
            :key="reserve.name"
            class="p-3.5 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e]"
          >
            <span class="text-[11px] text-slate-500 dark:text-slate-400 block mb-1 truncate">
              {{ reserve.name }}
            </span>
            <AmountDisplay :amount="reserve.amount" size="sm" variant="default" />
          </div>
        </div>
      </SummaryCard>

      <!-- BottomSheet: Distribución de Socios Propietarios -->
      <BottomSheet
        v-model="isOwnersSheetOpen"
        title="Distribución de Socios Propietarios"
      >
        <div
          v-if="summary.shareholders.length === 0"
          class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] text-center text-xs text-slate-500 dark:text-slate-400"
        >
          Aún no hay socios propietarios registrados.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="owner in summary.shareholders"
            :key="owner.member_id"
            class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] text-xs gap-2"
          >
            <div class="min-w-0">
              <span class="font-semibold text-slate-900 dark:text-white block truncate">
                {{ owner.name }}
                <span
                  v-if="owner.member_id === currentMemberId"
                  class="text-emerald-600 dark:text-emerald-400 font-bold"
                >
                  (Tú)
                </span>
              </span>
              <span class="text-slate-500 dark:text-slate-400">
                {{ owner.shares_count }} {{ owner.shares_count === 1 ? 'acción' : 'acciones' }}
              </span>
            </div>
            <AmountDisplay :amount="owner.total_amount" size="sm" variant="default" />
          </div>
        </div>
      </BottomSheet>

      <!-- BottomSheet: Cartera Prestada -->
      <BottomSheet v-model="isDebtorsSheetOpen" title="Cartera Prestada">
        <div
          v-if="summary.debtors.length === 0"
          class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] text-center text-xs text-slate-500 dark:text-slate-400"
        >
          No hay préstamos vigentes en cartera.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="debtor in summary.debtors"
            :key="debtor.member_id"
            class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] text-xs gap-2"
          >
            <div class="min-w-0">
              <span class="font-semibold text-slate-900 dark:text-white block truncate">
                {{ debtor.name }}
                <span
                  v-if="debtor.member_id === currentMemberId"
                  class="text-emerald-600 dark:text-emerald-400 font-bold"
                >
                  (Tú)
                </span>
              </span>
              <span class="text-slate-500 dark:text-slate-400 block truncate">
                {{ debtor.loan_type }}
              </span>
            </div>
            <div class="flex flex-col items-end shrink-0 gap-1">
              <AmountDisplay :amount="debtor.total_debt" size="sm" variant="default" />
              <Badge
                :variant="debtor.status === 'En mora' ? 'danger' : 'success'"
                class="!text-[10px] !py-0.5 !px-2"
              >
                {{ debtor.status }}
              </Badge>
            </div>
          </div>
        </div>
      </BottomSheet>
    </template>
  </div>
</template>
