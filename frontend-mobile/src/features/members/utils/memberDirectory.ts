/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { formatCurrency } from '@/shared/utils/currency';

export type DirectoryFilter = 'all' | 'savings' | 'loans';

export interface DirectoryMember {
  id: string;
  name: string;
  role: string;
  roleLabel: string;
  status: string;
  email: string;
  phone?: string;
  identification_number?: string;
  address?: string;
  sharesCount: number;
  capitalAmount: number;
  hasLoan: boolean;
  debtAmount: number;
  loanType?: string;
  loanStatus?: 'Al día' | 'En mora';
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  treasurer: 'Tesorero',
  secretary: 'Secretario',
  president: 'Presidente',
  fiscal: 'Fiscal',
  member: 'Socio',
};

/**
 * Normalizes text for case-insensitive and accent-insensitive comparisons.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Maps internal backend role codes to Spanish labels.
 */
export function formatMemberRole(role: string | null | undefined): string {
  if (!role) return 'Socio';
  const normalized = role.trim().toLowerCase();
  return ROLE_LABELS[normalized] || role.charAt(0).toUpperCase() + role.slice(1);
}

/**
 * Builds an accessible, privacy-aware label for a member directory row button.
 */
export function formatDirectoryMemberAriaLabel(
  member: Pick<
    DirectoryMember,
    'name' | 'roleLabel' | 'sharesCount' | 'capitalAmount' | 'hasLoan' | 'loanStatus'
  >,
  options: { isCurrentUser?: boolean; isAmountHidden?: boolean } = {}
): string {
  const { isCurrentUser = false, isAmountHidden = false } = options;
  const memberName = member.name?.trim() || 'Socio';
  const selfSuffix = isCurrentUser ? ' (Tú)' : '';
  const sharesText = `${member.sharesCount} ${member.sharesCount === 1 ? 'acción' : 'acciones'}`;
  const capitalText = isAmountHidden
    ? 'ahorro oculto'
    : `ahorro ${formatCurrency(member.capitalAmount)}`;
  const loanText =
    member.hasLoan && member.loanStatus === 'En mora'
      ? 'En mora'
      : member.hasLoan
        ? 'Crédito activo'
        : 'Al día';

  return `Ver ficha de ${memberName}${selfSuffix}, ${member.roleLabel}, ${sharesText}, ${capitalText}, ${loanText}`;
}

/**
 * Filters directory members reactively by normalized search query and quick filter chip.
 */
export function filterDirectoryMembers(
  members: DirectoryMember[],
  searchQuery: string,
  activeFilter: DirectoryFilter
): DirectoryMember[] {
  const normalizedQuery = normalizeSearchText(searchQuery);

  return members.filter((member) => {
    if (normalizedQuery) {
      const normalizedName = normalizeSearchText(member.name);
      const normalizedRole = normalizeSearchText(member.roleLabel);
      if (
        !normalizedName.includes(normalizedQuery) &&
        !normalizedRole.includes(normalizedQuery)
      ) {
        return false;
      }
    }

    if (activeFilter === 'savings') {
      return member.sharesCount > 0 || member.capitalAmount > 0;
    }

    if (activeFilter === 'loans') {
      return member.hasLoan;
    }

    return true;
  });
}
