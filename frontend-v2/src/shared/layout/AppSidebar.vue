<script setup lang="ts">
import { computed, watch, onUnmounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Home,
  User,
  Database,
  Calendar,
  Bank,
  Settings,
  Book,
  InfoCircle,
  Folder,
  Eye,
  NavArrowLeft,
  LogOut,
  Xmark,
} from 'iconoir-vue/regular'
import { useSidebar } from '@/shared/composables/useSidebar'
import { useDeviceCapabilities } from '@/shared/composables/useDeviceCapabilities'
import { useAuthStore } from '@/features/auth/stores/authStore'

const route = useRoute()
const { isCollapsed, isMobileOpen, toggleCollapse, closeMobile } = useSidebar()
const { isDesktop } = useDeviceCapabilities()
const authStore = useAuthStore()
const router = useRouter()

// On mobile/iPad (<1024px) the drawer must always open fully expanded (w-72)
const isDesktopCollapsed = computed(() => isCollapsed.value && isDesktop.value)
const isDrawerActive = computed(() => !isDesktop.value && isMobileOpen.value)

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isMobileOpen.value) {
    closeMobile()
  }
}

watch(
  isMobileOpen,
  (open) => {
    if (typeof window === 'undefined') return
    if (open) {
      window.addEventListener('keydown', handleKeydown)
    } else {
      window.removeEventListener('keydown', handleKeydown)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})

const menuSections = computed(() => [
  {
    title: 'Principal',
    items: [
      { name: 'Dashboard', to: '/dashboard', icon: Home },
      { name: 'Socios', to: '/members', icon: User },
      { name: 'Acciones', to: '/stocks', icon: Database },
    ],
  },
  {
    title: 'Financiera',
    items: [
      { name: 'Reuniones', to: '/meetings', icon: Calendar },
      { name: 'Préstamos', to: '/loans', icon: Bank },
      { name: 'Pagos Pendientes', to: '/pending-payments', icon: Book },
      { name: 'Libro Contable', to: '/ledger', icon: Book },
    ],
  },
  {
    title: 'Administración',
    items: [
      { name: 'Info del Fondo', to: '/fund-info', icon: InfoCircle },
      { name: 'Documentos', to: '/documents', icon: Folder },
      ...(authStore.isAdmin ? [{ name: 'Auditoría', to: '/audit', icon: Eye }] : []),
      { name: 'Configuración', to: '/settings', icon: Settings },
    ],
  },
])

// Mock data para próxima reunión - esto vendrá del store después
const nextMeeting = {
  number: 24,
  date: '15 Enero, 2024',
  title: 'Reunión #24',
}

async function handleLogout() {
  closeMobile()
  await authStore.logout()
  router.push('/login')
}
</script>

<template>
  <!-- Overlay para móvil y tablet -->
  <div
    v-if="isMobileOpen"
    class="fixed inset-0 bg-black/50 z-40 lg:hidden"
    aria-hidden="true"
    @click="closeMobile"
  ></div>

  <!-- Sidebar / Drawer -->
  <aside
    id="app-sidebar"
    :role="isDrawerActive ? 'dialog' : undefined"
    :aria-modal="isDrawerActive ? 'true' : undefined"
    aria-label="Menú de navegación"
    class="h-dvh max-w-[85vw] bg-[#0a2257] text-white flex flex-col fixed left-0 top-0 z-50 transition-all duration-300 ease-in-out lg:translate-x-0"
    :class="{
      'w-72': !isDesktopCollapsed,
      'w-20': isDesktopCollapsed,
      '-translate-x-full': !isMobileOpen,
      'translate-x-0 lg:translate-x-0': isMobileOpen,
    }"
  >
    <!-- Logo y controles de drawer/colapso -->
    <div
      class="px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 shrink-0"
    >
      <div v-show="!isDesktopCollapsed" class="flex-1 min-w-0">
        <div class="text-2xl font-bold tracking-tight truncate">FondoAhorro</div>
        <div class="text-label-md text-white/75 mt-0.5 truncate">Sistema de Gestión</div>
      </div>
      <div v-show="isDesktopCollapsed" class="text-2xl font-bold tracking-tight mx-auto">F</div>

      <!-- Botón cerrar drawer (móvil y tablet) -->
      <button
        type="button"
        @click="closeMobile"
        class="btn btn-ghost btn-circle min-h-11 min-w-11 lg:hidden text-white hover:bg-white/15 shrink-0"
        aria-label="Cerrar menú lateral"
        title="Cerrar menú lateral"
      >
        <Xmark class="w-6 h-6" aria-hidden="true" />
      </button>

      <!-- Botón compactar (solo desktop) -->
      <button
        type="button"
        @click="toggleCollapse"
        class="btn btn-ghost btn-sm hidden lg:inline-flex text-white hover:bg-white/15 p-1 shrink-0"
        :class="{ 'ml-auto': !isDesktopCollapsed }"
        :aria-label="isCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'"
        :title="isCollapsed ? 'Expandir menú lateral' : 'Colapsar menú lateral'"
        :aria-expanded="!isCollapsed"
      >
        <NavArrowLeft
          class="w-5 h-5 transition-transform duration-300"
          :class="{ 'rotate-180': isCollapsed }"
          aria-hidden="true"
        />
      </button>
    </div>

    <!-- Navigation Menu -->
    <nav class="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <ul class="menu w-full px-3 pt-1">
        <template v-for="section in menuSections" :key="section.title">
          <li v-show="!isDesktopCollapsed" class="mt-4 mb-1 pointer-events-none">
            <span class="text-label-sm text-white/65 uppercase font-semibold px-2 py-0.5">
              {{ section.title }}
            </span>
          </li>
          <li v-for="item in section.items" :key="item.to" class="mb-1">
            <RouterLink
              :to="item.to"
              @click="closeMobile"
              class="flex items-center gap-3 px-3 py-2 min-h-11 rounded-lg transition-colors duration-150 text-sm"
              :class="{
                'bg-blue-700 text-white font-semibold': route.path.startsWith(item.to),
                'hover:bg-white/10 text-white/90': !route.path.startsWith(item.to),
                'justify-center': isDesktopCollapsed,
              }"
              :title="isDesktopCollapsed ? item.name : undefined"
            >
              <component :is="item.icon" class="w-5 h-5 shrink-0" aria-hidden="true" />
              <span v-show="!isDesktopCollapsed" class="truncate">{{ item.name }}</span>
            </RouterLink>
          </li>
        </template>
      </ul>
    </nav>

    <!-- Next Meeting Reminder -->
    <div
      v-show="!isDesktopCollapsed"
      class="px-4 py-3 border-t border-white/15 shrink-0"
    >
      <div class="text-label-sm text-white/65 uppercase font-semibold mb-1">Próxima Reunión</div>
      <div class="text-sm font-medium text-white">{{ nextMeeting.date }}</div>
      <div class="text-xs text-white/75">{{ nextMeeting.title }}</div>
    </div>

    <!-- Logout Button -->
    <div class="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-white/15 shrink-0">
      <button
        type="button"
        @click="handleLogout"
        class="flex items-center gap-3 px-3 py-2 min-h-11 w-full rounded-lg text-sm text-white/85 hover:bg-red-900/50 hover:text-white transition-colors duration-150"
        :class="{ 'justify-center': isDesktopCollapsed }"
        :title="isDesktopCollapsed ? 'Cerrar Sesión' : undefined"
      >
        <LogOut class="w-5 h-5 shrink-0" aria-hidden="true" />
        <span v-show="!isDesktopCollapsed">Cerrar Sesión</span>
      </button>
    </div>
  </aside>
</template>

