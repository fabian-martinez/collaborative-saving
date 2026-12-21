/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { ApiProperty } from '@nestjs/swagger';
import { MemberDueResponseHttpDto } from './member-due-response-http.dto';

export class MemberNextSettlementResponseHttpDto {
  @ApiProperty({
    description:
      'Settlement context: active_meeting_pending, next_meeting_estimate, or no_active_meeting',
    enum: [
      'active_meeting_pending',
      'next_meeting_estimate',
      'no_active_meeting',
    ],
    example: 'next_meeting_estimate',
  })
  settlement_context:
    | 'active_meeting_pending'
    | 'next_meeting_estimate'
    | 'no_active_meeting';

  @ApiProperty({
    description: 'Whether an active meeting currently exists',
    example: true,
  })
  has_active_meeting: boolean;

  @ApiProperty({
    description:
      'Whether the member has already paid their monthly settlement in the active meeting',
    example: true,
  })
  has_paid_in_active_meeting: boolean;

  @ApiProperty({
    description:
      'True when the returned dues represent an estimate for the next meeting rather than a pending active meeting settlement',
    example: true,
  })
  is_estimate: boolean;

  @ApiProperty({
    description: 'UUID of the active meeting if one exists, otherwise null',
    nullable: true,
    type: String,
    example: '660e8400-e29b-41d4-a716-446655440001',
  })
  active_meeting_id: string | null;

  @ApiProperty({
    description: 'ISO date of the active meeting if one exists, otherwise null',
    nullable: true,
    type: String,
    example: '2026-12-21T18:00:00.000Z',
  })
  active_meeting_date: string | null;

  @ApiProperty({
    description:
      'Total settlement amount across all dues (including insurance)',
    example: 185000,
  })
  total_amount: number;

  @ApiProperty({
    description:
      'Itemized dues for the settlement (mandatory contributions, stock fees, loan payments, and debt insurance)',
    type: [MemberDueResponseHttpDto],
  })
  dues: MemberDueResponseHttpDto[];
}
