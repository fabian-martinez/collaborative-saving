/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { MemberDueResponseDto } from './member-due-response.dto';

export type SettlementContext =
  | 'active_meeting_pending'
  | 'next_meeting_estimate'
  | 'no_active_meeting';

export interface MemberNextSettlementResponseDto {
  settlementContext: SettlementContext;
  hasActiveMeeting: boolean;
  hasPaidInActiveMeeting: boolean;
  isEstimate: boolean;
  activeMeetingId: string | null;
  activeMeetingDate: Date | null;
  totalAmount: number;
  dues: MemberDueResponseDto[];
}
