/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import EditPendingPaymentModal from '@/features/pending-payments/components/EditPendingPaymentModal.vue'
import { usePendingPaymentsStore } from '@/features/pending-payments/stores/pendingPaymentsStore'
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

const samplePayment: PendingPayment = {
  id: 'pp-1',
  memberId: 'm-1',
  meetingId: 'meet-1',
  type: 'dividend',
  amount: 50000,
  status: 'pending',
  notes: 'Pago inicial',
  createdAt: '2026-11-20T10:00:00.000Z',
  memberName: 'María Gómez'
}

describe('EditPendingPaymentModal', () => {
  beforeAll(() => {
    ensureDialogApi()
  })

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('associates labels, exposes aria-labelledby, and renders clean Spanish status options', () => {
    const wrapper = mount(EditPendingPaymentModal, {
      props: {
        modalId: 'edit-payment-modal',
        payment: samplePayment
      }
    })

    const dialog = wrapper.find('dialog')
    expect(dialog.attributes('aria-labelledby')).toBe('edit-payment-modal-title')
    expect(wrapper.find('#edit-payment-modal-title').text()).toBe('Editar Pago Pendiente')
    expect(wrapper.find('button[aria-label="Cerrar modal"]').exists()).toBe(true)

    expect(wrapper.find('label[for="edit-payment-modal-amount"]').exists()).toBe(true)
    expect(wrapper.find('input#edit-payment-modal-amount').exists()).toBe(true)
    expect(wrapper.find('label[for="edit-payment-modal-status"]').exists()).toBe(true)
    expect(wrapper.find('select#edit-payment-modal-status').exists()).toBe(true)
    expect(wrapper.find('label[for="edit-payment-modal-notes"]').exists()).toBe(true)
    expect(wrapper.find('textarea#edit-payment-modal-notes').exists()).toBe(true)

    const optionTexts = wrapper
      .findAll('#edit-payment-modal-status option')
      .map((o) => o.text())
    expect(optionTexts).toEqual(['Pendiente', 'Aprobado', 'Rechazado', 'Pagado'])
  })

  it('shows inline validation error when amount is <= 0 and avoids calling store', async () => {
    const store = usePendingPaymentsStore()
    const updateSpy = vi.spyOn(store, 'updatePayment').mockResolvedValue()

    const wrapper = mount(EditPendingPaymentModal, {
      props: {
        modalId: 'edit-payment-modal',
        payment: samplePayment
      }
    })

    ;(wrapper.vm as unknown as { open: () => void }).open()
    await flushPromises()

    const amountInput = wrapper.find('#edit-payment-modal-amount')
    await amountInput.setValue(0)
    await wrapper.find('form').trigger('submit.prevent')

    expect(updateSpy).not.toHaveBeenCalled()
    expect(amountInput.attributes('aria-invalid')).toBe('true')
    expect(amountInput.attributes('aria-describedby')).toBe('edit-payment-modal-amount-error')
    expect(wrapper.find('#edit-payment-modal-amount-error').text()).toBe(
      'Ingresa un monto mayor a 0.'
    )
  })

  it('submits trimmed data and notifies updated and close on success', async () => {
    vi.mocked(pendingPaymentsApi.updatePendingPayment).mockResolvedValue()
    const onClose = vi.fn()
    const onUpdated = vi.fn()

    const wrapper = mount(EditPendingPaymentModal, {
      props: {
        modalId: 'edit-payment-modal',
        payment: samplePayment,
        onClose,
        onUpdated
      }
    })

    ;(wrapper.vm as unknown as { open: () => void }).open()
    await flushPromises()

    await wrapper.find('#edit-payment-modal-amount').setValue(75000)
    await wrapper.find('#edit-payment-modal-status').setValue('approved')
    await wrapper.find('#edit-payment-modal-notes').setValue('  Aprobado en reunión  ')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(pendingPaymentsApi.updatePendingPayment).toHaveBeenCalledWith('pp-1', {
      amount: 75000,
      status: 'approved',
      notes: 'Aprobado en reunión'
    })
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onUpdated).toHaveBeenCalledTimes(1)
  })

  it('renders an inline alert when updatePayment fails', async () => {
    const store = usePendingPaymentsStore()
    vi.spyOn(store, 'updatePayment').mockRejectedValue(new Error('Error de red al actualizar'))
    const onUpdated = vi.fn()

    const wrapper = mount(EditPendingPaymentModal, {
      props: {
        modalId: 'edit-payment-modal',
        payment: samplePayment,
        onUpdated
      }
    })

    ;(wrapper.vm as unknown as { open: () => void }).open()
    await flushPromises()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('Error de red al actualizar')
    expect(onUpdated).not.toHaveBeenCalled()
  })
})
