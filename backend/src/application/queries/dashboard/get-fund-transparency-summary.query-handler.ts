/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { Inject, Injectable } from '@nestjs/common';
import {
  MEMBER_REPOSITORY,
  STOCK_REPOSITORY,
  STOCK_SUBSCRIPTION_REPOSITORY,
  LOAN_REPOSITORY,
  LOAN_TYPE_REPOSITORY,
  PENDING_MEMBER_PAYMENT_REPOSITORY,
  LEDGER_ENTRY_REPOSITORY,
  MANDATORY_CONTRIBUTION_REPOSITORY,
} from '@domain/constants/injection-tokens';
import {
  CASH_ACCOUNT,
  INSURANCE_INCOME_ACCOUNT,
  MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
} from '@domain/constants/account-types';
import { MemberRepository } from '@domain/ports/repositories/member-repository.port';
import { StockRepository } from '@domain/ports/repositories/stock-repository.port';
import { StockSubscriptionRepository } from '@domain/ports/repositories/stock-subscription-repository.port';
import { LoanRepository } from '@domain/ports/repositories/loan-repository.port';
import { LoanTypeRepository } from '@domain/ports/repositories/loan-type-repository.port';
import { PendingMemberPaymentRepository } from '@domain/ports/repositories/pending-member-payment-repository.port';
import { LedgerEntryRepository } from '@domain/ports/repositories/ledger-entry-repository.port';
import { MandatoryContributionRepository } from '@domain/ports/repositories/mandatory-contribution-repository.port';
import { LoanStatus } from '@domain/enums/loan-status.enum';
import {
  StockSubscription,
  StockSubscriptionStatus,
} from '@domain/entities/stock-subscription.entity';
import { Member } from '@domain/entities/member.entity';
import { Stock } from '@domain/entities/stock.entity';
import { Loan } from '@domain/entities/loan.entity';
import { LoanType } from '@domain/entities/loan-type.entity';
import { PendingMemberPayment } from '@domain/entities/pending-member-payment.entity';
import {
  DebtorSummaryDto,
  GetFundTransparencySummaryResponseDto,
  LoanPortfolioTypeSummaryDto,
  ReserveFundSummaryDto,
  ShareholderSummaryDto,
  ShareTypeSummaryDto,
} from '@application/dto/dashboard/fund-transparency-summary-response.dto';

const DEFAULT_LOAN_TYPE_NAMES: Record<string, string> = {
  corriente: 'Corriente',
  prioritario: 'Prioritario',
  agil: 'Ágil',
  accion: 'Acción',
};

const SOLVENCY_THRESHOLD = 90;

function round2(value: number): number {
  return Number(value.toFixed(2));
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function formatLoanTypeName(
  code: string,
  loanTypeMap: Map<string, LoanType>,
): string {
  const catalogMatch = loanTypeMap.get(code);
  if (catalogMatch) {
    return catalogMatch.name;
  }
  if (DEFAULT_LOAN_TYPE_NAMES[code]) {
    return DEFAULT_LOAN_TYPE_NAMES[code];
  }
  return code.charAt(0).toUpperCase() + code.slice(1);
}

@Injectable()
export class GetFundTransparencySummaryQueryHandler {
  constructor(
    @Inject(MEMBER_REPOSITORY)
    private readonly memberRepository: MemberRepository,
    @Inject(STOCK_REPOSITORY)
    private readonly stockRepository: StockRepository,
    @Inject(STOCK_SUBSCRIPTION_REPOSITORY)
    private readonly stockSubscriptionRepository: StockSubscriptionRepository,
    @Inject(LOAN_REPOSITORY)
    private readonly loanRepository: LoanRepository,
    @Inject(LOAN_TYPE_REPOSITORY)
    private readonly loanTypeRepository: LoanTypeRepository,
    @Inject(PENDING_MEMBER_PAYMENT_REPOSITORY)
    private readonly pendingMemberPaymentRepository: PendingMemberPaymentRepository,
    @Inject(LEDGER_ENTRY_REPOSITORY)
    private readonly ledgerEntryRepository: LedgerEntryRepository,
    @Inject(MANDATORY_CONTRIBUTION_REPOSITORY)
    private readonly mandatoryContributionRepository: MandatoryContributionRepository,
  ) {}

  async execute(): Promise<GetFundTransparencySummaryResponseDto> {
    const [
      activeMembers,
      activeStocks,
      allLoans,
      loanTypes,
      pendingLoanPayments,
      cashSum,
      insuranceSum,
      mandatoryContributionEntries,
      mandatoryContributions,
    ] = await Promise.all([
      this.memberRepository.findActive(),
      this.stockRepository.findActive(),
      this.loanRepository.findAll(),
      this.loanTypeRepository.findAll(),
      this.pendingMemberPaymentRepository.findWithFilters({
        status: 'pending',
        type: 'LOAN_PAYMENT',
      }),
      this.ledgerEntryRepository.sumByAccountType(CASH_ACCOUNT),
      this.ledgerEntryRepository.sumByAccountType(INSURANCE_INCOME_ACCOUNT),
      this.ledgerEntryRepository.findByAccountType(
        MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
      ),
      this.mandatoryContributionRepository.findAll(),
    ]);

    const stockIds = activeStocks.map((s: Stock) => s.id);
    const subscriptions: StockSubscription[] =
      stockIds.length > 0
        ? await this.stockSubscriptionRepository.findByStocks(stockIds)
        : [];

    const activeSubscriptions = subscriptions.filter(
      (sub: StockSubscription) =>
        (sub.status as StockSubscriptionStatus) ===
          StockSubscriptionStatus.ACTIVE && sub.quantity > 0,
    );

    const activeLoans = allLoans.filter(
      (loan: Loan) => (loan.status as LoanStatus) === LoanStatus.ACTIVE,
    );

    // Resolve member names (active members + any extra memberIds referenced by active positions)
    const memberNameMap = new Map<string, string>(
      activeMembers.map((m: Member) => [m.id, m.name]),
    );

    const missingMemberIds = new Set<string>();
    for (const sub of activeSubscriptions) {
      if (!memberNameMap.has(sub.memberId)) {
        missingMemberIds.add(sub.memberId);
      }
    }
    for (const loan of activeLoans) {
      if (!memberNameMap.has(loan.memberId)) {
        missingMemberIds.add(loan.memberId);
      }
    }
    if (missingMemberIds.size > 0) {
      const extraMembers = await this.memberRepository.findByIds(
        Array.from(missingMemberIds),
      );
      for (const m of extraMembers) {
        memberNameMap.set(m.id, m.name);
      }
    }

    // 1. Social Capital & Shares Distribution
    const stockMap = new Map<string, Stock>(
      activeStocks.map((s: Stock) => [s.id, s]),
    );

    const sharesByTypeAccumulator = new Map<
      string,
      {
        type: string;
        nominalValue: number;
        totalShares: number;
        subscribers: Set<string>;
      }
    >();

    for (const stock of activeStocks) {
      sharesByTypeAccumulator.set(stock.id, {
        type: stock.name || stock.type,
        nominalValue: stock.value,
        totalShares: 0,
        subscribers: new Set<string>(),
      });
    }

    const shareholderAccumulator = new Map<
      string,
      {
        memberId: string;
        name: string;
        sharesCount: number;
        totalAmount: number;
      }
    >();

    for (const sub of activeSubscriptions) {
      const stock = stockMap.get(sub.stockId);
      if (!stock) continue;

      const subAmount = sub.quantity * stock.value;

      const typeAcc = sharesByTypeAccumulator.get(stock.id);
      if (typeAcc) {
        typeAcc.totalShares += sub.quantity;
        typeAcc.subscribers.add(sub.memberId);
      }

      const existingHolder = shareholderAccumulator.get(sub.memberId);
      if (existingHolder) {
        existingHolder.sharesCount += sub.quantity;
        existingHolder.totalAmount += subAmount;
      } else {
        shareholderAccumulator.set(sub.memberId, {
          memberId: sub.memberId,
          name: memberNameMap.get(sub.memberId) || 'Socio',
          sharesCount: sub.quantity,
          totalAmount: subAmount,
        });
      }
    }

    const sharesByType: ShareTypeSummaryDto[] = Array.from(
      sharesByTypeAccumulator.values(),
    )
      .map((acc) => ({
        type: acc.type,
        nominalValue: round2(acc.nominalValue),
        totalShares: acc.totalShares,
        totalAmount: round2(acc.totalShares * acc.nominalValue),
        subscribersCount: acc.subscribers.size,
      }))
      .sort(
        (a, b) => b.totalAmount - a.totalAmount || a.type.localeCompare(b.type),
      );

    const shareholders: ShareholderSummaryDto[] = Array.from(
      shareholderAccumulator.values(),
    )
      .map((holder) => ({
        memberId: holder.memberId,
        name: holder.name,
        sharesCount: holder.sharesCount,
        totalAmount: round2(holder.totalAmount),
      }))
      .sort(
        (a, b) => b.totalAmount - a.totalAmount || a.name.localeCompare(b.name),
      );

    const totalSharesCount = sharesByType.reduce(
      (sum, item) => sum + item.totalShares,
      0,
    );
    const totalSocialCapital = round2(
      sharesByType.reduce((sum, item) => sum + item.totalAmount, 0),
    );

    // 2. Loan Portfolio & Debtors
    const overdueLoanIds = new Set<string>(
      pendingLoanPayments
        .map((p: PendingMemberPayment) => p.loanId)
        .filter((id): id is string => Boolean(id)),
    );

    const loanTypeMap = new Map<string, LoanType>(
      loanTypes.map((lt: LoanType) => [lt.code.trim().toLowerCase(), lt]),
    );

    const loansByTypeAccumulator = new Map<
      string,
      {
        loanType: string;
        monthlyInterestRate: number;
        activeLoansCount: number;
        totalAmount: number;
      }
    >();

    const debtorAccumulator = new Map<
      string,
      {
        memberId: string;
        name: string;
        loanTypes: Set<string>;
        totalDebt: number;
        isOverdue: boolean;
      }
    >();

    let overdueLoansBalance = 0;

    for (const loan of activeLoans) {
      const code = loan.loanType?.trim().toLowerCase() || 'otro';
      const displayName = formatLoanTypeName(code, loanTypeMap);
      const catalogType = loanTypeMap.get(code);
      const interestRate = catalogType
        ? catalogType.interestRate
        : loan.interestRate;

      const isLoanOverdue = overdueLoanIds.has(loan.id);
      if (isLoanOverdue) {
        overdueLoansBalance += loan.outstandingBalance;
      }

      const typeAcc = loansByTypeAccumulator.get(code);
      if (typeAcc) {
        typeAcc.activeLoansCount += 1;
        typeAcc.totalAmount += loan.outstandingBalance;
      } else {
        loansByTypeAccumulator.set(code, {
          loanType: displayName,
          monthlyInterestRate: interestRate,
          activeLoansCount: 1,
          totalAmount: loan.outstandingBalance,
        });
      }

      const existingDebtor = debtorAccumulator.get(loan.memberId);
      if (existingDebtor) {
        existingDebtor.loanTypes.add(displayName);
        existingDebtor.totalDebt += loan.outstandingBalance;
        if (isLoanOverdue) {
          existingDebtor.isOverdue = true;
        }
      } else {
        debtorAccumulator.set(loan.memberId, {
          memberId: loan.memberId,
          name: memberNameMap.get(loan.memberId) || 'Socio',
          loanTypes: new Set<string>([displayName]),
          totalDebt: loan.outstandingBalance,
          isOverdue: isLoanOverdue,
        });
      }
    }

    const loansByType: LoanPortfolioTypeSummaryDto[] = Array.from(
      loansByTypeAccumulator.values(),
    )
      .map((item) => ({
        loanType: item.loanType,
        monthlyInterestRate: item.monthlyInterestRate,
        activeLoansCount: item.activeLoansCount,
        totalAmount: round2(item.totalAmount),
      }))
      .sort(
        (a, b) =>
          b.totalAmount - a.totalAmount || a.loanType.localeCompare(b.loanType),
      );

    const debtors: DebtorSummaryDto[] = Array.from(debtorAccumulator.values())
      .map(
        (debtor): DebtorSummaryDto => ({
          memberId: debtor.memberId,
          name: debtor.name,
          loanType: Array.from(debtor.loanTypes).join(' + '),
          totalDebt: round2(debtor.totalDebt),
          status: debtor.isOverdue ? 'En mora' : 'Al día',
        }),
      )
      .sort(
        (a, b) => b.totalDebt - a.totalDebt || a.name.localeCompare(b.name),
      );

    const activeLoansCount = activeLoans.length;
    const totalLoansBalance = round2(
      activeLoans.reduce((sum, loan) => sum + loan.outstandingBalance, 0),
    );

    // 3. Reserve Funds (Insurance + Mandatory Contributions)
    const reserveFunds: ReserveFundSummaryDto[] = [];

    // Income accounts use negative credits in double-entry ledger
    const insuranceAmount = Math.max(0, round2(-insuranceSum));
    if (insuranceAmount > 0) {
      reserveFunds.push({
        name: 'Fondo de Seguros',
        description: 'Seguro colectivo de cartera',
        amount: insuranceAmount,
      });
    }

    const mandatoryCollectedById = new Map<string, number>();
    let unlinkedMandatoryAmount = 0;

    for (const entry of mandatoryContributionEntries) {
      // Only count credit income entries (amount < 0); revaluation debits move balances to REVALUATION_SURPLUS
      if (entry.amount >= 0) continue;
      const creditAmount = Math.abs(entry.amount);
      if (entry.mandatoryContributionId) {
        mandatoryCollectedById.set(
          entry.mandatoryContributionId,
          (mandatoryCollectedById.get(entry.mandatoryContributionId) || 0) +
            creditAmount,
        );
      } else {
        unlinkedMandatoryAmount += creditAmount;
      }
    }

    const handledMandatoryIds = new Set<string>();
    for (const mc of mandatoryContributions) {
      handledMandatoryIds.add(mc.id);
      const amount = round2(mandatoryCollectedById.get(mc.id) || 0);
      reserveFunds.push({
        name: mc.assetType,
        description: 'Aporte obligatorio comunitario',
        amount,
      });
    }

    let orphanMandatoryAmount = unlinkedMandatoryAmount;
    for (const [id, amount] of mandatoryCollectedById.entries()) {
      if (!handledMandatoryIds.has(id)) {
        orphanMandatoryAmount += amount;
      }
    }
    if (orphanMandatoryAmount > 0) {
      reserveFunds.push({
        name: 'Aportes Obligatorios',
        description: 'Aportes comunitarios acumulados',
        amount: round2(orphanMandatoryAmount),
      });
    }

    const totalReserveFunds = round2(
      reserveFunds.reduce((sum, rf) => sum + rf.amount, 0),
    );

    // 4. Total Patrimony & Solvency
    const cashBalance = Math.max(0, round2(cashSum));
    const totalPatrimony = round2(
      Math.max(
        cashBalance + totalLoansBalance,
        totalSocialCapital + totalReserveFunds,
      ),
    );

    const solvencyPercentage =
      totalLoansBalance > 0
        ? round1(
            Math.max(
              0,
              ((totalLoansBalance - overdueLoansBalance) / totalLoansBalance) *
                100,
            ),
          )
        : 100;

    const isSolvent = solvencyPercentage >= SOLVENCY_THRESHOLD;

    return {
      totalPatrimony,
      solvencyPercentage,
      isSolvent,
      totalSocialCapital,
      totalSharesCount,
      sharesByType,
      shareholders,
      totalLoansBalance,
      activeLoansCount,
      loansByType,
      debtors,
      totalReserveFunds,
      reserveFunds,
    };
  }
}
