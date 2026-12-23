import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

interface CreateNotificationInput {
  userId: number;
  type: string;
  title: string;
  body: string;
  entityType?: string;
  entityId?: number;
}

export async function createNotification(input: CreateNotificationInput) {
  const [notification] = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      entityType: input.entityType,
      entityId: input.entityId,
    })
    .returning();
  return notification;
}

export async function notifyRentalStatusChange(
  userId: number,
  rentalReference: string,
  newStatus: string,
  rentalId: number
) {
  const statusMessages: Record<string, string> = {
    pending_legal_signing: "Your rental is ready for legal signing",
    pending_payment: "Your rental contract is signed — payment required",
    confirmed: "Payment confirmed — your rental is being prepared",
    out_for_delivery: "Your item is on its way",
    active: "Your item has been delivered",
    return_in_transit: "Your return is in transit",
    under_inspection: "Your returned item is being inspected",
    closed: "Your rental is complete",
    closed_with_penalty: "Your rental is closed with a penalty applied",
    cancelled: "Your rental has been cancelled",
    enforcement: "Legal enforcement has been initiated",
  };

  const body = statusMessages[newStatus] ?? `Rental status updated to ${newStatus.replace(/_/g, " ")}`;

  return createNotification({
    userId,
    type: "rental_status",
    title: `Rental ${rentalReference}`,
    body,
    entityType: "rental",
    entityId: rentalId,
  });
}

export async function notifyAssetStatusChange(
  userId: number,
  assetTitle: string,
  newStatus: string,
  assetId: number
) {
  const statusMessages: Record<string, string> = {
    awaiting_shipment: "Your asset has been approved — please arrange shipment",
    rejected: "Your asset submission was not approved",
    in_inspection: "Your asset is being inspected",
    inspection_reported: "Inspection complete — please review the valuation",
    ready_for_listing: "Your asset is ready to be listed",
    listed: "Your asset is now live on the marketplace",
    rented_out: "Your asset has been rented",
    completed: "Your asset rental cycle is complete",
    withdrawn: "Your asset has been withdrawn",
  };

  const body = statusMessages[newStatus] ?? `Asset status updated to ${newStatus.replace(/_/g, " ")}`;

  return createNotification({
    userId,
    type: "asset_status",
    title: assetTitle,
    body,
    entityType: "asset",
    entityId: assetId,
  });
}
