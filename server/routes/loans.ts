import { gql } from '@apollo/client/index.js';
import express from 'express';

import { LoanAgreement } from '../components/loans/LoanAgreement.js';
import { LoanStatement } from '../components/loans/LoanStatement.js';
import { adaptApolloError, createClient } from '../lib/apollo-client.js';
import { authenticateRequest } from '../lib/authentication.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { sendPDFResponse } from '../lib/pdf.js';

const router = express.Router();

const LOAN_CORE_FIELDS = `
  id
  loanNumber
  currency
  status
  interestRateBps
  interestMethod
  repaymentFrequency
  termCount
  disbursementChannel
  daysPastDue
  appliedAt
  approvedAt
  disbursedAt
  firstDueDate
  maturityDate
  purpose
  requestedAmount {
    valueInCents
    currency
  }
  approvedAmount {
    valueInCents
    currency
  }
  disbursedAmount {
    valueInCents
    currency
  }
  originationFeeAmount {
    valueInCents
    currency
  }
  principalBalance {
    valueInCents
    currency
  }
  interestBalance {
    valueInCents
    currency
  }
  feeBalance {
    valueInCents
    currency
  }
  penaltyBalance {
    valueInCents
    currency
  }
  totalOutstanding {
    valueInCents
    currency
  }
  totalRepaid {
    valueInCents
    currency
  }
  product {
    id
    name
    code
    productType
    interestRateBps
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
  collaterals {
    id
    status
    lockedAmount {
      valueInCents
      currency
    }
    savingsAccount {
      id
      accountNumber
    }
  }
  guarantors {
    id
    status
    guaranteedAmount {
      valueInCents
      currency
    }
    guarantorAccount {
      id
      name
      slug
    }
  }
  installments {
    id
    installmentNumber
    dueDate
    status
    principalDue {
      valueInCents
      currency
    }
    interestDue {
      valueInCents
      currency
    }
    feeDue {
      valueInCents
      currency
    }
    penaltyDue {
      valueInCents
      currency
    }
  }
`;

const loanAgreementQuery = gql`
  query LoanAgreementForPdf($loan: LoanReferenceInput!) {
    loan(loan: $loan) {
      ${LOAN_CORE_FIELDS}
    }
  }
`;

const loanStatementQuery = gql`
  query LoanStatementForPdf($loan: LoanReferenceInput!, $dateFrom: DateTime, $dateTo: DateTime) {
    loan(loan: $loan) {
      ${LOAN_CORE_FIELDS}
    }
    loanLedgerEntries(loan: $loan, dateFrom: $dateFrom, dateTo: $dateTo, limit: 500) {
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

router.options('/:id/agreement.pdf', (_req, res) => {
  res.sendStatus(204);
});

router.options('/:id/statement.pdf', (_req, res) => {
  res.sendStatus(204);
});

router.get(
  '/:id/agreement.pdf',
  async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
    try {
      const authorizationHeaders = authenticateRequest(req);
      const client = createClient(authorizationHeaders);
      const { data, error } = await client.query({
        query: loanAgreementQuery,
        variables: { loan: { id: req.params.id } },
        fetchPolicy: 'network-only',
      });

      if (error) {
        throw adaptApolloError(error);
      }

      const loan = data?.loan;
      if (!loan) {
        throw new NotFoundError('Loan not found');
      }

      await sendPDFResponse(
        res,
        LoanAgreement,
        { loan },
        { filename: `loan-agreement-${loan.loanNumber || req.params.id}.pdf` },
      );
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/:id/statement.pdf',
  async (req: express.Request, res: express.Response, next: express.NextFunction): Promise<void> => {
    try {
      const authorizationHeaders = authenticateRequest(req);
      const dateFrom = parseOptionalDateQuery(req.query.dateFrom, 'dateFrom');
      const dateTo = parseOptionalDateQuery(req.query.dateTo, 'dateTo');
      const client = createClient(authorizationHeaders);
      const { data, error } = await client.query({
        query: loanStatementQuery,
        variables: {
          loan: { id: req.params.id },
          dateFrom,
          dateTo,
        },
        fetchPolicy: 'network-only',
      });

      if (error) {
        throw adaptApolloError(error);
      }

      const loan = data?.loan;
      if (!loan) {
        throw new NotFoundError('Loan not found');
      }

      const entries = data?.loanLedgerEntries?.nodes || [];
      const totalCount = data?.loanLedgerEntries?.totalCount;
      await sendPDFResponse(
        res,
        LoanStatement,
        { loan, entries, totalCount },
        { filename: `loan-statement-${loan.loanNumber || req.params.id}.pdf` },
      );
    } catch (error) {
      next(error);
    }
  },
);

export default router;
