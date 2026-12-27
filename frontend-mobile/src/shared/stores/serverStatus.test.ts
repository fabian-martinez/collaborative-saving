/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import axios, { type AxiosResponse } from 'axios';
import {
  useServerStatusStore,
  DEBOUNCE_DELAY_MS,
  ESCAPE_TIMEOUT_MS,
} from './serverStatus';

vi.mock('axios');

describe('frontend-mobile useServerStatusStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should not show overlay for fast requests (< 1.5s)', () => {
    const store = useServerStatusStore();

    store.startRequest();
    vi.advanceTimersByTime(1000);
    expect(store.shouldShowOverlay).toBe(false);

    store.endRequest();
    vi.advanceTimersByTime(1000);
    expect(store.shouldShowOverlay).toBe(false);
    expect(store.pendingRequests).toBe(0);
  });

  it('should show overlay after debounce delay and mark timeout after 45s', () => {
    const store = useServerStatusStore();

    store.startRequest();
    vi.advanceTimersByTime(DEBOUNCE_DELAY_MS);
    expect(store.isDelayed).toBe(true);
    expect(store.shouldShowOverlay).toBe(true);
    expect(store.isTimeout).toBe(false);

    vi.advanceTimersByTime(ESCAPE_TIMEOUT_MS - DEBOUNCE_DELAY_MS);
    expect(store.isTimeout).toBe(true);

    store.endRequest();
    expect(store.shouldShowOverlay).toBe(false);
    expect(store.isTimeout).toBe(false);
  });

  it('should ignore requests marked with skipTracking', () => {
    const store = useServerStatusStore();

    store.startRequest(true);
    vi.advanceTimersByTime(DEBOUNCE_DELAY_MS + 100);
    expect(store.pendingRequests).toBe(0);
    expect(store.shouldShowOverlay).toBe(false);

    store.endRequest(true);
    expect(store.pendingRequests).toBe(0);
  });

  it('should allow dismissing the overlay', () => {
    const store = useServerStatusStore();

    store.startRequest();
    vi.advanceTimersByTime(DEBOUNCE_DELAY_MS);
    expect(store.shouldShowOverlay).toBe(true);

    store.dismiss();
    expect(store.shouldShowOverlay).toBe(false);
  });

  it('should reload window on healthy retry response', async () => {
    const store = useServerStatusStore();
    const reloadMock = vi.fn();
    (globalThis as any).window = {
      location: { reload: reloadMock },
    };

    vi.mocked(axios.get).mockResolvedValueOnce({
      status: 200,
      data: { status: 'ok', uptime: 12, timestamp: '2026-12-27T12:00:00.000Z' },
    } as AxiosResponse);

    await store.retry();

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining('/health'),
      expect.objectContaining({
        timeout: 10000,
        headers: { 'X-Skip-Server-Status': 'true' },
      }),
    );
    expect(reloadMock).toHaveBeenCalledTimes(1);
    expect(store.retryError).toBeNull();
  });

  it('should expose retryError when retry fails', async () => {
    const store = useServerStatusStore();
    const reloadMock = vi.fn();
    (globalThis as any).window = {
      location: { reload: reloadMock },
    };

    vi.mocked(axios.get).mockRejectedValueOnce(new Error('Offline'));

    await store.retry();

    expect(reloadMock).not.toHaveBeenCalled();
    expect(store.isRetrying).toBe(false);
    expect(store.retryError).toBeTruthy();
  });
});
