/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

export interface ShareTypeSummaryDto {
  type: string;
  nominalValue: number;
  totalShares: number;
  totalAmount: number;
  subscribersCount: number;
}

export interface ShareholderSummaryDto {
  memberId: string;
  name: string;
  sharesCount: number;
  totalAmount: number;
}

export interface LoanPortfolioTypeSummaryDto {
  loanType: string;
  monthlyInterestRate: number;
  activeLoansCount: number;
  totalAmount: number;
}

export interface DebtorSummaryDto {
  memberId: string;
  name: string;
  loanType: string;
  totalDebt: number;
  status: 'Al día' | 'En mora';
}

export interface ReserveFundSummaryDto {
  name: string;
  description?: string;
  amount: number;
}

export class GetFundTransparencySummaryResponseDto {
  totalPatrimony: number;
  solvencyPercentage: number;
  isSolvent: boolean;
  totalSocialCapital: number;
  totalSharesCount: number;
  sharesByType: ShareTypeSummaryDto[];
  shareholders: ShareholderSummaryDto[];
  totalLoansBalance: number;
  activeLoansCount: number;
  loansByType: LoanPortfolioTypeSummaryDto[];
  debtors: DebtorSummaryDto[];
  totalReserveFunds: number;
  reserveFunds: ReserveFundSummaryDto[];
}
