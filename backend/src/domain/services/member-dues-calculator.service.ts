/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { Loan } from '../entities/loan.entity';
import { Stock } from '../entities/stock.entity';
import { PaymentType } from '../enums/payment-type.enum';

export interface CalculatedMemberDueDetails {
  interest: number;
  principal: number;
  outstanding_balance: number;
}

export interface CalculatedMemberDue {
  type: PaymentType;
  description: string;
  amount: number;
  referenceId?: string;
  details?: CalculatedMemberDueDetails;
  monthlyContribution?: number;
  stockQuantity?: number;
  noveltyComment?: string;
  creationDate?: string;
}

/**
 * Pure domain service that calculates member settlement dues
 * (mandatory contributions, stock fees, and loan installments)
 * without infrastructure or framework dependencies.
 */
export class MemberDuesCalculatorService {
  calculateMandatoryContributionDues(
    contributions: Array<{ id: string; assetType: string; value: number }>,
  ): CalculatedMemberDue[] {
    return contributions.map((contribution) => ({
      type: PaymentType.MANDATORY_CONTRIBUTION,
      description: contribution.assetType,
      amount: contribution.value,
      referenceId: contribution.id,
    }));
  }

  calculateStockFeeDues(
    subscriptions: Array<{ stockId: string; quantity: number }>,
    stockMap: Map<string, Stock>,
  ): CalculatedMemberDue[] {
    const groupedByStock = subscriptions.reduce(
      (acc, sub) => {
        if (!acc[sub.stockId]) {
          acc[sub.stockId] = 0;
        }
        acc[sub.stockId] += sub.quantity;
        return acc;
      },
      {} as Record<string, number>,
    );

    const stockDues: CalculatedMemberDue[] = [];

    for (const [stockId, totalQuantity] of Object.entries(groupedByStock)) {
      if (totalQuantity > 0) {
        const stock = stockMap.get(stockId);
        if (stock && stock.monthlyContribution > 0) {
          stockDues.push({
            type: PaymentType.STOCK_FEE,
            description: `Cuota de acción: ${stock.type}`,
            amount: totalQuantity * stock.monthlyContribution,
            referenceId: stock.id,
            monthlyContribution: stock.monthlyContribution,
            stockQuantity: totalQuantity,
          });
        }
      }
    }

    return stockDues;
  }

  calculateLoanPaymentDues(loans: Loan[]): CalculatedMemberDue[] {
    return loans
      .filter((loan) => loan.outstandingBalance > 0)
      .map((loan) => {
        const principalComponent = Math.min(
          loan.monthlyPaymentAmount,
          loan.outstandingBalance,
        );
        const interestComponent = loan.outstandingBalance * loan.interestRate;

        return {
          type: PaymentType.LOAN_PAYMENT,
          description: `Cuota préstamo: ${loan.loanType}`,
          amount: principalComponent + interestComponent,
          referenceId: loan.id,
          creationDate: loan.creationDate.toISOString().split('T')[0],
          details: {
            interest: interestComponent,
            principal: principalComponent,
            outstanding_balance: loan.outstandingBalance,
          },
        };
      });
  }

  calculateTotalCapitalPayment(dues: CalculatedMemberDue[]): number {
    return dues
      .filter((due) => due.type === PaymentType.LOAN_PAYMENT)
      .reduce((sum, due) => sum + (due.details?.principal || 0), 0);
  }
}
