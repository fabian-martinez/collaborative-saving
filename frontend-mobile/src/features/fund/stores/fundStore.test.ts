/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useFundStore } from './fundStore';
import { fundApi, membersApi, type FundSummary, type Member } from '@/api';

vi.mock('@/api', () => ({
  fundApi: {
    getFundSummary: vi.fn(),
  },
  membersApi: {
    getMembers: vi.fn(),
  },
}));

const mockSummary: FundSummary = {
  total_patrimony: 45200000,
  solvency_percentage: 100,
  is_solvent: true,
  total_social_capital: 28500000,
  total_shares_count: 91,
  shares_by_type: [
    {
      type: 'Acción Grande',
      nominal_value: 500000,
      total_shares: 36,
      total_amount: 18000000,
      subscribers_count: 10,
    },
  ],
  shareholders: [
    {
      member_id: 'm-1',
      name: 'Carlos Martínez',
      shares_count: 8,
      total_amount: 2450000,
    },
  ],
  total_loans_balance: 16700000,
  active_loans_count: 13,
  loans_by_type: [
    {
      loan_type: 'Corriente',
      monthly_interest_rate: 0.015,
      active_loans_count: 8,
      total_amount: 12200000,
    },
  ],
  debtors: [
    {
      member_id: 'm-1',
      name: 'Carlos Martínez',
      loan_type: 'Corriente + Ágil',
      total_debt: 800000,
      status: 'Al día',
    },
  ],
  total_reserve_funds: 1250000,
  reserve_funds: [
    {
      name: 'Fondo de Seguros',
      description: 'Seguro colectivo de cartera',
      amount: 750000,
    },
  ],
};

const mockMembers: Member[] = [
  {
    id: 'm-2',
    name: 'María Rodríguez',
    email: 'm***a@ejemplo.com',
    role: 'treasurer',
    status: 'active',
    phone: '******1234',
    identification_number: '******5678',
    address: '[PROTEGIDO]',
    registration_date: '2025-01-01',
  },
  {
    id: 'm-1',
    name: 'Carlos Martínez',
    email: 'carlos@ejemplo.com',
    role: 'member',
    status: 'active',
    phone: '+57 300 123 4567',
    identification_number: '1234567890',
    address: 'Calle 123',
    registration_date: '2025-01-01',
  },
  {
    id: 'm-inactive',
    name: 'Socio Inactivo',
    email: 'i***o@ejemplo.com',
    role: 'member',
    status: 'inactive',
    registration_date: '2024-01-01',
  },
];

describe('useFundStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('should initialize with empty state', () => {
    const store = useFundStore();

    expect(store.fundSummary).toBeNull();
    expect(store.members).toEqual([]);
    expect(store.loadingFund).toBe(false);
    expect(store.loadingMembers).toBe(false);
    expect(store.errorFund).toBeNull();
    expect(store.errorMembers).toBeNull();
    expect(store.fundLoaded).toBe(false);
    expect(store.directoryMembers).toEqual([]);
  });

  it('should fetch fund summary and cache it during the session', async () => {
    vi.mocked(fundApi.getFundSummary).mockResolvedValue(mockSummary);
    const store = useFundStore();

    const first = await store.fetchFundSummary();
    expect(first).toEqual(mockSummary);
    expect(store.fundLoaded).toBe(true);
    expect(fundApi.getFundSummary).toHaveBeenCalledTimes(1);

    // Second call uses session cache
    const second = await store.fetchFundSummary();
    expect(second).toEqual(mockSummary);
    expect(fundApi.getFundSummary).toHaveBeenCalledTimes(1);

    // Force refresh bypasses cache
    await store.refreshFund();
    expect(fundApi.getFundSummary).toHaveBeenCalledTimes(2);
  });

  it('should expose errorFund when fund summary fetch fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(fundApi.getFundSummary).mockRejectedValue(
      new Error('Network failure')
    );
    const store = useFundStore();

    await expect(store.fetchFundSummary()).rejects.toThrow('Network failure');
    expect(store.errorFund).toBe('Network failure');
    expect(store.fundLoaded).toBe(false);
    expect(store.loadingFund).toBe(false);
    consoleSpy.mockRestore();
  });

  it('should fetch members and enrich active directory with shareholders and debtors', async () => {
    vi.mocked(fundApi.getFundSummary).mockResolvedValue(mockSummary);
    vi.mocked(membersApi.getMembers).mockResolvedValue(mockMembers);
    const store = useFundStore();

    await store.fetchDirectoryData('m-1');

    expect(membersApi.getMembers).toHaveBeenCalledTimes(1);
    expect(fundApi.getFundSummary).toHaveBeenCalledTimes(1);

    // Inactive member is excluded, sorted alphabetically by name
    expect(store.directoryMembers).toHaveLength(2);
    expect(store.directoryMembers[0]).toMatchObject({
      id: 'm-1',
      name: 'Carlos Martínez',
      roleLabel: 'Socio',
      sharesCount: 8,
      capitalAmount: 2450000,
      hasLoan: true,
      debtAmount: 800000,
      loanType: 'Corriente + Ágil',
      loanStatus: 'Al día',
    });
    expect(store.directoryMembers[1]).toMatchObject({
      id: 'm-2',
      name: 'María Rodríguez',
      roleLabel: 'Tesorero',
      sharesCount: 0,
      capitalAmount: 0,
      hasLoan: false,
      debtAmount: 0,
      phone: '******1234',
      identification_number: '******5678',
      address: '[PROTEGIDO]',
    });

    expect(store.membersWithSavingsCount).toBe(1);
    expect(store.membersWithLoansCount).toBe(1);

    // Cached for same user
    await store.fetchMembers('m-1');
    expect(membersApi.getMembers).toHaveBeenCalledTimes(1);

    // Different user triggers fresh fetch (so PII masking matches the new user)
    await store.fetchMembers('m-2');
    expect(membersApi.getMembers).toHaveBeenCalledTimes(2);
  });

  it('should clear all cached state on reset', async () => {
    vi.mocked(fundApi.getFundSummary).mockResolvedValue(mockSummary);
    vi.mocked(membersApi.getMembers).mockResolvedValue(mockMembers);
    const store = useFundStore();

    await store.fetchDirectoryData('m-1');
    store.reset();

    expect(store.fundSummary).toBeNull();
    expect(store.members).toEqual([]);
    expect(store.fundLoaded).toBe(false);
    expect(store.membersLoadedForUserId).toBeNull();
    expect(store.errorFund).toBeNull();
    expect(store.errorMembers).toBeNull();
  });
});
