/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { RevaluationSnapshotMapper } from './revaluation-snapshot.mapper';
import { RevaluationSnapshot as RevaluationSnapshotDomain } from '@domain/entities/revaluation-snapshot.entity';
import { RevaluationSnapshot as RevaluationSnapshotEntity } from '../entities/revaluation-snapshot.entity';
import type { RevaluationCalculationResult } from '@domain/services/asset-revaluation.service';

describe('RevaluationSnapshotMapper', () => {
  const snapshotData: RevaluationCalculationResult = {
    totalContributions: 100000,
    totalInterest: 50000,
    totalToDistribute: 150000,
    details: [
      {
        stockId: 'stock-1',
        type: 'Ordinaria',
        isGuaranteed: false,
        totalShares: 10,
        previousValue: 100000,
        growthFromContributions: 10000,
        growthFromInterest: 5000,
        totalGrowthPerShare: 15000,
        estimatedGrowthFromContributions: 10000,
        newValue: 115000,
        dividendsGenerated: 0,
      },
    ],
    totalMandatoryContributions: 20000,
    mandatoryContributionsByType: [
      { mandatoryContributionId: 'mc-1', total: 20000 },
    ],
  };

  it('should map persistence entity to domain entity', () => {
    const entity = {
      id: 'snap-1',
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
      createdAt: new Date('2026-12-20T18:00:00.000Z'),
    } as RevaluationSnapshotEntity;

    const domain = RevaluationSnapshotMapper.toDomain(entity);

    expect(domain).toBeInstanceOf(RevaluationSnapshotDomain);
    expect(domain.id).toBe('snap-1');
    expect(domain.meetingId).toBe('meeting-1');
    expect(domain.operationId).toBe('op-1');
    expect(domain.snapshotData).toEqual(snapshotData);
  });

  it('should map domain entity to persistence payload', () => {
    const domain = RevaluationSnapshotDomain.create({
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
    });

    const persistence = RevaluationSnapshotMapper.toPersistence(domain);

    expect(persistence.id).toBe(domain.id);
    expect(persistence.meetingId).toBe('meeting-1');
    expect(persistence.operationId).toBe('op-1');
    expect(persistence.snapshotData).toEqual(snapshotData);
  });
});
