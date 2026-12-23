<template>
  <div class="tabs-container w-full max-w-full min-w-0">
    <div
      ref="tablistRef"
      role="tablist"
      :aria-label="ariaLabel"
      class="tabs-scroller flex flex-nowrap items-center gap-1 w-full max-w-full min-w-0 mb-4 overflow-x-auto bg-surface-container-low p-1 rounded-box border border-outline-variant/50"
      :class="{
        'has-fade-start': canScrollStart,
        'has-fade-end': canScrollEnd,
      }"
      @scroll="updateScrollHints"
    >
      <button
        v-for="(tab, index) in tabs"
        :key="tab.id"
        :ref="(el) => setTabButtonRef(tab.id, el as HTMLButtonElement | null)"
        type="button"
        role="tab"
        :id="getTabId(tab.id)"
        :aria-selected="activeTab === tab.id"
        :tabindex="activeTab === tab.id ? 0 : -1"
        :disabled="tab.disabled"
        class="tab-item relative inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 px-3 sm:px-4 py-2 min-h-11 rounded-lg text-sm font-medium transition-colors"
        :class="[
          activeTab === tab.id
            ? 'tab-active bg-base-100 text-primary shadow-xs'
            : 'text-on-surface-variant hover:text-on-surface hover:bg-base-100/60',
          tab.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        ]"
        @click="!tab.disabled && selectTab(tab.id)"
        @keydown="handleTabKeydown($event, index)"
      >
        <slot :name="`tab-${tab.id}`" :tab="tab">
          {{ tab.label }}
        </slot>
        <span v-if="tab.badge !== undefined && tab.badge !== null && tab.badge !== ''" class="badge badge-sm badge-primary">
          {{ tab.badge }}
        </span>
      </button>
    </div>

    <div
      role="tabpanel"
      :aria-labelledby="activeTab ? getTabId(activeTab) : undefined"
      class="tab-content-wrapper w-full max-w-full min-w-0 overflow-x-hidden"
    >
      <div class="tabs-component-content w-full max-w-full min-w-0">
        <slot :name="`content-${activeTab}`"></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick, useId } from 'vue'

export interface Tab {
  id: string
  label: string
  badge?: string | number
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    tabs: Tab[]
    modelValue?: string
    scrollable?: boolean
    lazy?: boolean
    ariaLabel?: string
  }>(),
  {
    scrollable: true,
    lazy: false,
    ariaLabel: 'Pestañas de navegación',
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const instanceId = useId()
const tablistRef = ref<HTMLElement | null>(null)
const tabButtonRefs = new Map<string, HTMLButtonElement>()
const canScrollStart = ref(false)
const canScrollEnd = ref(false)
let resizeObserver: ResizeObserver | null = null

const activeTab = ref<string>(props.modelValue || props.tabs[0]?.id || '')

function getTabId(tabId: string): string {
  return `${instanceId}-tab-${tabId}`
}

function setTabButtonRef(tabId: string, el: HTMLButtonElement | null) {
  if (el) {
    tabButtonRefs.set(tabId, el)
  } else {
    tabButtonRefs.delete(tabId)
  }
}

function updateScrollHints() {
  const el = tablistRef.value
  if (!el) return
  const maxScroll = el.scrollWidth - el.clientWidth
  canScrollStart.value = el.scrollLeft > 2
  canScrollEnd.value = maxScroll > 2 && el.scrollLeft < maxScroll - 2
}

function scrollTabIntoView(tabId: string) {
  const btn = tabButtonRefs.get(tabId)
  if (btn && typeof btn.scrollIntoView === 'function') {
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

function selectTab(tabId: string, shouldFocus = false) {
  const target = props.tabs.find((t) => t.id === tabId && !t.disabled)
  if (!target) return

  activeTab.value = tabId
  emit('update:modelValue', tabId)

  nextTick(() => {
    scrollTabIntoView(tabId)
    if (shouldFocus) {
      tabButtonRefs.get(tabId)?.focus()
    }
    updateScrollHints()
  })
}

function handleTabKeydown(event: KeyboardEvent, currentIndex: number) {
  const enabledTabs = props.tabs
    .map((tab, idx) => ({ tab, idx }))
    .filter(({ tab }) => !tab.disabled)

  if (enabledTabs.length === 0) return

  const enabledPos = enabledTabs.findIndex(({ idx }) => idx === currentIndex)
  let nextPos = enabledPos

  switch (event.key) {
    case 'ArrowRight':
      nextPos = (enabledPos + 1) % enabledTabs.length
      break
    case 'ArrowLeft':
      nextPos = (enabledPos - 1 + enabledTabs.length) % enabledTabs.length
      break
    case 'Home':
      nextPos = 0
      break
    case 'End':
      nextPos = enabledTabs.length - 1
      break
    default:
      return
  }

  event.preventDefault()
  const nextTab = enabledTabs[nextPos]?.tab
  if (nextTab) {
    selectTab(nextTab.id, true)
  }
}

onMounted(() => {
  if (props.modelValue) {
    activeTab.value = props.modelValue
  } else if (props.tabs.length > 0 && !activeTab.value) {
    activeTab.value = props.tabs[0].id
    emit('update:modelValue', props.tabs[0].id)
  }

  updateScrollHints()
  if (typeof ResizeObserver !== 'undefined' && tablistRef.value) {
    resizeObserver = new ResizeObserver(() => updateScrollHints())
    resizeObserver.observe(tablistRef.value)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue && newValue !== activeTab.value) {
      activeTab.value = newValue
      nextTick(() => scrollTabIntoView(newValue))
    }
  },
  { flush: 'sync' }
)

watch(
  () => props.tabs,
  (newTabs) => {
    if (newTabs.length > 0 && (!activeTab.value || !newTabs.find((t) => t.id === activeTab.value))) {
      activeTab.value = newTabs[0].id
      emit('update:modelValue', newTabs[0].id)
    }
    nextTick(() => updateScrollHints())
  },
  { deep: true, flush: 'sync' }
)

defineExpose({
  selectTab,
  activeTab: computed(() => activeTab.value),
})
</script>

<style scoped>
.tabs-container {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.tabs-scroller {
  scrollbar-width: none;
  scroll-snap-type: inline proximity;
  scroll-padding-inline: 2rem;
  -webkit-overflow-scrolling: touch;
  --fade-size: 2rem;
  mask:
    linear-gradient(black, black) no-clip subtract,
    linear-gradient(to right, black, transparent) 0 0 / var(--tab-fade-start) 100% no-repeat no-clip,
    linear-gradient(to right, transparent, black) 100% 0 / var(--tab-fade-end) 100% no-repeat no-clip;
  transition: --tab-fade-start 0.2s, --tab-fade-end 0.2s;
}

.tabs-scroller::-webkit-scrollbar {
  display: none;
}

.tabs-scroller.has-fade-start {
  --tab-fade-start: var(--fade-size);
}

.tabs-scroller.has-fade-end {
  --tab-fade-end: var(--fade-size);
}

@supports (animation-timeline: scroll()) {
  .tabs-scroller {
    transition: none;
    animation: tabs-reveal-fade-start linear both, tabs-hide-fade-end linear both;
    animation-timeline: scroll(self inline);
    animation-range: 0 var(--fade-size), calc(100% - var(--fade-size)) 100%;
  }

  @keyframes tabs-reveal-fade-start {
    to {
      --tab-fade-start: var(--fade-size);
    }
  }

  @keyframes tabs-hide-fade-end {
    from {
      --tab-fade-end: var(--fade-size);
    }
  }
}

.tab-item {
  scroll-snap-align: start;
}

/* Non-color-only active indicator (WCAG 1.4.1 & forced-colors safe) */
.tab-item[aria-selected='true']::after {
  content: '';
  position: absolute;
  inset: auto 0.5rem 0;
  border-block-end: 2px solid var(--color-primary, currentColor);
}

.tab-content-wrapper {
  min-height: 200px;
}

.tabs-component-content {
  width: 100%;
  max-width: 100%;
  min-width: 0;
}
</style>
