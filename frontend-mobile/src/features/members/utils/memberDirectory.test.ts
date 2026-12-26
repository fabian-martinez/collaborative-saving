/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect } from 'vitest';
import {
  normalizeSearchText,
  formatMemberRole,
  formatDirectoryMemberAriaLabel,
  filterDirectoryMembers,
  type DirectoryMember,
} from './memberDirectory';

const sampleMembers: DirectoryMember[] = [
  {
    id: 'm-1',
    name: 'Carlos Martínez',
    role: 'member',
    roleLabel: 'Socio',
    status: 'active',
    email: 'c***s@ejemplo.com',
    sharesCount: 8,
    capitalAmount: 2450000,
    hasLoan: true,
    debtAmount: 800000,
    loanType: 'Corriente + Ágil',
    loanStatus: 'Al día',
  },
  {
    id: 'm-2',
    name: 'María Rodríguez',
    role: 'treasurer',
    roleLabel: 'Tesorero',
    status: 'active',
    email: 'm***a@ejemplo.com',
    sharesCount: 6,
    capitalAmount: 1800000,
    hasLoan: false,
    debtAmount: 0,
  },
  {
    id: 'm-3',
    name: 'Andrés Peña',
    role: 'member',
    roleLabel: 'Socio',
    status: 'active',
    email: 'a***s@ejemplo.com',
    sharesCount: 0,
    capitalAmount: 0,
    hasLoan: true,
    debtAmount: 300000,
    loanType: 'Ágil',
    loanStatus: 'En mora',
  },
];

describe('memberDirectory utils', () => {
  it('normalizeSearchText should strip accents, lowercase, and trim', () => {
    expect(normalizeSearchText('  Martínez  ')).toBe('martinez');
    expect(normalizeSearchText('MARÍA ÁGIL')).toBe('maria agil');
    expect(normalizeSearchText('Peña')).toBe('pena');
  });

  it('formatMemberRole should map known roles to Spanish labels', () => {
    expect(formatMemberRole('admin')).toBe('Administrador');
    expect(formatMemberRole('treasurer')).toBe('Tesorero');
    expect(formatMemberRole('member')).toBe('Socio');
    expect(formatMemberRole(undefined)).toBe('Socio');
    expect(formatMemberRole('auditor')).toBe('Auditor');
  });

  it('filterDirectoryMembers should match accents and case insensitively', () => {
    expect(
      filterDirectoryMembers(sampleMembers, 'martinez', 'all').map((m) => m.id)
    ).toEqual(['m-1']);
    expect(
      filterDirectoryMembers(sampleMembers, 'MARIA', 'all').map((m) => m.id)
    ).toEqual(['m-2']);
    expect(
      filterDirectoryMembers(sampleMembers, 'tesorero', 'all').map((m) => m.id)
    ).toEqual(['m-2']);
  });

  it('filterDirectoryMembers should apply savings and loans quick filters', () => {
    expect(
      filterDirectoryMembers(sampleMembers, '', 'all').map((m) => m.id)
    ).toEqual(['m-1', 'm-2', 'm-3']);

    expect(
      filterDirectoryMembers(sampleMembers, '', 'savings').map((m) => m.id)
    ).toEqual(['m-1', 'm-2']);

    expect(
      filterDirectoryMembers(sampleMembers, '', 'loans').map((m) => m.id)
    ).toEqual(['m-1', 'm-3']);

    // Combined search + filter
    expect(
      filterDirectoryMembers(sampleMembers, 'andres', 'loans').map((m) => m.id)
    ).toEqual(['m-3']);
    expect(
      filterDirectoryMembers(sampleMembers, 'andres', 'savings')
    ).toEqual([]);
  });

  it('formatDirectoryMemberAriaLabel should respect privacy mode and loan status', () => {
    const visibleLabel = formatDirectoryMemberAriaLabel(sampleMembers[0], {
      isCurrentUser: true,
      isAmountHidden: false,
    });
    expect(visibleLabel).toContain('Ver ficha de Carlos Martínez (Tú), Socio, 8 acciones');
    expect(visibleLabel).toContain('ahorro $');
    expect(visibleLabel).toContain('Crédito activo');

    const hiddenLabel = formatDirectoryMemberAriaLabel(sampleMembers[2], {
      isCurrentUser: false,
      isAmountHidden: true,
    });
    expect(hiddenLabel).toBe(
      'Ver ficha de Andrés Peña, Socio, 0 acciones, ahorro oculto, En mora'
    );

    const singularLabel = formatDirectoryMemberAriaLabel(
      { ...sampleMembers[1], sharesCount: 1 },
      { isAmountHidden: true }
    );
    expect(singularLabel).toBe(
      'Ver ficha de María Rodríguez, Tesorero, 1 acción, ahorro oculto, Al día'
    );
  });
});
