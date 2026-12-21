/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { MeetingRepository } from '@domain/ports/repositories/meeting-repository.port';
import { MemberRepository } from '@domain/ports/repositories/member-repository.port';
import { OperationRepository } from '@domain/ports/repositories/operation-repository.port';
import { MandatoryContributionRepository } from '@domain/ports/repositories/mandatory-contribution-repository.port';
import { StockSubscriptionRepository } from '@domain/ports/repositories/stock-subscription-repository.port';
import { LoanRepository } from '@domain/ports/repositories/loan-repository.port';
import { LoanTransactionDetailRepository } from '@domain/ports/repositories/loan-transaction-detail-repository.port';
import { StockRepository } from '@domain/ports/repositories/stock-repository.port';
import { Loan } from '@domain/entities/loan.entity';
import { Stock } from '@domain/entities/stock.entity';
import { LoanTransactionType } from '@domain/entities/loan-transaction-detail.entity';
import { OperationType } from '@domain/enums/operation-type.enum';
import { PaymentType } from '@domain/enums/payment-type.enum';
import { MemberDuesCalculatorService } from '@domain/services/member-dues-calculator.service';
import { MemberNotFoundException } from '@application/exceptions/member-not-found.exception';
import { MemberDueResponseDto } from '@application/dto/members/member-due-response.dto';
import {
  MemberNextSettlementResponseDto,
  SettlementContext,
} from '@application/dto/members/member-next-settlement-response.dto';
import { CalculateMemberInsuranceUseCase } from '@application/use-cases/members/calculate-member-insurance.use-case';

const MONTHLY_SETTLEMENT_OPERATION_TYPES: OperationType[] = [
  OperationType.MONTHLY_PAYMENT,
  OperationType.MANDATORY_CONTRIBUTION,
  OperationType.STOCK_FEE,
];

/**
 * Computes the next settlement for a member taking into account whether an
 * active meeting exists and whether the member has already paid in it.
 *
 * - No active meeting: returns full estimation for the upcoming meeting.
 * - Active meeting & member has NOT paid: returns pending dues for the active meeting.
 * - Active meeting & member HAS paid: returns full estimation for the next meeting
 *   using updated post-payment balances (including all active loans and debt insurance).
 */
export class GetMemberNextSettlementQueryHandler {
  private readonly duesCalculator: MemberDuesCalculatorService;

  constructor(
    private readonly meetingRepository: MeetingRepository,
    private readonly memberRepository: MemberRepository,
    private readonly operationRepository: OperationRepository,
    private readonly mandatoryContributionRepository: MandatoryContributionRepository,
    private readonly stockSubscriptionRepository: StockSubscriptionRepository,
    private readonly loanRepository: LoanRepository,
    private readonly loanTransactionDetailRepository: LoanTransactionDetailRepository,
    private readonly stockRepository: StockRepository,
    private readonly calculateMemberInsuranceUseCase: CalculateMemberInsuranceUseCase,
    duesCalculator?: MemberDuesCalculatorService,
  ) {
    this.duesCalculator = duesCalculator ?? new MemberDuesCalculatorService();
  }

  async execute(memberId: string): Promise<MemberNextSettlementResponseDto> {
    const member = await this.memberRepository.findById(memberId);
    if (!member) {
      throw new MemberNotFoundException(memberId);
    }

    const [
      activeMeeting,
      mandatoryContributions,
      activeSubscriptions,
      activeLoans,
    ] = await Promise.all([
      this.meetingRepository.findActive(),
      this.mandatoryContributionRepository.findAll(),
      this.stockSubscriptionRepository.findActiveByMember(memberId),
      this.loanRepository.findActiveByMember(memberId),
    ]);

    const uniqueStockIds = Array.from(
      new Set(
        activeSubscriptions
          .filter((sub) => sub.quantity > 0)
          .map((sub) => sub.stockId),
      ),
    );
    const stockMap = new Map<string, Stock>();
    if (uniqueStockIds.length > 0) {
      const stocks = await this.stockRepository.findByIds(uniqueStockIds);
      for (const stock of stocks) {
        stockMap.set(stock.id, stock);
      }
    }

    const mandatoryDues =
      this.duesCalculator.calculateMandatoryContributionDues(
        mandatoryContributions,
      );
    const stockDues = this.duesCalculator.calculateStockFeeDues(
      activeSubscriptions,
      stockMap,
    );

    let settlementContext: SettlementContext;
    let hasActiveMeeting = false;
    let hasPaidInActiveMeeting = false;
    let isEstimate = true;
    let loansForCalculation: Loan[] = activeLoans;

    if (activeMeeting) {
      hasActiveMeeting = true;

      const [monthlyOps, unpaidLoans] = await Promise.all([
        this.operationRepository.findByMember(memberId, {
          meetingId: activeMeeting.id,
          types: MONTHLY_SETTLEMENT_OPERATION_TYPES,
        }),
        this.filterUnpaidLoans(activeLoans, activeMeeting.id),
      ]);

      if (monthlyOps.length > 0) {
        hasPaidInActiveMeeting = true;
      } else if (mandatoryDues.length === 0 && stockDues.length === 0) {
        // Edge case: member has no mandatory contributions or stock fees (loan-only member)
        const loanOps = await this.operationRepository.findByMember(memberId, {
          meetingId: activeMeeting.id,
          types: [OperationType.LOAN_PAYMENT],
        });
        hasPaidInActiveMeeting = loanOps.length > 0 && unpaidLoans.length === 0;
      }

      if (hasPaidInActiveMeeting) {
        settlementContext = 'next_meeting_estimate';
        isEstimate = true;
        // Include all active loans using their updated post-payment balances
        loansForCalculation = activeLoans;
      } else {
        settlementContext = 'active_meeting_pending';
        isEstimate = false;
        loansForCalculation = unpaidLoans;
      }
    } else {
      settlementContext = 'no_active_meeting';
      hasActiveMeeting = false;
      hasPaidInActiveMeeting = false;
      isEstimate = true;
      loansForCalculation = activeLoans;
    }

    const loanDues =
      this.duesCalculator.calculateLoanPaymentDues(loansForCalculation);

    const capitalPayment =
      this.duesCalculator.calculateTotalCapitalPayment(loanDues);

    const { insuranceAmount } =
      await this.calculateMemberInsuranceUseCase.execute({
        memberId,
        capitalPayment,
      });

    const dues: MemberDueResponseDto[] = [
      ...mandatoryDues,
      ...stockDues,
      ...loanDues,
    ];

    if (insuranceAmount > 0) {
      dues.push({
        type: PaymentType.INSURANCE,
        description: 'Seguro de deuda',
        amount: insuranceAmount,
      });
    }

    const totalAmount = dues.reduce(
      (sum, due) => sum + (Number(due.amount) || 0),
      0,
    );

    return {
      settlementContext,
      hasActiveMeeting,
      hasPaidInActiveMeeting,
      isEstimate,
      activeMeetingId: activeMeeting?.id ?? null,
      activeMeetingDate: activeMeeting?.date ?? null,
      totalAmount,
      dues,
    };
  }

  private async filterUnpaidLoans(
    activeLoans: Loan[],
    meetingId: string,
  ): Promise<Loan[]> {
    if (activeLoans.length === 0) {
      return [];
    }

    const loanIds = activeLoans.map((l) => l.id);
    const transactions =
      await this.loanTransactionDetailRepository.findByLoansAndMeeting(
        loanIds,
        meetingId,
      );

    return activeLoans.filter((loan) => {
      const loanTransactions = transactions.filter((t) => t.loanId === loan.id);
      const hasInterestPayment = loanTransactions.some(
        (transaction) =>
          transaction.transactionType ===
          String(LoanTransactionType.INTEREST_PAYMENT),
      );
      return !hasInterestPayment;
    });
  }
}
