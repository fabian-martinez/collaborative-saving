/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useMemberDetailStore } from './memberDetail'
import { membersApi } from '@/api/members.api'

vi.mock('@/api/members.api', () => ({
  membersApi: {
    getMemberNextSettlement: vi.fn(),
  },
}))

vi.mock('@/api/ledger.api', () => ({
  ledgerApi: {
    getLedgerEntries: vi.fn(),
  },
}))

describe('useMemberDetailStore - fetchDues (next settlement)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('populates dues, insurance, and next_meeting_estimate state when member already paid in active meeting', async () => {
    const store = useMemberDetailStore()

    vi.mocked(membersApi.getMemberNextSettlement).mockResolvedValue({
      settlement_context: 'next_meeting_estimate',
      has_active_meeting: true,
      has_paid_in_active_meeting: true,
      is_estimate: true,
      active_meeting_id: 'meet-1',
      active_meeting_date: '2026-12-20T18:00:00.000Z',
      total_amount: 178500,
      dues: [
        { type: 'mandatory_contribution', description: 'Solidaridad', amount: 10000 },
        { type: 'stock_fee', description: 'Acción Ordinaria', amount: 50000 },
        {
          type: 'loan_payment',
          description: 'Cuota préstamo: corriente',
          amount: 118000,
          reference_id: 'loan-1',
          details: { principal: 100000, interest: 18000, outstanding_balance: 900000 },
        },
        { type: 'insurance', description: 'Seguro de deuda', amount: 500 },
      ],
    })

    await store.fetchDues('member-1')

    expect(membersApi.getMemberNextSettlement).toHaveBeenCalledWith('member-1')
    expect(store.settlementContext).toBe('next_meeting_estimate')
    expect(store.hasPaidInActiveMeeting).toBe(true)
    expect(store.isNextMeetingEstimate).toBe(true)
    expect(store.dues).toHaveLength(4)
    expect(store.totalPendingDues).toBe(178500)
  })

  it('exposes active_meeting_pending when member has not paid in active meeting', async () => {
    const store = useMemberDetailStore()

    vi.mocked(membersApi.getMemberNextSettlement).mockResolvedValue({
      settlement_context: 'active_meeting_pending',
      has_active_meeting: true,
      has_paid_in_active_meeting: false,
      is_estimate: false,
      active_meeting_id: 'meet-1',
      active_meeting_date: '2026-12-20T18:00:00.000Z',
      total_amount: 60000,
      dues: [
        { type: 'mandatory_contribution', description: 'Solidaridad', amount: 10000 },
        { type: 'stock_fee', description: 'Acción Ordinaria', amount: 50000 },
      ],
    })

    await store.fetchDues('member-1')

    expect(store.settlementContext).toBe('active_meeting_pending')
    expect(store.hasPaidInActiveMeeting).toBe(false)
    expect(store.isNextMeetingEstimate).toBe(false)
    expect(store.totalPendingDues).toBe(60000)
  })
})
