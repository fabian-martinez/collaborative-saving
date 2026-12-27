/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import axios, { AxiosError, type AxiosResponse } from 'axios'
import {
  useSystemReadinessStore,
  READY_HOLD_DURATION_MS,
  SERVICE_CHECK_TIMEOUT_MS,
  ELAPSED_TICK_MS
} from '../src/shared/stores/systemReadiness'

vi.mock('axios', async () => {
  const actual = await vi.importActual<typeof import('axios')>('axios')
  return {
    ...actual,
    default: {
      ...actual.default,
      get: vi.fn(),
      isAxiosError: actual.default.isAxiosError
    }
  }
})

describe('useSystemReadinessStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('should initialize with idle and pending service states', () => {
    const store = useSystemReadinessStore()

    expect(store.phase).toBe('idle')
    expect(store.backend.status).toBe('pending')
    expect(store.database.status).toBe('pending')
    expect(store.elapsedSeconds).toBe(0)
    expect(store.isReady).toBe(false)
    expect(store.hasError).toBe(false)
    expect(store.isChecking).toBe(false)
    expect(store.shouldShowStartupScreen).toBe(true)
  })

  it('should verify backend then database, hold both green checks briefly, then mark ready', async () => {
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 10, timestamp: '2026-12-27T12:00:00.000Z' }
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 42,
          timestamp: '2026-12-27T12:00:00.050Z'
        }
      } as AxiosResponse)

    const store = useSystemReadinessStore()
    const checkPromise = store.checkServices()

    // Flush microtasks for both axios calls
    await vi.advanceTimersByTimeAsync(0)

    expect(axios.get).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/health$/),
      expect.objectContaining({ timeout: SERVICE_CHECK_TIMEOUT_MS })
    )
    expect(axios.get).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/health\/db$/),
      expect.objectContaining({ timeout: SERVICE_CHECK_TIMEOUT_MS })
    )
    expect(store.backend.status).toBe('ready')
    expect(store.database.status).toBe('ready')
    expect(store.database.latencyMs).toBe(42)
    expect(store.phase).toBe('ready-hold')
    expect(store.isReady).toBe(false)
    expect(store.shouldShowStartupScreen).toBe(true)

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    const result = await checkPromise

    expect(result).toBe(true)
    expect(store.phase).toBe('ready')
    expect(store.isReady).toBe(true)
    expect(store.shouldShowStartupScreen).toBe(false)
    expect(store.isAllServicesUp).toBe(true)
  })

  it('should stop at step 1 and leave database pending when backend check fails', async () => {
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network down'))

    const store = useSystemReadinessStore()
    const result = await store.checkServices()

    expect(result).toBe(false)
    expect(axios.get).toHaveBeenCalledTimes(1)
    expect(store.phase).toBe('error')
    expect(store.hasError).toBe(true)
    expect(store.backend.status).toBe('error')
    expect(store.backend.errorMessage).toBeTruthy()
    expect(store.database.status).toBe('pending')
    expect(store.shouldShowStartupScreen).toBe(true)
  })

  it('should keep backend ready and mark database error when /health/db fails', async () => {
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 10, timestamp: '2026-12-27T12:00:00.000Z' }
      } as AxiosResponse)
      .mockRejectedValueOnce(new Error('Database unavailable'))

    const store = useSystemReadinessStore()
    const result = await store.checkServices()

    expect(result).toBe(false)
    expect(store.phase).toBe('error')
    expect(store.backend.status).toBe('ready')
    expect(store.database.status).toBe('error')
    expect(store.database.errorMessage).toBeTruthy()
  })

  it('should recover cleanly when retry() is called after an error', async () => {
    vi.mocked(axios.get)
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 2, timestamp: '2026-12-27T12:00:00.000Z' }
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 15,
          timestamp: '2026-12-27T12:00:00.020Z'
        }
      } as AxiosResponse)

    const store = useSystemReadinessStore()
    expect(await store.checkServices()).toBe(false)
    expect(store.phase).toBe('error')

    const retryPromise = store.retry()
    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    const retryResult = await retryPromise

    expect(retryResult).toBe(true)
    expect(store.phase).toBe('ready')
    expect(store.backend.status).toBe('ready')
    expect(store.database.status).toBe('ready')
  })

  it('should deduplicate concurrent checkServices() calls', async () => {
    let resolveBackend!: (value: AxiosResponse) => void
    const backendPending = new Promise<AxiosResponse>((resolve) => {
      resolveBackend = resolve
    })

    vi.mocked(axios.get)
      .mockReturnValueOnce(backendPending)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 20,
          timestamp: '2026-12-27T12:00:00.020Z'
        }
      } as AxiosResponse)

    const store = useSystemReadinessStore()
    const first = store.checkServices()
    const second = store.checkServices()

    resolveBackend({
      status: 200,
      data: { status: 'ok', uptime: 1, timestamp: '2026-12-27T12:00:00.000Z' }
    } as AxiosResponse)

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    const [res1, res2] = await Promise.all([first, second])

    expect(res1).toBe(true)
    expect(res2).toBe(true)
    expect(axios.get).toHaveBeenCalledTimes(2)
  })

  it('should increment elapsedSeconds while checking and stop timer on completion', async () => {
    let resolveBackend!: (value: AxiosResponse) => void
    const backendPending = new Promise<AxiosResponse>((resolve) => {
      resolveBackend = resolve
    })

    vi.mocked(axios.get)
      .mockReturnValueOnce(backendPending)
      .mockResolvedValueOnce({
        status: 200,
        data: {
          status: 'ok',
          database: 'up',
          latency_ms: 10,
          timestamp: '2026-12-27T12:00:00.010Z'
        }
      } as AxiosResponse)

    const store = useSystemReadinessStore()
    const promise = store.checkServices()

    await vi.advanceTimersByTimeAsync(ELAPSED_TICK_MS * 3)
    expect(store.elapsedSeconds).toBe(3)

    resolveBackend({
      status: 200,
      data: { status: 'ok', uptime: 5, timestamp: '2026-12-27T12:00:03.000Z' }
    } as AxiosResponse)

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    await promise

    const frozenSeconds = store.elapsedSeconds
    await vi.advanceTimersByTimeAsync(ELAPSED_TICK_MS * 5)
    expect(store.elapsedSeconds).toBe(frozenSeconds)
  })

  it('should pass quickly through ready-hold when VITE_USE_MOCKS is true', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true')

    const store = useSystemReadinessStore()
    const promise = store.checkServices()

    expect(store.phase).toBe('ready-hold')
    expect(store.backend.status).toBe('ready')
    expect(store.database.status).toBe('ready')

    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    expect(await promise).toBe(true)
    expect(store.phase).toBe('ready')
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('should reset store state and clear timers', () => {
    const store = useSystemReadinessStore()
    store.phase = 'error'
    store.backend = { status: 'error', latencyMs: null, errorMessage: 'boom' }
    store.elapsedSeconds = 12

    store.reset()

    expect(store.phase).toBe('idle')
    expect(store.backend.status).toBe('pending')
    expect(store.database.status).toBe('pending')
    expect(store.elapsedSeconds).toBe(0)
  })

  it('should handle AxiosError timeout, 5xx, and network errors with friendly Spanish messages', async () => {
    const store = useSystemReadinessStore()

    // Timeout error
    vi.mocked(axios.get).mockRejectedValueOnce(
      new AxiosError('timeout of 90000ms exceeded', 'ECONNABORTED')
    )
    expect(await store.checkServices()).toBe(false)
    expect(store.backend.errorMessage).toContain('tardó demasiado en responder')

    // 5xx error
    const serverError = new AxiosError('Service Unavailable', 'ERR_BAD_RESPONSE', undefined, {}, {
      status: 503,
      statusText: 'Service Unavailable',
      headers: {},
      config: {} as AxiosResponse['config'],
      data: {}
    })
    vi.mocked(axios.get).mockRejectedValueOnce(serverError)
    expect(await store.checkServices()).toBe(false)
    expect(store.backend.errorMessage).toContain('no está disponible temporalmente')

    // Network error without response
    vi.mocked(axios.get).mockRejectedValueOnce(new AxiosError('Network Error', 'ERR_NETWORK'))
    expect(await store.checkServices()).toBe(false)
    expect(store.backend.errorMessage).toContain('No se pudo establecer conexión')
  })

  it('should handle unhealthy payloads and missing latency_ms fallback on /health/db', async () => {
    const store = useSystemReadinessStore()

    // Backend returns 200 with unhealthy status
    vi.mocked(axios.get).mockResolvedValueOnce({
      status: 200,
      data: { status: 'degraded' }
    } as AxiosResponse)
    expect(await store.checkServices()).toBe(false)
    expect(store.backend.status).toBe('error')

    // Database returns 200 with database !== 'up'
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 5, timestamp: '2026-12-27T12:00:00.000Z' }
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', database: 'down' }
      } as AxiosResponse)
    expect(await store.checkServices()).toBe(false)
    expect(store.backend.status).toBe('ready')
    expect(store.database.status).toBe('error')

    // Database returns ok without latency_ms -> uses client-measured fallback
    vi.mocked(axios.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', uptime: 5, timestamp: '2026-12-27T12:00:00.000Z' }
      } as AxiosResponse)
      .mockResolvedValueOnce({
        status: 200,
        data: { status: 'ok', database: 'up' }
      } as AxiosResponse)

    const promise = store.checkServices()
    await vi.advanceTimersByTimeAsync(READY_HOLD_DURATION_MS)
    expect(await promise).toBe(true)
    expect(typeof store.database.latencyMs).toBe('number')
    expect(store.database.latencyMs).toBeGreaterThanOrEqual(0)
  })
})
