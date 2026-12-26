<template>
  <div v-if="route.name === 'login'" class="min-h-dvh w-full overflow-y-auto bg-base-200">
    <router-view />
  </div>
  <div v-else class="flex h-dvh w-full overflow-x-clip bg-base-300">
    <AppSidebar />
    <div
      class="flex flex-1 min-w-0 flex-col ml-0 transition-all duration-300"
      :class="{
        'lg:ml-72': !isCollapsed,
        'lg:ml-20': isCollapsed
      }"
    >
      <AppHeader />
      <main
        class="flex-1 min-h-0 min-w-0 scroll-pt-4"
        :class="{
          'p-3 sm:p-4 lg:p-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto': route.name !== 'active-meeting',
          'p-0 overflow-y-auto lg:overflow-hidden flex flex-col pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-0': route.name === 'active-meeting'
        }"
      >
        <router-view />
      </main>
    </div>
  </div>
  <ToastContainer />
  <ServerLoadingOverlay />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/shared/layout/AppSidebar.vue'
import AppHeader from '@/shared/layout/AppHeader.vue'
import { useSidebar } from '@/shared/composables/useSidebar'
import { useMeetingsStore } from '@/features/meetings/stores/meetings'
import ToastContainer from '@/shared/components/ToastContainer.vue'
import ServerLoadingOverlay from '@/shared/components/ServerLoadingOverlay.vue'

const route = useRoute()
const { isCollapsed } = useSidebar()
const meetingsStore = useMeetingsStore()

// Cargar la reunión activa global al iniciar la aplicación
onMounted(async () => {
  try {
    await meetingsStore.fetchActiveMeeting()
  } catch (error) {
    // Si no hay reunión activa, el error se maneja silenciosamente
    // ya que es un estado válido del sistema
    console.debug('No hay reunión activa:', error)
  }
})
</script>

