/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { RevaluationSnapshot as RevaluationSnapshotDomain } from '@domain/entities/revaluation-snapshot.entity';
import { RevaluationSnapshot as RevaluationSnapshotEntity } from '../entities/revaluation-snapshot.entity';

export class RevaluationSnapshotMapper {
  static toDomain(
    persistence: RevaluationSnapshotEntity,
  ): RevaluationSnapshotDomain {
    return RevaluationSnapshotDomain.fromPersistence({
      id: persistence.id,
      meeting_id: persistence.meetingId,
      operation_id: persistence.operationId,
      snapshot_data: persistence.snapshotData,
      created_at: persistence.createdAt,
    });
  }

  static toPersistence(
    domain: RevaluationSnapshotDomain,
  ): Partial<RevaluationSnapshotEntity> {
    return {
      id: domain.id,
      meetingId: domain.meetingId,
      operationId: domain.operationId,
      snapshotData: domain.snapshotData,
      createdAt: domain.createdAt,
    };
  }
}
