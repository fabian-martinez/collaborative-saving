/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import axios from 'axios';

export const SERVICE_CHECK_TIMEOUT_MS = 90000;
export const READY_HOLD_DURATION_MS = 450;
export const ELAPSED_TICK_MS = 1000;

export type ServiceCheckStatus = 'pending' | 'checking' | 'ready' | 'error';
export type StartupPhase = 'idle' | 'checking' | 'ready-hold' | 'ready' | 'error';

export interface ServiceCheckState {
  status: ServiceCheckStatus;
  latencyMs: number | null;
  errorMessage: string | null;
}

function createInitialServiceState(): ServiceCheckState {
  return {
    status: 'pending',
    latencyMs: null,
    errorMessage: null,
  };
}

function formatFriendlyError(error: unknown, serviceLabel: string): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
      return `${serviceLabel} tardó demasiado en responder. Verifica tu conexión e intenta de nuevo.`;
    }
    if (error.response && error.response.status >= 500) {
      return `${serviceLabel} no está disponible temporalmente. Intenta de nuevo en unos momentos.`;
    }
    if (!error.response) {
      return `No se pudo establecer conexión con ${serviceLabel.toLowerCase()}.`;
    }
  }
  return `No se pudo verificar el estado de ${serviceLabel.toLowerCase()}.`;
}

export const useSystemReadinessStore = defineStore('systemReadiness', () => {
  const backend = ref<ServiceCheckState>(createInitialServiceState());
  const database = ref<ServiceCheckState>(createInitialServiceState());
  const phase = ref<StartupPhase>('idle');
  const elapsedSeconds = ref<number>(0);

  let elapsedTimer: ReturnType<typeof setInterval> | null = null;
  let holdTimer: ReturnType<typeof setTimeout> | null = null;
  let inFlightPromise: Promise<boolean> | null = null;

  const isReady = computed<boolean>(() => phase.value === 'ready');
  const hasError = computed<boolean>(() => phase.value === 'error');
  const isChecking = computed<boolean>(() => phase.value === 'checking');
  const isAllServicesUp = computed<boolean>(
    () => backend.value.status === 'ready' && database.value.status === 'ready',
  );
  const shouldShowStartupScreen = computed<boolean>(() => phase.value !== 'ready');

  function clearElapsedTimer(): void {
    if (elapsedTimer) {
      clearInterval(elapsedTimer);
      elapsedTimer = null;
    }
  }

  function clearHoldTimer(): void {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function startElapsedTimer(): void {
    clearElapsedTimer();
    elapsedSeconds.value = 0;
    elapsedTimer = setInterval(() => {
      elapsedSeconds.value += 1;
    }, ELAPSED_TICK_MS);
  }

  function waitForHold(): Promise<void> {
    clearHoldTimer();
    return new Promise((resolve) => {
      holdTimer = setTimeout(() => {
        holdTimer = null;
        resolve();
      }, READY_HOLD_DURATION_MS);
    });
  }

  function reset(): void {
    clearElapsedTimer();
    clearHoldTimer();
    inFlightPromise = null;
    backend.value = createInitialServiceState();
    database.value = createInitialServiceState();
    phase.value = 'idle';
    elapsedSeconds.value = 0;
  }

  function checkServices(): Promise<boolean> {
    if (inFlightPromise) {
      return inFlightPromise;
    }

    const run = async (): Promise<boolean> => {
      if (import.meta.env.VITE_USE_MOCKS === 'true') {
        backend.value = { status: 'ready', latencyMs: 1, errorMessage: null };
        database.value = { status: 'ready', latencyMs: 1, errorMessage: null };
        phase.value = 'ready-hold';
        await waitForHold();
        phase.value = 'ready';
        return true;
      }

      const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(
        /\/+$/,
        '',
      );

      phase.value = 'checking';
      backend.value = { status: 'checking', latencyMs: null, errorMessage: null };
      database.value = createInitialServiceState();
      startElapsedTimer();

      // Step 1: Backend API health check (no custom headers to avoid extra CORS preflight)
      const backendStart = Date.now();
      try {
        const res = await axios.get(`${apiBaseUrl}/health`, {
          timeout: SERVICE_CHECK_TIMEOUT_MS,
        });

        if (res.status !== 200 || res.data?.status !== 'ok') {
          throw new Error('Backend reported unhealthy status');
        }

        backend.value = {
          status: 'ready',
          latencyMs: Math.max(0, Date.now() - backendStart),
          errorMessage: null,
        };
      } catch (error) {
        clearElapsedTimer();
        backend.value = {
          status: 'error',
          latencyMs: null,
          errorMessage: formatFriendlyError(error, 'El servidor backend'),
        };
        phase.value = 'error';
        return false;
      }

      // Step 2: Database connectivity check
      database.value = { status: 'checking', latencyMs: null, errorMessage: null };
      const dbStart = Date.now();
      try {
        const res = await axios.get(`${apiBaseUrl}/health/db`, {
          timeout: SERVICE_CHECK_TIMEOUT_MS,
        });

        if (res.status !== 200 || res.data?.status !== 'ok' || res.data?.database !== 'up') {
          throw new Error('Database reported unhealthy status');
        }

        const serverLatency =
          typeof res.data?.latency_ms === 'number'
            ? res.data.latency_ms
            : Math.max(0, Date.now() - dbStart);

        database.value = {
          status: 'ready',
          latencyMs: serverLatency,
          errorMessage: null,
        };
      } catch (error) {
        clearElapsedTimer();
        database.value = {
          status: 'error',
          latencyMs: null,
          errorMessage: formatFriendlyError(error, 'La base de datos'),
        };
        phase.value = 'error';
        return false;
      }

      // Step 3: Briefly display both green checks before opening Login / Home
      clearElapsedTimer();
      phase.value = 'ready-hold';
      await waitForHold();
      phase.value = 'ready';
      return true;
    };

    inFlightPromise = run().finally(() => {
      inFlightPromise = null;
    });

    return inFlightPromise;
  }

  function retry(): Promise<boolean> {
    return checkServices();
  }

  return {
    backend,
    database,
    phase,
    elapsedSeconds,
    isReady,
    hasError,
    isChecking,
    isAllServicesUp,
    shouldShowStartupScreen,
    checkServices,
    retry,
    reset,
  };
});
