<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  }>(),
  {
    variant: 'neutral'
  }
);
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
    :class="{
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 dark:border-emerald-500/20': variant === 'success',
      'bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/25 dark:border-amber-500/20': variant === 'warning',
      'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25 dark:border-rose-500/20': variant === 'danger',
      'bg-cyan-500/10 text-cyan-800 dark:text-cyan-400 border border-cyan-500/25 dark:border-cyan-500/20': variant === 'info',
      'bg-slate-200/80 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700': variant === 'neutral'
    }"
  >
    <slot />
  </span>
</template>
