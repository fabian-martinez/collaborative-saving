/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import AppSidebar from '../src/shared/layout/AppSidebar.vue'
import AppHeader from '../src/shared/layout/AppHeader.vue'
import { useSidebar } from '../src/shared/composables/useSidebar'
import { useMeetingsStore } from '../src/features/meetings/stores/meetings'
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
      { path: '/login', name: 'login', component: { template: '<div>Login</div>' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div>Any</div>' } },
    ],
  })
}

describe('Global Shell Layout (AppSidebar & AppHeader)', () => {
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
  })

  it('AppSidebar uses h-dvh and keeps drawer expanded (w-72) on mobile even if desktop was collapsed', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    const sidebar = useSidebar()
    sidebar.isCollapsed.value = true
    sidebar.openMobile()

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(AppSidebar, {
      global: {
        plugins: [createPinia(), router],
      },
    })

    const aside = wrapper.find('aside')
    expect(aside.classes()).toContain('h-dvh')
    expect(aside.classes()).toContain('w-72')
    expect(aside.classes()).not.toContain('w-20')
    expect(aside.attributes('role')).toBe('dialog')
    expect(aside.attributes('aria-modal')).toBe('true')

    const closeBtn = wrapper.find('button[aria-label="Cerrar menú lateral"]')
    expect(closeBtn.exists()).toBe(true)
    expect(closeBtn.classes()).toContain('min-h-11')
    expect(closeBtn.classes()).toContain('min-w-11')

    // Escape closes the mobile drawer
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(sidebar.isMobileOpen.value).toBe(false)

    wrapper.unmount()
  })

  it('AppSidebar collapses to w-20 on desktop when isCollapsed is true', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
    })

    const sidebar = useSidebar()
    sidebar.isCollapsed.value = true

    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(AppSidebar, {
      global: {
        plugins: [createPinia(), router],
      },
    })

    const aside = wrapper.find('aside')
    expect(aside.classes()).toContain('w-20')
    expect(aside.attributes('role')).toBeUndefined()
    wrapper.unmount()
  })

  it('AppHeader uses sticky z-30, >=44px touch targets, and truncatable active meeting pill', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const meetingsStore = useMeetingsStore()
    meetingsStore.activeMeeting = {
      id: 'm-1',
      date: '2026-12-20T18:00:00.000Z',
      status: 'active',
      notes: null,
      created_at: '2026-12-20T18:00:00.000Z',
    }

    const router = createTestRouter()
    const wrapper = mount(AppHeader, {
      global: {
        plugins: [pinia, router],
      },
    })

    const header = wrapper.find('header')
    expect(header.classes()).toContain('sticky')
    expect(header.classes()).toContain('z-30')

    const menuBtn = wrapper.find('button[aria-label="Abrir menú"]')
    expect(menuBtn.classes()).toContain('min-h-11')
    expect(menuBtn.classes()).toContain('min-w-11')
    expect(menuBtn.attributes('aria-controls')).toBe('app-sidebar')

    const notifBtn = wrapper.find('button[aria-label="Notificaciones"]')
    expect(notifBtn.classes()).toContain('min-h-11')
    expect(notifBtn.classes()).toContain('min-w-11')

    expect(wrapper.text()).toContain('Reunión Activa')
    expect(wrapper.find('.truncate').exists()).toBe(true)
  })
})
