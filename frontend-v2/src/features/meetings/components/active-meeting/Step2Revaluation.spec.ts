/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Step2Revaluation from './Step2Revaluation.vue'
import { useActiveMeetingStore } from '../../stores/activeMeeting'
import { meetingsApi, type RevaluationResponse } from '@/api/meetings.api'
import { contributionsApi } from '@/api/contributions.api'

vi.mock('@/api/meetings.api', () => ({
  meetingsApi: {
    getRevaluationPreview: vi.fn(),
    confirmRevaluation: vi.fn(),
  },
}))

vi.mock('@/api/contributions.api', () => ({
  contributionsApi: {
    getContributions: vi.fn(),
    getContributionById: vi.fn(),
  },
}))

vi.mock('@/shared/composables/useToast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}))

const sampleRevaluation = (
  status: 'preview' | 'executed'
): RevaluationResponse => ({
  total_contributions: 500000,
  total_interest: 120000,
  total_to_distribute: 620000,
  details: [
    {
      stock_id: 'stock-1',
      type: 'Acción Ordinaria',
      is_guaranteed: false,
      total_shares: 20,
      previous_value: 500000,
      growth_from_contributions: 25000,
      growth_from_interest: 6000,
      total_growth_per_share: 31000,
      estimated_growth_from_contributions: 25000,
      new_value: 531000,
    },
  ],
  total_mandatory_contributions: 0,
  mandatory_contributions_by_type: [],
  status,
  ...(status === 'executed'
    ? {
        executed_at: '2026-12-20T18:30:00.000Z',
        operation_id: 'op-reval-1',
      }
    : {}),
})

describe('Step2Revaluation.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(contributionsApi.getContributions).mockResolvedValue([])
  })

  it('hydrates store.revaluationExecuted and renders snapshot banner when backend returns executed status', async () => {
    const store = useActiveMeetingStore()
    store.meeting = {
      id: 'meeting-1',
      date: '2026-12-20T18:00:00.000Z',
      status: 'active',
      notes: null,
      created_at: '2026-12-20T18:00:00.000Z',
    }
    store.revaluationExecuted = false

    vi.mocked(meetingsApi.getRevaluationPreview).mockResolvedValue(
      sampleRevaluation('executed')
    )

    const wrapper = mount(Step2Revaluation)
    await flushPromises()

    expect(store.revaluationExecuted).toBe(true)
    expect(wrapper.text()).toContain('Snapshot Ejecutado')
    expect(wrapper.text()).toContain('Revalorización confirmada:')

    const buttons = wrapper.findAll('button')
    const confirmBtn = buttons.find((b) =>
      b.text().includes('Revalorización Ejecutada (Snapshot Guardado)')
    )
    const nextBtn = buttons.find((b) =>
      b.text().includes('Siguiente Paso: Compra Acciones')
    )
    const draftBtn = buttons.find((b) =>
      b.text().includes('Guardar Borrador')
    )

    expect(confirmBtn?.attributes('disabled')).toBeDefined()
    expect(nextBtn?.attributes('disabled')).toBeUndefined()
    expect(draftBtn).toBeUndefined()
  })

  it('updates previewData with executed snapshot when confirming revaluation', async () => {
    const store = useActiveMeetingStore()
    store.meeting = {
      id: 'meeting-1',
      date: '2026-12-20T18:00:00.000Z',
      status: 'active',
      notes: null,
      created_at: '2026-12-20T18:00:00.000Z',
    }

    vi.mocked(meetingsApi.getRevaluationPreview).mockResolvedValue(
      sampleRevaluation('preview')
    )
    vi.mocked(meetingsApi.confirmRevaluation).mockResolvedValue(
      sampleRevaluation('executed')
    )

    const wrapper = mount(Step2Revaluation)
    await flushPromises()

    expect(store.revaluationExecuted).toBe(false)

    const confirmBtn = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Confirmar y Ejecutar Revalorización'))
    expect(confirmBtn).toBeDefined()
    expect(confirmBtn?.attributes('disabled')).toBeUndefined()

    await confirmBtn!.trigger('click')
    await flushPromises()

    // Should open explicit confirmation modal without calling API yet
    expect(meetingsApi.confirmRevaluation).not.toHaveBeenCalled()
    const modalConfirmBtn = wrapper.find('[data-test="revaluation-confirm-btn"]')
    expect(modalConfirmBtn.exists()).toBe(true)

    await modalConfirmBtn.trigger('click')
    await flushPromises()

    expect(meetingsApi.confirmRevaluation).toHaveBeenCalledWith('meeting-1')
    expect(store.revaluationExecuted).toBe(true)
    expect(wrapper.text()).toContain('Snapshot Ejecutado')
  })
})
