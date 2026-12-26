/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createPinia, setActivePinia } from 'pinia';
import MembersView from './MembersView.vue';
import { useAuthStore } from '@/features/auth/stores/authStore';
import { useFundStore } from '@/features/fund/stores/fundStore';

vi.mock('@/shared/firebase/config', () => ({
  auth: {},
}));

vi.mock('@/api', () => ({
  authApi: { getMe: vi.fn() },
  fundApi: { getFundSummary: vi.fn() },
  membersApi: { getMembers: vi.fn() },
}));

async function renderMembersView(): Promise<string> {
  const app = createSSRApp({
    render: () => h(MembersView),
  });
  return renderToString(app);
}

describe('MembersView accessibility, touch targets, and states', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    const authStore = useAuthStore();
    authStore.memberProfile = {
      id: 'm-1',
      name: 'Carlos Martínez',
      email: 'carlos@ejemplo.com',
      role: 'member',
      status: 'active',
      registration_date: '2026-01-01',
    };
  });

  it('renders an inline alert with 44px retry button when directory loading fails', async () => {
    const fundStore = useFundStore();
    fundStore.errorMembers = 'No se pudo conectar con el servidor';
    fundStore.members = [];

    const html = await renderMembersView();

    expect(html).toContain('role="alert"');
    expect(html).toContain('No pudimos cargar el directorio de socios');
    expect(html).toContain('Reintentar ahora');
    expect(html).toContain('min-h-11');
    expect(html).toContain('text-rose-700 dark:text-rose-300');
  });

  it('renders an accessible loading status skeleton with reduced-motion support', async () => {
    const fundStore = useFundStore();
    fundStore.loadingMembers = true;
    fundStore.members = [];

    const html = await renderMembersView();

    expect(html).toContain('role="status"');
    expect(html).toContain('Cargando directorio de socios');
    expect(html).toContain('motion-reduce:animate-none');
  });

  it('renders semantic h1, accessible search label, aria-pressed filter group, and 44px controls', async () => {
    const fundStore = useFundStore();
    fundStore.members = [
      {
        id: 'm-1',
        name: 'Carlos Martínez',
        email: 'c***s@ejemplo.com',
        role: 'member',
        status: 'active',
        registration_date: '2026-01-01',
      },
      {
        id: 'm-2',
        name: 'María Rodríguez',
        email: 'm***a@ejemplo.com',
        role: 'treasurer',
        status: 'active',
        registration_date: '2026-01-01',
      },
    ];
    fundStore.fundSummary = {
      total_patrimony: 5000000,
      total_social_capital: 4000000,
      total_shares_count: 14,
      total_loans_balance: 800000,
      active_loans_count: 1,
      total_reserve_funds: 200000,
      solvency_percentage: 100,
      is_solvent: true,
      shares_by_type: [],
      loans_by_type: [],
      reserve_funds: [],
      shareholders: [
        { member_id: 'm-1', name: 'Carlos Martínez', shares_count: 8, total_amount: 2400000 },
        { member_id: 'm-2', name: 'María Rodríguez', shares_count: 6, total_amount: 1600000 },
      ],
      debtors: [
        {
          member_id: 'm-1',
          name: 'Carlos Martínez',
          loan_type: 'Corriente',
          total_debt: 800000,
          status: 'Al día',
        },
      ],
    };

    const html = await renderMembersView();

    expect(html).toContain('<h1');
    expect(html).toContain('aria-label="Actualizar directorio de socios"');
    expect(html).toContain('for="member-directory-search"');
    expect(html).toContain('type="search"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Filtrar socios"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('bg-emerald-700 dark:bg-emerald-500');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('2 socios encontrados');
    expect(html).toContain('<button');
    expect(html).toContain('aria-label="Ver ficha de Carlos Martínez (Tú), Socio, 8 acciones');
    expect(html).toContain('text-emerald-700 dark:text-emerald-400');
  });

  it('renders an empty state when there are no active members', async () => {
    const fundStore = useFundStore();
    fundStore.loadingMembers = false;
    fundStore.errorMembers = null;
    fundStore.members = [];

    const html = await renderMembersView();

    expect(html).toContain('Aún no hay socios activos registrados en el fondo.');
  });
});
