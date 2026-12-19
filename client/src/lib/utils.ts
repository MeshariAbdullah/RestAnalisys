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

export function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    pending_approval: "Pending Approval",
    rejected: "Rejected",
    awaiting_shipment: "Awaiting Shipment",
    in_inspection: "In Inspection",
    inspection_reported: "Inspection Complete",
    owner_rejected_valuation: "Valuation Rejected",
    ready_for_listing: "Ready to List",
    listed: "Listed",
    reserved: "Reserved",
    rented_out: "Rented Out",
    returned_under_inspection: "Return Inspection",
    completed: "Completed",
    withdrawn: "Withdrawn",
    lost_or_destroyed: "Lost / Destroyed",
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
    open: "Open",
    investigating: "Investigating",
    resolved_for_renter: "Resolved (Renter)",
    resolved_for_platform: "Resolved (Platform)",
    resolved_for_owner: "Resolved (Owner)",
    escalated_to_legal: "Legal Escalation",
  };
  return labels[status] ?? status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export function getStatusIcon(status: string) {
  switch (status) {
    case "listed":
    case "ready_for_listing": return "🏷️";
    case "active":
    case "rented_out": return "✅";
    case "closed":
    case "completed": return "🎉";
    case "cancelled":
    case "rejected": return "❌";
    case "pending_approval":
    case "pending_risk_review":
    case "pending_legal_signing":
    case "pending_payment": return "⏳";
    case "in_inspection":
    case "under_inspection":
    case "returned_under_inspection":
    case "inspection_reported": return "🔍";
    case "out_for_delivery":
    case "return_in_transit": return "🚚";
    case "in_dispute":
    case "enforcement": return "⚠️";
    case "lost_or_destroyed": return "💔";
    case "withdrawn": return "📦";
    default: return "📋";
  }
}
