/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PendingPaymentsView from '@/features/pending-payments/views/PendingPaymentsView.vue'
import { pendingPaymentsApi, type PendingPayment } from '@/api/pending-payments.api'

vi.mock('@/api/pending-payments.api', () => ({
  pendingPaymentsApi: {
    getPendingPayments: vi.fn(),
    updatePendingPayment: vi.fn(),
    deletePendingPayment: vi.fn()
  }
}))

vi.mock('@/shared/composables/useToast', () => ({
  useToast: () => ({
    error: vi.fn(),
    success: vi.fn()
  })
}))

function ensureDialogApi() {
  if (typeof HTMLDialogElement === 'undefined') return
  if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  }
  if (typeof HTMLDialogElement.prototype.close !== 'function') {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open')
      const EventCtor = this.ownerDocument?.defaultView?.Event ?? Event
      this.dispatchEvent(new EventCtor('close'))
    }
  }
}

const samplePayments: PendingPayment[] = [
  {
    id: 'pp-1',
    memberId: 'm-1',
    meetingId: 'meet-1',
    type: 'dividend',
    amount: 120000,
    status: 'pending',
    notes: 'Dividendo anual',
    createdAt: '2026-11-20T10:00:00.000Z',
    memberName: 'María Gómez'
  },
  {
    id: 'pp-2',
    memberId: 'm-2',
    meetingId: 'meet-1',
    type: 'loan',
    amount: 500000,
    status: 'paid',
    notes: null,
    createdAt: '2026-11-21T10:00:00.000Z'
  }
]

describe('PendingPaymentsView', () => {
  beforeAll(() => {
    ensureDialogApi()
  })

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('associates filter labels, disambiguates row button aria-labels, and sizes touch targets', async () => {
    vi.mocked(pendingPaymentsApi.getPendingPayments).mockResolvedValue([...samplePayments])

    const wrapper = mount(PendingPaymentsView)
    await flushPromises()

    expect(wrapper.find('label[for="pending-payments-status-filter"]').exists()).toBe(true)
    expect(wrapper.find('select#pending-payments-status-filter').exists()).toBe(true)
    expect(wrapper.find('label[for="pending-payments-type-filter"]').exists()).toBe(true)
    expect(wrapper.find('select#pending-payments-type-filter').exists()).toBe(true)

    expect(wrapper.find('table caption').text()).toBe('Listado de pagos pendientes')

    const editBtnMaria = wrapper.find('button[aria-label="Editar pago de María Gómez"]')
    const deleteBtnMaria = wrapper.find('button[aria-label="Eliminar pago de María Gómez"]')
    expect(editBtnMaria.exists()).toBe(true)
    expect(deleteBtnMaria.exists()).toBe(true)
    expect(editBtnMaria.classes()).toContain('min-h-11')
    expect(editBtnMaria.classes()).toContain('min-w-11')

    const deleteBtnUnknown = wrapper.find(
      'button[aria-label="Eliminar pago de Usuario desconocido"]'
    )
    expect(deleteBtnUnknown.exists()).toBe(true)
    expect(deleteBtnUnknown.attributes('disabled')).toBeDefined()
  })

  it('opens an accessible confirmation modal instead of window.confirm to delete a payment', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
    vi.mocked(pendingPaymentsApi.getPendingPayments).mockResolvedValue([samplePayments[0]])
    vi.mocked(pendingPaymentsApi.deletePendingPayment).mockResolvedValue()

    const wrapper = mount(PendingPaymentsView)
    await flushPromises()

    await wrapper.find('button[aria-label="Eliminar pago de María Gómez"]').trigger('click')
    await flushPromises()

    expect(confirmSpy).not.toHaveBeenCalled()
    const deleteDialog = wrapper.find('#delete-payment-modal')
    expect(deleteDialog.attributes('aria-labelledby')).toBe('delete-payment-dialog-title')
    expect(deleteDialog.text()).toContain('Eliminar pago pendiente')
    expect(deleteDialog.text()).toContain('María Gómez')

    const confirmDeleteBtn = deleteDialog
      .findAll('button')
      .find((b) => b.text().includes('Eliminar pago'))
    expect(confirmDeleteBtn).toBeDefined()

    await confirmDeleteBtn!.trigger('click')
    await flushPromises()

    expect(pendingPaymentsApi.deletePendingPayment).toHaveBeenCalledWith('pp-1')
    expect(wrapper.find('tbody').text()).not.toContain('María Gómez')

    confirmSpy.mockRestore()
  })

  it('shows ErrorMessage with retry button and hides misleading empty table message on error', async () => {
    vi.mocked(pendingPaymentsApi.getPendingPayments)
      .mockRejectedValueOnce(new Error('Fallo de conexión'))
      .mockResolvedValueOnce([samplePayments[0]])

    const wrapper = mount(PendingPaymentsView)
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('No se pudieron cargar los pagos pendientes')
    expect(wrapper.text()).not.toContain('No hay pagos que coincidan con los filtros actuales.')

    const retryBtn = alert.findAll('button').find((b) => b.text().includes('Reintentar'))
    expect(retryBtn).toBeDefined()
    await retryBtn!.trigger('click')
    await flushPromises()

    expect(pendingPaymentsApi.getPendingPayments).toHaveBeenCalledTimes(2)
    expect(wrapper.find('tbody').text()).toContain('María Gómez')
  })

  it('provides an action to clear active filters from the empty state', async () => {
    vi.mocked(pendingPaymentsApi.getPendingPayments).mockResolvedValue([])

    const wrapper = mount(PendingPaymentsView)
    await flushPromises()

    expect(wrapper.text()).toContain('No hay pagos que coincidan con los filtros actuales.')
    const clearBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Ver todos los pagos'))
    expect(clearBtn).toBeDefined()

    await clearBtn!.trigger('click')
    await flushPromises()

    expect(pendingPaymentsApi.getPendingPayments).toHaveBeenLastCalledWith({
      status: undefined,
      type: undefined
    })
  })
})
