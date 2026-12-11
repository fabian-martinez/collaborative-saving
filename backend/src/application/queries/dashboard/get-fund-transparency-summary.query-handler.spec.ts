/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { GetFundTransparencySummaryQueryHandler } from './get-fund-transparency-summary.query-handler';
import { MemberRepository } from '@domain/ports/repositories/member-repository.port';
import { StockRepository } from '@domain/ports/repositories/stock-repository.port';
import { StockSubscriptionRepository } from '@domain/ports/repositories/stock-subscription-repository.port';
import { LoanRepository } from '@domain/ports/repositories/loan-repository.port';
import { LoanTypeRepository } from '@domain/ports/repositories/loan-type-repository.port';
import { PendingMemberPaymentRepository } from '@domain/ports/repositories/pending-member-payment-repository.port';
import { LedgerEntryRepository } from '@domain/ports/repositories/ledger-entry-repository.port';
import { MandatoryContributionRepository } from '@domain/ports/repositories/mandatory-contribution-repository.port';
import { Member } from '@domain/entities/member.entity';
import { Stock } from '@domain/entities/stock.entity';
import {
  StockSubscription,
  StockSubscriptionStatus,
} from '@domain/entities/stock-subscription.entity';
import { Loan } from '@domain/entities/loan.entity';
import { LoanType } from '@domain/entities/loan-type.entity';
import { PendingMemberPayment } from '@domain/entities/pending-member-payment.entity';
import { LedgerEntry } from '@domain/entities/ledger-entry.entity';
import { MandatoryContribution } from '@domain/entities/mandatory-contribution.entity';
import { LoanStatus } from '@domain/enums/loan-status.enum';
import {
  CASH_ACCOUNT,
  INSURANCE_INCOME_ACCOUNT,
  MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
} from '@domain/constants/account-types';

describe('GetFundTransparencySummaryQueryHandler', () => {
  let handler: GetFundTransparencySummaryQueryHandler;
  let memberRepository: jest.Mocked<MemberRepository>;
  let stockRepository: jest.Mocked<StockRepository>;
  let stockSubscriptionRepository: jest.Mocked<StockSubscriptionRepository>;
  let loanRepository: jest.Mocked<LoanRepository>;
  let loanTypeRepository: jest.Mocked<LoanTypeRepository>;
  let pendingMemberPaymentRepository: jest.Mocked<PendingMemberPaymentRepository>;
  let ledgerEntryRepository: jest.Mocked<LedgerEntryRepository>;
  let mandatoryContributionRepository: jest.Mocked<MandatoryContributionRepository>;

  beforeEach(() => {
    memberRepository = {
      findActive: jest.fn(),
      findByIds: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<MemberRepository>;

    stockRepository = {
      findActive: jest.fn(),
    } as unknown as jest.Mocked<StockRepository>;

    stockSubscriptionRepository = {
      findByStocks: jest.fn(),
    } as unknown as jest.Mocked<StockSubscriptionRepository>;

    loanRepository = {
      findAll: jest.fn(),
    } as unknown as jest.Mocked<LoanRepository>;

    loanTypeRepository = {
      findAll: jest.fn(),
    } as unknown as jest.Mocked<LoanTypeRepository>;

    pendingMemberPaymentRepository = {
      findWithFilters: jest.fn(),
    } as unknown as jest.Mocked<PendingMemberPaymentRepository>;

    ledgerEntryRepository = {
      sumByAccountType: jest.fn(),
      findByAccountType: jest.fn(),
    } as unknown as jest.Mocked<LedgerEntryRepository>;

    mandatoryContributionRepository = {
      findAll: jest.fn(),
    } as unknown as jest.Mocked<MandatoryContributionRepository>;

    handler = new GetFundTransparencySummaryQueryHandler(
      memberRepository,
      stockRepository,
      stockSubscriptionRepository,
      loanRepository,
      loanTypeRepository,
      pendingMemberPaymentRepository,
      ledgerEntryRepository,
      mandatoryContributionRepository,
    );
  });

  it('should compute complete fund transparency summary with shares, loans, debtors, and reserve funds', async () => {
    memberRepository.findActive.mockResolvedValue([
      { id: 'm-1', name: 'Carlos Martínez', status: 'active' } as Member,
      { id: 'm-2', name: 'María Rodríguez', status: 'active' } as Member,
      { id: 'm-3', name: 'Juan Gómez', status: 'active' } as Member,
    ]);

    stockRepository.findActive.mockResolvedValue([
      {
        id: 's-1',
        name: 'Acción Grande',
        type: 'Acción Grande',
        value: 500000,
      } as Stock,
      {
        id: 's-2',
        name: 'Acción Pequeña',
        type: 'Acción Pequeña',
        value: 200000,
      } as Stock,
    ]);

    stockSubscriptionRepository.findByStocks.mockResolvedValue([
      {
        id: 'sub-1',
        memberId: 'm-1',
        stockId: 's-1',
        quantity: 4,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
      {
        id: 'sub-2',
        memberId: 'm-1',
        stockId: 's-2',
        quantity: 2,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
      {
        id: 'sub-3',
        memberId: 'm-2',
        stockId: 's-1',
        quantity: 6,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
      {
        id: 'sub-4',
        memberId: 'm-3',
        stockId: 's-2',
        quantity: 3,
        status: StockSubscriptionStatus.INACTIVE, // excluded
      } as StockSubscription,
    ]);

    loanRepository.findAll.mockResolvedValue([
      {
        id: 'l-1',
        memberId: 'm-1',
        loanType: 'corriente',
        outstandingBalance: 1000000,
        interestRate: 0.015,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-2',
        memberId: 'm-1',
        loanType: 'agil',
        outstandingBalance: 500000,
        interestRate: 0.02,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-3',
        memberId: 'm-3',
        loanType: 'corriente',
        outstandingBalance: 500000,
        interestRate: 0.015,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-4',
        memberId: 'm-2',
        loanType: 'corriente',
        outstandingBalance: 0,
        interestRate: 0.015,
        status: LoanStatus.PAID, // excluded
      } as Loan,
    ]);

    loanTypeRepository.findAll.mockResolvedValue([
      { code: 'corriente', name: 'Corriente', interestRate: 0.015 } as LoanType,
      { code: 'agil', name: 'Ágil', interestRate: 0.02 } as LoanType,
    ]);

    // No overdue loans
    pendingMemberPaymentRepository.findWithFilters.mockResolvedValue([]);

    ledgerEntryRepository.sumByAccountType.mockImplementation(
      (accountType: string) => {
        if (accountType === CASH_ACCOUNT) return Promise.resolve(5000000);
        if (accountType === INSURANCE_INCOME_ACCOUNT)
          return Promise.resolve(-750000);
        return Promise.resolve(0);
      },
    );

    mandatoryContributionsMock([
      {
        id: 'mc-1',
        assetType: 'Fondo de Eventos',
        value: 10000,
      } as MandatoryContribution,
    ]);

    ledgerEntryRepository.findByAccountType.mockResolvedValue([
      {
        id: 'le-1',
        accountType: MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
        amount: -300000,
        mandatoryContributionId: 'mc-1',
      } as LedgerEntry,
      {
        id: 'le-2',
        accountType: MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
        amount: -200000,
        mandatoryContributionId: 'mc-1',
      } as LedgerEntry,
      {
        // Revaluation debit entry must not reduce cumulative collected amount
        id: 'le-3',
        accountType: MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
        amount: 300000,
        mandatoryContributionId: 'mc-1',
      } as LedgerEntry,
    ]);

    const result = await handler.execute();

    // Social capital: m-1 (4*500k + 2*200k = 2.4M), m-2 (6*500k = 3M) => 5.4M, 12 shares
    expect(result.totalSocialCapital).toBe(5400000);
    expect(result.totalSharesCount).toBe(12);
    expect(result.sharesByType).toEqual([
      {
        type: 'Acción Grande',
        nominalValue: 500000,
        totalShares: 10,
        totalAmount: 5000000,
        subscribersCount: 2,
      },
      {
        type: 'Acción Pequeña',
        nominalValue: 200000,
        totalShares: 2,
        totalAmount: 400000,
        subscribersCount: 1,
      },
    ]);
    expect(result.shareholders).toEqual([
      {
        memberId: 'm-2',
        name: 'María Rodríguez',
        sharesCount: 6,
        totalAmount: 3000000,
      },
      {
        memberId: 'm-1',
        name: 'Carlos Martínez',
        sharesCount: 6,
        totalAmount: 2400000,
      },
    ]);

    // Loans: 3 active, 2M total
    expect(result.activeLoansCount).toBe(3);
    expect(result.totalLoansBalance).toBe(2000000);
    expect(result.loansByType).toEqual([
      {
        loanType: 'Corriente',
        monthlyInterestRate: 0.015,
        activeLoansCount: 2,
        totalAmount: 1500000,
      },
      {
        loanType: 'Ágil',
        monthlyInterestRate: 0.02,
        activeLoansCount: 1,
        totalAmount: 500000,
      },
    ]);
    expect(result.debtors).toEqual([
      {
        memberId: 'm-1',
        name: 'Carlos Martínez',
        loanType: 'Corriente + Ágil',
        totalDebt: 1500000,
        status: 'Al día',
      },
      {
        memberId: 'm-3',
        name: 'Juan Gómez',
        loanType: 'Corriente',
        totalDebt: 500000,
        status: 'Al día',
      },
    ]);

    // Reserve funds: Insurance (750k) + Fondo de Eventos (500k) = 1.25M
    expect(result.totalReserveFunds).toBe(1250000);
    expect(result.reserveFunds).toEqual([
      {
        name: 'Fondo de Seguros',
        description: 'Seguro colectivo de cartera',
        amount: 750000,
      },
      {
        name: 'Fondo de Eventos',
        description: 'Aporte obligatorio comunitario',
        amount: 500000,
      },
    ]);

    // Patrimony: max(cash 5M + loans 2M = 7M, social 5.4M + reserves 1.25M = 6.65M) = 7M
    expect(result.totalPatrimony).toBe(7000000);
    expect(result.solvencyPercentage).toBe(100);
    expect(result.isSolvent).toBe(true);
  });

  it('should compute solvency percentage and mark overdue debtors as "En mora"', async () => {
    memberRepository.findActive.mockResolvedValue([
      { id: 'm-1', name: 'Carlos Martínez', status: 'active' } as Member,
      { id: 'm-2', name: 'Ana Morales', status: 'active' } as Member,
    ]);
    stockRepository.findActive.mockResolvedValue([]);
    loanRepository.findAll.mockResolvedValue([
      {
        id: 'l-1',
        memberId: 'm-1',
        loanType: 'corriente',
        outstandingBalance: 1500000,
        interestRate: 0.015,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-2',
        memberId: 'm-2',
        loanType: 'agil',
        outstandingBalance: 500000,
        interestRate: 0.02,
        status: LoanStatus.ACTIVE,
      } as Loan,
    ]);
    loanTypeRepository.findAll.mockResolvedValue([]);
    pendingMemberPaymentRepository.findWithFilters.mockResolvedValue([
      {
        loanId: 'l-2',
        status: 'pending',
        type: 'LOAN_PAYMENT',
      } as unknown as PendingMemberPayment,
    ]);
    ledgerEntryRepository.sumByAccountType.mockResolvedValue(0);
    ledgerEntryRepository.findByAccountType.mockResolvedValue([]);
    mandatoryContributionsMock([]);

    const result = await handler.execute();

    // 500k overdue out of 2M => 75% solvency (< 90% => not solvent)
    expect(result.solvencyPercentage).toBe(75);
    expect(result.isSolvent).toBe(false);
    expect(result.debtors).toEqual([
      {
        memberId: 'm-1',
        name: 'Carlos Martínez',
        loanType: 'Corriente',
        totalDebt: 1500000,
        status: 'Al día',
      },
      {
        memberId: 'm-2',
        name: 'Ana Morales',
        loanType: 'Ágil',
        totalDebt: 500000,
        status: 'En mora',
      },
    ]);
  });

  it('should handle an empty fund gracefully with 100% solvency', async () => {
    memberRepository.findActive.mockResolvedValue([]);
    stockRepository.findActive.mockResolvedValue([]);
    loanRepository.findAll.mockResolvedValue([]);
    loanTypeRepository.findAll.mockResolvedValue([]);
    pendingMemberPaymentRepository.findWithFilters.mockResolvedValue([]);
    ledgerEntryRepository.sumByAccountType.mockResolvedValue(0);
    ledgerEntryRepository.findByAccountType.mockResolvedValue([]);
    mandatoryContributionsMock([]);

    const findByStocksSpy = jest.spyOn(
      stockSubscriptionRepository,
      'findByStocks',
    );
    const result = await handler.execute();

    expect(result).toEqual({
      totalPatrimony: 0,
      solvencyPercentage: 100,
      isSolvent: true,
      totalSocialCapital: 0,
      totalSharesCount: 0,
      sharesByType: [],
      shareholders: [],
      totalLoansBalance: 0,
      activeLoansCount: 0,
      loansByType: [],
      debtors: [],
      totalReserveFunds: 0,
      reserveFunds: [],
    });
    expect(findByStocksSpy).not.toHaveBeenCalled();
  });

  it('should resolve missing member names via findByIds and handle unlinked mandatory contributions', async () => {
    memberRepository.findActive.mockResolvedValue([]);
    memberRepository.findByIds.mockResolvedValue([
      {
        id: 'm-inactive',
        name: 'Socio Retirado',
        status: 'inactive',
      } as Member,
    ]);
    stockRepository.findActive.mockResolvedValue([
      {
        id: 's-1',
        name: 'Ordinaria',
        type: 'Ordinaria',
        value: 100000,
      } as Stock,
    ]);
    stockSubscriptionRepository.findByStocks.mockResolvedValue([
      {
        id: 'sub-1',
        memberId: 'm-inactive',
        stockId: 's-1',
        quantity: 2,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
    ]);
    loanRepository.findAll.mockResolvedValue([
      {
        id: 'l-1',
        memberId: 'm-unknown',
        loanType: 'personalizado',
        outstandingBalance: 100000,
        interestRate: 0.01,
        status: LoanStatus.ACTIVE,
      } as Loan,
    ]);
    loanTypeRepository.findAll.mockResolvedValue([]);
    pendingMemberPaymentRepository.findWithFilters.mockResolvedValue([]);
    ledgerEntryRepository.sumByAccountType.mockResolvedValue(0);
    ledgerEntryRepository.findByAccountType.mockResolvedValue([
      {
        id: 'le-1',
        accountType: MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
        amount: -50000,
        mandatoryContributionId: null,
      } as LedgerEntry,
    ]);
    mandatoryContributionsMock([]);

    const result = await handler.execute();

    expect(result.shareholders).toEqual([
      {
        memberId: 'm-inactive',
        name: 'Socio Retirado',
        sharesCount: 2,
        totalAmount: 200000,
      },
    ]);
    expect(result.debtors).toEqual([
      {
        memberId: 'm-unknown',
        name: 'Socio',
        loanType: 'Personalizado',
        totalDebt: 100000,
        status: 'Al día',
      },
    ]);
    expect(result.reserveFunds).toEqual([
      {
        name: 'Aportes Obligatorios',
        description: 'Aportes comunitarios acumulados',
        amount: 50000,
      },
    ]);
    // Patrimony floor: max(0 + 100k, 200k + 50k) = 250k
    expect(result.totalPatrimony).toBe(250000);
  });

  it('should mark multi-loan debtor as "En mora" when a subsequent loan is overdue and aggregate orphan mandatory contribution IDs', async () => {
    memberRepository.findActive.mockResolvedValue([
      { id: 'm-1', name: 'Carlos Martínez', status: 'active' } as Member,
      { id: 'm-2', name: 'Ana Morales', status: 'active' } as Member,
    ]);
    stockRepository.findActive.mockResolvedValue([
      { id: 's-1', name: 'Tipo B', type: 'Tipo B', value: 100000 } as Stock,
      { id: 's-2', name: 'Tipo A', type: 'Tipo A', value: 100000 } as Stock,
    ]);
    stockSubscriptionRepository.findByStocks.mockResolvedValue([
      {
        id: 'sub-1',
        memberId: 'm-1',
        stockId: 's-1',
        quantity: 2,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
      {
        id: 'sub-2',
        memberId: 'm-2',
        stockId: 's-2',
        quantity: 2,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
      {
        // Subscription referencing unknown stockId should be safely ignored
        id: 'sub-orphan',
        memberId: 'm-1',
        stockId: 's-deleted',
        quantity: 1,
        status: StockSubscriptionStatus.ACTIVE,
      } as StockSubscription,
    ]);
    loanRepository.findAll.mockResolvedValue([
      {
        id: 'l-1',
        memberId: 'm-1',
        loanType: 'corriente',
        outstandingBalance: 500000,
        interestRate: 0.015,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-2',
        memberId: 'm-1',
        loanType: 'agil',
        outstandingBalance: 500000,
        interestRate: 0.02,
        status: LoanStatus.ACTIVE,
      } as Loan,
      {
        id: 'l-3',
        memberId: 'm-2',
        loanType: '',
        outstandingBalance: 1000000,
        interestRate: 0.01,
        status: LoanStatus.ACTIVE,
      } as Loan,
    ]);
    loanTypeRepository.findAll.mockResolvedValue([]);
    // Second loan (l-2) of m-1 is overdue while first loan (l-1) is up to date
    pendingMemberPaymentRepository.findWithFilters.mockResolvedValue([
      {
        loanId: 'l-2',
        status: 'pending',
        type: 'LOAN_PAYMENT',
      } as unknown as PendingMemberPayment,
    ]);
    ledgerEntryRepository.sumByAccountType.mockResolvedValue(0);
    // Entry with mandatoryContributionId not present in configured mandatoryContributions
    ledgerEntryRepository.findByAccountType.mockResolvedValue([
      {
        id: 'le-orphan-id',
        accountType: MANDATORY_CONTRIBUTION_INCOME_ACCOUNT,
        amount: -120000,
        mandatoryContributionId: 'mc-deleted',
      } as LedgerEntry,
    ]);
    mandatoryContributionsMock([
      {
        id: 'mc-active',
        assetType: 'Fondo de Solidaridad',
        value: 15000,
      } as MandatoryContribution,
    ]);

    const result = await handler.execute();

    // Tie-break sorting on equal amounts (alphabetical)
    expect(result.sharesByType.map((s) => s.type)).toEqual([
      'Tipo A',
      'Tipo B',
    ]);
    expect(result.shareholders.map((s) => s.name)).toEqual([
      'Ana Morales',
      'Carlos Martínez',
    ]);

    // Multi-loan debtor m-1 is marked 'En mora' due to second loan l-2
    expect(result.debtors).toEqual([
      {
        memberId: 'm-2',
        name: 'Ana Morales',
        loanType: 'Otro',
        totalDebt: 1000000,
        status: 'Al día',
      },
      {
        memberId: 'm-1',
        name: 'Carlos Martínez',
        loanType: 'Corriente + Ágil',
        totalDebt: 1000000,
        status: 'En mora',
      },
    ]);

    // Orphan mandatoryContributionId aggregated into 'Aportes Obligatorios'
    expect(result.reserveFunds).toEqual([
      {
        name: 'Fondo de Solidaridad',
        description: 'Aporte obligatorio comunitario',
        amount: 0,
      },
      {
        name: 'Aportes Obligatorios',
        description: 'Aportes comunitarios acumulados',
        amount: 120000,
      },
    ]);
    expect(result.totalReserveFunds).toBe(120000);
  });

  function mandatoryContributionsMock(items: MandatoryContribution[]) {
    mandatoryContributionRepository.findAll.mockResolvedValue(items);
  }
});
