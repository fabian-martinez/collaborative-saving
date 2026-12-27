import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  let mockQuery: jest.Mock;

  beforeEach(async () => {
    mockQuery = jest.fn();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: getDataSourceToken(),
          useValue: { query: mockQuery },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  describe('health', () => {
    it('should return 200 OK structure with status ok, uptime number, and ISO timestamp', () => {
      const result = appController.getHealth();

      expect(result).toBeDefined();
      expect(result.status).toBe('ok');
      expect(typeof result.uptime).toBe('number');
      expect(result.uptime).toBeGreaterThanOrEqual(0);
      expect(typeof result.timestamp).toBe('string');
      expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });
  });

  describe('health/db', () => {
    it('should return ok status with database up and latency_ms when SELECT 1 succeeds', async () => {
      mockQuery.mockResolvedValueOnce([{ '?column?': 1 }]);

      const result = await appController.getDatabaseHealth();

      expect(mockQuery).toHaveBeenCalledWith('SELECT 1');
      expect(result.status).toBe('ok');
      expect(result.database).toBe('up');
      expect(typeof result.latency_ms).toBe('number');
      expect(result.latency_ms).toBeGreaterThanOrEqual(0);
      expect(typeof result.timestamp).toBe('string');
      expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });

    it('should throw ServiceUnavailableException without leaking raw database error when SELECT 1 fails', async () => {
      mockQuery.mockRejectedValueOnce(
        new Error('password authentication failed for user secret_user'),
      );

      let caughtError: unknown;
      try {
        await appController.getDatabaseHealth();
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeInstanceOf(ServiceUnavailableException);
      const response = (
        caughtError as ServiceUnavailableException
      ).getResponse() as Record<string, unknown>;
      expect(response.status).toBe('error');
      expect(response.database).toBe('down');
      expect(response.message).toBe('Database connection unavailable');
      expect(typeof response.latency_ms).toBe('number');
      expect(typeof response.timestamp).toBe('string');
      expect(JSON.stringify(response)).not.toContain('secret_user');
      expect(JSON.stringify(response)).not.toContain('password');
    });

    it('should throw ServiceUnavailableException when DataSource is not provided', async () => {
      const standaloneService = new AppService();

      let caughtError: unknown;
      try {
        await standaloneService.checkDatabaseHealth();
      } catch (err) {
        caughtError = err;
      }

      expect(caughtError).toBeInstanceOf(ServiceUnavailableException);
      const response = (
        caughtError as ServiceUnavailableException
      ).getResponse() as Record<string, unknown>;
      expect(response.status).toBe('error');
      expect(response.database).toBe('down');
      expect(response.latency_ms).toBe(0);
      expect(response.message).toBe('Database connection unavailable');
      expect(typeof response.timestamp).toBe('string');
    });
  });
});
