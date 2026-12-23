<script setup lang="ts">
import { ref, computed } from 'vue'
import { Bell, Menu, Calendar } from 'iconoir-vue/regular'
import { useSidebar } from '@/shared/composables/useSidebar'
import { useMeetingsStore } from '@/features/meetings/stores/meetings'
import { formatDate } from '@/shared/utils/formatters'

const notifications = ref(0) // Mock - esto vendrá del store después
const userInitials = ref('AD') // Mock - esto vendrá del store después
const { isMobileOpen, toggleMobile } = useSidebar()

const meetingsStore = useMeetingsStore()
const activeMeeting = computed(() => meetingsStore.activeMeeting)
const hasActiveMeeting = computed(() => activeMeeting.value !== null)
const formattedMeetingDate = computed(() => {
  if (!activeMeeting.value) return ''
  return formatDate(activeMeeting.value.date)
})
</script>

<template>
  <header
    class="bg-base-100 shadow-sm border-b border-outline-variant/40 min-h-14 px-3 sm:px-4 pt-[env(safe-area-inset-top,0px)] sticky top-0 z-30 shrink-0 flex items-center"
  >
    <div class="flex items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
      <!-- Botón hamburguesa (móvil y tablet) -->
      <button
        type="button"
        @click="toggleMobile"
        class="btn btn-ghost btn-circle min-h-11 min-w-11 lg:hidden shrink-0"
        :aria-label="isMobileOpen ? 'Cerrar menú' : 'Abrir menú'"
        :title="isMobileOpen ? 'Cerrar menú' : 'Abrir menú'"
        :aria-expanded="isMobileOpen"
        aria-controls="app-sidebar"
      >
        <Menu class="w-6 h-6" aria-hidden="true" />
      </button>

      <!-- Reunión Activa -->
      <div
        v-if="hasActiveMeeting"
        class="flex items-center gap-2 px-2.5 py-1 bg-primary/10 text-primary rounded-lg border border-primary/20 min-w-0 max-w-full overflow-hidden"
      >
        <Calendar class="w-5 h-5 shrink-0" aria-hidden="true" />
        <div class="flex flex-col min-w-0">
          <span class="text-xs font-semibold truncate">Reunión Activa</span>
          <span class="text-xs truncate">{{ formattedMeetingDate }}</span>
        </div>
      </div>

      <!-- Spacer para empujar elementos a la derecha -->
      <div class="flex-1 min-w-0"></div>

      <!-- Right Side: Notifications and User -->
      <div class="flex items-center gap-2 sm:gap-3 shrink-0">
        <!-- Notifications -->
        <div class="relative">
          <button
            type="button"
            class="btn btn-ghost btn-circle min-h-11 min-w-11"
            aria-label="Notificaciones"
          >
            <Bell class="w-6 h-6" aria-hidden="true" />
            <span
              v-if="notifications > 0"
              class="absolute top-1 right-1 badge badge-error badge-xs"
            >
              {{ notifications }}
            </span>
          </button>
        </div>

        <!-- User Avatar -->
        <div class="avatar placeholder shrink-0">
          <div class="bg-primary text-primary-content rounded-full w-9 h-9 flex items-center justify-center">
            <span class="text-sm font-semibold">{{ userInitials }}</span>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

