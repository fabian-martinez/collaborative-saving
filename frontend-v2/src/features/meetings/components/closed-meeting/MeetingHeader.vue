<template>
  <div class="meeting-header space-y-3 min-w-0">
    <div class="min-w-0">
      <h1 class="text-2xl sm:text-3xl font-bold text-on-surface m-0">
        Reunión #{{ meetingNumber }}
      </h1>
      <p class="text-sm sm:text-base text-on-surface-variant mt-1 break-words">
        {{ formatDateFullSpanish(meeting.date) }}
      </p>
    </div>

    <!-- Banner de Estado Cerrado -->
    <div
      v-if="meeting.status === 'closed'"
      role="status"
      class="alert bg-base-200 border border-outline-variant/60 text-sm py-3"
    >
      <InfoCircle class="w-5 h-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
      <div class="min-w-0">
        <h2 class="font-semibold text-on-surface">Reunión Cerrada</h2>
        <p class="text-xs sm:text-sm text-on-surface-variant">
          Esta reunión está cerrada. Los datos son de solo lectura.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { InfoCircle } from 'iconoir-vue/regular'
import { formatDateFullSpanish } from '@/shared/utils/formatters'
import type { Meeting } from '@/api/meetings.api'

defineProps<{
  meeting: Meeting
  meetingNumber: number
}>()
</script>
