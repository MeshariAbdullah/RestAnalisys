import { db } from "../db/index.js";
import { rentals, operationalAlerts, users } from "../db/schema.js";
import { and, eq, lt, inArray, sql } from "drizzle-orm";
import { sendNotification } from "./notificationService.js";

export async function detectOverdueRentals(): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);

  const overdueRentals = await db
    .select({
      id: rentals.id,
      reference: rentals.reference,
      renterId: rentals.renterId,
      ownerId: rentals.ownerId,
      assetId: rentals.assetId,
      endDate: rentals.endDate,
    })
    .from(rentals)
    .where(
      and(
        eq(rentals.status, "active"),
        sql`${rentals.endDate}::date < ${today}::date`
      )
    );

  let alertsCreated = 0;

  for (const rental of overdueRentals) {
    const existingAlert = await db
      .select({ id: operationalAlerts.id })
      .from(operationalAlerts)
      .where(
        and(
          eq(operationalAlerts.type, "late_return"),
          eq(operationalAlerts.subjectType, "rental"),
          eq(operationalAlerts.subjectId, rental.id),
          eq(operationalAlerts.status, "open")
        )
      )
      .limit(1);

    if (existingAlert.length > 0) continue;

    const daysOverdue = Math.floor(
      (Date.now() - new Date(rental.endDate + "T00:00:00Z").getTime()) /
        (1000 * 60 * 60 * 24)
    );

    const severity = daysOverdue >= 7 ? "critical" : daysOverdue >= 3 ? "high" : "medium";

    await db.insert(operationalAlerts).values({
      type: "late_return",
      severity,
      subjectType: "rental",
      subjectId: rental.id,
      message: `Rental ${rental.reference} is ${daysOverdue} day(s) overdue. End date was ${rental.endDate}.`,
      payloadJson: { rentalId: rental.id, daysOverdue, endDate: rental.endDate },
    });

    await sendNotification({
      userId: rental.renterId,
      type: "rental_overdue",
      title: "Rental Overdue",
      body: `Your rental ${rental.reference} is ${daysOverdue} day(s) past the return date. Please arrange return immediately.`,
      relatedEntityType: "rental",
      relatedEntityId: rental.id,
    });

    await sendNotification({
      userId: rental.ownerId,
      type: "rental_overdue",
      title: "Asset Return Overdue",
      body: `Rental ${rental.reference} for your asset is ${daysOverdue} day(s) overdue. The platform is handling the situation.`,
      relatedEntityType: "rental",
      relatedEntityId: rental.id,
    });

    alertsCreated++;
  }

  return alertsCreated;
}
