/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { Repository } from 'typeorm';
import { TypeOrmRevaluationSnapshotRepository } from './typeorm-revaluation-snapshot.repository';
import { RevaluationSnapshot as RevaluationSnapshotEntity } from '../entities/revaluation-snapshot.entity';
import { RevaluationSnapshot as RevaluationSnapshotDomain } from '@domain/entities/revaluation-snapshot.entity';
import { TransactionManager } from '@domain/ports/services/transaction-manager.port';
import type { RevaluationCalculationResult } from '@domain/services/asset-revaluation.service';

describe('TypeOrmRevaluationSnapshotRepository', () => {
  let repository: TypeOrmRevaluationSnapshotRepository;
  let typeOrmRepo: jest.Mocked<Repository<RevaluationSnapshotEntity>>;
  let transactionManager: jest.Mocked<TransactionManager>;

  const snapshotData: RevaluationCalculationResult = {
    totalContributions: 100000,
    totalInterest: 50000,
    totalToDistribute: 150000,
    details: [],
    totalMandatoryContributions: 0,
    mandatoryContributionsByType: [],
  };

  beforeEach(() => {
    typeOrmRepo = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    } as unknown as jest.Mocked<Repository<RevaluationSnapshotEntity>>;

    transactionManager = {
      execute: jest.fn(),
      getActiveQueryRunner: jest.fn().mockReturnValue(null),
    };

    repository = new TypeOrmRevaluationSnapshotRepository(
      typeOrmRepo,
      transactionManager,
    );
  });

  it('should find snapshot by operationId', async () => {
    const entity = {
      id: 'snap-1',
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
      createdAt: new Date('2026-12-20T18:00:00.000Z'),
    } as RevaluationSnapshotEntity;
    typeOrmRepo.findOne.mockResolvedValue(entity);

    const result = await repository.findByOperationId('op-1');

    expect(result).toBeInstanceOf(RevaluationSnapshotDomain);
    expect(result?.operationId).toBe('op-1');
  });

  it('should return null when snapshot is not found by operationId', async () => {
    typeOrmRepo.findOne.mockResolvedValue(null);

    const result = await repository.findByOperationId('missing-op');

    expect(result).toBeNull();
  });

  it('should find snapshot by meetingId', async () => {
    const entity = {
      id: 'snap-1',
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
      createdAt: new Date('2026-12-20T18:00:00.000Z'),
    } as RevaluationSnapshotEntity;
    typeOrmRepo.findOne.mockResolvedValue(entity);

    const result = await repository.findByMeetingId('meeting-1');

    expect(result).toBeInstanceOf(RevaluationSnapshotDomain);
    expect(result?.meetingId).toBe('meeting-1');
  });

  it('should return null when snapshot is not found by meetingId', async () => {
    typeOrmRepo.findOne.mockResolvedValue(null);

    const result = await repository.findByMeetingId('missing-meeting');

    expect(result).toBeNull();
  });

  it('should save snapshot using default repository when no active transaction exists', async () => {
    typeOrmRepo.create.mockImplementation(
      (data) => data as RevaluationSnapshotEntity,
    );
    typeOrmRepo.save.mockImplementation((entity) =>
      Promise.resolve(entity as RevaluationSnapshotEntity),
    );

    const domain = RevaluationSnapshotDomain.create({
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
    });

    const saved = await repository.save(domain);

    expect(saved).toBeInstanceOf(RevaluationSnapshotDomain);
    expect(saved.operationId).toBe('op-1');
  });

  it('should save snapshot using active transaction query runner when present', async () => {
    const txRepo = {
      create: jest.fn((data) => data as RevaluationSnapshotEntity),
      save: jest.fn((entity) => Promise.resolve(entity)),
    };
    transactionManager.getActiveQueryRunner.mockReturnValue({
      manager: {
        getRepository: jest.fn().mockReturnValue(txRepo),
      },
    } as never);

    const domain = RevaluationSnapshotDomain.create({
      meetingId: 'meeting-1',
      operationId: 'op-1',
      snapshotData,
    });

    const saved = await repository.save(domain);

    expect(saved).toBeInstanceOf(RevaluationSnapshotDomain);
    expect(saved.meetingId).toBe('meeting-1');
    expect(txRepo.save).toHaveBeenCalledTimes(1);
  });
});
