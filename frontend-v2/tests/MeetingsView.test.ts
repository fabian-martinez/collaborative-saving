/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import MeetingsView from '@/features/meetings/views/MeetingsView.vue'
import { useMeetingsStore } from '@/features/meetings/stores/meetings'
import type { Meeting } from '@/api/meetings.api'
import {
  MOBILE_MEDIA_QUERY,
  TABLET_MEDIA_QUERY,
  DESKTOP_MEDIA_QUERY,
  COARSE_POINTER_MEDIA_QUERY,
} from '@/shared/composables/useDeviceCapabilities'

const mockPush = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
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

const SAMPLE_MEETINGS: Meeting[] = [
  {
    id: 'meet-active',
    date: '2026-03-15T15:00:00Z',
    status: 'active',
    notes: 'Asamblea mensual ordinaria con aprobación de créditos y revisión de cartera extensa del trimestre',
    created_at: '2026-03-15T14:55:00Z',
    summary: {
      total_collected: 4850000,
      participants_count: 14,
    },
  },
  {
    id: 'meet-closed-1',
    date: '2026-02-15T15:00:00Z',
    status: 'closed',
    notes: 'Cierre febrero',
    created_at: '2026-02-15T14:55:00Z',
    summary: {
      total_collected: 3200000,
      participants_count: 1,
    },
  },
  {
    id: 'meet-closed-2',
    date: '2026-01-15T15:00:00Z',
    status: 'closed',
    notes: null,
    created_at: '2026-01-15T14:55:00Z',
  },
]

function seedMeetingsStore(meetings: Meeting[] = SAMPLE_MEETINGS, activeMeeting: Meeting | null = null) {
  const store = useMeetingsStore()
  vi.spyOn(store, 'fetchMeetings').mockResolvedValue(undefined)
  vi.spyOn(store, 'fetchActiveMeeting').mockResolvedValue(activeMeeting)
  vi.spyOn(store, 'createMeeting').mockResolvedValue({
    id: 'meet-new',
    date: '2026-04-01T15:00:00Z',
    status: 'active',
    notes: null,
    created_at: '2026-04-01T15:00:00Z',
  })
  store.loading = false
  store.error = null
  store.meetings = [...meetings]
  store.activeMeeting = activeMeeting
  return store
}

describe('MeetingsView responsive behavior (#419)', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    setActivePinia(createPinia())
    mockPush.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    })
    vi.restoreAllMocks()
  })

  it('renders informative mobile cards (<768px) with totals, participants, notes, and OperationGuard blocking Nueva Reunión', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: true,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    seedMeetingsStore(SAMPLE_MEETINGS, SAMPLE_MEETINGS[0])
    const wrapper = mount(MeetingsView)
    await flushPromises()

    // Nueva Reunión blocked on mobile via OperationGuard
    expect(wrapper.find('[data-test="create-meeting-trigger"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Crear reunión no disponible en móvil')

    // Renders mobile cards with full info instead of click-to-slide
    const cards = wrapper.findAll('[data-test="meeting-mobile-card"]')
    expect(cards).toHaveLength(3)
    expect(cards[0].text()).toContain('Activa')
    expect(cards[0].text()).toContain('14 participantes')
    expect(cards[0].text()).toContain('Asamblea mensual ordinaria')
    expect(cards[1].text()).toContain('Cerrada')
    expect(cards[1].text()).toContain('1 participante')
    expect(cards[2].text()).toContain('Sin notas registradas')
    expect(cards[2].text()).toContain('0 participantes')

    // Direct card actions navigate properly
    await cards[0].find('[data-test="meeting-card-view-btn"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/meet-active')

    await cards[0].find('[data-test="meeting-card-active-btn"]').trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')

    // Closed meetings do not render Ver activa button
    expect(cards[1].find('[data-test="meeting-card-active-btn"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('renders iPad/Desktop table with condensed notes and >=44px touch action targets', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
      [COARSE_POINTER_MEDIA_QUERY]: true,
    })

    seedMeetingsStore(SAMPLE_MEETINGS, SAMPLE_MEETINGS[0])
    const wrapper = mount(MeetingsView)
    await flushPromises()

    expect(wrapper.find('table').exists()).toBe(true)
    expect(wrapper.findAll('[data-test="meeting-mobile-card"]')).toHaveLength(0)

    // Long note is truncated with ellipsis, short note intact, null note shows Sin notas
    const text = wrapper.text()
    expect(text).toContain('Asamblea mensual ordinaria con aprobación de crédi...')
    expect(text).toContain('Cierre febrero')
    expect(text).toContain('Sin notas')

    // Action buttons have min-h-11 and navigate
    const viewBtns = wrapper.findAll('[data-test="meeting-table-view-btn"]')
    expect(viewBtns).toHaveLength(3)
    expect(viewBtns[0].classes()).toContain('min-h-11')
    await viewBtns[1].trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/meet-closed-1')

    const continueBtn = wrapper.find('[data-test="meeting-table-continue-btn"]')
    expect(continueBtn.exists()).toBe(true)
    expect(continueBtn.classes()).toContain('min-h-11')
    await continueBtn.trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')

    wrapper.unmount()
  })

  it('requires explicit confirmation modal before creating a meeting on iPad/Desktop', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
      [COARSE_POINTER_MEDIA_QUERY]: false,
    })

    const closedOnly = SAMPLE_MEETINGS.filter((m) => m.status === 'closed')
    const store = seedMeetingsStore(closedOnly, null)
    const wrapper = mount(MeetingsView)
    await flushPromises()

    // Trigger opens confirmation modal, does NOT create immediately
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    expect(store.createMeeting).not.toHaveBeenCalled()
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(true)

    // Cancel closes modal without creating
    await wrapper.find('[data-test="cancel-create-meeting"]').trigger('click')
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(false)
    expect(store.createMeeting).not.toHaveBeenCalled()

    // Re-open and confirm creates meeting and redirects to /meetings/active
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()

    expect(store.createMeeting).toHaveBeenCalledTimes(1)
    expect(mockPush).toHaveBeenCalledWith('/meetings/active')
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('surfaces creation errors inside confirmation modal and prevents closing while submitting', async () => {
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
    })

    const closedOnly = SAMPLE_MEETINGS.filter((m) => m.status === 'closed')
    const store = seedMeetingsStore(closedOnly, null)

    let rejectFirst!: (err: unknown) => void
    vi.spyOn(store, 'createMeeting')
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject
          })
      )
      .mockRejectedValueOnce('unexpected failure')

    const wrapper = mount(MeetingsView)
    await flushPromises()

    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    const confirmPromise = wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()

    // Attempt to close while creating (backdrop click / Escape) is ignored
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(true)

    rejectFirst(new Error('Fallo al crear reunión'))
    await confirmPromise
    await flushPromises()
    expect(wrapper.find('[data-test="create-meeting-error"]').text()).toContain('Fallo al crear reunión')

    // Second rejection with non-Error uses fallback message
    await wrapper.find('[data-test="confirm-create-meeting"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="create-meeting-error"]').text()).toContain(
      'No se pudo crear la reunión. Intenta nuevamente.'
    )

    wrapper.unmount()
  })

  it('shows warning alert instead of modal when an active meeting already exists', async () => {
    vi.useFakeTimers()
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: true,
      [DESKTOP_MEDIA_QUERY]: false,
    })

    // Case 1: activeMeeting detected via store.meetings array (activeMeeting ref null)
    const store = seedMeetingsStore(SAMPLE_MEETINGS, null)
    const wrapper = mount(MeetingsView)
    await flushPromises()

    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    expect(wrapper.find('[data-test="active-meeting-alert"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="confirm-create-meeting"]').exists()).toBe(false)

    // Clicking again resets timeout and store.activeMeeting path also works
    store.activeMeeting = SAMPLE_MEETINGS[0]
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    expect(wrapper.find('[data-test="active-meeting-alert"]').exists()).toBe(true)

    // Auto-hides after 5s
    vi.advanceTimersByTime(5000)
    await flushPromises()
    expect(wrapper.find('[data-test="active-meeting-alert"]').exists()).toBe(false)

    // Manual close button dismisses alert
    await wrapper.find('[data-test="create-meeting-trigger"]').trigger('click')
    expect(wrapper.find('[data-test="active-meeting-alert"]').exists()).toBe(true)
    await wrapper.find('[aria-label="Cerrar alerta"]').trigger('click')
    expect(wrapper.find('[data-test="active-meeting-alert"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('supports autocomplete search dropdown, keyboard escape, click outside, and empty messages', async () => {
    vi.useFakeTimers()
    mockViewport({
      [MOBILE_MEDIA_QUERY]: false,
      [TABLET_MEDIA_QUERY]: false,
      [DESKTOP_MEDIA_QUERY]: true,
    })

    const store = seedMeetingsStore([], null)
    const wrapper = mount(MeetingsView, { attachTo: document.body })
    await flushPromises()

    expect(wrapper.text()).toContain('No hay reuniones registradas')

    // Populate meetings and test singular count + search
    store.meetings = [SAMPLE_MEETINGS[1]]
    await flushPromises()
    expect(wrapper.text()).toContain('1 reunión registrada')

    const input = wrapper.find('[data-test="meetings-search-input"]')
    await input.trigger('focus')
    await input.setValue('z')
    await input.trigger('input')
    vi.advanceTimersByTime(350)
    await flushPromises()
    expect(wrapper.text()).toContain('Buscando: "z"')
    expect(wrapper.text()).toContain('No se encontraron reuniones con los filtros aplicados')

    // Clicking free-search item closes dropdown
    await wrapper.find('[role="listbox"] button').trigger('click')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    // Typing matching query (>= 2 chars) shows suggestions
    await input.setValue('febrero')
    await input.trigger('input')
    const options = wrapper.findAll('[role="listbox"] button')
    expect(options.length).toBeGreaterThanOrEqual(2)

    // Click outside closes dropdown
    document.body.click()
    await flushPromises()
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    // Reopen and press Escape to close
    await input.trigger('focus')
    await input.trigger('keydown.escape')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    // Reopen and select suggestion navigates to detail and clears query
    await input.trigger('focus')
    await wrapper.findAll('[role="listbox"] button')[0].trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/meetings/meet-closed-1')
    expect((input.element as HTMLInputElement).value).toBe('')

    // Free search button at bottom of suggestions also closes dropdown
    await input.setValue('febrero')
    await input.trigger('input')
    const allBtns = wrapper.findAll('[role="listbox"] button')
    await allBtns[allBtns.length - 1].trigger('click')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)

    // Clearing input covers handleSearchInput empty branch & clicking inside container covers contains() false branch
    await input.setValue('')
    await input.trigger('input')
    await input.trigger('click')

    // Search suggestions with active meeting, null-notes meeting matched by date, and empty summary fallback
    store.meetings = [
      ...SAMPLE_MEETINGS,
      {
        id: 'meet-zero-summary',
        date: '2026-01-10T15:00:00Z',
        status: 'closed',
        notes: null,
        created_at: '2026-01-10T14:55:00Z',
        summary: {},
      },
    ]
    vi.advanceTimersByTime(350)
    await flushPromises()
    await input.trigger('focus')
    await input.setValue('2026')
    await input.trigger('input')
    await flushPromises()
    expect(wrapper.find('[role="listbox"]').text()).toContain('Activa')
    expect(wrapper.find('[role="listbox"]').text()).toContain('Cerrada')

    // Loading and error branches on root view
    store.loading = true
    await flushPromises()
    expect(wrapper.find('table').exists()).toBe(false)
    store.loading = false
    store.error = 'Error de conexión'
    await flushPromises()
    expect(wrapper.text()).toContain('Error de conexión')

    wrapper.unmount()
  })
})

