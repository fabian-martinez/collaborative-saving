/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRevaluationSnapshotsTable1797000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.revaluation_snapshots (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        meeting_id uuid NOT NULL UNIQUE REFERENCES public.meetings(id) ON DELETE CASCADE,
        operation_id uuid NOT NULL UNIQUE REFERENCES public.operations(id) ON DELETE CASCADE,
        snapshot_data jsonb NOT NULL,
        created_at timestamp with time zone DEFAULT now() NOT NULL
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS public.revaluation_snapshots;`,
    );
  }
}
