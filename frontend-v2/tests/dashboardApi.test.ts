/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { dashboardApi } from '@/features/dashboard/api/dashboard.api'
import apiClient from '@/api/client'
import { meetingsApi } from '@/api/meetings.api'
import type { Meeting } from '@/api/meetings.api'

vi.mock('@/api/client', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@/api/meetings.api', () => ({
  meetingsApi: {
    getActiveMeeting: vi.fn(),
  },
}))

describe('dashboardApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getDashboardMetrics', () => {
    it('fetches dashboard metrics from real API endpoint when USE_MOCKS is false', async () => {
      const mockData = {
        active_members: { count: 10, total: 12, change_percent: 2 },
        total_stocks: { count: 100, value: 5000, change_percent: 5 },
        active_loans: { count: 4, in_portfolio: true },
        total_portfolio: { value: 20000 },
        overdue_portfolio: { value: 1000, percent_of_total: 5 },
        monthly_collected: { value: 1500, change_percent: 10 },
      }

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockData })

      const result = await dashboardApi.getDashboardMetrics()

      expect(apiClient.get).toHaveBeenCalledWith('/v2/dashboard/metrics')
      expect(result).toEqual(mockData)
    })
  })

  describe('getRecentActivity', () => {
    it('should call apiClient.get when USE_MOCKS is false', async () => {
      const mockActivities = [
        {
          id: '1',
          type: 'MANDATORY_CONTRIBUTION',
          description: 'Aporte mensual',
          amount: 150000,
          timestamp: '2024-03-01T10:00:00Z',
          member_name: 'María González',
        },
      ]

      vi.mocked(apiClient.get).mockResolvedValue({ data: mockActivities })

      const result = await dashboardApi.getRecentActivity()

      expect(apiClient.get).toHaveBeenCalledWith('/v2/dashboard/recent-activity')
      expect(result).toEqual(mockActivities)
    })
  })

  describe('getNextMeeting', () => {
    it('maps active meeting correctly when active meeting exists', async () => {
      const mockActiveMeeting: Meeting = {
        id: 'meeting-123',
        date: '2024-05-20T10:00:00Z',
        status: 'active',
        notes: 'Reunión de mayo',
        created_at: '2024-05-20T10:00:00Z',
        summary: {
          participants_count: 15,
          total_stock_investment: 1500000,
          total_loans: 3,
        },
      }

      vi.mocked(meetingsApi.getActiveMeeting).mockResolvedValue(mockActiveMeeting)

      const result = await dashboardApi.getNextMeeting()

      expect(meetingsApi.getActiveMeeting).toHaveBeenCalledTimes(1)
      expect(result).toEqual({
        id: 'meeting-123',
        date: '2024-05-20T10:00:00Z',
        participants: 15,
        stock_value: 1500000,
        active_loans: 3,
      })
    })

    it('handles active meeting without summary gracefully using defaults', async () => {
      const mockActiveMeeting: Meeting = {
        id: 'meeting-456',
        date: '2024-06-01T10:00:00Z',
        status: 'active',
        notes: null,
        created_at: '2024-06-01T10:00:00Z',
      }

      vi.mocked(meetingsApi.getActiveMeeting).mockResolvedValue(mockActiveMeeting)

      const result = await dashboardApi.getNextMeeting()

      expect(result).toEqual({
        id: 'meeting-456',
        date: '2024-06-01T10:00:00Z',
        participants: 0,
        stock_value: 0,
        active_loans: 0,
      })
    })

    it('returns null when getActiveMeeting throws or fails (e.g., 404 No Active Meeting)', async () => {
      vi.mocked(meetingsApi.getActiveMeeting).mockRejectedValue(new Error('No active meeting'))

      const result = await dashboardApi.getNextMeeting()

      expect(result).toBeNull()
    })
  })
})
