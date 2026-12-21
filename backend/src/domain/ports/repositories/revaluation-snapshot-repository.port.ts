/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { RevaluationSnapshot } from '../../entities/revaluation-snapshot.entity';

export interface RevaluationSnapshotRepository {
  findByOperationId(operationId: string): Promise<RevaluationSnapshot | null>;
  findByMeetingId(meetingId: string): Promise<RevaluationSnapshot | null>;
  save(snapshot: RevaluationSnapshot): Promise<RevaluationSnapshot>;
}
