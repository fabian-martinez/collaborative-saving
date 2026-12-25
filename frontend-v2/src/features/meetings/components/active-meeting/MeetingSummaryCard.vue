<template>
  <div class="card bg-base-100 border border-outline-variant/50 shadow-xs rounded-xl min-w-0">
    <div class="card-body py-2 px-3 md:px-4 min-w-0">
      <!-- Compact collapsible bar on Mobile/iPad (<lg) -->
      <div class="flex lg:hidden items-center justify-between gap-2 min-w-0">
        <div class="flex items-center gap-3 min-w-0 overflow-hidden">
          <div class="min-w-0">
            <span class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">
              Recaudado
            </span>
            <span class="text-sm sm:text-base font-bold text-on-surface tabular-nums truncate block">
              {{ formatCurrency(summary?.total_collected || 0) }}
            </span>
          </div>
          <div class="h-6 w-px bg-outline-variant/50 shrink-0" aria-hidden="true"></div>
          <div class="min-w-0">
            <span class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block">
              Asistencia
            </span>
            <span class="text-sm sm:text-base font-bold text-on-surface tabular-nums block">
              {{ summary?.participants_count || 0 }}
            </span>
          </div>
        </div>

        <button
          type="button"
          class="btn btn-ghost btn-sm min-h-11 gap-1.5 shrink-0 text-xs font-semibold"
          :aria-expanded="isExpanded"
          data-test="summary-toggle-btn"
          @click="isExpanded = !isExpanded"
        >
          <span>{{ isExpanded ? 'Ocultar' : 'Resumen' }}</span>
          <NavArrowDown
            class="w-4 h-4 transition-transform"
            :class="{ 'rotate-180': isExpanded }"
            aria-hidden="true"
          />
        </button>
      </div>

      <!-- Full 4-metric KPI strip (always visible on lg+, toggled on <lg) -->
      <div
        class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 lg:divide-x divide-base-200 min-w-0"
        :class="isExpanded ? 'mt-2 pt-2 border-t border-base-200 lg:mt-0 lg:pt-0 lg:border-t-0' : 'hidden lg:grid'"
        data-test="summary-kpi-grid"
      >
        <!-- Total Recaudado -->
        <div class="flex items-center gap-3 p-1 min-w-0">
          <div class="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
            <Wallet class="w-4 h-4 text-teal-700" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <div class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Total Recaudado
            </div>
            <div class="text-base font-bold text-on-surface mt-0.5 tabular-nums truncate" data-test="kpi-collected">
              {{ formatCurrency(summary?.total_collected || 0) }}
            </div>
          </div>
        </div>

        <!-- Intereses Cobrados -->
        <div class="flex items-center gap-3 p-1 lg:pl-4 min-w-0">
          <div class="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
            <ArrowUpRight class="w-4 h-4 text-teal-700" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <div class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Intereses Cobrados
            </div>
            <div class="text-base font-bold text-on-surface mt-0.5 tabular-nums truncate" data-test="kpi-interest">
              {{ formatCurrency(summary?.total_interest || 0) }}
            </div>
          </div>
        </div>

        <!-- Total Desembolsado (replaces duplicated total_collected) -->
        <div class="flex items-center gap-3 p-1 lg:pl-4 min-w-0">
          <div class="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
            <Coins class="w-4 h-4 text-teal-700" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <div class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Total Desembolsado
            </div>
            <div class="text-base font-bold text-on-surface mt-0.5 tabular-nums truncate" data-test="kpi-disbursed">
              {{ formatCurrency(summary?.total_disbursed || 0) }}
            </div>
          </div>
        </div>

        <!-- Asistencia de Socios -->
        <div class="flex items-center gap-3 p-1 lg:pl-4 min-w-0">
          <div class="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
            <Group class="w-4 h-4 text-teal-700" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <div class="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
              Asistencia de Socios
            </div>
            <div class="text-base font-bold text-on-surface mt-0.5 tabular-nums" data-test="kpi-participants">
              {{ summary?.participants_count || 0 }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { MeetingSummary } from '@/api/meetings.api'
import { formatCurrency } from '@/shared/utils/formatters'
import { Wallet, ArrowUpRight, Coins, Group, NavArrowDown } from 'iconoir-vue/regular'

defineProps<{
  summary: MeetingSummary | null
}>()

const isExpanded = ref(false)
</script>
