export interface InvoiceLine {
  lineId: string;
  invoiceId: string;
  ledgerId?: string;
  isoCode: string;
  chargeType: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}
