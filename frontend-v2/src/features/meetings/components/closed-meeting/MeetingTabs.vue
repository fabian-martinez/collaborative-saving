<template>
  <div class="w-full max-w-full min-w-0">
    <div
      ref="tablistRef"
      role="tablist"
      aria-label="Secciones del detalle de reunión"
      class="meeting-tabs-scroller flex flex-nowrap items-center gap-1 w-full max-w-full min-w-0 overflow-x-auto bg-surface-container-low p-1 rounded-box border border-outline-variant/50"
      :class="{
        'has-fade-start': canScrollStart,
        'has-fade-end': canScrollEnd,
      }"
      data-test="meeting-tabs-list"
      @scroll="updateScrollHints"
    >
      <button
        v-for="(tab, index) in tabs"
        :key="tab.id"
        :ref="(el) => setTabButtonRef(tab.id, el as HTMLButtonElement | null)"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        :tabindex="activeTab === tab.id ? 0 : -1"
        class="meeting-tab-item relative inline-flex items-center justify-center whitespace-nowrap shrink-0 px-3 sm:px-4 py-2 min-h-11 rounded-lg text-sm font-medium transition-colors cursor-pointer"
        :class="[
          activeTab === tab.id
            ? 'tab-active bg-base-100 text-primary shadow-xs'
            : 'text-on-surface-variant hover:text-on-surface hover:bg-base-100/60',
        ]"
        :data-test="`meeting-tab-${tab.id}`"
        @click="selectTab(tab.id)"
        @keydown="handleTabKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'

const props = defineProps<{
  activeTab: string
}>()

const emit = defineEmits<{
  'tab-change': [tabId: string]
}>()

const tabs = [
  { id: 'summary', label: 'Resumen' },
  { id: 'contributions', label: 'Aportes' },
  { id: 'payments', label: 'Pagos' },
  { id: 'loans', label: 'Préstamos' },
  { id: 'stocks', label: 'Acciones' },
  { id: 'entries', label: 'Asientos' },
  { id: 'balance_summary', label: 'Balance Socios' },
]

const tablistRef = ref<HTMLElement | null>(null)
const tabButtonRefs = new Map<string, HTMLButtonElement>()
const canScrollStart = ref(false)
const canScrollEnd = ref(false)
let resizeObserver: ResizeObserver | null = null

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
  emit('tab-change', tabId)
  nextTick(() => {
    scrollTabIntoView(tabId)
    if (shouldFocus) {
      tabButtonRefs.get(tabId)?.focus()
    }
    updateScrollHints()
  })
}

function handleTabKeydown(event: KeyboardEvent, currentIndex: number) {
  let nextIndex = currentIndex

  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (currentIndex + 1) % tabs.length
      break
    case 'ArrowLeft':
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = tabs.length - 1
      break
    default:
      return
  }

  event.preventDefault()
  selectTab(tabs[nextIndex].id, true)
}

watch(
  () => props.activeTab,
  (newTab) => {
    nextTick(() => {
      scrollTabIntoView(newTab)
      updateScrollHints()
    })
  }
)

onMounted(() => {
  updateScrollHints()
  if (typeof ResizeObserver !== 'undefined' && tablistRef.value) {
    resizeObserver = new ResizeObserver(() => updateScrollHints())
    resizeObserver.observe(tablistRef.value)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.meeting-tabs-scroller {
  scrollbar-width: none;
  scroll-snap-type: inline proximity;
  scroll-padding-inline: 2rem;
  -webkit-overflow-scrolling: touch;
  --fade-size: 2rem;
  mask:
    linear-gradient(black, black) no-clip subtract,
    linear-gradient(to right, black, transparent) 0 0 / var(--tab-fade-start, 0px) 100% no-repeat no-clip,
    linear-gradient(to right, transparent, black) 100% 0 / var(--tab-fade-end, 0px) 100% no-repeat no-clip;
  transition: --tab-fade-start 0.2s, --tab-fade-end 0.2s;
}

.meeting-tabs-scroller::-webkit-scrollbar {
  display: none;
}

.meeting-tabs-scroller.has-fade-start {
  --tab-fade-start: var(--fade-size);
}

.meeting-tabs-scroller.has-fade-end {
  --tab-fade-end: var(--fade-size);
}

@supports (animation-timeline: scroll()) {
  .meeting-tabs-scroller {
    transition: none;
    animation: meeting-tabs-fade-start linear both, meeting-tabs-fade-end linear both;
    animation-timeline: scroll(self inline);
    animation-range: 0 var(--fade-size), calc(100% - var(--fade-size)) 100%;
  }

  @keyframes meeting-tabs-fade-start {
    to {
      --tab-fade-start: var(--fade-size);
    }
  }

  @keyframes meeting-tabs-fade-end {
    from {
      --tab-fade-end: var(--fade-size);
    }
  }
}

.meeting-tab-item {
  scroll-snap-align: start;
}

.meeting-tab-item[aria-selected='true']::after {
  content: '';
  position: absolute;
  inset: auto 0.5rem 0;
  border-block-end: 2px solid var(--color-primary, currentColor);
}
</style>
