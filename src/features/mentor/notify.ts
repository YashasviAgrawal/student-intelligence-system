import { db } from "@/lib/db";
import { notifications, NOTIFICATION_KINDS } from "@/lib/db/schema";

/** Create an in-app notification (M10). Push/WhatsApp delivery can hook in here later. */
export async function notify(
  userId: string,
  n: { kind: (typeof NOTIFICATION_KINDS)[number]; title: string; body?: string; href?: string },
) {
  await db.insert(notifications).values({ userId, ...n });
}
