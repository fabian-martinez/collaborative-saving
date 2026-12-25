<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
    <!-- Total Recaudado -->
    <div class="card bg-base-100 shadow-lg min-w-0">
      <div class="card-body p-4 sm:p-5 min-w-0">
        <div class="flex items-center justify-between gap-3 min-w-0">
          <div class="flex-1 min-w-0">
            <h3 class="text-sm font-medium text-on-surface-variant">Total Recaudado</h3>
            <p class="text-xl sm:text-2xl font-bold mt-1.5 text-success tabular-nums truncate">
              {{ formatCurrency(summary.totalCollected) }}
            </p>
          </div>
          <ArrowUp class="w-7 h-7 sm:w-8 sm:h-8 text-success opacity-70 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>

    <!-- Total Desembolsado -->
    <div class="card bg-base-100 shadow-lg min-w-0">
      <div class="card-body p-4 sm:p-5 min-w-0">
        <div class="flex items-center justify-between gap-3 min-w-0">
          <div class="flex-1 min-w-0">
            <h3 class="text-sm font-medium text-on-surface-variant">Total Desembolsado</h3>
            <p class="text-xl sm:text-2xl font-bold mt-1.5 text-warning tabular-nums truncate">
              {{ formatCurrency(summary.totalDisbursed) }}
            </p>
          </div>
          <ArrowUpRight class="w-7 h-7 sm:w-8 sm:h-8 text-warning opacity-70 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>

    <!-- Valor Acción -->
    <div class="card bg-base-100 shadow-lg min-w-0">
      <div class="card-body p-4 sm:p-5 min-w-0">
        <div class="flex items-center justify-between gap-3 min-w-0">
          <div class="flex-1 min-w-0">
            <h3 class="text-sm font-medium text-on-surface-variant">Valor Acción</h3>
            <p class="text-xl sm:text-2xl font-bold mt-1.5 tabular-nums truncate">
              {{ formatCurrency(summary.shareValue) }}
            </p>
          </div>
          <Clock class="w-7 h-7 sm:w-8 sm:h-8 text-on-surface-variant opacity-70 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>

    <!-- Participantes -->
    <div class="card bg-base-100 shadow-lg min-w-0">
      <div class="card-body p-4 sm:p-5 min-w-0">
        <div class="flex items-center justify-between gap-3 min-w-0">
          <div class="flex-1 min-w-0">
            <h3 class="text-sm font-medium text-on-surface-variant">Participantes</h3>
            <p class="text-xl sm:text-2xl font-bold mt-1.5 tabular-nums">
              {{ summary.participants }}
            </p>
          </div>
          <Group class="w-7 h-7 sm:w-8 sm:h-8 text-on-surface-variant opacity-70 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowUp, ArrowUpRight, Clock, Group } from 'iconoir-vue/regular'
import { formatCurrency } from '@/shared/utils/formatters'
import type { MeetingSummaryData } from '../../composables/useMeetingSummary'

defineProps<{
  summary: MeetingSummaryData
}>()
</script>

