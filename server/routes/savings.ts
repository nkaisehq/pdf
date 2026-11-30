import { gql } from '@apollo/client/index.js';
import express from 'express';

import { FixedDepositCertificate } from '../components/savings/FixedDepositCertificate.js';
import { SavingsStatement } from '../components/savings/SavingsStatement.js';
import { adaptApolloError, createClient } from '../lib/apollo-client.js';
import { authenticateRequest } from '../lib/authentication.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { sendPDFResponse } from '../lib/pdf.js';

const router = express.Router();

const SAVINGS_ACCOUNT_CORE_FIELDS = `
  id
  accountNumber
  nickname
  currency
  status
  customInterestRateBps
  openedAt
  maturityDate
  lockUntilDate
  rolloverPolicy
  principalBalance {
    valueInCents
    currency
  }
  postedInterestBalance {
    valueInCents
    currency
  }
  accruedInterest {
    valueInCents
    currency
  }
  heldBalance {
    valueInCents
    currency
  }
  availableBalance {
    valueInCents
    currency
  }
  totalBalance {
    valueInCents
    currency
  }
  product {
    id
    name
    code
    productType
    interestRateBps
    tenorDays
    frequency
  }
  cooperative {
    id
    name
    slug
  }
  memberAccount {
    id
    name
    slug
  }
  memberNkaiseBankAccount {
    accountNumber
    bankName
    accountName
    status
  }
`;

const savingsAccountStatementQuery = gql`
  query SavingsAccountForPdf(
    $savingsAccount: SavingsAccountReferenceInput!
    $dateFrom: DateTime
    $dateTo: DateTime
  ) {
    savingsAccount(savingsAccount: $savingsAccount) {
      ${SAVINGS_ACCOUNT_CORE_FIELDS}
    }
    savingsLedgerEntries(
      savingsAccount: $savingsAccount
      dateFrom: $dateFrom
      dateTo: $dateTo
      limit: 500
    ) {
      totalCount
      nodes {
        id
        entryType
        direction
        amount {
          valueInCents
          currency
        }
        balanceAfter {
          valueInCents
          currency
        }
        description
        effectiveAt
      }
    }
  }
`;

const savingsAccountCertificateQuery = gql`
  query SavingsCertificateForPdf($savingsAccount: SavingsAccountReferenceInput!) {
    savingsAccount(savingsAccount: $savingsAccount) {
      ${SAVINGS_ACCOUNT_CORE_FIELDS}
    }
  }
`;

function parseOptionalDateQuery(value: unknown, fieldName: string): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const str = String(value);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`Invalid ${fieldName} date`);
  }
  return parsed.toISOString();
}

router.options('/:id/statement.pdf', (_req, res) => {
  res.sendStatus(204);
});

router.options('/:id/certificate.pdf', (_req, res) => {
  res.sendStatus(204);
});

router.get(
  '/:id/statement.pdf',
  async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
    try {
      const authorizationHeaders = authenticateRequest(req);
      const dateFrom = parseOptionalDateQuery(req.query.dateFrom, 'dateFrom');
      const dateTo = parseOptionalDateQuery(req.query.dateTo, 'dateTo');
      const client = createClient(authorizationHeaders);
      const { data, error } = await client.query({
        query: savingsAccountStatementQuery,
        variables: {
          savingsAccount: { id: req.params.id },
          dateFrom,
          dateTo,
        },
        fetchPolicy: 'network-only',
      });

      if (error) {
        throw adaptApolloError(error);
      }

      const account = data?.savingsAccount;
      if (!account) {
        throw new NotFoundError('Savings account not found');
      }

      const entries = data?.savingsLedgerEntries?.nodes || [];
      const totalCount = data?.savingsLedgerEntries?.totalCount;
      await sendPDFResponse(
        res,
        SavingsStatement,
        { account, entries, totalCount },
        { filename: `savings-statement-${account.accountNumber || req.params.id}.pdf` },
      );
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/certificate.pdf',
  async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
    try {
      const authorizationHeaders = authenticateRequest(req);
      const client = createClient(authorizationHeaders);
      const { data, error } = await client.query({
        query: savingsAccountCertificateQuery,
        variables: { savingsAccount: { id: req.params.id } },
        fetchPolicy: 'network-only',
      });

      if (error) {
        throw adaptApolloError(error);
      }

      const account = data?.savingsAccount;
      if (!account) {
        throw new NotFoundError('Savings account not found');
      }
      if (account.product?.productType !== 'FIXED_DEPOSIT') {
        throw new BadRequestError('Certificates are only available for fixed deposit accounts');
      }

      await sendPDFResponse(
        res,
        FixedDepositCertificate,
        { account },
        { filename: `fixed-deposit-certificate-${account.accountNumber || req.params.id}.pdf` },
      );
    } catch (error) {
      next(error);
    }
  },
);

export default router;
