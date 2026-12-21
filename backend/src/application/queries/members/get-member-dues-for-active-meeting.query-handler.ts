import { MeetingRepository } from '@domain/ports/repositories/meeting-repository.port';
import { MemberRepository } from '@domain/ports/repositories/member-repository.port';
import { MemberNotFoundException } from '@application/exceptions/member-not-found.exception';
import { MandatoryContributionRepository } from '@domain/ports/repositories/mandatory-contribution-repository.port';
import { StockSubscriptionRepository } from '@domain/ports/repositories/stock-subscription-repository.port';
import { LoanRepository } from '@domain/ports/repositories/loan-repository.port';
import { LoanTransactionDetailRepository } from '@domain/ports/repositories/loan-transaction-detail-repository.port';
import { StockRepository } from '@domain/ports/repositories/stock-repository.port';
import { Loan } from '@domain/entities/loan.entity';
import { Stock } from '@domain/entities/stock.entity';
import { MemberDueResponseDto } from '@application/dto/members/member-due-response.dto';
import { LoanTransactionType } from '@domain/entities/loan-transaction-detail.entity';
import { MemberDuesCalculatorService } from '@domain/services/member-dues-calculator.service';

export class GetMemberDuesForActiveMeetingQueryHandler {
  private readonly duesCalculator: MemberDuesCalculatorService;

  constructor(
    private readonly meetingRepository: MeetingRepository,
    private readonly memberRepository: MemberRepository,
    private readonly mandatoryContributionRepository: MandatoryContributionRepository,
    private readonly stockSubscriptionRepository: StockSubscriptionRepository,
    private readonly loanRepository: LoanRepository,
    private readonly loanTransactionDetailRepository: LoanTransactionDetailRepository,
    private readonly stockRepository: StockRepository,
    duesCalculator?: MemberDuesCalculatorService,
  ) {
    this.duesCalculator = duesCalculator ?? new MemberDuesCalculatorService();
  }

  async execute(memberId: string): Promise<MemberDueResponseDto[]> {
    // 1. Obtener reunión activa (opcional)
    const activeMeeting = await this.meetingRepository.findActive();

    // 2. Validar que el miembro existe
    const member = await this.memberRepository.findById(memberId);
    if (!member) {
      throw new MemberNotFoundException(memberId);
    }

    // 3. Obtener contribuciones obligatorias
    const mandatoryContributions =
      await this.mandatoryContributionRepository.findAll();

    // 4. Obtener suscripciones activas del miembro
    const activeSubscriptions =
      await this.stockSubscriptionRepository.findActiveByMember(memberId);

    // 5. Obtener préstamos activos del miembro
    const activeLoans = await this.loanRepository.findActiveByMember(memberId);

    // 6. Calcular obligaciones mandatorias
    const mandatoryDues =
      this.duesCalculator.calculateMandatoryContributionDues(
        mandatoryContributions,
      );

    // 7. Calcular obligaciones de acciones
    const stockDues = await this.calculateStockFeeDues(activeSubscriptions);

    // 8. Filtrar préstamos sin pago de interés en la reunión activa (si existe) y calcular obligaciones
    // Si no hay reunión activa, se retornan todos los préstamos activos sin filtrar
    const unpaidLoans = await this.filterUnpaidLoans(
      activeLoans,
      activeMeeting?.id,
    );
    const loanDues = this.duesCalculator.calculateLoanPaymentDues(unpaidLoans);

    return [...mandatoryDues, ...stockDues, ...loanDues];
  }

  private async calculateStockFeeDues(
    subscriptions: Array<{ stockId: string; quantity: number }>,
  ): Promise<MemberDueResponseDto[]> {
    const uniqueStockIds = Array.from(
      new Set(
        subscriptions
          .filter((sub) => sub.quantity > 0)
          .map((sub) => sub.stockId),
      ),
    );
    let stockMap = new Map<string, Stock>();
    if (uniqueStockIds.length > 0) {
      const stocks = await this.stockRepository.findByIds(uniqueStockIds);
      stockMap = new Map(stocks.map((s) => [s.id, s]));
    }

    return this.duesCalculator.calculateStockFeeDues(subscriptions, stockMap);
  }

  private async filterUnpaidLoans(
    activeLoans: Loan[],
    meetingId?: string,
  ): Promise<Loan[]> {
    // Si no hay meetingId, retornar todos los préstamos activos sin filtrar
    if (!meetingId) {
      return activeLoans;
    }

    if (activeLoans.length === 0) {
      return [];
    }

    const unpaidLoans: Loan[] = [];

    const loanIds = activeLoans.map((l) => l.id);
    const transactions =
      await this.loanTransactionDetailRepository.findByLoansAndMeeting(
        loanIds,
        meetingId,
      );

    for (const loan of activeLoans) {
      // Filtrar transacciones para este préstamo específico
      const loanTransactions = transactions.filter((t) => t.loanId === loan.id);

      // Verificar si hay algún pago de interés en estas transacciones
      const hasInterestPayment = loanTransactions.some(
        (transaction) =>
          transaction.transactionType ===
          String(LoanTransactionType.INTEREST_PAYMENT),
      );

      // Si no hay pago de interés, agregar a la lista de préstamos sin pagar
      if (!hasInterestPayment) {
        unpaidLoans.push(loan);
      }
    }

    return unpaidLoans;
  }
}
