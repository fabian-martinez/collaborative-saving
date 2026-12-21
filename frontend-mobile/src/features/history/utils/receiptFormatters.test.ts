/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { describe, it, expect } from 'vitest';
import {
  parseSafeDate,
  formatReceiptDate,
  formatReceiptFullDate,
  formatReceiptEntryLabel,
  formatReceiptAriaLabel,
} from './receiptFormatters';

describe('receiptFormatters', () => {
  it('parseSafeDate handles YYYY-MM-DD without timezone off-by-one shifts and rejects invalid dates', () => {
    const parsed = parseSafeDate('2026-09-15');
    expect(parsed).not.toBeNull();
    expect(parsed?.getFullYear()).toBe(2026);
    expect(parsed?.getMonth()).toBe(8);
    expect(parsed?.getDate()).toBe(15);

    expect(parseSafeDate('2026-02-31')).toBeNull();
    expect(parseSafeDate('not-a-date')).toBeNull();
    expect(parseSafeDate('')).toBeNull();
    expect(parseSafeDate(null)).toBeNull();
  });

  it('formatReceiptDate and formatReceiptFullDate avoid rendering Invalid Date', () => {
    expect(formatReceiptDate('invalid-date')).toBe('');
    expect(formatReceiptFullDate('invalid-date')).toBe('');

    const shortFormatted = formatReceiptDate('2026-09-15');
    expect(shortFormatted).toContain('15');
    expect(shortFormatted).toContain('2026');

    const fullFormatted = formatReceiptFullDate('2026-09-15');
    expect(fullFormatted).toContain('15');
    expect(fullFormatted).toContain('septiembre');
  });

  it('formatReceiptEntryLabel localizes raw backend entry/account types to Spanish', () => {
    expect(
      formatReceiptEntryLabel({
        description: '  Cuota Ordinaria Octubre  ',
        type: 'stock_fee',
      })
    ).toBe('Cuota Ordinaria Octubre');

    expect(formatReceiptEntryLabel({ type: 'stock_fee' })).toBe('Cuota de acción');
    expect(formatReceiptEntryLabel({ type: 'loan_payment' })).toBe('Cuota de préstamo');
    expect(formatReceiptEntryLabel({ type: 'mandatory_contribution' })).toBe(
      'Aporte obligatorio'
    );
    expect(formatReceiptEntryLabel({ account_type: 'STOCK_PORTFOLIO' })).toBe(
      'Cartera de acciones'
    );
    expect(formatReceiptEntryLabel({})).toBe('Abono contable');
  });

  it('formatReceiptAriaLabel builds descriptive labels and respects privacy mode', () => {
    const receipt = {
      description: 'Asamblea Septiembre',
      date: '2026-09-15',
      total_amount: 150000,
    };

    const visibleLabel = formatReceiptAriaLabel(receipt, false);
    expect(visibleLabel).toContain('Ver comprobante de Asamblea Septiembre');
    expect(visibleLabel).toContain('150.000');

    const hiddenLabel = formatReceiptAriaLabel(receipt, true);
    expect(hiddenLabel).toContain('Ver comprobante de Asamblea Septiembre');
    expect(hiddenLabel).toContain('monto oculto');
    expect(hiddenLabel).not.toContain('150.000');
  });
});
