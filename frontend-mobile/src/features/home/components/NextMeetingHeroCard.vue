<!-- Copyright 2026 Collaborative Saving Project. All rights reserved. -->
<script setup lang="ts">
import { computed } from 'vue';
import { ArrowRight, ClockRotateRight } from 'iconoir-vue/regular';
import SummaryCard from '@/shared/components/ui/SummaryCard.vue';
import Badge from '@/shared/components/ui/Badge.vue';

const props = withDefaults(
  defineProps<{
    meetingDate?: string | null;
    totalDue?: number;
    hasActiveMeeting?: boolean;
    hasPaidInActiveMeeting?: boolean;
    isEstimate?: boolean;
  }>(),
  {
    meetingDate: null,
    totalDue: 0,
    hasActiveMeeting: true,
    hasPaidInActiveMeeting: false,
    isEstimate: false,
  }
);

const emit = defineEmits<{
  (e: 'open-breakdown'): void;
  (e: 'view-history'): void;
}>();

const isPendingActiveMeeting = computed(
  () => props.hasActiveMeeting && !props.hasPaidInActiveMeeting && !props.isEstimate
);

const displayTitle = computed(() => {
  if (isPendingActiveMeeting.value) {
    return 'Reunión Activa';
  }
  return 'Próxima Reunión (Estimado)';
});

const displayDate = computed(() => {
  if (props.hasActiveMeeting && props.hasPaidInActiveMeeting) {
    return 'Estimación próxima asamblea · Fecha por definir';
  }
  if (isPendingActiveMeeting.value) {
    return props.meetingDate || 'Fecha por definir';
  }
  return 'No hay asamblea activa programada';
});

const amountLabel = computed(() => {
  if (props.hasActiveMeeting && props.hasPaidInActiveMeeting) {
    return props.totalDue > 0
      ? 'Estimado a pagar próxima reunión'
      : 'Estás al día con el fondo';
  }
  if (!isPendingActiveMeeting.value) {
    return props.totalDue > 0
      ? 'Estimado próxima liquidación'
      : 'Estás al día con el fondo';
  }
  return 'Total a pagar en esta reunión';
});

const breakdownButtonLabel = computed(() => {
  return isPendingActiveMeeting.value
    ? 'Ver desglose liquidación'
    : 'Ver desglose estimado';
});
</script>

<template>
  <SummaryCard
    highlighted
    :title="displayTitle"
    :amount="totalDue"
    :amount-label="amountLabel"
  >
    <template #header-icon>
      <div class="flex items-center gap-2">
        <span
          class="w-2.5 h-2.5 rounded-full"
          :class="
            isPendingActiveMeeting
              ? 'bg-emerald-500 animate-pulse'
              : hasPaidInActiveMeeting
                ? 'bg-emerald-500'
                : 'bg-slate-400 dark:bg-slate-500'
          "
        />
      </div>
    </template>

    <template v-if="hasActiveMeeting && hasPaidInActiveMeeting" #header-action>
      <Badge variant="success">Asamblea actual pagada</Badge>
    </template>

    <template #amount-before>
      <div class="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
        {{ displayDate }}
      </div>
    </template>

    <template #actions>
      <button
        type="button"
        class="flex-1 py-3 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-900/20 cursor-pointer"
        @click="emit('open-breakdown')"
      >
        <span>{{ breakdownButtonLabel }}</span>
        <ArrowRight class="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        class="py-3 px-3.5 rounded-xl bg-slate-100 dark:bg-[#132044] hover:bg-slate-200 dark:hover:bg-[#1a2d5f] border border-slate-200 dark:border-[#22356d] active:scale-95 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
        title="Ver pagos anteriores"
        @click="emit('view-history')"
      >
        <ClockRotateRight class="w-4 h-4" />
        <span class="text-xs">Recibos</span>
      </button>
    </template>
  </SummaryCard>
</template>
