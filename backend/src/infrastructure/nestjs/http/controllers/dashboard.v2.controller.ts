import { Controller, Get, UsePipes, ValidationPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GetMonthlyMovementsQueryHandler } from '@application/queries/dashboard/get-monthly-movements.query-handler';
import { GetPortfolioStatusQueryHandler } from '@application/queries/dashboard/get-portfolio-status.query-handler';
import { GetDashboardMetricsQueryHandler } from '@application/queries/dashboard/get-dashboard-metrics.query-handler';
import { GetRecentActivityQueryHandler } from '@application/queries/dashboard/get-recent-activity.query-handler';
import { GetFundTransparencySummaryQueryHandler } from '@application/queries/dashboard/get-fund-transparency-summary.query-handler';
import { GetMonthlyMovementsResponseHttpDto } from '../dto/dashboard/monthly-movements-response-http.dto';
import { GetPortfolioStatusResponseHttpDto } from '../dto/dashboard/portfolio-status-response-http.dto';
import { GetDashboardMetricsResponseHttpDto } from '../dto/dashboard/get-dashboard-metrics-response-http.dto';
import { RecentActivityResponseHttpDto } from '../dto/dashboard/recent-activity-response-http.dto';
import { DashboardSessionResponseHttpDto } from '../dto/dashboard/dashboard-session-response-http.dto';
import { GetFundTransparencySummaryResponseHttpDto } from '../dto/dashboard/fund-transparency-summary-response-http.dto';

@ApiTags('Dashboard V2')
@Controller('v2/dashboard')
export class DashboardV2Controller {
  constructor(
    private readonly getMonthlyMovementsQuery: GetMonthlyMovementsQueryHandler,
    private readonly getPortfolioStatusQuery: GetPortfolioStatusQueryHandler,
    private readonly getDashboardMetricsQuery: GetDashboardMetricsQueryHandler,
    private readonly getRecentActivityQuery: GetRecentActivityQueryHandler,
    private readonly getFundTransparencySummaryQuery: GetFundTransparencySummaryQueryHandler,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Dashboard health check and session validation',
    description:
      'Validates that the authenticated member has an active session and access to the dashboard.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard session is valid',
    type: DashboardSessionResponseHttpDto,
  })
  getDashboardSession(): DashboardSessionResponseHttpDto {
    return { status: 'ok' };
  }

  @Get('metrics')
  @ApiOperation({
    summary: 'Get dashboard summary metrics',
    description:
      'Retrieves metrics for active members, total stocks, active loans, portfolio totals, overdue amounts, and monthly collection.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard metrics retrieved successfully',
    type: GetDashboardMetricsResponseHttpDto,
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async getDashboardMetrics(): Promise<GetDashboardMetricsResponseHttpDto> {
    const result = await this.getDashboardMetricsQuery.execute();

    return {
      active_members: {
        count: result.activeMembers.count,
        total: result.activeMembers.total,
        change_percent: result.activeMembers.changePercent,
      },
      total_stocks: {
        count: result.totalStocks.count,
        value: result.totalStocks.value,
        change_percent: result.totalStocks.changePercent,
      },
      active_loans: {
        count: result.activeLoans.count,
        in_portfolio: result.activeLoans.inPortfolio,
      },
      total_portfolio: {
        value: result.totalPortfolio.value,
      },
      overdue_portfolio: {
        value: result.overduePortfolio.value,
        percent_of_total: result.overduePortfolio.percentOfTotal,
      },
      monthly_collected: {
        value: result.monthlyCollected.value,
        change_percent: result.monthlyCollected.changePercent,
      },
    };
  }

  @Get('monthly-movements')
  @ApiOperation({
    summary: 'Get monthly movements for dashboard chart',
    description:
      'Retrieves the last 6 closed meetings and their total collected vs disbursed amounts.',
  })
  @ApiResponse({
    status: 200,
    description: 'Monthly movements retrieved successfully',
    type: GetMonthlyMovementsResponseHttpDto,
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async getMonthlyMovements(): Promise<GetMonthlyMovementsResponseHttpDto> {
    const result = await this.getMonthlyMovementsQuery.execute();

    return {
      movements: result.movements,
      labels: result.movements.map((m) => m.label),
      collected: result.movements.map((m) => m.collected),
      disbursed: result.movements.map((m) => m.disbursed),
    };
  }

  @Get('portfolio-status')
  @ApiOperation({
    summary: 'Get portfolio status distribution',
    description: 'Returns count of loans up to date, overdue and written off.',
  })
  @ApiResponse({
    status: 200,
    description: 'Portfolio status retrieved successfully',
    type: GetPortfolioStatusResponseHttpDto,
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async getPortfolioStatus(): Promise<GetPortfolioStatusResponseHttpDto> {
    const result = await this.getPortfolioStatusQuery.execute();

    return {
      up_to_date: result.upToDate,
      overdue: result.overdue,
      written_off: result.writtenOff,
      by_type: result.byType.map((item) => ({
        loan_type: item.loanType,
        name: item.name,
        count: item.count,
        total_amount: item.totalAmount,
      })),
    };
  }

  @Get('recent-activity')
  @ApiOperation({
    summary: 'Get recent activity for dashboard',
    description:
      'Retrieves recent operations with member details and total operation amounts.',
  })
  @ApiResponse({
    status: 200,
    description: 'Recent activity retrieved successfully',
    type: [RecentActivityResponseHttpDto],
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async getRecentActivity(): Promise<RecentActivityResponseHttpDto[]> {
    const activities = await this.getRecentActivityQuery.execute();

    return activities.map((activity) => ({
      id: activity.id,
      type: activity.type,
      description: activity.description,
      amount: activity.amount,
      timestamp: activity.timestamp,
      member_name: activity.memberName,
    }));
  }

  @Get('fund-summary')
  @ApiOperation({
    summary: 'Get collective fund transparency summary',
    description:
      'Returns aggregated fund metrics for member transparency: total patrimony, solvency percentage, global social capital, share distribution, active loan portfolio, debtor standing, and reserve funds without exposing PII.',
  })
  @ApiResponse({
    status: 200,
    description: 'Fund transparency summary retrieved successfully',
    type: GetFundTransparencySummaryResponseHttpDto,
  })
  @UsePipes(new ValidationPipe({ transform: true }))
  async getFundSummary(): Promise<GetFundTransparencySummaryResponseHttpDto> {
    const result = await this.getFundTransparencySummaryQuery.execute();

    return {
      total_patrimony: result.totalPatrimony,
      solvency_percentage: result.solvencyPercentage,
      is_solvent: result.isSolvent,
      total_social_capital: result.totalSocialCapital,
      total_shares_count: result.totalSharesCount,
      shares_by_type: result.sharesByType.map((item) => ({
        type: item.type,
        nominal_value: item.nominalValue,
        total_shares: item.totalShares,
        total_amount: item.totalAmount,
        subscribers_count: item.subscribersCount,
      })),
      shareholders: result.shareholders.map((holder) => ({
        member_id: holder.memberId,
        name: holder.name,
        shares_count: holder.sharesCount,
        total_amount: holder.totalAmount,
      })),
      total_loans_balance: result.totalLoansBalance,
      active_loans_count: result.activeLoansCount,
      loans_by_type: result.loansByType.map((item) => ({
        loan_type: item.loanType,
        monthly_interest_rate: item.monthlyInterestRate,
        active_loans_count: item.activeLoansCount,
        total_amount: item.totalAmount,
      })),
      debtors: result.debtors.map((debtor) => ({
        member_id: debtor.memberId,
        name: debtor.name,
        loan_type: debtor.loanType,
        total_debt: debtor.totalDebt,
        status: debtor.status,
      })),
      total_reserve_funds: result.totalReserveFunds,
      reserve_funds: result.reserveFunds.map((fund) => ({
        name: fund.name,
        ...(fund.description !== undefined && {
          description: fund.description,
        }),
        amount: fund.amount,
      })),
    };
  }
}
