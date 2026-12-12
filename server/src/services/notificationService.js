import { Notification } from "../models/Notification.js";

export async function createDeduplicatedNotification({
  user,
  type,
  title,
  message,
  dedupeKey = null,
  metadata = {},
}) {
  try {
    const doc = await Notification.create({
      user,
      type,
      title,
      message,
      dedupeKey,
      metadata,
    });
    return { created: true, notification: doc };
  } catch (err) {
    if (err?.code === 11000 && dedupeKey) {
      return { created: false, notification: null };
    }
    throw err;
  }
}
