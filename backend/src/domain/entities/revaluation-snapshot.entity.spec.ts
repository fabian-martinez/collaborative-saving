/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { RevaluationSnapshot } from './revaluation-snapshot.entity';
import type { RevaluationCalculationResult } from '../services/asset-revaluation.service';

describe('RevaluationSnapshot', () => {
  const sampleData: RevaluationCalculationResult = {
    totalContributions: 500000,
    totalInterest: 150000,
    totalToDistribute: 650000,
    details: [
      {
        stockId: 'stock-1',
        type: 'Ordinaria',
        isGuaranteed: false,
        totalShares: 20,
        previousValue: 500000,
        growthFromContributions: 25000,
        growthFromInterest: 7500,
        totalGrowthPerShare: 32500,
        estimatedGrowthFromContributions: 25000,
        newValue: 532500,
      },
    ],
    totalMandatoryContributions: 100000,
    mandatoryContributionsByType: [
      { mandatoryContributionId: 'mc-1', total: 100000 },
    ],
  };

  it('should create an immutable snapshot and deep-clone snapshotData', () => {
    const snapshot = RevaluationSnapshot.create({
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData: sampleData,
    });

    expect(snapshot.id).toBeDefined();
    expect(snapshot.meetingId).toBe('meeting-1');
    expect(snapshot.operationId).toBe('op-1');
    expect(snapshot.snapshotData).toEqual(sampleData);

    // Mutating returned snapshotData must not mutate internal state
    const retrieved = snapshot.snapshotData;
    retrieved.details[0].totalShares = 999;
    expect(snapshot.snapshotData.details[0].totalShares).toBe(20);
  });

  it('should reconstruct from persistence', () => {
    const snapshot = RevaluationSnapshot.fromPersistence({
      id: 'snap-1',
      meeting_id: 'meeting-1',
      operation_id: 'op-1',
      snapshot_data: sampleData,
      created_at: '2026-12-20T18:00:00.000Z',
    });

    expect(snapshot.id).toBe('snap-1');
    expect(snapshot.createdAt).toBeInstanceOf(Date);
    expect(snapshot.snapshotData).toEqual(sampleData);
  });

  it('should throw when required identifiers are missing', () => {
    expect(() =>
      RevaluationSnapshot.create({
        meetingId: '',
        operationId: 'op-1',
        snapshotData: sampleData,
      }),
    ).toThrow('RevaluationSnapshot meetingId is required');

    expect(() =>
      RevaluationSnapshot.create({
        meetingId: 'meeting-1',
        operationId: '',
        snapshotData: sampleData,
      }),
    ).toThrow('RevaluationSnapshot operationId is required');
  });
});
