/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import MembersView from '@/features/members/views/MembersView.vue'
import MemberForm from '@/features/members/components/MemberForm.vue'
import { useMembersStore } from '@/features/members/stores/members'
import type { Member } from '@/api/members.api'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY
} from '@/shared/composables/useDeviceCapabilities'

const mockPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush })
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
        dispatchEvent: () => true
      }) as unknown as MediaQueryList
  })
}

const SAMPLE_MEMBERS: Member[] = [
  {
    id: 'm-1',
    name: 'Laura Sofía Gómez',
    email: 'laura.gomez@example.com',
    identification_number: '1020304050',
    phone: '3001234567',
    address: 'Calle 10 #20-30',
    beneficiary: 'Carlos Gómez',
    role: 'member',
    status: 'active',
    registration_date: '2025-02-15T00:00:00Z'
  },
  {
    id: 'm-2',
    name: 'Andrés Felipe Castro',
    email: 'andres.castro@example.com',
    identification_number: '1098765432',
    role: 'member',
    status: 'inactive',
    registration_date: '2024-08-01T00:00:00Z'
  }
]

function seedMembersStore() {
  const store = useMembersStore()
  vi.spyOn(store, 'fetchMembers').mockResolvedValue(undefined)
  vi.spyOn(store, 'createMember').mockResolvedValue(SAMPLE_MEMBERS[0])
  vi.spyOn(store, 'updateMember').mockResolvedValue(SAMPLE_MEMBERS[0])
  vi.spyOn(store, 'deleteMember').mockResolvedValue(undefined)
  store.loading = false
  store.error = null
  store.members = [...SAMPLE_MEMBERS]
  return store
}

describe('MembersView responsive behavior (#417)', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
  })

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia
    })
    vi.restoreAllMocks()
  })

  it('renders touch cards on mobile (<768px), removes duplicate p-8, hides CRUD buttons, and navigates on card tap', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })
    seedMembersStore()

    const wrapper = mount(MembersView)
    await flushPromises()

    // Duplicate p-8 removed
    expect(wrapper.find('.members-view').classes()).not.toContain('p-8')

    // Mobile read-only notice present; Nuevo Miembro hidden
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="new-member-btn"]').exists()).toBe(false)

    // Renders mobile cards instead of table
    const cards = wrapper.findAll('[data-test="member-mobile-card"]')
    expect(cards).toHaveLength(2)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(cards[0].text()).toContain('Laura Sofía Gómez')
    expect(cards[0].text()).toContain('Activo')

    // Tapping a card navigates directly to member detail
    await cards[0].trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/members/m-1')
  })

  it('consolidates Name + Email on iPad (768-1023px) and exposes 44px overflow menu separating Edit and Delete', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true
    })
    const store = seedMembersStore()

    const wrapper = mount(MembersView)
    await flushPromises()

    // 4 data columns + Acciones (no separate Email column header)
    const headers = wrapper.findAll('thead th').map((th) => th.text().trim())
    expect(headers).toEqual(['Nombre', 'Identificación', 'Estado', 'Fecha de Registro', 'Acciones'])

    // Email rendered underneath name
    expect(wrapper.find('tbody').text()).toContain('laura.gomez@example.com')

    // Overflow trigger is >=44px and opens menu with separator between Edit and Delete
    const triggers = wrapper.findAll('[data-test="ipad-overflow-trigger"]')
    expect(triggers).toHaveLength(2)
    expect(triggers[0].classes()).toContain('min-h-11')
    expect(triggers[0].classes()).toContain('min-w-11')

    await triggers[0].trigger('click')
    const menu = wrapper.find('[data-test="ipad-overflow-menu"]')
    expect(menu.exists()).toBe(true)
    expect(menu.find('[role="separator"]').exists()).toBe(true)

    // Clicking Edit opens edit modal
    await menu.find('[data-test="overflow-edit-btn"]').trigger('click')
    expect(wrapper.text()).toContain('Editar Miembro')

    // Re-open overflow and choose Delete -> opens delete confirmation modal
    await triggers[0].trigger('click')
    await wrapper.find('[data-test="overflow-delete-btn"]').trigger('click')
    expect(wrapper.text()).toContain('Confirmar Eliminación')

    await wrapper.find('[data-test="confirm-delete-member"]').trigger('click')
    await flushPromises()
    expect(store.deleteMember).toHaveBeenCalledWith('m-1')
  })

  it('renders full 5-column table and full CRUD workflow on desktop (>=1024px)', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
      [COARSE_POINTER_MEDIA_QUERY]: false
    })
    const store = seedMembersStore()

    const wrapper = mount(MembersView)
    await flushPromises()

    const headers = wrapper.findAll('thead th').map((th) => th.text().trim())
    expect(headers).toEqual(['Nombre', 'Email', 'Identificación', 'Estado', 'Fecha de Registro', 'Acciones'])

    // Open create modal and submit form
    await wrapper.find('[data-test="new-member-btn"]').trigger('click')
    expect(wrapper.text()).toContain('Nuevo Miembro')

    const inputs = wrapper.findAll('dialog form input')
    await inputs[0].setValue('Nuevo Socio')
    await inputs[1].setValue('nuevo@example.com')
    await wrapper.find('dialog form').trigger('submit.prevent')
    await flushPromises()
    expect(store.createMember).toHaveBeenCalledTimes(1)

    // Edit via desktop action button
    await wrapper.find('button[aria-label="Editar a Laura Sofía Gómez"]').trigger('click')
    await wrapper.find('dialog form').trigger('submit.prevent')
    await flushPromises()
    expect(store.updateMember).toHaveBeenCalledTimes(1)
  })
})

describe('MemberForm accessibility and touch inputs (#417)', () => {
  it('associates every label for with a matching input id and uses type="tel" for phone', async () => {
    const wrapper = mount(MemberForm, {
      props: {
        initialData: {
          name: 'Ana Ruiz',
          email: 'ana@example.com',
          phone: '3112223344'
        }
      }
    })

    const labels = wrapper.findAll('label[for]')
    expect(labels).toHaveLength(6)

    for (const label of labels) {
      const targetId = label.attributes('for')
      expect(targetId).toBeTruthy()
      const input = wrapper.find(`input[id="${targetId}"]`)
      expect(input.exists()).toBe(true)
      expect(input.classes()).toContain('min-h-11')
    }

    const phoneInput = wrapper.find('input[type="tel"]')
    expect(phoneInput.exists()).toBe(true)
    expect(phoneInput.attributes('inputmode')).toBe('tel')

    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('Ana María Ruiz')
    await inputs[1].setValue('ana.ruiz@example.com')
    await inputs[2].setValue('1030405060')
    await inputs[3].setValue('3112223344')
    await inputs[4].setValue('Carrera 15 #40-10')
    await inputs[5].setValue('Luis Ruiz')

    await wrapper.find('form').trigger('submit.prevent')
    const submitted = wrapper.emitted('submit')
    expect(submitted).toBeTruthy()
    expect(submitted![0][0]).toMatchObject({
      name: 'Ana María Ruiz',
      email: 'ana.ruiz@example.com',
      identification_number: '1030405060',
      phone: '3112223344',
      address: 'Carrera 15 #40-10',
      beneficiary: 'Luis Ruiz'
    })

    const cancelBtn = wrapper.find('button[type="button"]')
    await cancelBtn.trigger('click')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })
})
