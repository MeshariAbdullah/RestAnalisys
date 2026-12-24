import { db } from "../db/index.js";
import { notifications } from "../db/schema.js";

export async function notifyUser(
  userId: number,
  type: string,
  title: string,
  message: string,
  entityType?: string,
  entityId?: number
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    type,
    title,
    message,
    entityType: entityType ?? null,
    entityId: entityId ?? null,
  });
}

export async function notifyRentalEvent(
  rental: { id: number; reference: string; renterId: number; ownerId: number; assetId: number },
  type: string,
  details?: string
): Promise<void> {
  const messages: Record<string, { renter?: string; owner?: string }> = {
    rental_created: {
      renter: `Your rental ${rental.reference} has been created. Please sign the legal commitment to proceed.`,
      owner: `Your asset has been reserved for rental ${rental.reference}.`,
    },
    rental_delivered: {
      renter: `Your rental ${rental.reference} has been delivered.`,
      owner: `Rental ${rental.reference} has been delivered to the renter.`,
    },
    rental_returned: {
      renter: `Your return for rental ${rental.reference} has been received and is under inspection.`,
      owner: `Rental ${rental.reference} item has been returned and is under inspection.`,
    },
    rental_closed: {
      renter: `Rental ${rental.reference} has been closed. ${details ?? ""}`.trim(),
      owner: `Rental ${rental.reference} has been closed. ${details ?? ""}`.trim(),
    },
  };

  const msg = messages[type];
  if (!msg) return;

  const title = type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const inserts: Promise<void>[] = [];
  if (msg.renter) {
    inserts.push(notifyUser(rental.renterId, type, title, msg.renter, "rental", rental.id));
  }
  if (msg.owner) {
    inserts.push(notifyUser(rental.ownerId, type, title, msg.owner, "rental", rental.id));
  }
  await Promise.all(inserts);
}

export async function notifyAssetEvent(
  asset: { id: number; ownerId: number; title: string },
  type: string,
  details?: string
): Promise<void> {
  const messages: Record<string, string> = {
    asset_approved: `Your asset "${asset.title}" has been approved. Please ship it to our warehouse.`,
    asset_rejected: `Your asset "${asset.title}" has been rejected. ${details ?? ""}`.trim(),
    inspection_complete: `Inspection complete for "${asset.title}". Please review the valuation.`,
    asset_listed: `Your asset "${asset.title}" is now live on the marketplace.`,
  };

  const msg = messages[type];
  if (!msg) return;

  const title = type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  await notifyUser(asset.ownerId, type, title, msg, "asset", asset.id);
}
