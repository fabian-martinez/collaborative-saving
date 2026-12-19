<!-- Copyright 2026 Collaborative Saving Project. All rights reserved. -->
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  NavArrowLeft,
  RefreshDouble,
  WarningCircle,
  Check,
} from 'iconoir-vue/regular';
import Card from '@/shared/components/ui/Card.vue';
import AmountDisplay from '@/shared/components/ui/AmountDisplay.vue';
import Badge from '@/shared/components/ui/Badge.vue';
import DigitalReceiptSheet from '../components/DigitalReceiptSheet.vue';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useMemberPortalStore } from '@/features/home/stores/memberPortalStore';
import { usePrivacyMode } from '@/shared/composables/usePrivacyMode';
import type { MemberPayment } from '@/api';
import {
  formatReceiptDate,
  formatReceiptAriaLabel,
} from '../utils/receiptFormatters';

const router = useRouter();
const authStore = useAuthStore();
const portalStore = useMemberPortalStore();
const { isHidden } = usePrivacyMode();

const isReceiptOpen = ref(false);
const selectedReceipt = ref<MemberPayment | null>(null);

function openReceipt(receipt: MemberPayment) {
  selectedReceipt.value = receipt;
  isReceiptOpen.value = true;
}

function goBack() {
  if (typeof window !== 'undefined' && window.history.state?.back) {
    router.back();
    return;
  }
  router.push('/home');
}

function getReceiptAriaLabel(receipt: MemberPayment): string {
  return formatReceiptAriaLabel(receipt, isHidden.value);
}

const badgeSummaryText = computed(() => {
  const count = portalStore.payments.length;
  return `${count} ${count === 1 ? 'recibo registrado' : 'recibos registrados'}`;
});

async function loadHistory(force = false) {
  const memberId = authStore.memberProfile?.id;
  if (!memberId) return;
  try {
    await portalStore.fetchMemberFinancialData(memberId, force);
  } catch {
    // Error state is stored in portalStore.error and rendered in the UI
  }
}

onMounted(() => {
  if (authStore.memberProfile?.id && portalStore.payments.length === 0) {
    loadHistory();
  }
});

watch(
  () => authStore.memberProfile?.id,
  (newId) => {
    if (newId && portalStore.payments.length === 0) {
      loadHistory();
    }
  }
);
</script>

<template>
  <div class="space-y-4">
    <!-- Header with Back Button and Refresh Action -->
    <div class="flex items-center justify-between gap-3 pt-1">
      <div class="flex items-center gap-3 min-w-0">
        <button
          type="button"
          class="min-h-11 min-w-11 flex items-center justify-center rounded-xl bg-white dark:bg-[#0e1838] border border-slate-200 dark:border-[#1a2750] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-[#22356a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-95 transition-all cursor-pointer shrink-0"
          aria-label="Volver al resumen"
          @click="goBack"
        >
          <NavArrowLeft class="w-5 h-5" aria-hidden="true" />
        </button>
        <div class="min-w-0">
          <h1 class="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
            Historial de Transacciones
          </h1>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Recibos de pagos entregados en efectivo
          </p>
        </div>
      </div>

      <button
        type="button"
        class="min-h-11 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer px-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="portalStore.loading"
        aria-label="Actualizar historial de pagos"
        @click="loadHistory(true)"
      >
        <RefreshDouble
          class="w-3.5 h-3.5 motion-reduce:animate-none"
          :class="{ 'animate-spin': portalStore.loading }"
          aria-hidden="true"
        />
        <span>Actualizar</span>
      </button>
    </div>

    <!-- Summary Box -->
    <div class="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-100 to-white dark:from-[#0e1838] dark:to-[#080e22] border border-slate-200 dark:border-[#1a2750] shadow-sm dark:shadow-md dark:shadow-[#05091a]/60 space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-xs uppercase font-bold text-slate-600 dark:text-slate-400 tracking-wider">
          Total aportado este ciclo
        </span>
        <Badge variant="success">{{ badgeSummaryText }}</Badge>
      </div>
      <div>
        <AmountDisplay :amount="portalStore.totalHistoricalPaid" size="hero" variant="default" />
      </div>
    </div>

    <!-- Error Banner with Retry -->
    <div
      v-if="portalStore.error && portalStore.payments.length === 0"
      role="alert"
      class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-start gap-3"
    >
      <WarningCircle class="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h2 class="text-xs font-bold text-rose-800 dark:text-rose-200">
          No pudimos cargar tu historial de pagos
        </h2>
        <p class="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
          {{ portalStore.error }}
        </p>
        <button
          type="button"
          class="mt-2 min-h-11 inline-flex items-center px-3 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-xs font-bold text-rose-800 dark:text-rose-200 hover:bg-rose-200 dark:hover:bg-rose-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer transition-colors"
          @click="loadHistory(true)"
        >
          Reintentar ahora
        </button>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div
      v-else-if="portalStore.loading && portalStore.payments.length === 0"
      role="status"
      aria-label="Cargando historial de transacciones"
      class="space-y-3 animate-pulse motion-reduce:animate-none"
    >
      <span class="sr-only">Cargando historial de transacciones...</span>
      <div class="p-4 rounded-xl bg-slate-200 dark:bg-slate-800 h-20" />
      <div class="p-4 rounded-xl bg-slate-200 dark:bg-slate-800 h-20" />
      <div class="p-4 rounded-xl bg-slate-200 dark:bg-slate-800 h-20" />
    </div>

    <!-- Empty State -->
    <Card
      v-else-if="portalStore.payments.length === 0"
      class="p-6 sm:p-8 text-center space-y-3"
    >
      <div class="space-y-1">
        <p class="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Aún no tienes recibos registrados
        </p>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          Tus comprobantes aparecerán aquí cuando tesorería registre tu primer pago en asamblea.
        </p>
      </div>
      <button
        type="button"
        class="min-h-11 inline-flex items-center justify-center px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-95 transition-all cursor-pointer"
        @click="router.push('/home')"
      >
        Ir al resumen
      </button>
    </Card>

    <!-- Receipts List -->
    <Card v-else class="space-y-2.5">
      <button
        v-for="(receipt, index) in portalStore.payments"
        :key="receipt.operation_id || index"
        type="button"
        :aria-label="getReceiptAriaLabel(receipt)"
        class="w-full text-left flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/70 dark:border-[#17254e] hover:border-slate-300 dark:hover:border-[#22356a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:scale-[0.99] transition-all cursor-pointer gap-3"
        @click="openReceipt(receipt)"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            class="w-9 h-9 rounded-xl bg-slate-200 dark:bg-[#15234c] border border-slate-300 dark:border-[#22356a] flex items-center justify-center font-mono font-bold text-xs text-slate-700 dark:text-slate-200 shrink-0"
          >
            #{{ index + 1 }}
          </div>
          <div class="min-w-0">
            <span class="text-xs font-semibold text-slate-900 dark:text-white block truncate">
              {{ receipt.description || 'Abono Asamblea' }}
            </span>
            <span v-if="formatReceiptDate(receipt.date)" class="text-[11px] text-slate-600 dark:text-slate-400 block">
              {{ formatReceiptDate(receipt.date) }}
            </span>
          </div>
        </div>

        <div class="flex flex-col items-end shrink-0 gap-1">
          <AmountDisplay :amount="receipt.total_amount" size="sm" variant="default" />
          <Badge variant="success" class="!text-[10px] !py-0.5 !px-2">
            <Check class="w-3 h-3" aria-hidden="true" />
            <span>Pagado</span>
          </Badge>
        </div>
      </button>
    </Card>

    <DigitalReceiptSheet v-model="isReceiptOpen" :receipt="selectedReceipt" />
  </div>
</template>
