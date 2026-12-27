import {
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface DatabaseHealthResponseDto {
  status: 'ok';
  database: 'up';
  latency_ms: number;
  timestamp: string;
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async checkDatabaseHealth(): Promise<DatabaseHealthResponseDto> {
    const start = Date.now();
    const timestamp = new Date().toISOString();

    if (!this.dataSource) {
      this.logger.error('Database health check failed: DataSource unavailable');
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        latency_ms: 0,
        timestamp,
        message: 'Database connection unavailable',
      });
    }

    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ok',
        database: 'up',
        latency_ms: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
    } catch {
      this.logger.error('Database health check failed');
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        latency_ms: Date.now() - start,
        timestamp: new Date().toISOString(),
        message: 'Database connection unavailable',
      });
    }
  }
}
