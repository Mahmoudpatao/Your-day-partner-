/**
 * Your Day Core — Financial & Payment Invariants Contract
 * Enforces strict financial rules across Invoicing, VAT calculations,
 * and multi-channel payment receipts for Egypt & international operations.
 */

import { Invoice, Payment, PaymentMethod, InvoiceStatus } from '../../types';

export interface FinancialValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface IssueInvoicePayload {
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  bookingId?: string;
  items: Array<{
    description: string;
    type: 'service' | 'product' | 'custom';
    itemId?: string;
    quantity: number;
    unitPrice: number;
  }>;
  taxRateApplied?: number; // Defaults to provider tax rate (e.g. 14%)
  discountAmount?: number;
  dueDate: string;
  notes?: string;
}

export interface RecordPaymentPayload {
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  bookingId?: string;
  invoiceId?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentProviderName?: string; // e.g. 'InstaPay', 'CIB', 'Fawry'
  transactionRef?: string;
  recordedByEmployeeId: string;
  notes?: string;
}

export interface CoreFinancialContract {
  issueInvoice(payload: IssueInvoicePayload): Promise<Invoice>;
  getInvoiceById(invoiceId: string): Promise<Invoice | null>;
  getInvoicesByCustomer(customerId: string): Promise<Invoice[]>;
  getInvoicesByBooking(bookingId: string): Promise<Invoice[]>;
  recordPayment(payload: RecordPaymentPayload): Promise<Payment>;
  getPaymentsByInvoice(invoiceId: string): Promise<Payment[]>;
  getPaymentsByCustomer(customerId: string): Promise<Payment[]>;
  validateFinancialInvariants(entity: {
    totalAmount: number;
    paidAmount: number;
    depositAmount?: number;
  }): FinancialValidationResult;
}
