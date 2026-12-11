import { DashboardV2Controller } from './dashboard.v2.controller';
import { GetMonthlyMovementsQueryHandler } from '@application/queries/dashboard/get-monthly-movements.query-handler';
import { GetPortfolioStatusQueryHandler } from '@application/queries/dashboard/get-portfolio-status.query-handler';
import { GetDashboardMetricsQueryHandler } from '@application/queries/dashboard/get-dashboard-metrics.query-handler';
import { GetRecentActivityQueryHandler } from '@application/queries/dashboard/get-recent-activity.query-handler';
import { GetFundTransparencySummaryQueryHandler } from '@application/queries/dashboard/get-fund-transparency-summary.query-handler';

describe('DashboardV2Controller', () => {
  let controller: DashboardV2Controller;
  let getMonthlyMovementsQuery: jest.Mocked<GetMonthlyMovementsQueryHandler>;
  let getPortfolioStatusQuery: jest.Mocked<GetPortfolioStatusQueryHandler>;
  let getDashboardMetricsQuery: jest.Mocked<GetDashboardMetricsQueryHandler>;
  let getRecentActivityQuery: jest.Mocked<GetRecentActivityQueryHandler>;
  let getFundTransparencySummaryQuery: jest.Mocked<GetFundTransparencySummaryQueryHandler>;
  let getMonthlyMovementsSpy: jest.SpyInstance;
  let getPortfolioStatusSpy: jest.SpyInstance;
  let getDashboardMetricsSpy: jest.SpyInstance;
  let getRecentActivitySpy: jest.SpyInstance;
  let getFundTransparencySummarySpy: jest.SpyInstance;

  beforeEach(() => {
    getMonthlyMovementsQuery = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<GetMonthlyMovementsQueryHandler>;

    getPortfolioStatusQuery = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<GetPortfolioStatusQueryHandler>;

    getDashboardMetricsQuery = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<GetDashboardMetricsQueryHandler>;

    getRecentActivityQuery = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<GetRecentActivityQueryHandler>;

    getFundTransparencySummaryQuery = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<GetFundTransparencySummaryQueryHandler>;

    getMonthlyMovementsSpy = jest.spyOn(getMonthlyMovementsQuery, 'execute');
    getPortfolioStatusSpy = jest.spyOn(getPortfolioStatusQuery, 'execute');
    getDashboardMetricsSpy = jest.spyOn(getDashboardMetricsQuery, 'execute');
    getRecentActivitySpy = jest.spyOn(getRecentActivityQuery, 'execute');
    getFundTransparencySummarySpy = jest.spyOn(
      getFundTransparencySummaryQuery,
      'execute',
    );

    controller = new DashboardV2Controller(
      getMonthlyMovementsQuery,
      getPortfolioStatusQuery,
      getDashboardMetricsQuery,
      getRecentActivityQuery,
      getFundTransparencySummaryQuery,
    );
  });

  describe('getDashboardSession', () => {
    it('should return { status: "ok" } for authenticated session validation', () => {
      // ACT
      const result = controller.getDashboardSession();

      // ASSERT
      expect(result).toEqual({ status: 'ok' });
    });
  });

  describe('getDashboardMetrics', () => {
    it('should map dashboard metrics query result to HTTP DTO', async () => {
      // ARRANGE
      const mockResult = {
        activeMembers: { count: 42, total: 45, changePercent: 5 },
        totalStocks: { count: 328, value: 16400000, changePercent: 8 },
        activeLoans: { count: 18, inPortfolio: true },
        totalPortfolio: { value: 24500000 },
        overduePortfolio: { value: 1250000, percentOfTotal: 5.1 },
        monthlyCollected: { value: 8750000, changePercent: 12 },
      };
      getDashboardMetricsQuery.execute.mockResolvedValue(mockResult);

      // ACT
      const result = await controller.getDashboardMetrics();

      // ASSERT
      expect(getDashboardMetricsSpy).toHaveBeenCalled();
      expect(result).toEqual({
        active_members: { count: 42, total: 45, change_percent: 5 },
        total_stocks: { count: 328, value: 16400000, change_percent: 8 },
        active_loans: { count: 18, in_portfolio: true },
        total_portfolio: { value: 24500000 },
        overdue_portfolio: { value: 1250000, percent_of_total: 5.1 },
        monthly_collected: { value: 8750000, change_percent: 12 },
      });
    });
  });

  describe('getMonthlyMovements', () => {
    it('should map monthly movements query result to HTTP DTO', async () => {
      // ARRANGE
      const mockResult = {
        movements: [
          { label: 'Ene', collected: 1000, disbursed: 500 },
          { label: 'Feb', collected: 2000, disbursed: 1500 },
        ],
      };
      getMonthlyMovementsQuery.execute.mockResolvedValue(mockResult);

      // ACT
      const result = await controller.getMonthlyMovements();

      // ASSERT
      expect(getMonthlyMovementsSpy).toHaveBeenCalled();
      expect(result).toEqual({
        movements: mockResult.movements,
        labels: ['Ene', 'Feb'],
        collected: [1000, 2000],
        disbursed: [500, 1500],
      });
    });
  });

  describe('getPortfolioStatus', () => {
    it('should map portfolio status query result to HTTP DTO', async () => {
      // ARRANGE
      const mockResult = {
        upToDate: 10,
        overdue: 2,
        writtenOff: 1,
        byType: [
          {
            loanType: 'corriente',
            name: 'Corriente',
            count: 8,
            totalAmount: 15000000,
          },
          {
            loanType: 'agil',
            name: 'Ágil',
            count: 4,
            totalAmount: 5000000,
          },
        ],
      };
      getPortfolioStatusQuery.execute.mockResolvedValue(mockResult);

      // ACT
      const result = await controller.getPortfolioStatus();

      // ASSERT
      expect(getPortfolioStatusSpy).toHaveBeenCalled();
      expect(result).toEqual({
        up_to_date: 10,
        overdue: 2,
        written_off: 1,
        by_type: [
          {
            loan_type: 'corriente',
            name: 'Corriente',
            count: 8,
            total_amount: 15000000,
          },
          {
            loan_type: 'agil',
            name: 'Ágil',
            count: 4,
            total_amount: 5000000,
          },
        ],
      });
    });
  });

  describe('getRecentActivity', () => {
    it('should map recent activity query result to HTTP response DTOs', async () => {
      // ARRANGE
      const mockActivities = [
        {
          id: 'act-1',
          type: 'MANDATORY_CONTRIBUTION',
          description: 'Aporte mensual',
          amount: 150000,
          timestamp: '2024-03-01T10:00:00.000Z',
          memberName: 'María González',
        },
      ];
      getRecentActivityQuery.execute.mockResolvedValue(mockActivities);

      // ACT
      const result = await controller.getRecentActivity();

      // ASSERT
      expect(getRecentActivitySpy).toHaveBeenCalled();
      expect(result).toEqual([
        {
          id: 'act-1',
          type: 'MANDATORY_CONTRIBUTION',
          description: 'Aporte mensual',
          amount: 150000,
          timestamp: '2024-03-01T10:00:00.000Z',
          member_name: 'María González',
        },
      ]);
    });
  });

  describe('getFundSummary', () => {
    it('should map fund transparency summary query result to snake_case HTTP DTO', async () => {
      // ARRANGE
      const mockSummary = {
        totalPatrimony: 45200000,
        solvencyPercentage: 95.5,
        isSolvent: true,
        totalSocialCapital: 28500000,
        totalSharesCount: 91,
        sharesByType: [
          {
            type: 'Acción Grande',
            nominalValue: 500000,
            totalShares: 36,
            totalAmount: 18000000,
            subscribersCount: 12,
          },
        ],
        shareholders: [
          {
            memberId: 'm-1',
            name: 'Carlos Martínez',
            sharesCount: 8,
            totalAmount: 2450000,
          },
        ],
        totalLoansBalance: 16700000,
        activeLoansCount: 13,
        loansByType: [
          {
            loanType: 'Corriente',
            monthlyInterestRate: 0.015,
            activeLoansCount: 8,
            totalAmount: 12200000,
          },
        ],
        debtors: [
          {
            memberId: 'm-1',
            name: 'Carlos Martínez',
            loanType: 'Corriente + Ágil',
            totalDebt: 800000,
            status: 'Al día' as const,
          },
        ],
        totalReserveFunds: 1250000,
        reserveFunds: [
          {
            name: 'Fondo de Seguros',
            description: 'Seguro colectivo de cartera',
            amount: 750000,
          },
          {
            name: 'Fondo de Eventos',
            amount: 500000,
          },
        ],
      };
      getFundTransparencySummaryQuery.execute.mockResolvedValue(mockSummary);

      // ACT
      const result = await controller.getFundSummary();

      // ASSERT
      expect(getFundTransparencySummarySpy).toHaveBeenCalled();
      expect(result).toEqual({
        total_patrimony: 45200000,
        solvency_percentage: 95.5,
        is_solvent: true,
        total_social_capital: 28500000,
        total_shares_count: 91,
        shares_by_type: [
          {
            type: 'Acción Grande',
            nominal_value: 500000,
            total_shares: 36,
            total_amount: 18000000,
            subscribers_count: 12,
          },
        ],
        shareholders: [
          {
            member_id: 'm-1',
            name: 'Carlos Martínez',
            shares_count: 8,
            total_amount: 2450000,
          },
        ],
        total_loans_balance: 16700000,
        active_loans_count: 13,
        loans_by_type: [
          {
            loan_type: 'Corriente',
            monthly_interest_rate: 0.015,
            active_loans_count: 8,
            total_amount: 12200000,
          },
        ],
        debtors: [
          {
            member_id: 'm-1',
            name: 'Carlos Martínez',
            loan_type: 'Corriente + Ágil',
            total_debt: 800000,
            status: 'Al día',
          },
        ],
        total_reserve_funds: 1250000,
        reserve_funds: [
          {
            name: 'Fondo de Seguros',
            description: 'Seguro colectivo de cartera',
            amount: 750000,
          },
          {
            name: 'Fondo de Eventos',
            amount: 500000,
          },
        ],
      });
    });
  });
});
