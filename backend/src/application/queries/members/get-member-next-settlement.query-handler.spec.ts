/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { GetMemberNextSettlementQueryHandler } from './get-member-next-settlement.query-handler';
import { MeetingRepository } from '@domain/ports/repositories/meeting-repository.port';
import { MemberRepository } from '@domain/ports/repositories/member-repository.port';
import { OperationRepository } from '@domain/ports/repositories/operation-repository.port';
import { MandatoryContributionRepository } from '@domain/ports/repositories/mandatory-contribution-repository.port';
import { StockSubscriptionRepository } from '@domain/ports/repositories/stock-subscription-repository.port';
import { LoanRepository } from '@domain/ports/repositories/loan-repository.port';
import { LoanTransactionDetailRepository } from '@domain/ports/repositories/loan-transaction-detail-repository.port';
import { StockRepository } from '@domain/ports/repositories/stock-repository.port';
import { CalculateMemberInsuranceUseCase } from '@application/use-cases/members/calculate-member-insurance.use-case';
import { Meeting } from '@domain/entities/meeting.entity';
import { Member } from '@domain/entities/member.entity';
import { Operation } from '@domain/entities/operation.entity';
import { OperationType } from '@domain/enums/operation-type.enum';
import { MandatoryContribution } from '@domain/entities/mandatory-contribution.entity';
import { StockSubscription } from '@domain/entities/stock-subscription.entity';
import { Loan } from '@domain/entities/loan.entity';
import {
  LoanTransactionDetail,
  LoanTransactionType,
} from '@domain/entities/loan-transaction-detail.entity';
import { Stock } from '@domain/entities/stock.entity';
import { PaymentType } from '@domain/enums/payment-type.enum';
import { MemberNotFoundException } from '@application/exceptions/member-not-found.exception';

describe('GetMemberNextSettlementQueryHandler', () => {
  let queryHandler: GetMemberNextSettlementQueryHandler;
  let meetingRepository: jest.Mocked<MeetingRepository>;
  let memberRepository: jest.Mocked<MemberRepository>;
  let operationRepository: jest.Mocked<OperationRepository>;
  let mandatoryContributionRepository: jest.Mocked<MandatoryContributionRepository>;
  let stockSubscriptionRepository: jest.Mocked<StockSubscriptionRepository>;
  let loanRepository: jest.Mocked<LoanRepository>;
  let loanTransactionDetailRepository: jest.Mocked<LoanTransactionDetailRepository>;
  let stockRepository: jest.Mocked<StockRepository>;
  let calculateMemberInsuranceUseCase: jest.Mocked<CalculateMemberInsuranceUseCase>;

  const memberId = '550e8400-e29b-41d4-a716-446655440000';
  const meetingId = '660e8400-e29b-41d4-a716-446655440001';
  const meetingDate = new Date('2026-12-20T18:00:00.000Z');

  const createMember = () =>
    Member.fromPersistence({
      id: memberId,
      name: 'Socio Prueba',
      email: 'socio@example.com',
      status: 'active',
      role: 'member',
      registrationDate: new Date('2025-01-01'),
    });

  const createActiveMeeting = () =>
    Meeting.fromPersistence({
      id: meetingId,
      date: meetingDate,
      status: 'active',
      notes: 'Reunión mensual',
    });

  const createStock = (
    id: string,
    type: string,
    monthlyContribution: number,
  ) => {
    const stock = Stock.create({
      type,
      value: 500000,
      monthlyContribution,
    });
    Reflect.set(stock, 'id', id);
    return stock;
  };

  const createLoan = (
    id: string,
    outstandingBalance: number,
    monthlyPaymentAmount = 100000,
  ) =>
    Loan.fromPersistence({
      id,
      member_id: memberId,
      loan_type: 'corriente',
      approved_amount: 1000000,
      disbursed_amount: 1000000,
      outstanding_balance: outstandingBalance,
      monthly_payment_amount: monthlyPaymentAmount,
      interest_rate: 0.02,
      term: 10,
      status: 'active',
      creation_date: new Date('2026-01-15T10:00:00Z'),
    });

  beforeEach(() => {
    meetingRepository = {
      findById: jest.fn(),
      findActive: jest.fn(),
      findAll: jest.fn(),
      save: jest.fn(),
      findLatestClosed: jest.fn(),
    };

    memberRepository = {
      findById: jest.fn(),
      findActive: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<MemberRepository>;

    operationRepository = {
      findById: jest.fn(),
      findByMeeting: jest.fn(),
      findByMeetingAndType: jest.fn(),
      findByMeetingAndTypes: jest.fn(),
      findByMember: jest.fn(),
      findWithPagination: jest.fn(),
      save: jest.fn(),
      saveWithEntries: jest.fn(),
      delete: jest.fn(),
    };

    mandatoryContributionRepository = {
      findById: jest.fn(),
      findByAssetType: jest.fn(),
      findAll: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    stockSubscriptionRepository = {
      findById: jest.fn(),
      findByMemberAndStock: jest.fn(),
      findByMember: jest.fn(),
      findActiveByMember: jest.fn(),
      findFreeOfFinancing: jest.fn(),
      save: jest.fn(),
      saveMany: jest.fn(),
      findByStock: jest.fn(),
    } as unknown as jest.Mocked<StockSubscriptionRepository>;

    loanRepository = {
      findById: jest.fn(),
      findActiveByMember: jest.fn(),
      save: jest.fn(),
      findAll: jest.fn(),
    } as unknown as jest.Mocked<LoanRepository>;

    loanTransactionDetailRepository = {
      findById: jest.fn(),
      findByLoan: jest.fn(),
      findByLoanWithPagination: jest.fn(),
      findByLoans: jest.fn(),
      findByLoanAndMeeting: jest.fn(),
      findByLoansAndMeeting: jest.fn(),
      findByOperationIds: jest.fn(),
      save: jest.fn(),
      saveMany: jest.fn(),
      deleteByOperation: jest.fn(),
    };

    stockRepository = {
      findById: jest.fn(),
      findByIds: jest.fn(),
      findAll: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
    } as unknown as jest.Mocked<StockRepository>;

    calculateMemberInsuranceUseCase = {
      execute: jest.fn().mockResolvedValue({ insuranceAmount: 0 }),
    } as unknown as jest.Mocked<CalculateMemberInsuranceUseCase>;

    queryHandler = new GetMemberNextSettlementQueryHandler(
      meetingRepository,
      memberRepository,
      operationRepository,
      mandatoryContributionRepository,
      stockSubscriptionRepository,
      loanRepository,
      loanTransactionDetailRepository,
      stockRepository,
      calculateMemberInsuranceUseCase,
    );
  });

  it('should throw MemberNotFoundException when member does not exist', async () => {
    memberRepository.findById.mockResolvedValue(null);

    await expect(queryHandler.execute(memberId)).rejects.toThrow(
      MemberNotFoundException,
    );
  });

  it('should return no_active_meeting estimate with all dues and insurance when no active meeting exists', async () => {
    const stock = createStock('stock-1', 'Ordinaria', 25000);
    const loan = createLoan('loan-1', 900000);

    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(null);
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([
      StockSubscription.create({ memberId, stockId: 'stock-1', quantity: 2 }),
    ]);
    stockRepository.findByIds.mockResolvedValue([stock]);
    loanRepository.findActiveByMember.mockResolvedValue([loan]);
    calculateMemberInsuranceUseCase.execute.mockResolvedValue({
      insuranceAmount: 500,
    });

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('no_active_meeting');
    expect(result.hasActiveMeeting).toBe(false);
    expect(result.hasPaidInActiveMeeting).toBe(false);
    expect(result.isEstimate).toBe(true);
    expect(result.activeMeetingId).toBeNull();
    expect(result.activeMeetingDate).toBeNull();
    // 10000 mandatory + 50000 stock + 118000 loan (100000 + 18000) + 500 insurance = 178500
    expect(result.totalAmount).toBe(178500);
    expect(result.dues.map((d) => d.type)).toEqual([
      PaymentType.MANDATORY_CONTRIBUTION,
      PaymentType.STOCK_FEE,
      PaymentType.LOAN_PAYMENT,
      PaymentType.INSURANCE,
    ]);
    const insuranceExecuteSpy = jest.spyOn(
      calculateMemberInsuranceUseCase,
      'execute',
    );
    expect(insuranceExecuteSpy).toHaveBeenCalledWith({
      memberId,
      capitalPayment: 100000,
    });
  });

  it('should return active_meeting_pending when active meeting exists and member has not paid yet', async () => {
    const stock = createStock('stock-1', 'Ordinaria', 25000);
    const loan = createLoan('loan-1', 1000000);

    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(createActiveMeeting());
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([
      StockSubscription.create({ memberId, stockId: 'stock-1', quantity: 2 }),
    ]);
    stockRepository.findByIds.mockResolvedValue([stock]);
    loanRepository.findActiveByMember.mockResolvedValue([loan]);
    operationRepository.findByMember.mockResolvedValue([]);
    loanTransactionDetailRepository.findByLoansAndMeeting.mockResolvedValue([]);
    calculateMemberInsuranceUseCase.execute.mockResolvedValue({
      insuranceAmount: 800,
    });

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('active_meeting_pending');
    expect(result.hasActiveMeeting).toBe(true);
    expect(result.hasPaidInActiveMeeting).toBe(false);
    expect(result.isEstimate).toBe(false);
    expect(result.activeMeetingId).toBe(meetingId);
    expect(result.activeMeetingDate).toEqual(meetingDate);
    // 10000 + 50000 + 120000 + 800 = 180800
    expect(result.totalAmount).toBe(180800);
  });

  it('should return next_meeting_estimate INCLUDING active loans (on updated balances) and insurance when member already paid in active meeting', async () => {
    const stock = createStock('stock-1', 'Ordinaria', 25000);
    // Loan balance already reduced from 1,000,000 to 900,000 after payment in active meeting
    const loan = createLoan('loan-1', 900000);
    const monthlyOp = Operation.create({
      memberId,
      meetingId,
      type: OperationType.MONTHLY_PAYMENT,
      date: meetingDate,
    });
    const interestPayment = LoanTransactionDetail.create({
      loanId: loan.id,
      transactionType: LoanTransactionType.INTEREST_PAYMENT,
      amount: 20000,
    });

    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(createActiveMeeting());
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([
      StockSubscription.create({ memberId, stockId: 'stock-1', quantity: 2 }),
    ]);
    stockRepository.findByIds.mockResolvedValue([stock]);
    loanRepository.findActiveByMember.mockResolvedValue([loan]);
    operationRepository.findByMember.mockResolvedValue([monthlyOp]);
    loanTransactionDetailRepository.findByLoansAndMeeting.mockResolvedValue([
      interestPayment,
    ]);
    calculateMemberInsuranceUseCase.execute.mockResolvedValue({
      insuranceAmount: 400,
    });

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('next_meeting_estimate');
    expect(result.hasActiveMeeting).toBe(true);
    expect(result.hasPaidInActiveMeeting).toBe(true);
    expect(result.isEstimate).toBe(true);
    expect(result.activeMeetingId).toBe(meetingId);
    expect(result.activeMeetingDate).toEqual(meetingDate);

    // Crucial: loan-1 MUST BE INCLUDED in the next meeting estimate on its updated 900k balance!
    const loanDues = result.dues.filter(
      (d) => d.type === PaymentType.LOAN_PAYMENT,
    );
    expect(loanDues).toHaveLength(1);
    expect(loanDues[0].amount).toBe(118000); // 100000 + 2% of 900000
    expect(loanDues[0].details?.outstanding_balance).toBe(900000);

    // Insurance must be included and calculated with capitalPayment = 100000
    const insuranceDue = result.dues.find(
      (d) => d.type === PaymentType.INSURANCE,
    );
    expect(insuranceDue).toEqual({
      type: PaymentType.INSURANCE,
      description: 'Seguro de deuda',
      amount: 400,
    });
    const insuranceExecuteSpy = jest.spyOn(
      calculateMemberInsuranceUseCase,
      'execute',
    );
    expect(insuranceExecuteSpy).toHaveBeenCalledWith({
      memberId,
      capitalPayment: 100000,
    });

    // 10000 + 50000 + 118000 + 400 = 178400
    expect(result.totalAmount).toBe(178400);
  });

  it('should stay active_meeting_pending and exclude only the paid loan if member made an extraordinary loan payment without monthly payment', async () => {
    const stock = createStock('stock-1', 'Ordinaria', 25000);
    const loan1 = createLoan('loan-1', 900000);
    const loan2 = createLoan('loan-2', 500000, 50000);

    const interestPaymentLoan1 = LoanTransactionDetail.create({
      loanId: loan1.id,
      transactionType: LoanTransactionType.INTEREST_PAYMENT,
      amount: 20000,
    });

    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(createActiveMeeting());
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([
      StockSubscription.create({ memberId, stockId: 'stock-1', quantity: 2 }),
    ]);
    stockRepository.findByIds.mockResolvedValue([stock]);
    loanRepository.findActiveByMember.mockResolvedValue([loan1, loan2]);
    // No MONTHLY_PAYMENT / MANDATORY_CONTRIBUTION / STOCK_FEE ops yet
    operationRepository.findByMember.mockResolvedValue([]);
    loanTransactionDetailRepository.findByLoansAndMeeting.mockResolvedValue([
      interestPaymentLoan1,
    ]);

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('active_meeting_pending');
    expect(result.hasPaidInActiveMeeting).toBe(false);
    expect(result.isEstimate).toBe(false);

    const loanDues = result.dues.filter(
      (d) => d.type === PaymentType.LOAN_PAYMENT,
    );
    expect(loanDues).toHaveLength(1);
    expect(loanDues[0].referenceId).toBe('loan-2');
    // 10000 + 50000 + (50000 + 10000) = 120000
    expect(result.totalAmount).toBe(120000);
  });

  it('should detect loan-only member who paid all active loans in active meeting as next_meeting_estimate', async () => {
    const loan = createLoan('loan-1', 400000, 100000);
    const loanOp = Operation.create({
      memberId,
      meetingId,
      type: OperationType.LOAN_PAYMENT,
      date: meetingDate,
    });
    const interestPayment = LoanTransactionDetail.create({
      loanId: loan.id,
      transactionType: LoanTransactionType.INTEREST_PAYMENT,
      amount: 10000,
    });

    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(createActiveMeeting());
    mandatoryContributionRepository.findAll.mockResolvedValue([]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([]);
    loanRepository.findActiveByMember.mockResolvedValue([loan]);
    operationRepository.findByMember
      .mockResolvedValueOnce([]) // monthly settlement types
      .mockResolvedValueOnce([loanOp]); // LOAN_PAYMENT check
    loanTransactionDetailRepository.findByLoansAndMeeting.mockResolvedValue([
      interestPayment,
    ]);

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('next_meeting_estimate');
    expect(result.hasPaidInActiveMeeting).toBe(true);
    expect(result.isEstimate).toBe(true);
    expect(result.dues).toHaveLength(1);
    expect(result.dues[0].amount).toBe(108000); // 100000 + 2% of 400000
    expect(result.totalAmount).toBe(108000);
  });

  it('should not include insurance item when calculated insuranceAmount is 0', async () => {
    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(null);
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([]);
    loanRepository.findActiveByMember.mockResolvedValue([]);
    calculateMemberInsuranceUseCase.execute.mockResolvedValue({
      insuranceAmount: 0,
    });

    const result = await queryHandler.execute(memberId);

    expect(result.dues.some((d) => d.type === PaymentType.INSURANCE)).toBe(
      false,
    );
    expect(result.totalAmount).toBe(10000);
  });

  it('should handle active meeting when member has no active loans', async () => {
    memberRepository.findById.mockResolvedValue(createMember());
    meetingRepository.findActive.mockResolvedValue(createActiveMeeting());
    mandatoryContributionRepository.findAll.mockResolvedValue([
      MandatoryContribution.create({ assetType: 'Solidaridad', value: 10000 }),
    ]);
    stockSubscriptionRepository.findActiveByMember.mockResolvedValue([]);
    loanRepository.findActiveByMember.mockResolvedValue([]);
    operationRepository.findByMember.mockResolvedValue([]);
    calculateMemberInsuranceUseCase.execute.mockResolvedValue({
      insuranceAmount: 0,
    });

    const result = await queryHandler.execute(memberId);

    expect(result.settlementContext).toBe('active_meeting_pending');
    expect(result.hasActiveMeeting).toBe(true);
    expect(result.hasPaidInActiveMeeting).toBe(false);
    expect(result.isEstimate).toBe(false);
    expect(result.totalAmount).toBe(10000);
  });
});
