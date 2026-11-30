import React from 'react';
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import dayjs from 'dayjs';

import { FontFamily } from '../../lib/pdf.js';
import { formatMoney, type SavingsAmountData } from '../savings/SavingsStatement.js';

export type LoanAmountData = SavingsAmountData;

export type LoanInstallmentPdfData = {
  id: string;
  installmentNumber: number;
  dueDate: string;
  principalDue: LoanAmountData;
  interestDue: LoanAmountData;
  feeDue?: LoanAmountData | null;
  penaltyDue?: LoanAmountData | null;
  principalPaid?: LoanAmountData | null;
  interestPaid?: LoanAmountData | null;
  feePaid?: LoanAmountData | null;
  penaltyPaid?: LoanAmountData | null;
  remainingPrincipalBalance?: LoanAmountData | null;
  status: string;
};

export type LoanGuarantorPdfData = {
  id: string;
  guaranteedAmount: LoanAmountData;
  status: string;
  guarantorAccount?: {
    id: string;
    name: string;
    slug?: string | null;
  } | null;
};

export type LoanCollateralPdfData = {
  id: string;
  lockedAmount: LoanAmountData;
  seizedAmount?: LoanAmountData | null;
  status: string;
  savingsAccount?: {
    id: string;
    accountNumber: string;
  } | null;
};

export type LoanPdfData = {
  id: string;
  loanNumber: string;
  currency: string;
  status: string;
  interestRateBps?: number | null;
  interestMethod: string;
  repaymentFrequency: string;
  termCount: number;
  disbursementChannel: string;
  daysPastDue?: number | null;
  appliedAt?: string | null;
  approvedAt?: string | null;
  disbursedAt?: string | null;
  firstDueDate?: string | null;
  maturityDate?: string | null;
  purpose?: string | null;
  requestedAmount?: LoanAmountData | null;
  approvedAmount?: LoanAmountData | null;
  disbursedAmount?: LoanAmountData | null;
  originationFeeAmount?: LoanAmountData | null;
  principalBalance?: LoanAmountData | null;
  interestBalance?: LoanAmountData | null;
  feeBalance?: LoanAmountData | null;
  penaltyBalance?: LoanAmountData | null;
  totalOutstanding?: LoanAmountData | null;
  totalRepaid?: LoanAmountData | null;
  product?: {
    id: string;
    name: string;
    code?: string | null;
    productType: string;
    interestRateBps?: number | null;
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
  collaterals?: LoanCollateralPdfData[];
  guarantors?: LoanGuarantorPdfData[];
  installments?: LoanInstallmentPdfData[];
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
    fontSize: 15,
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
    marginBottom: 12,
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
    marginBottom: 14,
  },
  summaryItem: {
    width: '23%',
  },
  sectionTitle: {
    fontFamily: FontFamily.InterBold,
    fontSize: 10,
    color: '#111827',
    marginTop: 10,
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#111827',
    color: '#FFFFFF',
    fontFamily: FontFamily.InterBold,
    fontSize: 7.5,
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 4,
    paddingHorizontal: 6,
    fontSize: 7.5,
  },
  colNum: { width: '7%' },
  colDue: { width: '14%' },
  colPrin: { width: '16%', textAlign: 'right' },
  colInt: { width: '15%', textAlign: 'right' },
  colFee: { width: '14%', textAlign: 'right' },
  colTot: { width: '18%', textAlign: 'right' },
  colStat: { width: '16%', textAlign: 'right' },
  signatures: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sigBox: {
    width: '44%',
    borderTopWidth: 1,
    borderTopColor: '#9CA3AF',
    paddingTop: 6,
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

export function LoanAgreement({ loan }: { loan: LoanPdfData }) {
  const rateBps = loan.interestRateBps ?? loan.product?.interestRateBps ?? 0;
  const installments = loan.installments || [];
  const collaterals = loan.collaterals || [];
  const guarantors = loan.guarantors || [];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View>
            <Text style={styles.title}>{loan.cooperative?.name || 'Cooperative Loan Agreement'}</Text>
            <Text style={styles.subtitle}>Official Loan Agreement &amp; Repayment Schedule</Text>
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
            <Text style={styles.label}>Linked Nkaise Bank Account</Text>
            <Text style={styles.value}>
              {loan.memberNkaiseBankAccount?.accountNumber
                ? `${loan.memberNkaiseBankAccount.bankName || 'Nkaise Bank'} — ${loan.memberNkaiseBankAccount.accountNumber}`
                : 'Not provisioned'}
            </Text>
            <Text style={styles.label}>Disbursement Channel</Text>
            <Text style={styles.value}>{loan.disbursementChannel}</Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.label}>Loan Product</Text>
            <Text style={styles.value}>
              {loan.product?.name || 'Loan Product'} ({loan.product?.productType || 'PERSONAL'})
            </Text>
            <Text style={styles.label}>Interest &amp; Schedule Method</Text>
            <Text style={styles.value}>
              {loan.interestMethod} • {(rateBps / 100).toFixed(2)}% p.a. ({loan.termCount} {loan.repaymentFrequency})
            </Text>
            <Text style={styles.label}>Status &amp; Maturity</Text>
            <Text style={styles.value}>
              {loan.status}
              {loan.maturityDate ? ` • Matures ${dayjs(loan.maturityDate).format('YYYY-MM-DD')}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.summaryBox}>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Approved Principal</Text>
            <Text style={styles.value}>{formatMoney(loan.approvedAmount, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Origination Fee</Text>
            <Text style={styles.value}>{formatMoney(loan.originationFeeAmount, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Net Disbursed</Text>
            <Text style={styles.value}>{formatMoney(loan.disbursedAmount, loan.currency)}</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.label}>Total Outstanding</Text>
            <Text style={styles.value}>{formatMoney(loan.totalOutstanding, loan.currency)}</Text>
          </View>
        </View>

        {loan.purpose ? (
          <View style={{ marginBottom: 8 }}>
            <Text style={styles.label}>Declared Purpose</Text>
            <Text style={{ fontSize: 8.5 }}>{loan.purpose}</Text>
          </View>
        ) : null}

        {collaterals.length > 0 || guarantors.length > 0 ? (
          <View style={{ marginBottom: 10 }}>
            <Text style={styles.sectionTitle}>Security: Savings Collateral Liens &amp; Member Guarantors</Text>
            {collaterals.map(c => (
              <Text key={c.id} style={{ fontSize: 8, marginBottom: 2 }}>
                • Collateral Savings Lien ({c.savingsAccount?.accountNumber || 'Savings'}):{' '}
                {formatMoney(c.lockedAmount, loan.currency)} [{c.status}]
              </Text>
            ))}
            {guarantors.map(g => (
              <Text key={g.id} style={{ fontSize: 8, marginBottom: 2 }}>
                • Guarantor ({g.guarantorAccount?.name || 'Cooperative Member'}):{' '}
                {formatMoney(g.guaranteedAmount, loan.currency)} [{g.status}]
              </Text>
            ))}
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Amortization &amp; Repayment Schedule</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colNum}>#</Text>
          <Text style={styles.colDue}>Due Date</Text>
          <Text style={styles.colPrin}>Principal</Text>
          <Text style={styles.colInt}>Interest</Text>
          <Text style={styles.colFee}>Fees/Pen.</Text>
          <Text style={styles.colTot}>Total Due</Text>
          <Text style={styles.colStat}>Status</Text>
        </View>

        {installments.length === 0 ? (
          <View style={styles.tableRow}>
            <Text>Repayment schedule will be finalized upon loan disbursement.</Text>
          </View>
        ) : (
          installments.map(inst => {
            const feeAndPenCents =
              Number(inst.feeDue?.valueInCents || 0) + Number(inst.penaltyDue?.valueInCents || 0);
            const totalDueCents =
              Number(inst.principalDue?.valueInCents || 0) +
              Number(inst.interestDue?.valueInCents || 0) +
              feeAndPenCents;
            return (
              <View key={inst.id} style={styles.tableRow} wrap={false}>
                <Text style={styles.colNum}>{inst.installmentNumber}</Text>
                <Text style={styles.colDue}>{dayjs(inst.dueDate).format('YYYY-MM-DD')}</Text>
                <Text style={styles.colPrin}>{formatMoney(inst.principalDue, loan.currency)}</Text>
                <Text style={styles.colInt}>{formatMoney(inst.interestDue, loan.currency)}</Text>
                <Text style={styles.colFee}>
                  {formatMoney({ valueInCents: feeAndPenCents, currency: loan.currency }, loan.currency)}
                </Text>
                <Text style={styles.colTot}>
                  {formatMoney({ valueInCents: totalDueCents, currency: loan.currency }, loan.currency)}
                </Text>
                <Text style={styles.colStat}>{inst.status}</Text>
              </View>
            );
          })
        )}

        <View style={styles.signatures} wrap={false}>
          <View style={styles.sigBox}>
            <Text style={styles.value}>Borrower Acceptance</Text>
            <Text style={styles.subtitle}>{loan.memberAccount?.name || 'Member'}</Text>
            <Text style={styles.subtitle}>Date: ____________________</Text>
          </View>
          <View style={styles.sigBox}>
            <Text style={styles.value}>Cooperative Credit Committee</Text>
            <Text style={styles.subtitle}>{loan.cooperative?.name || 'Cooperative'}</Text>
            <Text style={styles.subtitle}>Date: ____________________</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            Generated electronically by {loan.cooperative?.name || 'BetterLife Cooperative Platform'}.
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
