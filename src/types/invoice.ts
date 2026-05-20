import { QueryParams } from '.';
import { InvoiceLine } from './invoiceLine';

export interface Invoice {
  totalCount: number;
  invoiceId: string;
  invoiceNumber: string;
  contractId: string;
  customerId: string;
  periodStart: string | Date;
  periodEnd: string | Date;
  issueDate: string | Date;
  dueDate: string | Date;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  status: string;
  pdfUrl?: string;
  lines?: InvoiceLine[] | string;
}

export interface InvoiceLineRequest {
  ledgerId?: string;
  isoCode: string;
  chargeType: string;
  description?: string;
  quantity: number;
}

export interface CreateInvoice {
  contractId: string;
  periodStart: string | Date;
  periodEnd: string | Date;
  vatRate?: number;
  lines: InvoiceLineRequest[];
}

export interface UpdateInvoiceStatus {
  status: string;
  pdfUrl?: string;
}

export interface InvoiceQueryParams extends QueryParams {
  customerId?: string;
  contractId?: string;
}

export interface BillingPreviewLine {
  type: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface BillingPreview {
  ledgerId: string;
  isoCode: string;
  contractId: string;
  customerName?: string;
  periodStart: string;
  periodEnd: string;
  lines: BillingPreviewLine[];
  subtotal: number;
}
