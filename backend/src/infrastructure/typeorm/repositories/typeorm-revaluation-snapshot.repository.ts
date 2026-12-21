/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RevaluationSnapshotRepository } from '@domain/ports/repositories/revaluation-snapshot-repository.port';
import { RevaluationSnapshot as RevaluationSnapshotDomain } from '@domain/entities/revaluation-snapshot.entity';
import { RevaluationSnapshot as RevaluationSnapshotEntity } from '../entities/revaluation-snapshot.entity';
import { RevaluationSnapshotMapper } from '../mappers/revaluation-snapshot.mapper';
import { TransactionManager } from '@domain/ports/services/transaction-manager.port';
import { TRANSACTION_MANAGER } from '@domain/constants/injection-tokens';

@Injectable()
export class TypeOrmRevaluationSnapshotRepository implements RevaluationSnapshotRepository {
  constructor(
    @InjectRepository(RevaluationSnapshotEntity)
    private readonly repo: Repository<RevaluationSnapshotEntity>,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: TransactionManager,
  ) {}

  private getRepository(): Repository<RevaluationSnapshotEntity> {
    const activeQueryRunner = this.transactionManager.getActiveQueryRunner();
    if (activeQueryRunner) {
      return activeQueryRunner.manager.getRepository(
        RevaluationSnapshotEntity,
      ) as Repository<RevaluationSnapshotEntity>;
    }
    return this.repo;
  }

  async findByOperationId(
    operationId: string,
  ): Promise<RevaluationSnapshotDomain | null> {
    const entity = await this.getRepository().findOne({
      where: { operationId },
    });
    return entity ? RevaluationSnapshotMapper.toDomain(entity) : null;
  }

  async findByMeetingId(
    meetingId: string,
  ): Promise<RevaluationSnapshotDomain | null> {
    const entity = await this.getRepository().findOne({
      where: { meetingId },
    });
    return entity ? RevaluationSnapshotMapper.toDomain(entity) : null;
  }

  async save(
    snapshot: RevaluationSnapshotDomain,
  ): Promise<RevaluationSnapshotDomain> {
    const repo = this.getRepository();
    const persistenceData = RevaluationSnapshotMapper.toPersistence(snapshot);
    const saved = await repo.save(repo.create(persistenceData));
    return RevaluationSnapshotMapper.toDomain(saved);
  }
}
