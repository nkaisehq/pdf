import React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import dayjs from 'dayjs';

import { FontFamily } from '../../lib/pdf.js';

import { formatMoney, type SavingsAccountPdfData } from './SavingsStatement.js';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: FontFamily.InterRegular,
    fontSize: 10,
    color: '#111827',
  },
  frame: {
    borderWidth: 2,
    borderColor: '#111827',
    padding: 28,
  },
  header: {
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#D1D5DB',
    paddingBottom: 14,
    marginBottom: 18,
  },
  coopName: {
    fontFamily: FontFamily.InterBold,
    fontSize: 14,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  certTitle: {
    fontFamily: FontFamily.InterBold,
    fontSize: 20,
    marginBottom: 4,
  },
  certSub: {
    fontSize: 10,
    color: '#4B5563',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingVertical: 8,
  },
  rowLabel: {
    color: '#6B7280',
    fontSize: 9,
  },
  rowValue: {
    fontFamily: FontFamily.InterBold,
    fontSize: 10,
  },
  highlightBox: {
    marginTop: 18,
    marginBottom: 18,
    padding: 14,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    marginTop: 22,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#D1D5DB',
    fontSize: 8,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export function FixedDepositCertificate({ account }: { account: SavingsAccountPdfData }) {
  const rateBps = account.customInterestRateBps ?? account.product?.interestRateBps ?? 0;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.frame}>
          <View style={styles.header}>
            <Text style={styles.coopName}>{account.cooperative?.name || 'Cooperative Society'}</Text>
            <Text style={styles.certTitle}>FIXED DEPOSIT CERTIFICATE</Text>
            <Text style={styles.certSub}>Certificate &amp; Account No: {account.accountNumber}</Text>
          </View>

          <View style={styles.highlightBox}>
            <View>
              <Text style={styles.rowLabel}>Principal Held on Deposit</Text>
              <Text style={{ fontFamily: FontFamily.InterBold, fontSize: 16 }}>
                {formatMoney(account.principalBalance, account.currency)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.rowLabel}>Annual Interest Rate</Text>
              <Text style={{ fontFamily: FontFamily.InterBold, fontSize: 16 }}>{(rateBps / 100).toFixed(2)}% p.a.</Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Beneficiary Member</Text>
            <Text style={styles.rowValue}>
              {account.memberAccount?.name || account.memberAccount?.slug || 'Member'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Linked Nkaise Bank Payout Account</Text>
            <Text style={styles.rowValue}>
              {account.memberNkaiseBankAccount?.accountNumber
                ? `${account.memberNkaiseBankAccount.bankName || 'Nkaise Bank'} • ${account.memberNkaiseBankAccount.accountNumber}`
                : 'On file'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Savings Product</Text>
            <Text style={styles.rowValue}>{account.product?.name || 'Fixed Deposit'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Tenor</Text>
            <Text style={styles.rowValue}>
              {account.product?.tenorDays ? `${account.product.tenorDays} days` : '—'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Effective Date</Text>
            <Text style={styles.rowValue}>{account.openedAt ? dayjs(account.openedAt).format('YYYY-MM-DD') : '—'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Maturity Date</Text>
            <Text style={styles.rowValue}>
              {account.maturityDate ? dayjs(account.maturityDate).format('YYYY-MM-DD') : '—'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Maturity Instruction / Rollover</Text>
            <Text style={styles.rowValue}>{account.rolloverPolicy || 'PAYOUT_TO_WALLET'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Current Status</Text>
            <Text style={styles.rowValue}>{account.status}</Text>
          </View>

          <Text style={styles.footer}>
            Issued electronically by {account.cooperative?.name || 'BetterLife Cooperative'} on{' '}
            {dayjs().format('YYYY-MM-DD')}. Subject to product terms, withholding tax, and early redemption penalties if
            liquidated prior to maturity.
          </Text>
        </View>
      </Page>
    </Document>
  );
}
