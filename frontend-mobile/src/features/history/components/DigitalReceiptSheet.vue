<!-- Copyright 2026 Collaborative Saving Project. All rights reserved. -->
<script setup lang="ts">
import { computed } from 'vue';
import { Check } from 'iconoir-vue/regular';
import BottomSheet from '@/shared/components/overlays/BottomSheet.vue';
import AmountDisplay from '@/shared/components/ui/AmountDisplay.vue';
import Badge from '@/shared/components/ui/Badge.vue';
import type { MemberPayment } from '@/api';
import {
  formatReceiptEntryLabel,
  formatReceiptFullDate,
} from '../utils/receiptFormatters';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    receipt?: MemberPayment | null;
  }>(),
  {
    receipt: null,
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const formattedDate = computed(() => formatReceiptFullDate(props.receipt?.date));
</script>

<template>
  <BottomSheet
    :model-value="modelValue"
    title="Comprobante Digital de Pago"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="receipt" class="space-y-4">
      <!-- Receipt Header Badge -->
      <div class="text-center p-4 rounded-2xl bg-slate-50 dark:bg-[#091129] border border-slate-200 dark:border-[#17254e]">
        <div
          aria-hidden="true"
          class="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center mb-2"
        >
          <Check class="w-6 h-6" />
        </div>
        <Badge variant="success" class="mb-1">Efectivo Recibido y Asentado</Badge>
        <h4 class="text-lg font-bold text-slate-900 dark:text-white capitalize break-words">
          {{ receipt.description || 'Comprobante de Asamblea' }}
        </h4>
        <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
          <span v-if="formattedDate" class="capitalize">{{ formattedDate }} — </span>Asentado en tesorería
        </p>
      </div>

      <!-- Itemized Receipt Details -->
      <div class="p-4 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] space-y-2.5 text-xs">
        <div class="text-[11px] uppercase tracking-wider font-bold text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
          Distribución del efectivo entregado
        </div>

        <template v-if="receipt.entries && receipt.entries.length > 0">
          <div
            v-for="(entry, idx) in receipt.entries"
            :key="entry.id || idx"
            class="flex justify-between items-start text-slate-700 dark:text-slate-300 gap-3"
          >
            <span class="min-w-0 flex-1 break-words">
              {{ formatReceiptEntryLabel(entry) }}
            </span>
            <AmountDisplay :amount="entry.amount" size="sm" variant="default" />
          </div>
        </template>
        <template v-else>
          <div class="flex justify-between items-center text-slate-700 dark:text-slate-300 gap-3">
            <span>Abono registrado</span>
            <AmountDisplay :amount="receipt.total_amount" size="sm" variant="default" />
          </div>
        </template>

        <div class="border-t border-dashed border-slate-300 dark:border-slate-700 pt-2 flex justify-between items-center font-bold text-sm text-slate-900 dark:text-white gap-3">
          <span>TOTAL RECIBIDO</span>
          <AmountDisplay :amount="receipt.total_amount" size="md" variant="default" />
        </div>
      </div>

      <!-- Footer Info -->
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-[#091129] border border-slate-200/80 dark:border-[#17254e] text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>Registro de Tesorería: <strong class="text-slate-800 dark:text-slate-200">Asentado</strong></span>
        <span v-if="receipt.operation_id" class="font-mono text-slate-600 dark:text-slate-400 break-all">
          ID: {{ receipt.operation_id }}
        </span>
      </div>
    </div>
  </BottomSheet>
</template>
