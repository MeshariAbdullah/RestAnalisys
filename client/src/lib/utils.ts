import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function formatScore(score: number) {
  return `${Math.round(score)}%`;
}

export function getScoreColor(score: number) {
  if (score >= 85) return "text-green-600";
  if (score >= 70) return "text-yellow-600";
  if (score >= 50) return "text-orange-600";
  return "text-red-600";
}

export function getScoreBg(score: number) {
  if (score >= 85) return "bg-green-100 text-green-800";
  if (score >= 70) return "bg-yellow-100 text-yellow-800";
  if (score >= 50) return "bg-orange-100 text-orange-800";
  return "bg-red-100 text-red-800";
}

export function getSeverityColor(severity: string) {
  switch (severity) {
    case "critical": return "text-red-600 bg-red-100";
    case "high": return "text-orange-600 bg-orange-100";
    case "medium": return "text-yellow-600 bg-yellow-100";
    case "low": return "text-blue-600 bg-blue-100";
    default: return "text-gray-600 bg-gray-100";
  }
}

export function getSeverityLabel(severity: string) {
  switch (severity) {
    case "critical": return "حرج";
    case "high": return "مرتفع";
    case "medium": return "متوسط";
    case "low": return "منخفض";
    default: return severity;
  }
}

const STATUS_LABELS: Record<string, string> = {
  // Asset statuses
  pending_approval: "Pending Approval",
  rejected: "Rejected",
  awaiting_shipment: "Awaiting Shipment",
  in_inspection: "In Inspection",
  inspection_reported: "Inspection Reported",
  owner_rejected_valuation: "Valuation Rejected",
  ready_for_listing: "Ready for Listing",
  listed: "Listed",
  reserved: "Reserved",
  rented_out: "Rented Out",
  returned_under_inspection: "Return Inspection",
  completed: "Completed",
  withdrawn: "Withdrawn",
  lost_or_destroyed: "Lost / Destroyed",
  // Rental statuses
  pending_risk_review: "Risk Review",
  pending_legal_signing: "Awaiting Signature",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  out_for_delivery: "Out for Delivery",
  active: "Active",
  return_in_transit: "Return in Transit",
  under_inspection: "Under Inspection",
  closed: "Closed",
  closed_with_penalty: "Closed (Penalty)",
  in_dispute: "In Dispute",
  enforcement: "Enforcement",
  cancelled: "Cancelled",
  // Shipment statuses
  scheduled: "Scheduled",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  delivered: "Delivered",
  failed: "Failed",
  returned: "Returned",
  // Dispute statuses
  open: "Open",
  investigating: "Investigating",
  awaiting_evidence: "Awaiting Evidence",
  resolved_for_renter: "Resolved (Renter)",
  resolved_for_platform: "Resolved (Platform)",
  resolved_for_owner: "Resolved (Owner)",
  escalated_to_legal: "Escalated to Legal",
  // Sanad statuses
  not_required: "Not Required",
  pending_issuance: "Pending Issuance",
  issued: "Issued",
  signed: "Signed",
  discharged: "Discharged",
  matured: "Matured",
  under_execution: "Under Execution",
  executed: "Executed",
  // Payment statuses
  pending: "Pending",
  authorized: "Authorized",
  captured: "Captured",
  refunded: "Refunded",
  chargeback: "Chargeback",
  // Legal commitment statuses
  draft: "Draft",
  pending_signature: "Pending Signature",
  breached: "Breached",
  void: "Void",
};

export function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const POSITIVE = new Set([
  "completed", "closed", "delivered", "confirmed", "active", "listed",
  "signed", "discharged", "captured", "resolved_for_renter",
  "resolved_for_platform", "resolved_for_owner", "executed", "paid",
  "verified",
]);
const NEGATIVE = new Set([
  "rejected", "failed", "cancelled", "lost_or_destroyed", "enforcement",
  "breached", "chargeback", "escalated_to_legal", "in_dispute", "void",
  "closed_with_penalty", "owner_rejected_valuation",
]);
const PENDING = new Set([
  "pending_approval", "awaiting_shipment", "in_inspection",
  "inspection_reported", "ready_for_listing", "reserved",
  "pending_risk_review", "pending_legal_signing", "pending_payment",
  "out_for_delivery", "return_in_transit", "under_inspection",
  "returned_under_inspection", "scheduled", "picked_up", "in_transit",
  "open", "investigating", "awaiting_evidence", "pending",
  "authorized", "draft", "pending_signature", "pending_issuance",
  "issued", "matured", "under_execution", "not_required",
  "rented_out", "returned", "withdrawn",
]);

export function getStatusIcon(status: string): string {
  if (POSITIVE.has(status)) return "\u{1F7E2}";
  if (NEGATIVE.has(status)) return "\u{1F534}";
  return "\u{1F7E1}";
}

export function getStatusColor(status: string): string {
  if (POSITIVE.has(status)) return "bg-green-100 text-green-800";
  if (NEGATIVE.has(status)) return "bg-red-100 text-red-800";
  return "bg-yellow-100 text-yellow-800";
}
