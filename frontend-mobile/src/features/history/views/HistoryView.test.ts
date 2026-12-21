/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createPinia, setActivePinia } from 'pinia';
import HistoryView from './HistoryView.vue';
import DigitalReceiptSheet from '../components/DigitalReceiptSheet.vue';
import Badge from '@/shared/components/ui/Badge.vue';
import { useMemberPortalStore } from '@/features/home/stores/memberPortalStore';
import { useAuthStore } from '@/features/auth/stores/authStore';

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>();
  return {
    ...actual,
    useRouter: () => ({
      back: vi.fn(),
      push: vi.fn(),
    }),
  };
});

vi.mock('@/shared/firebase/config', () => ({
  auth: {},
}));

vi.mock('@/api', () => ({
  authApi: { getMe: vi.fn() },
  meetingsApi: { getActiveMeeting: vi.fn() },
  membersApi: {
    getMemberDues: vi.fn(),
    getMemberStockSubscriptions: vi.fn(),
    getMemberLoans: vi.fn(),
    getMemberPayments: vi.fn(),
  },
  stocksApi: { getStocks: vi.fn() },
}));

async function renderHistoryView(): Promise<string> {
  const app = createSSRApp({
    render: () => h(HistoryView),
  });
  return renderToString(app);
}

describe('HistoryView & DigitalReceiptSheet accessibility and states', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    const authStore = useAuthStore();
    authStore.memberProfile = {
      id: 'member-1',
      name: 'Carlos Martínez',
      email: 'carlos@ejemplo.com',
      role: 'member',
      status: 'active',
      registration_date: '2026-01-01',
    };
  });

  it('renders an inline error alert with retry instead of the empty state when loading fails', async () => {
    const portalStore = useMemberPortalStore();
    portalStore.error = 'No se pudo conectar con el servidor';
    portalStore.payments = [];

    const html = await renderHistoryView();

    expect(html).toContain('role="alert"');
    expect(html).toContain('No pudimos cargar tu historial de pagos');
    expect(html).toContain('Reintentar ahora');
    expect(html).not.toContain('Aún no tienes recibos registrados');
  });

  it('renders an accessible loading status skeleton with reduced-motion support', async () => {
    const portalStore = useMemberPortalStore();
    portalStore.loading = true;
    portalStore.payments = [];

    const html = await renderHistoryView();

    expect(html).toContain('role="status"');
    expect(html).toContain('Cargando historial de transacciones');
    expect(html).toContain('motion-reduce:animate-none');
  });

  it('renders an actionable empty state when there are no receipts', async () => {
    const portalStore = useMemberPortalStore();
    portalStore.loading = false;
    portalStore.error = null;
    portalStore.payments = [];

    const html = await renderHistoryView();

    expect(html).toContain('Aún no tienes recibos registrados');
    expect(html).toContain('Ir al resumen');
  });

  it('renders semantic button receipt rows, 44px header actions, h1, and no emoji in badges', async () => {
    const portalStore = useMemberPortalStore();
    portalStore.payments = [
      {
        operation_id: 'op-101',
        type: 'meeting_payment',
        description: 'Asamblea Septiembre',
        total_amount: 120000,
        date: '2026-09-15',
        meeting_id: 'meet-1',
        entries: [{ type: 'stock_fee', amount: 120000 }],
      },
    ];

    const html = await renderHistoryView();

    expect(html).toContain('<h1');
    expect(html).toContain('aria-label="Volver al resumen"');
    expect(html).toContain('min-h-11 min-w-11');
    expect(html).toContain('aria-label="Actualizar historial de pagos"');
    expect(html).toContain('<button');
    expect(html).toContain('aria-label="Ver comprobante de Asamblea Septiembre');
    expect(html).toContain('Pagado');
    expect(html).not.toContain('✅');
  });

  it('renders DigitalReceiptSheet inside an accessible dialog with Spanish entry labels and safe date fallback', async () => {
    const ssrContext: { teleports?: Record<string, string> } = {};
    const app = createSSRApp({
      render: () =>
        h(DigitalReceiptSheet, {
          modelValue: true,
          receipt: {
            operation_id: 'op-xyz',
            type: 'meeting_payment',
            description: 'Asamblea Octubre',
            total_amount: 75000,
            date: 'invalid-date',
            meeting_id: 'meet-2',
            entries: [{ type: 'loan_payment', amount: 75000 }],
          },
        }),
    });

    await renderToString(app, ssrContext);
    const teleported = ssrContext.teleports?.body || '';

    expect(teleported).toContain('role="dialog"');
    expect(teleported).toContain('aria-modal="true"');
    expect(teleported).toContain('aria-label="Cerrar panel"');
    expect(teleported).toContain('min-h-11 min-w-11');
    expect(teleported).toContain('Cuota de préstamo');
    expect(teleported).toContain('ID: op-xyz');
    expect(teleported).not.toContain('Invalid Date');
    expect(teleported).not.toContain('— Asentado en tesorería');
  });

  it('renders WCAG AA light-mode contrast classes on Badge variants', async () => {
    const app = createSSRApp({
      render: () =>
        h('div', [
          h(Badge, { variant: 'success' }, () => 'Pagado'),
          h(Badge, { variant: 'warning' }, () => 'Pendiente'),
          h(Badge, { variant: 'danger' }, () => 'En mora'),
          h(Badge, { variant: 'info' }, () => 'Info'),
          h(Badge, { variant: 'neutral' }, () => 'Neutro'),
        ]),
    });

    const html = await renderToString(app);
    expect(html).toContain('text-emerald-700 dark:text-emerald-400');
    expect(html).toContain('text-amber-800 dark:text-amber-400');
    expect(html).toContain('text-rose-700 dark:text-rose-400');
    expect(html).toContain('text-cyan-800 dark:text-cyan-400');
    expect(html).toContain('bg-slate-200/80 text-slate-800');
  });
});
