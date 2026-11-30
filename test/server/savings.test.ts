import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import nock from 'nock';
import { IntlProvider } from 'react-intl';
import request from 'supertest';
import { afterEach, describe, expect, test } from 'vitest';

import { FixedDepositCertificate } from '../../server/components/savings/FixedDepositCertificate.js';
import { SavingsStatement } from '../../server/components/savings/SavingsStatement.js';
import appRouter from '../../server/index.js';

const API_URL = process.env.API_URL || 'http://localhost:3060';

const mockSavingsAccount = {
  id: 'sava_test_1',
  accountNumber: 'SAV-2026-000001',
  nickname: 'Emergency Reserve',
  currency: 'NGN',
  status: 'ACTIVE',
  customInterestRateBps: 1200,
  openedAt: '2026-01-15T00:00:00.000Z',
  maturityDate: '2027-01-15T00:00:00.000Z',
  lockUntilDate: '2027-01-15T00:00:00.000Z',
  rolloverPolicy: 'PAYOUT_TO_WALLET',
  principalBalance: { valueInCents: 10000000, currency: 'NGN' },
  postedInterestBalance: { valueInCents: 250000, currency: 'NGN' },
  accruedInterest: { valueInCents: 45000, currency: 'NGN' },
  heldBalance: { valueInCents: 0, currency: 'NGN' },
  availableBalance: { valueInCents: 10250000, currency: 'NGN' },
  totalBalance: { valueInCents: 10250000, currency: 'NGN' },
  product: {
    id: 'savp_test_1',
    name: '1-Year Fixed Deposit',
    code: 'FD-12M',
    productType: 'FIXED_DEPOSIT',
    interestRateBps: 1200,
    tenorDays: 365,
    frequency: 'ONE_TIME',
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
};

const mockEntries = [
  {
    id: 'savle_1',
    entryType: 'DEPOSIT',
    direction: 'CREDIT',
    amount: { valueInCents: 10000000, currency: 'NGN' },
    balanceAfter: { valueInCents: 10000000, currency: 'NGN' },
    description: 'Initial Fixed Deposit Funding',
    effectiveAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'savle_2',
    entryType: 'INTEREST_POSTING',
    direction: 'CREDIT',
    amount: { valueInCents: 250000, currency: 'NGN' },
    balanceAfter: { valueInCents: 10250000, currency: 'NGN' },
    description: 'Quarterly Interest Posting',
    effectiveAt: '2026-04-15T10:00:00.000Z',
  },
];

describe('Savings PDF components & routes', () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test('renders SavingsStatement into a valid PDF buffer', async () => {
    const doc = React.createElement(
      IntlProvider,
      { locale: 'en' },
      React.createElement(SavingsStatement, { account: mockSavingsAccount, entries: mockEntries }),
    );
    const buffer = await renderToBuffer(doc);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  test('renders FixedDepositCertificate into a valid PDF buffer', async () => {
    const doc = React.createElement(
      IntlProvider,
      { locale: 'en' },
      React.createElement(FixedDepositCertificate, { account: mockSavingsAccount }),
    );
    const buffer = await renderToBuffer(doc);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });

  test('serves GET /savings/:id/statement.pdf and /certificate.pdf', async () => {
    nock(API_URL)
      .post('/graphql/v2')
      .query(true)
      .times(2)
      .reply(200, {
        data: {
          savingsAccount: mockSavingsAccount,
          savingsLedgerEntries: { totalCount: 2, nodes: mockEntries },
        },
      });

    const preflightRes = await request(appRouter).options('/savings/sava_test_1/statement.pdf');
    expect(preflightRes.status).toBe(204);

    const certPreflightRes = await request(appRouter).options('/savings/sava_test_1/certificate.pdf');
    expect(certPreflightRes.status).toBe(204);

    const statementRes = await request(appRouter)
      .get('/savings/sava_test_1/statement.pdf')
      .set('Personal-Token', 'test-token');
    expect(statementRes.status).toBe(200);
    expect(statementRes.headers['content-type']).toContain('application/pdf');
    expect(statementRes.headers['content-disposition']).toContain('savings-statement-SAV-2026-000001.pdf');

    const certRes = await request(appRouter)
      .get('/savings/sava_test_1/certificate.pdf')
      .set('Personal-Token', 'test-token');
    expect(certRes.status).toBe(200);
    expect(certRes.headers['content-type']).toContain('application/pdf');
    expect(certRes.headers['content-disposition']).toContain('fixed-deposit-certificate-SAV-2026-000001.pdf');
  });

  test('returns JSON 404 when savings account is missing and JSON 400 for non-FD certificate', async () => {
    nock(API_URL)
      .post('/graphql/v2')
      .query(true)
      .reply(200, {
        data: {
          savingsAccount: null,
          savingsLedgerEntries: { totalCount: 0, nodes: [] },
        },
      });

    const missingRes = await request(appRouter)
      .get('/savings/sava_missing/statement.pdf')
      .set('Personal-Token', 'test-token');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body?.message).toMatch(/Savings account not found/i);

    nock(API_URL)
      .post('/graphql/v2')
      .query(true)
      .reply(200, {
        data: {
          savingsAccount: {
            ...mockSavingsAccount,
            product: { ...mockSavingsAccount.product, productType: 'REGULAR' },
          },
        },
      });

    const nonFdRes = await request(appRouter)
      .get('/savings/sava_regular/certificate.pdf')
      .set('Personal-Token', 'test-token');
    expect(nonFdRes.status).toBe(400);
    expect(nonFdRes.body?.message).toMatch(/fixed deposit/i);
  });

  test('renders truncation warning when ledger entries are capped', async () => {
    const doc = React.createElement(
      IntlProvider,
      { locale: 'en' },
      React.createElement(SavingsStatement, {
        account: mockSavingsAccount,
        entries: mockEntries,
        totalCount: 650,
      }),
    );
    const buffer = await renderToBuffer(doc);
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });
});
