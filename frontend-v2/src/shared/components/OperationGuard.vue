<template>
  <!-- Device allowed: render default slot normally -->
  <template v-if="!isRestricted">
    <slot
      :is-restricted="false"
      :disabled="false"
      :is-mobile="isMobile"
      :is-tablet="isTablet"
      :is-desktop="isDesktop"
      :is-coarse-pointer="isCoarsePointer"
    />
  </template>

  <!-- Restricted: hide mode renders nothing -->
  <template v-else-if="mode === 'hide'" />

  <!-- Restricted: disable mode renders slot with disabled/isRestricted props -->
  <template v-else-if="mode === 'disable'">
    <slot
      :is-restricted="true"
      :disabled="true"
      :is-mobile="isMobile"
      :is-tablet="isTablet"
      :is-desktop="isDesktop"
      :is-coarse-pointer="isCoarsePointer"
    />
  </template>

  <!-- Restricted: banner mode shows notice banner and keeps fallback or default read-only content -->
  <div v-else-if="mode === 'banner'" class="space-y-3 min-w-0">
    <div
      role="status"
      aria-live="polite"
      class="flex items-start gap-3 rounded-box border border-warning/40 bg-warning/10 text-on-surface"
      :class="compact ? 'p-3 text-xs' : 'p-4 text-sm'"
    >
      <ShieldAlert class="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
      <div class="min-w-0 flex-1 space-y-1">
        <p class="font-semibold text-on-surface leading-snug">
          {{ effectiveTitle }}
        </p>
        <p class="text-on-surface-variant leading-relaxed">
          {{ effectiveReason }}
        </p>
      </div>
    </div>

    <slot
      v-if="$slots.fallback"
      name="fallback"
      :is-restricted="true"
      :disabled="true"
      :is-mobile="isMobile"
      :is-tablet="isTablet"
      :is-desktop="isDesktop"
      :is-coarse-pointer="isCoarsePointer"
    />
    <slot
      v-else
      :is-restricted="true"
      :disabled="true"
      :is-mobile="isMobile"
      :is-tablet="isTablet"
      :is-desktop="isDesktop"
      :is-coarse-pointer="isCoarsePointer"
    />
  </div>

  <!-- Restricted: replace mode (default) renders custom fallback or built-in restricted notice -->
  <template v-else>
    <slot
      v-if="$slots.fallback"
      name="fallback"
      :is-restricted="true"
      :disabled="true"
      :is-mobile="isMobile"
      :is-tablet="isTablet"
      :is-desktop="isDesktop"
      :is-coarse-pointer="isCoarsePointer"
    />
    <div
      v-else
      role="status"
      aria-live="polite"
      class="rounded-box border border-outline-variant bg-surface-container-low text-on-surface"
      :class="compact ? 'p-3 flex items-center gap-3' : 'p-5 flex flex-col sm:flex-row items-start gap-4'"
    >
      <div
        class="rounded-lg bg-warning/15 text-warning flex items-center justify-center shrink-0"
        :class="compact ? 'w-9 h-9' : 'w-11 h-11'"
      >
        <Laptop class="w-5 h-5" aria-hidden="true" />
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        <p class="font-semibold text-on-surface" :class="compact ? 'text-xs' : 'text-sm'">
          {{ effectiveTitle }}
        </p>
        <p class="text-on-surface-variant leading-relaxed" :class="compact ? 'text-xs' : 'text-sm'">
          {{ effectiveReason }}
        </p>
      </div>
    </div>
  </template>
</template>

<script setup lang="ts">
/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { computed } from 'vue'
import { Laptop, ShieldAlert } from 'iconoir-vue/regular'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'

export type OperationGuardMode = 'replace' | 'banner' | 'disable' | 'hide'
export type OperationMinDevice = 'tablet' | 'desktop'

const props = withDefaults(
  defineProps<{
    operationName?: string
    minDevice?: OperationMinDevice
    mode?: OperationGuardMode
    reason?: string
    title?: string
    compact?: boolean
  }>(),
  {
    minDevice: 'tablet',
    mode: 'replace',
    compact: false,
  }
)

const { isMobile, isTablet, isDesktop, isCoarsePointer } = useDeviceCapabilities()

const isRestricted = computed<boolean>(() => {
  if (props.minDevice === 'desktop') {
    return !isDesktop.value
  }
  return isMobile.value
})

const requiredDeviceLabel = computed<string>(() =>
  props.minDevice === 'desktop'
    ? 'computador de escritorio'
    : 'iPad/Tablet o computador de escritorio'
)

const effectiveTitle = computed<string>(() => {
  if (props.title) return props.title
  if (props.operationName) {
    return `${props.operationName} no disponible en móvil`
  }
  return 'Operación restringida en dispositivo móvil'
})

const effectiveReason = computed<string>(() => {
  if (props.reason) return props.reason
  const target = props.operationName ? `"${props.operationName}"` : 'esta operación'
  return `Por seguridad contable y ergonomía táctil, ${target} solo está disponible en ${requiredDeviceLabel.value}.`
})
</script>
