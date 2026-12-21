/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { randomUUID } from 'crypto';
import type { RevaluationCalculationResult } from '../services/asset-revaluation.service';

export class RevaluationSnapshot {
  constructor(
    public readonly id: string,
    private readonly _meetingId: string,
    private readonly _operationId: string,
    private readonly _snapshotData: RevaluationCalculationResult,
    private readonly _createdAt: Date,
  ) {
    this.validateInvariants();
  }

  static create(data: {
    meetingId: string;
    operationId: string;
    snapshotData: RevaluationCalculationResult;
  }): RevaluationSnapshot {
    return new RevaluationSnapshot(
      randomUUID(),
      data.meetingId,
      data.operationId,
      RevaluationSnapshot.cloneSnapshotData(data.snapshotData),
      new Date(),
    );
  }

  static fromPersistence(data: {
    id: string;
    meeting_id: string;
    operation_id: string;
    snapshot_data: RevaluationCalculationResult;
    created_at: Date | string;
  }): RevaluationSnapshot {
    return new RevaluationSnapshot(
      data.id,
      data.meeting_id,
      data.operation_id,
      RevaluationSnapshot.cloneSnapshotData(data.snapshot_data),
      typeof data.created_at === 'string'
        ? new Date(data.created_at)
        : data.created_at,
    );
  }

  private static cloneSnapshotData(
    data: RevaluationCalculationResult,
  ): RevaluationCalculationResult {
    return {
      totalContributions: Number(data.totalContributions) || 0,
      totalInterest: Number(data.totalInterest) || 0,
      totalToDistribute: Number(data.totalToDistribute) || 0,
      details: (data.details || []).map((detail) => ({
        stockId: detail.stockId,
        type: detail.type,
        isGuaranteed: Boolean(detail.isGuaranteed),
        totalShares: Number(detail.totalShares) || 0,
        previousValue: Number(detail.previousValue) || 0,
        growthFromContributions: Number(detail.growthFromContributions) || 0,
        growthFromInterest: Number(detail.growthFromInterest) || 0,
        totalGrowthPerShare: Number(detail.totalGrowthPerShare) || 0,
        estimatedGrowthFromContributions:
          Number(detail.estimatedGrowthFromContributions) || 0,
        newValue: Number(detail.newValue) || 0,
        ...(detail.dividendsGenerated !== undefined
          ? { dividendsGenerated: Number(detail.dividendsGenerated) }
          : {}),
      })),
      totalMandatoryContributions:
        Number(data.totalMandatoryContributions) || 0,
      mandatoryContributionsByType: (
        data.mandatoryContributionsByType || []
      ).map((item) => ({
        mandatoryContributionId: item.mandatoryContributionId,
        total: Number(item.total) || 0,
      })),
    };
  }

  private validateInvariants(): void {
    if (!this._meetingId) {
      throw new Error('RevaluationSnapshot meetingId is required');
    }
    if (!this._operationId) {
      throw new Error('RevaluationSnapshot operationId is required');
    }
    if (!this._snapshotData || !Array.isArray(this._snapshotData.details)) {
      throw new Error(
        'RevaluationSnapshot snapshotData with details is required',
      );
    }
  }

  get meetingId(): string {
    return this._meetingId;
  }

  get operationId(): string {
    return this._operationId;
  }

  get snapshotData(): RevaluationCalculationResult {
    return RevaluationSnapshot.cloneSnapshotData(this._snapshotData);
  }

  get createdAt(): Date {
    return this._createdAt;
  }
}
