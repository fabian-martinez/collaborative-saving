<template>
  <SystemStartupScreen v-if="!appBootstrapped" @retry="bootstrapApp" />
  <div v-else-if="route.name === 'login'" class="min-h-dvh w-full overflow-y-auto bg-base-200">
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
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppSidebar from '@/shared/layout/AppSidebar.vue'
import AppHeader from '@/shared/layout/AppHeader.vue'
import { useSidebar } from '@/shared/composables/useSidebar'
import { useMeetingsStore } from '@/features/meetings/stores/meetings'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useSystemReadinessStore } from '@/shared/stores/systemReadiness'
import ToastContainer from '@/shared/components/ToastContainer.vue'
import ServerLoadingOverlay from '@/shared/components/ServerLoadingOverlay.vue'
import SystemStartupScreen from '@/shared/components/SystemStartupScreen.vue'

const route = useRoute()
const router = useRouter()
const { isCollapsed } = useSidebar()
const meetingsStore = useMeetingsStore()
const authStore = useAuthStore()
const systemReadiness = useSystemReadinessStore()

const appBootstrapped = ref(false)

async function bootstrapApp(): Promise<void> {
  const ready = await systemReadiness.checkServices()
  if (!ready) {
    return
  }

  await authStore.init()
  await router.isReady()

  if (!authStore.isAuthenticated && route.name !== 'login') {
    const query =
      route.fullPath && route.fullPath !== '/' && route.fullPath !== '/dashboard'
        ? { redirect: route.fullPath }
        : undefined
    await router.replace({ name: 'login', query })
  } else if (authStore.isAuthenticated && route.name === 'login') {
    await router.replace((route.query.redirect as string) || '/dashboard')
  }

  appBootstrapped.value = true

  // Cargar la reunión activa global solo si el usuario está autenticado
  if (authStore.isAuthenticated) {
    try {
      await meetingsStore.fetchActiveMeeting()
    } catch (error) {
      // Si no hay reunión activa, el error se maneja silenciosamente
      // ya que es un estado válido del sistema
      console.debug('No hay reunión activa:', error)
    }
  }
}

onMounted(() => {
  void bootstrapApp()
})
</script>

