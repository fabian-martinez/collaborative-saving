/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import {
  fundApi,
  membersApi,
  type FundSummary,
  type ShareholderSummary,
  type DebtorSummary,
  type Member,
} from '@/api';
import {
  formatMemberRole,
  type DirectoryMember,
} from '@/features/members/utils/memberDirectory';

export const useFundStore = defineStore('fund', () => {
  // State
  const fundSummary = ref<FundSummary | null>(null);
  const members = ref<Member[]>([]);

  const loadingFund = ref(false);
  const loadingMembers = ref(false);
  const errorFund = ref<string | null>(null);
  const errorMembers = ref<string | null>(null);

  const fundLoaded = ref(false);
  const membersLoadedForUserId = ref<string | null>(null);

  // Computed
  const shareholdersByMemberId = computed(() => {
    const map = new Map<string, ShareholderSummary>();
    for (const holder of fundSummary.value?.shareholders ?? []) {
      map.set(holder.member_id, holder);
    }
    return map;
  });

  const debtorsByMemberId = computed(() => {
    const map = new Map<string, DebtorSummary>();
    for (const debtor of fundSummary.value?.debtors ?? []) {
      map.set(debtor.member_id, debtor);
    }
    return map;
  });

  const directoryMembers = computed<DirectoryMember[]>(() => {
    return members.value
      .filter((m) => !m.status || m.status.toLowerCase() === 'active')
      .map((member) => {
        const shareholder = shareholdersByMemberId.value.get(member.id);
        const debtor = debtorsByMemberId.value.get(member.id);

        return {
          id: member.id,
          name: member.name,
          role: member.role,
          roleLabel: formatMemberRole(member.role),
          status: member.status || 'active',
          email: member.email,
          phone: member.phone,
          identification_number: member.identification_number,
          address: member.address,
          sharesCount: shareholder?.shares_count ?? 0,
          capitalAmount: shareholder?.total_amount ?? 0,
          hasLoan: Boolean(debtor && debtor.total_debt > 0),
          debtAmount: debtor?.total_debt ?? 0,
          loanType: debtor?.loan_type,
          loanStatus: debtor?.status,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  });

  const membersWithSavingsCount = computed(
    () =>
      directoryMembers.value.filter(
        (m) => m.sharesCount > 0 || m.capitalAmount > 0
      ).length
  );

  const membersWithLoansCount = computed(
    () => directoryMembers.value.filter((m) => m.hasLoan).length
  );

  // Actions
  async function fetchFundSummary(force = false): Promise<FundSummary | null> {
    if (
      !force &&
      fundLoaded.value &&
      fundSummary.value !== null &&
      !errorFund.value
    ) {
      return fundSummary.value;
    }

    if (loadingFund.value && !force) {
      return fundSummary.value;
    }

    loadingFund.value = true;
    errorFund.value = null;

    try {
      const data = await fundApi.getFundSummary();
      fundSummary.value = data;
      fundLoaded.value = true;
      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar el resumen colectivo del fondo';
      console.error('[fundStore] Error al cargar resumen del fondo:', err);
      errorFund.value = message;
      throw err;
    } finally {
      loadingFund.value = false;
    }
  }

  async function fetchMembers(
    currentUserId?: string,
    force = false
  ): Promise<Member[]> {
    const cacheKey = currentUserId || 'anonymous';
    if (
      !force &&
      membersLoadedForUserId.value === cacheKey &&
      !errorMembers.value
    ) {
      return members.value;
    }

    if (loadingMembers.value && !force) {
      return members.value;
    }

    loadingMembers.value = true;
    errorMembers.value = null;

    try {
      const data = await membersApi.getMembers();
      members.value = data || [];
      membersLoadedForUserId.value = cacheKey;
      return members.value;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error al cargar el directorio de socios';
      console.error('[fundStore] Error al cargar directorio de socios:', err);
      errorMembers.value = message;
      throw err;
    } finally {
      loadingMembers.value = false;
    }
  }

  async function fetchDirectoryData(
    currentUserId?: string,
    force = false
  ): Promise<void> {
    await Promise.allSettled([
      fetchMembers(currentUserId, force),
      fetchFundSummary(force),
    ]);
  }

  async function refreshFund(): Promise<FundSummary | null> {
    return fetchFundSummary(true);
  }

  async function refreshDirectory(currentUserId?: string): Promise<void> {
    await fetchDirectoryData(currentUserId, true);
  }

  function reset(): void {
    fundSummary.value = null;
    members.value = [];
    loadingFund.value = false;
    loadingMembers.value = false;
    errorFund.value = null;
    errorMembers.value = null;
    fundLoaded.value = false;
    membersLoadedForUserId.value = null;
  }

  return {
    // State
    fundSummary,
    members,
    loadingFund,
    loadingMembers,
    errorFund,
    errorMembers,
    fundLoaded,
    membersLoadedForUserId,

    // Computed
    shareholdersByMemberId,
    debtorsByMemberId,
    directoryMembers,
    membersWithSavingsCount,
    membersWithLoansCount,

    // Actions
    fetchFundSummary,
    fetchMembers,
    fetchDirectoryData,
    refreshFund,
    refreshDirectory,
    reset,
  };
});
