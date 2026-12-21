/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Meeting } from './meeting.entity';
import { Operation } from './operation.entity';
import type { RevaluationCalculationResult } from '@domain/services/asset-revaluation.service';

@Entity({ name: 'revaluation_snapshots' })
export class RevaluationSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'meeting_id', unique: true })
  meetingId: string;

  @Column({ type: 'uuid', name: 'operation_id', unique: true })
  operationId: string;

  @Column({ type: 'jsonb', name: 'snapshot_data' })
  snapshotData: RevaluationCalculationResult;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => Meeting)
  @JoinColumn({ name: 'meeting_id' })
  meeting: Meeting;

  @ManyToOne(() => Operation)
  @JoinColumn({ name: 'operation_id' })
  operation: Operation;
}
