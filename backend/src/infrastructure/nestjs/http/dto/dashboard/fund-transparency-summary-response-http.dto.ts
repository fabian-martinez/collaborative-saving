/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ShareTypeSummaryHttpDto {
  @ApiProperty({
    description: 'Share type / stock name',
    example: 'Acción Grande',
  })
  type: string;

  @ApiProperty({
    description: 'Current nominal value per share',
    example: 500000,
  })
  nominal_value: number;

  @ApiProperty({
    description: 'Total active shares emitted of this type',
    example: 36,
  })
  total_shares: number;

  @ApiProperty({
    description: 'Total capital accumulated for this share type',
    example: 18000000,
  })
  total_amount: number;

  @ApiProperty({
    description:
      'Number of distinct active subscribers holding this share type',
    example: 14,
  })
  subscribers_count: number;
}

export class ShareholderSummaryHttpDto {
  @ApiProperty({
    description: 'Member unique identifier',
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  })
  member_id: string;

  @ApiProperty({
    description: 'Member full name',
    example: 'Carlos Martínez',
  })
  name: string;

  @ApiProperty({
    description: 'Total active shares subscribed by the member',
    example: 8,
  })
  shares_count: number;

  @ApiProperty({
    description: 'Total capital held in shares by the member',
    example: 2450000,
  })
  total_amount: number;
}

export class LoanPortfolioTypeSummaryHttpDto {
  @ApiProperty({
    description: 'Loan modality display name',
    example: 'Corriente',
  })
  loan_type: string;

  @ApiProperty({
    description: 'Monthly interest rate as decimal (e.g., 0.015 for 1.5%)',
    example: 0.015,
  })
  monthly_interest_rate: number;

  @ApiProperty({
    description: 'Number of active loans of this modality',
    example: 8,
  })
  active_loans_count: number;

  @ApiProperty({
    description: 'Total outstanding loan balance for this modality',
    example: 12200000,
  })
  total_amount: number;
}

export class DebtorSummaryHttpDto {
  @ApiProperty({
    description: 'Member unique identifier',
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  })
  member_id: string;

  @ApiProperty({
    description: 'Member full name',
    example: 'Carlos Martínez',
  })
  name: string;

  @ApiProperty({
    description: 'Active loan modality or combined modalities',
    example: 'Corriente + Ágil',
  })
  loan_type: string;

  @ApiProperty({
    description: 'Total active outstanding debt of the member',
    example: 800000,
  })
  total_debt: number;

  @ApiProperty({
    description: 'Payment standing status of the member portfolio',
    enum: ['Al día', 'En mora'],
    example: 'Al día',
  })
  status: 'Al día' | 'En mora';
}

export class ReserveFundSummaryHttpDto {
  @ApiProperty({
    description: 'Reserve fund display name',
    example: 'Fondo de Seguros',
  })
  name: string;

  @ApiPropertyOptional({
    description: 'Optional reserve fund description',
    example: 'Seguro colectivo de cartera',
  })
  description?: string;

  @ApiProperty({
    description: 'Accumulated reserve fund amount',
    example: 750000,
  })
  amount: number;
}

export class GetFundTransparencySummaryResponseHttpDto {
  @ApiProperty({
    description: 'Total fund patrimony in circulation',
    example: 45200000,
  })
  total_patrimony: number;

  @ApiProperty({
    description: 'Portfolio solvency percentage (0 - 100)',
    example: 100,
  })
  solvency_percentage: number;

  @ApiProperty({
    description:
      'Indicates whether the fund meets the solvency threshold (>= 90%)',
    example: true,
  })
  is_solvent: boolean;

  @ApiProperty({
    description: 'Global social capital (sum of active shares * nominal value)',
    example: 28500000,
  })
  total_social_capital: number;

  @ApiProperty({
    description: 'Total count of active subscribed shares across the fund',
    example: 91,
  })
  total_shares_count: number;

  @ApiProperty({
    description: 'Share capital breakdown by share type',
    type: [ShareTypeSummaryHttpDto],
  })
  shares_by_type: ShareTypeSummaryHttpDto[];

  @ApiProperty({
    description: 'Collective distribution of shares by member',
    type: [ShareholderSummaryHttpDto],
  })
  shareholders: ShareholderSummaryHttpDto[];

  @ApiProperty({
    description: 'Total outstanding balance of active loans',
    example: 16700000,
  })
  total_loans_balance: number;

  @ApiProperty({
    description: 'Count of active loans',
    example: 13,
  })
  active_loans_count: number;

  @ApiProperty({
    description: 'Active loan portfolio breakdown by loan type',
    type: [LoanPortfolioTypeSummaryHttpDto],
  })
  loans_by_type: LoanPortfolioTypeSummaryHttpDto[];

  @ApiProperty({
    description: 'Collective active loan portfolio grouped by debtor',
    type: [DebtorSummaryHttpDto],
  })
  debtors: DebtorSummaryHttpDto[];

  @ApiProperty({
    description: 'Total balance of reserve and mandatory community funds',
    example: 1250000,
  })
  total_reserve_funds: number;

  @ApiProperty({
    description: 'Breakdown of reserve and community funds',
    type: [ReserveFundSummaryHttpDto],
  })
  reserve_funds: ReserveFundSummaryHttpDto[];
}
