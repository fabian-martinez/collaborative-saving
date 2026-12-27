/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'
import AppSidebar from '../src/shared/layout/AppSidebar.vue'
import AppHeader from '../src/shared/layout/AppHeader.vue'
import { useSidebar } from '../src/shared/composables/useSidebar'
import { useMeetingsStore } from '../src/features/meetings/stores/meetings'
import { useAuthStore } from '../src/features/auth/stores/authStore'
import { useSystemReadinessStore } from '../src/shared/stores/systemReadiness'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
} from '../src/shared/composables/useDeviceCapabilities'

vi.mock('@/shared/firebase/config', () => ({
  auth: {},
}))

function mockViewport(matches: Record<string, boolean>) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) =>
      ({
        media: query,
        matches: Boolean(matches[query]),
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => true,
      }) as unknown as MediaQueryList,
  })
}

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/dashboard', name: 'dashboard', component: { template: '<div>Dashboard</div>' } },
      { path: '/meetings/active', name: 'active-meeting', component: { template: '<div>Active</div>' } },
      { path: '/members', name: 'members', component: { template: '<div>Members</div>' } },
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div>Any</div>' } },
    ],
  })
}

describe('Global Shell Layout (App, useSidebar, AppSidebar & AppHeader)', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    setActivePinia(createPinia())
    const sidebar = useSidebar()
    sidebar.isCollapsed.value = false
    sidebar.isMobileOpen.value = false
  })

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
    vi.restoreAllMocks()
  })

  it('useSidebar toggles collapse and mobile drawer states cleanly', () => {
    const sidebar = useSidebar()
    expect(sidebar.isCollapsed.value).toBe(false)
    expect(sidebar.isMobileOpen.value).toBe(false)

    sidebar.toggleCollapse()
    expect(sidebar.isCollapsed.value).toBe(true)

    sidebar.toggleMobile()
    expect(sidebar.isMobileOpen.value).toBe(true)

    sidebar.closeMobile()
    expect(sidebar.isMobileOpen.value).toBe(false)

    sidebar.openMobile()
    expect(sidebar.isMobileOpen.value).toBe(true)
  })

  it('App.vue renders authenticated shell with h-dvh, min-w-0, responsive padding, and active-meeting mode', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const readinessStore = useSystemReadinessStore()
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(true)
    const authStore = useAuthStore()
    authStore.user = { uid: 'admin-1' } as typeof authStore.user
    vi.spyOn(authStore, 'init').mockResolvedValue(undefined)
    const meetingsStore = useMeetingsStore()
    vi.spyOn(meetingsStore, 'fetchActiveMeeting').mockResolvedValue(null)

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    })
    await flushPromises()

    const root = wrapper.find('.h-dvh')
    expect(root.exists()).toBe(true)
    expect(wrapper.find('.min-w-0').exists()).toBe(true)
    const main = wrapper.find('main')
    expect(main.classes()).toContain('p-3')
    expect(main.classes()).toContain('sm:p-4')
    expect(main.classes()).toContain('lg:p-6')

    // Active meeting route switches main to p-0 with responsive scroll on <lg and overflow-hidden on lg+
    await router.push('/meetings/active')
    await flushPromises()
    expect(wrapper.find('main').classes()).toContain('p-0')
    expect(wrapper.find('main').classes()).toContain('overflow-y-auto')
    expect(wrapper.find('main').classes()).toContain('lg:overflow-hidden')

    // Login route renders standalone wrapper without sidebar/header
    await router.push('/login')
    await flushPromises()
    expect(wrapper.find('main').exists()).toBe(false)

    wrapper.unmount()
  })

  it('App.vue handles fetchActiveMeeting rejection silently on mount', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const readinessStore = useSystemReadinessStore()
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(true)
    const authStore = useAuthStore()
    authStore.user = { uid: 'admin-1' } as typeof authStore.user
    vi.spyOn(authStore, 'init').mockResolvedValue(undefined)
    const meetingsStore = useMeetingsStore()
    vi.spyOn(meetingsStore, 'fetchActiveMeeting').mockRejectedValue(new Error('No active meeting'))
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    })
    await flushPromises()

    expect(debugSpy).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('App.vue keeps SystemStartupScreen visible when checkServices fails', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const readinessStore = useSystemReadinessStore()
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(false)
    const meetingsStore = useMeetingsStore()
    const fetchSpy = vi.spyOn(meetingsStore, 'fetchActiveMeeting').mockResolvedValue(null)

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Preparando la aplicación')
    expect(wrapper.find('.h-dvh').exists()).toBe(false)
    expect(fetchSpy).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('App.vue redirects unauthenticated users on deep routes to /login with redirect query', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const readinessStore = useSystemReadinessStore()
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(true)
    const authStore = useAuthStore()
    authStore.user = null
    vi.spyOn(authStore, 'init').mockResolvedValue(undefined)

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
        { path: '/members', name: 'members', component: { template: '<div>Members</div>' } },
      ],
    })
    await router.push('/members')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    })
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/members')
    wrapper.unmount()
  })

  it('App.vue redirects authenticated users starting on /login to /dashboard', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const readinessStore = useSystemReadinessStore()
    vi.spyOn(readinessStore, 'checkServices').mockResolvedValue(true)
    const authStore = useAuthStore()
    authStore.user = { uid: 'admin-1' } as typeof authStore.user
    vi.spyOn(authStore, 'init').mockResolvedValue(undefined)
    const meetingsStore = useMeetingsStore()
    vi.spyOn(meetingsStore, 'fetchActiveMeeting').mockResolvedValue(null)

    const router = createTestRouter()
    await router.push('/login')
    await router.isReady()

    const wrapper = mount(App, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppSidebar: true,
          AppHeader: true,
          ToastContainer: true,
          ServerLoadingOverlay: true,
        },
      },
    })
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('dashboard')
    wrapper.unmount()
  })

  it('AppSidebar uses h-dvh, keeps drawer expanded (w-72) on mobile, closes via Xmark, overlay, link click, and Escape, and handles logout', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const pinia = createPinia()
    setActivePinia(pinia)
    const authStore = useAuthStore()
    authStore.memberProfile = {
      id: 'm-1',
      name: 'Admin',
      email: 'admin@fondo.com',
      role: 'admin',
      status: 'active',
    }
    const logoutSpy = vi.spyOn(authStore, 'logout').mockResolvedValue(undefined)

    const sidebar = useSidebar()
    sidebar.isCollapsed.value = true
    sidebar.openMobile()

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(AppSidebar, {
      global: {
        plugins: [pinia, router],
      },
    })

    const aside = wrapper.find('aside')
    expect(aside.classes()).toContain('h-dvh')
    expect(aside.classes()).toContain('w-72')
    expect(aside.classes()).not.toContain('w-20')
    expect(aside.attributes('role')).toBe('dialog')
    expect(aside.attributes('aria-modal')).toBe('true')
    expect(wrapper.text()).toContain('Auditoría')

    // Non-Escape key does not close
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(sidebar.isMobileOpen.value).toBe(true)

    // Escape closes the mobile drawer
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(sidebar.isMobileOpen.value).toBe(false)

    // Reopen and close via Xmark button
    sidebar.openMobile()
    await flushPromises()
    const closeBtn = wrapper.find('button[aria-label="Cerrar menú lateral"]')
    expect(closeBtn.exists()).toBe(true)
    expect(closeBtn.classes()).toContain('min-h-11')
    expect(closeBtn.classes()).toContain('min-w-11')
    await closeBtn.trigger('click')
    expect(sidebar.isMobileOpen.value).toBe(false)

    // Reopen and close via backdrop overlay
    sidebar.openMobile()
    await flushPromises()
    await wrapper.find('.bg-black\\/50').trigger('click')
    expect(sidebar.isMobileOpen.value).toBe(false)

    // Reopen and close via clicking a navigation link
    sidebar.openMobile()
    await flushPromises()
    await wrapper.find('a[href="/members"]').trigger('click')
    expect(sidebar.isMobileOpen.value).toBe(false)

    // Logout closes drawer, calls authStore.logout, and redirects to /login
    sidebar.openMobile()
    await flushPromises()
    const logoutBtn = wrapper.findAll('button').find((b) => b.text().includes('Cerrar Sesión'))!
    await logoutBtn.trigger('click')
    await flushPromises()
    expect(logoutSpy).toHaveBeenCalledTimes(1)
    expect(sidebar.isMobileOpen.value).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')

    wrapper.unmount()
  })

  it('AppSidebar collapses and expands on desktop via toggle button', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
    })

    const pinia = createPinia()
    setActivePinia(pinia)
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(AppSidebar, {
      global: {
        plugins: [pinia, router],
      },
    })

    const aside = wrapper.find('aside')
    expect(aside.classes()).toContain('w-72')
    expect(aside.attributes('role')).toBeUndefined()

    await wrapper.find('button[aria-label="Colapsar menú lateral"]').trigger('click')
    expect(aside.classes()).toContain('w-20')
    expect(wrapper.find('button[aria-label="Expandir menú lateral"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('AppHeader uses sticky z-30, >=44px touch targets, toggles mobile drawer, and handles active meeting state', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const meetingsStore = useMeetingsStore()
    const router = createTestRouter()

    // Without active meeting
    const emptyWrapper = mount(AppHeader, {
      global: {
        plugins: [pinia, router],
      },
    })
    expect(emptyWrapper.text()).not.toContain('Reunión Activa')

    // Click hamburger toggles mobile drawer and updates aria-label
    const menuBtn = emptyWrapper.find('button[aria-label="Abrir menú"]')
    expect(menuBtn.classes()).toContain('min-h-11')
    expect(menuBtn.classes()).toContain('min-w-11')
    expect(menuBtn.attributes('aria-controls')).toBe('app-sidebar')

    await menuBtn.trigger('click')
    expect(emptyWrapper.find('button[aria-label="Cerrar menú"]').exists()).toBe(true)
    emptyWrapper.unmount()

    // With active meeting
    meetingsStore.activeMeeting = {
      id: 'm-1',
      date: '2026-12-20T18:00:00.000Z',
      status: 'active',
      notes: null,
      created_at: '2026-12-20T18:00:00.000Z',
    }

    const wrapper = mount(AppHeader, {
      global: {
        plugins: [pinia, router],
      },
    })

    const header = wrapper.find('header')
    expect(header.classes()).toContain('sticky')
    expect(header.classes()).toContain('z-30')

    const notifBtn = wrapper.find('button[aria-label="Notificaciones"]')
    expect(notifBtn.classes()).toContain('min-h-11')
    expect(notifBtn.classes()).toContain('min-w-11')

    expect(wrapper.text()).toContain('Reunión Activa')
    expect(wrapper.find('.truncate').exists()).toBe(true)
    wrapper.unmount()
  })
})
