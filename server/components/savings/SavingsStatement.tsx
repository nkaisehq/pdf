import React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import dayjs from 'dayjs';

import { FontFamily } from '../../lib/pdf.js';

export type SavingsAmountData = {
  valueInCents?: number | null;
  currency?: string | null;
};

export type SavingsAccountPdfData = {
  id: string;
  accountNumber: string;
  nickname?: string | null;
  currency: string;
  status: string;
  customInterestRateBps?: number | null;
  openedAt?: string | null;
  maturityDate?: string | null;
  lockUntilDate?: string | null;
  rolloverPolicy?: string | null;
  principalBalance?: SavingsAmountData | null;
  postedInterestBalance?: SavingsAmountData | null;
  accruedInterest?: SavingsAmountData | null;
  heldBalance?: SavingsAmountData | null;
  availableBalance?: SavingsAmountData | null;
  totalBalance?: SavingsAmountData | null;
  product?: {
    id: string;
    name: string;
    code?: string | null;
    productType: string;
    interestRateBps?: number | null;
    tenorDays?: number | null;
    frequency?: string | null;
  } | null;
  cooperative?: {
    id: string;
    name: string;
    slug?: string | null;
  } | null;
  memberAccount?: {
    id: string;
    name: string;
    slug?: string | null;
  } | null;
  memberNkaiseBankAccount?: {
    accountNumber?: string | null;
    bankName?: string | null;
    accountName?: string | null;
    status?: string | null;
  } | null;
};

export type SavingsLedgerEntryPdfData = {
  id: string;
  entryType: string;
  direction: string;
  amount: SavingsAmountData;
  balanceAfter: SavingsAmountData;
  description?: string | null;
  effectiveAt: string;
};

export function formatMoney(amount?: SavingsAmountData | null, fallbackCurrency = 'NGN'): string {
  const cents = Number(amount?.valueInCents ?? 0);
  const currency = amount?.currency || fallbackCurrency || 'NGN';
  const major = cents / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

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
    marginBottom: 16,
  },
  title: {
    fontFamily: FontFamily.InterBold,
    fontSize: 16,
    color: '#111827',
  },
  subtitle: {
    fontSize: 9,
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
    fontSize: 8,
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
  colDate: { width: '14%' },
  colType: { width: '16%' },
  colDesc: { width: '34%' },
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

export function SavingsStatement({
  account,
  entries,
  totalCount,
}: {
  account: SavingsAccountPdfData;
  entries: SavingsLedgerEntryPdfData[];
  totalCount?: number;
}) {
  const rateBps = account.customInterestRateBps ?? account.product?.interestRateBps ?? 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>{account.cooperative?.name || 'Cooperative Savings Statement'}</Text>
            <Text style={styles.subtitle}>Official Passbook &amp; Interest Ledger Statement</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.value}>Account: {account.accountNumber}</Text>
            <Text style={styles.subtitle}>Generated: {dayjs().format('YYYY-MM-DD HH:mm')}</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <Text style={styles.label}>Member</Text>
            <Text style={styles.value}>{account.memberAccount?.name || account.memberAccount?.slug || 'Member'}</Text>
            <Text style={styles.label}>Member Linked Nkaise Bank Account</Text>
            <Text style={styles.value}>
              {account.memberNkaiseBankAccount?.accountNumber
                ? `${account.memberNkaiseBankAccount.bankName || 'Nkaise Bank'} — ${account.memberNkaiseBankAccount.accountNumber}`
                : 'Not provisioned'}
            </Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.label}>Savings Product</Text>
            <Text style={styles.value}>
              {account.product?.name || 'Savings Product'} ({account.product?.productType || 'REGULAR'})
            </Text>
            <Text style={styles.label}>Status &amp; Interest Rate</Text>
            <Text style={styles.value}>
              {account.status} • {(rateBps / 100).toFixed(2)}% p.a.
            </Text>
          </View>
        </View>

        <View style={styles.summaryBox}>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Principal</Text>
            <Text style={styles.value}>{formatMoney(account.principalBalance, account.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Posted Int.</Text>
            <Text style={styles.value}>{formatMoney(account.postedInterestBalance, account.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Accrued Int.</Text>
            <Text style={styles.value}>{formatMoney(account.accruedInterest, account.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Held Lien</Text>
            <Text style={styles.value}>{formatMoney(account.heldBalance, account.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Total Balance</Text>
            <Text style={styles.value}>{formatMoney(account.totalBalance, account.currency)}</Text>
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
            <Text>No ledger transactions recorded yet.</Text>
          </View>
        ) : (
          entries.map(entry => (
            <View key={entry.id} style={styles.tableRow} wrap={false}>
              <Text style={styles.colDate}>{dayjs(entry.effectiveAt).format('YYYY-MM-DD')}</Text>
              <Text style={styles.colType}>{entry.entryType}</Text>
              <Text style={styles.colDesc}>{entry.description || '-'}</Text>
              <Text style={styles.colDir}>{entry.direction}</Text>
              <Text style={styles.colAmt}>{formatMoney(entry.amount, account.currency)}</Text>
              <Text style={styles.colBal}>{formatMoney(entry.balanceAfter, account.currency)}</Text>
            </View>
          ))
        )}

        {typeof totalCount === 'number' && totalCount > entries.length ? (
          <Text style={styles.truncationNotice}>
            Showing latest {entries.length} of {totalCount} ledger entries. Use date filters for older history.
          </Text>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>
            This statement is electronically generated by {account.cooperative?.name || 'BetterLife Cooperative Platform'}.
          </Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}
