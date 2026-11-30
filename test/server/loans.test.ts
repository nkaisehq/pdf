import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import nock from 'nock';
import { IntlProvider } from 'react-intl';
import request from 'supertest';
import { afterEach, describe, expect, test } from 'vitest';

import { LoanAgreement } from '../../server/components/loans/LoanAgreement.js';
import { LoanStatement } from '../../server/components/loans/LoanStatement.js';
import appRouter from '../../server/index.js';

const API_URL = process.env.API_URL || 'http://localhost:3060';

const mockLoan = {
  id: 'ln_test_1',
  loanNumber: 'LN-2026-000001',
  currency: 'NGN',
  status: 'ACTIVE',
  interestRateBps: 1500,
  interestMethod: 'REDUCING_BALANCE',
  repaymentFrequency: 'MONTHLY',
  termCount: 12,
  disbursementChannel: 'NKAISE_BANK_PAYOUT',
  daysPastDue: 0,
  appliedAt: '2026-01-10T00:00:00.000Z',
  approvedAt: '2026-01-12T00:00:00.000Z',
  disbursedAt: '2026-01-13T00:00:00.000Z',
  firstDueDate: '2026-02-13T00:00:00.000Z',
  maturityDate: '2027-01-13T00:00:00.000Z',
  purpose: 'Working capital expansion',
  requestedAmount: { valueInCents: 10000000, currency: 'NGN' },
  approvedAmount: { valueInCents: 10000000, currency: 'NGN' },
  disbursedAmount: { valueInCents: 9800000, currency: 'NGN' },
  originationFeeAmount: { valueInCents: 200000, currency: 'NGN' },
  principalBalance: { valueInCents: 8500000, currency: 'NGN' },
  interestBalance: { valueInCents: 650000, currency: 'NGN' },
  feeBalance: { valueInCents: 0, currency: 'NGN' },
  penaltyBalance: { valueInCents: 0, currency: 'NGN' },
  totalOutstanding: { valueInCents: 9150000, currency: 'NGN' },
  totalRepaid: { valueInCents: 1680000, currency: 'NGN' },
  product: {
    id: 'lnp_test_1',
    name: 'Working Capital Facility',
    code: 'WC-12',
    productType: 'BUSINESS_WORKING_CAPITAL',
    interestRateBps: 1500,
  },
  cooperative: {
    id: 'coop_1',
    name: 'Lagos Traders Cooperative',
    slug: 'lagos-traders-coop',
  },
  memberAccount: {
    id: 'mem_1',
    name: 'Ada Obi',
    slug: 'ada-obi',
  },
  memberNkaiseBankAccount: {
    accountNumber: '8012345678',
    bankName: 'Nkaise Bank',
    accountName: 'Ada Obi',
    status: 'provisioned',
  },
  collaterals: [
    {
      id: 'lnc_1',
      status: 'ACTIVE',
      lockedAmount: { valueInCents: 2500000, currency: 'NGN' },
      savingsAccount: { id: 'sava_1', accountNumber: 'SAV-2026-000001' },
    },
  ],
  guarantors: [
    {
      id: 'lng_1',
      status: 'ACCEPTED',
      guaranteedAmount: { valueInCents: 5000000, currency: 'NGN' },
      guarantorAccount: { id: 'mem_2', name: 'Chidi Eze', slug: 'chidi-eze' },
    },
  ],
  installments: [
    {
      id: 'lni_1',
      installmentNumber: 1,
      dueDate: '2026-02-13T00:00:00.000Z',
      status: 'PAID',
      principalDue: { valueInCents: 800000, currency: 'NGN' },
      interestDue: { valueInCents: 125000, currency: 'NGN' },
      feeDue: { valueInCents: 0, currency: 'NGN' },
      penaltyDue: { valueInCents: 0, currency: 'NGN' },
    },
  ],
};

const mockLedgerEntries = [
  {
    id: 'lnle_1',
    entryType: 'DISBURSEMENT',
    direction: 'DEBIT',
    amount: { valueInCents: 9800000, currency: 'NGN' },
    balanceAfter: { valueInCents: 9800000, currency: 'NGN' },
    description: 'Loan disbursement via Nkaise Bank Payout',
    effectiveAt: '2026-01-13T10:00:00.000Z',
  },
  {
    id: 'lnle_2',
    entryType: 'REPAYMENT_PRINCIPAL',
    direction: 'CREDIT',
    amount: { valueInCents: 800000, currency: 'NGN' },
    balanceAfter: { valueInCents: 9150000, currency: 'NGN' },
    description: 'Installment #1 repayment',
    effectiveAt: '2026-02-13T10:00:00.000Z',
  },
];

describe('Loans PDF components & routes', () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test('renders LoanAgreement and LoanStatement into valid PDF buffers', async () => {
    const agreementDoc = React.createElement(
      IntlProvider,
      { locale: 'en' },
      React.createElement(LoanAgreement, { loan: mockLoan }),
    );
    const agreementBuf = await renderToBuffer(agreementDoc);
    expect(Buffer.isBuffer(agreementBuf)).toBe(true);
    expect(agreementBuf.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const statementDoc = React.createElement(
      IntlProvider,
      { locale: 'en' },
      React.createElement(LoanStatement, {
        loan: mockLoan,
        entries: mockLedgerEntries,
        totalCount: 650,
      }),
    );
    const statementBuf = await renderToBuffer(statementDoc);
    expect(Buffer.isBuffer(statementBuf)).toBe(true);
    expect(statementBuf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  test('serves GET /loans/:id/agreement.pdf and /statement.pdf, validates dates and handles 404', async () => {
    nock(API_URL)
      .post('/graphql/v2')
      .query(true)
      .reply(200, { data: { loan: mockLoan } })
      .post('/graphql/v2')
      .query(true)
      .reply(200, {
        data: {
          loan: mockLoan,
          loanLedgerEntries: { totalCount: 2, nodes: mockLedgerEntries },
        },
      });

    const opt1 = await request(appRouter).options('/loans/ln_test_1/agreement.pdf');
    expect(opt1.status).toBe(204);
    const opt2 = await request(appRouter).options('/loans/ln_test_1/statement.pdf');
    expect(opt2.status).toBe(204);

    const agrRes = await request(appRouter)
      .get('/loans/ln_test_1/agreement.pdf')
      .set('Personal-Token', 'test-token');
    expect(agrRes.status).toBe(200);
    expect(agrRes.headers['content-type']).toContain('application/pdf');
    expect(agrRes.headers['content-disposition']).toContain('loan-agreement-LN-2026-000001.pdf');

    const stmtRes = await request(appRouter)
      .get('/loans/ln_test_1/statement.pdf')
      .set('Personal-Token', 'test-token');
    expect(stmtRes.status).toBe(200);
    expect(stmtRes.headers['content-type']).toContain('application/pdf');
    expect(stmtRes.headers['content-disposition']).toContain('loan-statement-LN-2026-000001.pdf');

    const badDateRes = await request(appRouter)
      .get('/loans/ln_test_1/statement.pdf?dateFrom=not-a-date')
      .set('Personal-Token', 'test-token');
    expect(badDateRes.status).toBe(400);

    nock(API_URL)
      .post('/graphql/v2')
      .query(true)
      .reply(200, { data: { loan: null } });

    const missingRes = await request(appRouter)
      .get('/loans/ln_missing/agreement.pdf')
      .set('Personal-Token', 'test-token');
    expect(missingRes.status).toBe(404);
  });
});
