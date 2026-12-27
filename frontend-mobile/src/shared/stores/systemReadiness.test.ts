/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import axios, { type AxiosResponse } from 'axios';
import {
  useSystemReadinessStore,
  READY_HOLD_DURATION_MS,
  SERVICE_CHECK_TIMEOUT_MS,
  ELAPSED_TICK_MS,
} from './systemReadiness';

vi.mock('axios', async () => {
  const actual = await vi.importActual<typeof import('axios')>('axios');
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      isAxiosError: actual.default.isAxiosError,
    },
  };
});

describe('frontend-mobile useSystemReadinessStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('should initialize in idle state with pending services', () => {
    const store = useSystemReadinessStore();

    expect(store.phase).toBe('idle');
    expect(store.backend.status).toBe('pending');
    expect(store.database.status).toBe('pending');
    expect(store.elapsedSeconds).toBe(0);
    expect(store.shouldShowStartupScreen).toBe(true);
  });

  it('should check backend then database, hold green checks briefly, then become ready', async () => {
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 12, timestamp: '2026-12-27T12:00:00.000Z' },
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 35,
          timestamp: '2026-12-27T12:00:00.035Z',
        },
      } as AxiosResponse);

    const store = useSystemReadinessStore();
    const promise = store.checkServices();

    await vi.advanceTimersByTimeAsync(0);

    expect(axios.get).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/health$/),
      expect.objectContaining({ timeout: SERVICE_CHECK_TIMEOUT_MS }),
    );
    expect(axios.get).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/health\/db$/),
      expect.objectContaining({ timeout: SERVICE_CHECK_TIMEOUT_MS }),
    );
    expect(store.phase).toBe('ready-hold');
    expect(store.backend.status).toBe('ready');
    expect(store.database.status).toBe('ready');
    expect(store.database.latencyMs).toBe(35);

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS);
    expect(await promise).toBe(true);
    expect(store.phase).toBe('ready');
    expect(store.isReady).toBe(true);
    expect(store.shouldShowStartupScreen).toBe(false);
  });

  it('should stop when backend fails and keep database pending', async () => {
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network error'));

    const store = useSystemReadinessStore();
    expect(await store.checkServices()).toBe(false);

    expect(store.phase).toBe('error');
    expect(store.backend.status).toBe('error');
    expect(store.database.status).toBe('pending');
    expect(axios.get).toHaveBeenCalledTimes(1);
  });

  it('should keep backend ready and fail on database check', async () => {
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 12, timestamp: '2026-12-27T12:00:00.000Z' },
      } as AxiosResponse)
      .mockRejectedValueOnce(new Error('DB down'));

    const store = useSystemReadinessStore();
    expect(await store.checkServices()).toBe(false);

    expect(store.phase).toBe('error');
    expect(store.backend.status).toBe('ready');
    expect(store.database.status).toBe('error');
  });

  it('should retry after error and transition to ready', async () => {
    vi.mocked(axios.get)
      .mockRejectedValueOnce(new Error('Cold start'))
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 1, timestamp: '2026-12-27T12:00:00.000Z' },
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 19,
          timestamp: '2026-12-27T12:00:00.019Z',
        },
      } as AxiosResponse);

    const store = useSystemReadinessStore();
    expect(await store.checkServices()).toBe(false);

    const retryPromise = store.retry();
    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS);
    expect(await retryPromise).toBe(true);
    expect(store.phase).toBe('ready');
  });

  it('should track elapsed seconds while checking', async () => {
    let resolveBackend!: (value: AxiosResponse) => void;
    const pendingBackend = new Promise<AxiosResponse>((resolve) => {
      resolveBackend = resolve;
    });

    vi.mocked(axios.get)
      .mockReturnValueOnce(pendingBackend)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', database: 'up', latency_ms: 5, timestamp: '2026-12-27T12:00:02.000Z' },
      } as AxiosResponse);

    const store = useSystemReadinessStore();
    const promise = store.checkServices();

    await vi.advanceTimersByTimeAsync(ELAPSED_TICK_MS * 2);
    expect(store.elapsedSeconds).toBe(2);

    resolveBackend({
      status: 200,
      data: { status: 'ok', uptime: 2, timestamp: '2026-12-27T12:00:02.000Z' },
    } as AxiosResponse);
    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS);
    await promise;

    expect(store.phase).toBe('ready');
  });

  it('should skip HTTP requests when VITE_USE_MOCKS is true', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');

    const store = useSystemReadinessStore();
    const promise = store.checkServices();
    expect(store.phase).toBe('ready-hold');

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS);
    expect(await promise).toBe(true);
    expect(store.phase).toBe('ready');
    expect(axios.get).not.toHaveBeenCalled();
  });
});
