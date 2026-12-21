/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import type { MemberPayment, MemberPaymentEntry } from '@/api';
import { formatCurrency } from '@/shared/utils/currency';

const ENTRY_TYPE_LABELS: Record<string, string> = {
  stock_fee: 'Cuota de acción',
  loan_payment: 'Cuota de préstamo',
  mandatory_contribution: 'Aporte obligatorio',
  meeting_payment: 'Pago de asamblea',
  cash: 'Efectivo',
  loans_receivable: 'Préstamos por cobrar',
  loan_portfolio: 'Cartera de préstamos',
  interest_income: 'Ingresos por intereses',
  stock_portfolio: 'Cartera de acciones',
  mandatory_contributions: 'Aportes obligatorios',
  accumulated_surplus: 'Superávit acumulado',
  novelty_loss: 'Pérdida por novedad',
};

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseSafeDate(dateInput: string | Date | null | undefined): Date | null {
  if (!dateInput) return null;

  if (dateInput instanceof Date) {
    return Number.isNaN(dateInput.getTime()) ? null : dateInput;
  }

  const trimmed = String(dateInput).trim();
  if (!trimmed) return null;

  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const localDate = new Date(year, month - 1, day, 12, 0, 0);
    if (
      localDate.getFullYear() !== year ||
      localDate.getMonth() !== month - 1 ||
      localDate.getDate() !== day
    ) {
      return null;
    }
    return localDate;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatReceiptDate(dateInput: string | Date | null | undefined): string {
  const date = parseSafeDate(dateInput);
  if (!date) return '';
  return date.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatReceiptFullDate(dateInput: string | Date | null | undefined): string {
  const date = parseSafeDate(dateInput);
  if (!date) return '';
  return date.toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatReceiptEntryLabel(
  entry: Pick<MemberPaymentEntry, 'description' | 'account_type' | 'type'>
): string {
  const description = entry.description?.trim();
  if (description) return description;

  const rawType = (entry.account_type || entry.type || '').trim();
  if (!rawType) return 'Abono contable';

  const mapped = ENTRY_TYPE_LABELS[rawType.toLowerCase()];
  return mapped || rawType;
}

export function formatReceiptAriaLabel(
  receipt: Pick<MemberPayment, 'description' | 'date' | 'total_amount'>,
  isAmountHidden = false
): string {
  const title = receipt.description?.trim() || 'Abono Asamblea';
  const dateText = formatReceiptDate(receipt.date);
  const datePart = dateText ? `, ${dateText}` : '';

  if (isAmountHidden) {
    return `Ver comprobante de ${title}${datePart}, monto oculto`;
  }

  return `Ver comprobante de ${title}${datePart} por ${formatCurrency(receipt.total_amount)}`;
}
