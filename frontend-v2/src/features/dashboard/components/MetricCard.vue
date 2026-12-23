<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'

const props = defineProps<{
  title: string
  value: string | number
  subtitle?: string
  changePercent?: number
  icon?: Component
  bgColor?: 'default' | 'primary' | 'warning'
}>()

const cardClasses = computed(() => {
  const base = 'card shadow-lg h-full min-w-0'
  switch (props.bgColor) {
    case 'primary':
      return `${base} bg-primary text-primary-content`
    case 'warning':
      return `${base} bg-warning text-warning-content`
    default:
      return `${base} bg-base-100`
  }
})

const changeColor = computed(() => {
  if (!props.changePercent) return ''
  return props.changePercent >= 0 ? 'text-success' : 'text-error'
})

const changeIcon = computed(() => {
  if (!props.changePercent) return ''
  return props.changePercent >= 0 ? '↑' : '↓'
})
</script>

<template>
  <div :class="cardClasses">
    <div class="card-body p-4 sm:p-5 min-w-0">
      <div class="flex items-start justify-between gap-3 min-w-0">
        <div class="flex-1 min-w-0">
          <h3 class="text-sm font-medium opacity-70 break-words">{{ title }}</h3>
          <p class="text-xl sm:text-2xl xl:text-3xl font-bold mt-2 tabular-nums leading-tight break-words">
            {{ value }}
          </p>
          <div v-if="subtitle" class="text-xs sm:text-sm opacity-70 mt-1 tabular-nums break-words">
            {{ subtitle }}
          </div>
          <div v-if="changePercent !== undefined" :class="['text-sm mt-1 tabular-nums', changeColor]">
            {{ changeIcon }}{{ Math.abs(changePercent) }}%
          </div>
        </div>
        <div v-if="icon" class="shrink-0 mt-0.5">
          <component :is="icon" class="w-7 h-7 sm:w-8 sm:h-8 opacity-70" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>

