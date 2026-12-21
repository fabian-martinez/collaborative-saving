/**
 * Copyright 2026 Collaborative Saving Project.
 * All rights reserved.
 */

import { MemberDuesCalculatorService } from './member-dues-calculator.service';
import { Stock } from '../entities/stock.entity';
import { Loan } from '../entities/loan.entity';
import { PaymentType } from '../enums/payment-type.enum';

describe('MemberDuesCalculatorService', () => {
  let calculator: MemberDuesCalculatorService;

  beforeEach(() => {
    calculator = new MemberDuesCalculatorService();
  });

  describe('calculateMandatoryContributionDues', () => {
    it('should map mandatory contributions to dues', () => {
      const dues = calculator.calculateMandatoryContributionDues([
        { id: 'mc-1', assetType: 'Fondo Solidario', value: 10000 },
        { id: 'mc-2', assetType: 'Actividad', value: 5000 },
      ]);

      expect(dues).toEqual([
        {
          type: PaymentType.MANDATORY_CONTRIBUTION,
          description: 'Fondo Solidario',
          amount: 10000,
          referenceId: 'mc-1',
        },
        {
          type: PaymentType.MANDATORY_CONTRIBUTION,
          description: 'Actividad',
          amount: 5000,
          referenceId: 'mc-2',
        },
      ]);
    });
  });

  describe('calculateStockFeeDues', () => {
    it('should group subscriptions by stockId and exclude zero monthly contribution stocks', () => {
      const stock1 = Stock.create({
        type: 'Ordinaria',
        value: 500000,
        monthlyContribution: 25000,
      });
      Reflect.set(stock1, 'id', 'stock-1');

      const stock2 = Stock.create({
        type: 'Super',
        value: 1000000,
        monthlyContribution: 0,
      });
      Reflect.set(stock2, 'id', 'stock-2');

      const stockMap = new Map<string, Stock>([
        ['stock-1', stock1],
        ['stock-2', stock2],
      ]);

      const dues = calculator.calculateStockFeeDues(
        [
          { stockId: 'stock-1', quantity: 2 },
          { stockId: 'stock-1', quantity: 3 },
          { stockId: 'stock-2', quantity: 4 },
          { stockId: 'missing-stock', quantity: 1 },
        ],
        stockMap,
      );

      expect(dues).toEqual([
        {
          type: PaymentType.STOCK_FEE,
          description: 'Cuota de acción: Ordinaria',
          amount: 125000,
          referenceId: 'stock-1',
          monthlyContribution: 25000,
          stockQuantity: 5,
        },
      ]);
    });
  });

  describe('calculateLoanPaymentDues', () => {
    it('should calculate principal and interest for active loans with positive balance', () => {
      const loan = Loan.fromPersistence({
        id: 'loan-1',
        member_id: 'member-1',
        loan_type: 'corriente',
        approved_amount: 1000000,
        disbursed_amount: 1000000,
        outstanding_balance: 800000,
        monthly_payment_amount: 100000,
        interest_rate: 0.02,
        term: 10,
        status: 'active',
        creation_date: new Date('2026-01-15T10:00:00Z'),
      });

      const zeroLoan = Loan.fromPersistence({
        id: 'loan-2',
        member_id: 'member-1',
        loan_type: 'agil',
        approved_amount: 500000,
        disbursed_amount: 500000,
        outstanding_balance: 0,
        monthly_payment_amount: 100000,
        interest_rate: 0.02,
        term: 5,
        status: 'active',
        creation_date: new Date('2026-01-15T10:00:00Z'),
      });

      const dues = calculator.calculateLoanPaymentDues([loan, zeroLoan]);

      expect(dues).toHaveLength(1);
      expect(dues[0]).toEqual({
        type: PaymentType.LOAN_PAYMENT,
        description: 'Cuota préstamo: corriente',
        amount: 116000, // 100000 principal + 16000 interest
        referenceId: 'loan-1',
        creationDate: '2026-01-15',
        details: {
          interest: 16000,
          principal: 100000,
          outstanding_balance: 800000,
        },
      });
    });

    it('should cap principal component to remaining outstanding balance on final installment', () => {
      const loan = Loan.fromPersistence({
        id: 'loan-final',
        member_id: 'member-1',
        loan_type: 'corriente',
        approved_amount: 1000000,
        disbursed_amount: 1000000,
        outstanding_balance: 40000,
        monthly_payment_amount: 100000,
        interest_rate: 0.02,
        term: 10,
        status: 'active',
        creation_date: new Date('2026-01-15T10:00:00Z'),
      });

      const dues = calculator.calculateLoanPaymentDues([loan]);

      expect(dues).toHaveLength(1);
      expect(dues[0].details?.principal).toBe(40000);
      expect(dues[0].details?.interest).toBe(800);
      expect(dues[0].amount).toBe(40800);
    });
  });

  describe('calculateTotalCapitalPayment', () => {
    it('should sum principal amounts across loan payment dues only', () => {
      const total = calculator.calculateTotalCapitalPayment([
        {
          type: PaymentType.STOCK_FEE,
          description: 'Stock',
          amount: 50000,
        },
        {
          type: PaymentType.LOAN_PAYMENT,
          description: 'Loan 1',
          amount: 120000,
          details: {
            principal: 100000,
            interest: 20000,
            outstanding_balance: 1000000,
          },
        },
        {
          type: PaymentType.LOAN_PAYMENT,
          description: 'Loan 2',
          amount: 55000,
          details: {
            principal: 50000,
            interest: 5000,
            outstanding_balance: 250000,
          },
        },
      ]);

      expect(total).toBe(150000);
    });
  });
});
