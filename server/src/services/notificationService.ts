import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

interface CreateNotificationInput {
  userId: number;
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: number;
}

export async function createNotification(data: CreateNotificationInput): Promise<void> {
  try {
    await db.insert(notifications).values({
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      entityType: data.entityType,
      entityId: data.entityId,
    });
  } catch (err) {
    console.error("[notification] write failed:", err);
  }
}

const RENTAL_STATUS_LABELS: Record<string, string> = {
  pending_legal_signing: "Awaiting legal signing",
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  out_for_delivery: "Out for delivery",
  active: "Active — delivered to renter",
  return_in_transit: "Return in transit",
  under_inspection: "Under return inspection",
  closed: "Closed",
  closed_with_penalty: "Closed with penalty",
  in_dispute: "In dispute",
  enforcement: "Under enforcement",
  cancelled: "Cancelled",
};

export async function notifyRentalStatusChange(rental: {
  id: number;
  renterId: number;
  ownerId: number;
  reference: string;
  status: string;
}): Promise<void> {
  const label = RENTAL_STATUS_LABELS[rental.status] ?? rental.status;

  await createNotification({
    userId: rental.renterId,
    type: "rental_status_change",
    title: "Rental status updated",
    message: `Rental ${rental.reference} is now: ${label}.`,
    entityType: "rental",
    entityId: rental.id,
  });

  const ownerStatuses = [
    "confirmed", "active", "under_inspection", "closed",
    "closed_with_penalty", "enforcement", "cancelled",
  ];
  if (ownerStatuses.includes(rental.status)) {
    await createNotification({
      userId: rental.ownerId,
      type: "rental_status_change",
      title: "Rental update for your asset",
      message: `Rental ${rental.reference} is now: ${label}.`,
      entityType: "rental",
      entityId: rental.id,
    });
  }
}

export async function notifyPaymentReceived(payment: {
  rentalId?: number;
  userId: number;
  amountHalalas: number;
  type: string;
}): Promise<void> {
  const sar = (payment.amountHalalas / 100).toFixed(2);
  await createNotification({
    userId: payment.userId,
    type: "payment_received",
    title: "Payment processed",
    message: `A ${payment.type.replace(/_/g, " ")} of ${sar} SAR has been processed.`,
    entityType: "payment",
    entityId: payment.rentalId,
  });
}

export async function notifyAssetStatusChange(asset: {
  id: number;
  ownerId: number;
  title: string;
  status: string;
}): Promise<void> {
  const statusMessages: Record<string, string> = {
    rejected: "has been rejected",
    awaiting_shipment: "has been approved — please schedule shipment",
    in_inspection: "is now being inspected",
    inspection_reported: "inspection is complete — review the valuation",
    listed: "is now live on the catalog",
    rented_out: "has been rented out",
    completed: "rental cycle is complete",
    withdrawn: "has been withdrawn",
    lost_or_destroyed: "has been marked as lost/destroyed — compensation will follow",
  };
  const msg = statusMessages[asset.status];
  if (!msg) return;

  await createNotification({
    userId: asset.ownerId,
    type: "asset_status_change",
    title: "Asset update",
    message: `Your asset "${asset.title}" ${msg}.`,
    entityType: "asset",
    entityId: asset.id,
  });
}

export async function notifyDisputeUpdate(dispute: {
  id: number;
  rentalId: number;
  openedByUserId: number;
  status: string;
}): Promise<void> {
  const statusMessages: Record<string, string> = {
    investigating: "is now under investigation",
    awaiting_evidence: "requires additional evidence",
    resolved_for_renter: "has been resolved in your favor",
    resolved_for_platform: "has been resolved",
    resolved_for_owner: "has been resolved in the owner's favor",
    escalated_to_legal: "has been escalated to legal",
    closed: "has been closed",
  };
  const msg = statusMessages[dispute.status];
  if (!msg) return;

  await createNotification({
    userId: dispute.openedByUserId,
    type: "dispute_update",
    title: "Dispute update",
    message: `Dispute #${dispute.id} ${msg}.`,
    entityType: "dispute",
    entityId: dispute.id,
  });
}
