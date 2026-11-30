import React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import dayjs from 'dayjs';

import { FontFamily } from '../../lib/pdf.js';
import { formatMoney, type SavingsAmountData } from '../savings/SavingsStatement.js';

import type { LoanPdfData } from './LoanAgreement.js';

export type LoanLedgerEntryPdfData = {
  id: string;
  entryType: string;
  direction: string;
  amount: SavingsAmountData;
  balanceAfter: SavingsAmountData;
  description?: string | null;
  effectiveAt: string;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingHorizontal: 36,
    paddingBottom: 56,
    fontFamily: FontFamily.InterRegular,
    fontSize: 9,
    color: '#1F2937',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 12,
    marginBottom: 14,
  },
  title: {
    fontFamily: FontFamily.InterBold,
    fontSize: 16,
    color: '#111827',
  },
  subtitle: {
    fontSize: 8.5,
    color: '#6B7280',
    marginTop: 2,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  metaCol: {
    width: '48%',
  },
  label: {
    fontSize: 7.5,
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  value: {
    fontFamily: FontFamily.InterBold,
    fontSize: 9,
    marginBottom: 5,
  },
  summaryBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 4,
    padding: 10,
    marginBottom: 16,
  },
  summaryItem: {
    width: '18%',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    color: '#FFFFFF',
    fontFamily: FontFamily.InterBold,
    fontSize: 8,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 8,
  },
  colDate: { width: '13%' },
  colType: { width: '19%' },
  colDesc: { width: '32%' },
  colDir: { width: '10%' },
  colAmt: { width: '13%', textAlign: 'right' },
  colBal: { width: '13%', textAlign: 'right' },
  truncationNotice: {
    marginTop: 8,
    padding: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    fontSize: 8,
    color: '#92400E',
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: '#6B7280',
  },
});

export function LoanStatement({
  loan,
  entries,
  totalCount,
}: {
  loan: LoanPdfData;
  entries: LoanLedgerEntryPdfData[];
  totalCount?: number;
}) {
  const rateBps = loan.interestRateBps ?? loan.product?.interestRateBps ?? 0;
  const feesAndPenaltiesCents =
    Number(loan.feeBalance?.valueInCents || 0) + Number(loan.penaltyBalance?.valueInCents || 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>{loan.cooperative?.name || 'Cooperative Loan Statement'}</Text>
            <Text style={styles.subtitle}>Official Loan Sub-Ledger &amp; Repayment Statement</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.value}>Loan No: {loan.loanNumber}</Text>
            <Text style={styles.subtitle}>Generated: {dayjs().format('YYYY-MM-DD HH:mm')}</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <Text style={styles.label}>Borrower</Text>
            <Text style={styles.value}>{loan.memberAccount?.name || loan.memberAccount?.slug || 'Member'}</Text>
            <Text style={styles.label}>Member Linked Nkaise Bank Account</Text>
            <Text style={styles.value}>
              {loan.memberNkaiseBankAccount?.accountNumber
                ? `${loan.memberNkaiseBankAccount.bankName || 'Nkaise Bank'} — ${loan.memberNkaiseBankAccount.accountNumber}`
                : 'Not provisioned'}
            </Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.label}>Loan Product</Text>
            <Text style={styles.value}>
              {loan.product?.name || 'Loan Product'} ({loan.interestMethod})
            </Text>
            <Text style={styles.label}>Status, Rate &amp; Arrears</Text>
            <Text style={styles.value}>
              {loan.status} • {(rateBps / 100).toFixed(2)}% p.a. • DPD: {loan.daysPastDue ?? 0}d
            </Text>
          </View>
        </View>

        <View style={styles.summaryBox}>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Disbursed</Text>
            <Text style={styles.value}>{formatMoney(loan.disbursedAmount, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Principal Bal.</Text>
            <Text style={styles.value}>{formatMoney(loan.principalBalance, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Interest Bal.</Text>
            <Text style={styles.value}>{formatMoney(loan.interestBalance, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Fees / Pen.</Text>
            <Text style={styles.value}>
              {formatMoney({ valueInCents: feesAndPenaltiesCents, currency: loan.currency }, loan.currency)}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Total Outstanding</Text>
            <Text style={styles.value}>{formatMoney(loan.totalOutstanding, loan.currency)}</Text>
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colDate}>Date</Text>
          <Text style={styles.colType}>Entry Type</Text>
          <Text style={styles.colDesc}>Description</Text>
          <Text style={styles.colDir}>Dr/Cr</Text>
          <Text style={styles.colAmt}>Amount</Text>
          <Text style={styles.colBal}>Balance</Text>
        </View>

        {entries.length === 0 ? (
          <View style={styles.tableRow}>
            <Text>No loan ledger transactions recorded yet.</Text>
          </View>
        ) : (
          entries.map(entry => (
            <View key={entry.id} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDate}>{dayjs(entry.effectiveAt).format('YYYY-MM-DD')}</Text>
              <Text style={styles.colType}>{entry.entryType}</Text>
              <Text style={styles.colDesc}>{entry.description || '-'}</Text>
              <Text style={styles.colDir}>{entry.direction}</Text>
              <Text style={styles.colAmt}>{formatMoney(entry.amount, loan.currency)}</Text>
              <Text style={styles.colBal}>{formatMoney(entry.balanceAfter, loan.currency)}</Text>
            </View>
          ))
        )}

        {typeof totalCount === 'number' && totalCount > entries.length ? (
          <Text style={styles.truncationNotice}>
            Showing latest {entries.length} of {totalCount} loan ledger entries. Use date filters for older history.
          </Text>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>
            This statement is electronically generated by {loan.cooperative?.name || 'BetterLife Cooperative Platform'}.
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
