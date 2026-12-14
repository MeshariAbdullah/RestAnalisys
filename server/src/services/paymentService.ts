/**
 * Payment service — abstracts over a Saudi payment gateway (HyperPay / Moyasar /
 * PayTabs). Placeholder implementation: if no API key is present, we auto-
 * authorize and auto-capture so the rest of the system can be exercised.
 */

import crypto from "node:crypto";

const GATEWAY = process.env.PAYMENT_GATEWAY ?? "hyperpay"; // hyperpay | moyasar | paytabs
const GATEWAY_API_KEY = process.env.PAYMENT_GATEWAY_API_KEY ?? "";

export type PaymentGateway = "hyperpay" | "moyasar" | "paytabs";

export interface ChargeRequest {
  amountHalalas: number;
  description: string;
  rentalReference: string;
  renterUserId: number;
  paymentMethodToken?: string; // tokenized card / STCPay / Apple Pay
}

export interface ChargeResponse {
  gateway: PaymentGateway;
  transactionId: string;
  status: "pending" | "authorized" | "captured" | "failed";
  capturedAt?: string;
  raw: Record<string, unknown>;
}

export async function chargeCard(req: ChargeRequest): Promise<ChargeResponse> {
  if (!GATEWAY_API_KEY) {
    // Dev fallback: auto-capture
    const transactionId = `PAY-DEV-${crypto.randomBytes(6).toString("hex")}`;
    return {
      gateway: GATEWAY as PaymentGateway,
      transactionId,
      status: "captured",
      capturedAt: new Date().toISOString(),
      raw: { dev: true, ...req },
    };
  }
  throw new Error("Payment gateway production client not configured");
}

export async function refundPayment(
  transactionId: string,
  amountHalalas: number
): Promise<{ transactionId: string; refundId: string; status: "refunded" }> {
  if (!GATEWAY_API_KEY) {
    return {
      transactionId,
      refundId: `RFD-DEV-${crypto.randomBytes(6).toString("hex")}`,
      status: "refunded",
    };
  }
  throw new Error("Payment gateway production client not configured");
}

/**
 * ZATCA e-invoicing placeholder.
 * On capture, we synchronously generate a compliant e-invoice XML + QR.
 */
export interface InvoiceInput {
  paymentId: number;
  rentalReference: string;
  customerName: string;
  customerVatNumber?: string;
  lineItems: Array<{ description: string; amountHalalas: number; vatHalalas: number }>;
  totalHalalas: number;
}

export async function generateZatcaInvoice(i: InvoiceInput) {
  const invoiceNumber = `INV-${new Date().getFullYear()}-${i.paymentId
    .toString()
    .padStart(8, "0")}`;
  const now = new Date().toISOString();
  const totalSar = (i.totalHalalas / 100).toFixed(2);
  const vatSar = i.lineItems
    .reduce((s, l) => s + l.vatHalalas, 0);
  const vatTotal = (vatSar / 100).toFixed(2);

  // ZATCA Phase 2 TLV-encoded QR (dev stub)
  // TLV: Tag(1)=seller, Tag(2)=VAT number, Tag(3)=timestamp, Tag(4)=total, Tag(5)=VAT
  const sellerName = "MLR Platform";
  const vatNumber = process.env.PLATFORM_VAT_NUMBER ?? "300000000000003";
  const tlvParts = [
    tlvEncode(1, sellerName),
    tlvEncode(2, vatNumber),
    tlvEncode(3, now),
    tlvEncode(4, totalSar),
    tlvEncode(5, vatTotal),
  ];
  const qrBase64 = Buffer.concat(tlvParts).toString("base64");

  return {
    invoiceNumber,
    invoiceXmlUrl: `https://zatca-stub.local/${invoiceNumber}.xml`,
    invoiceQrBase64: qrBase64,
    invoicedAt: now,
  };
}

function tlvEncode(tag: number, value: string): Buffer {
  const valBuf = Buffer.from(value, "utf8");
  return Buffer.concat([
    Buffer.from([tag, valBuf.length]),
    valBuf,
  ]);
}
