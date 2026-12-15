import {INotificationCategory, INotificationData} from "@kaelteflow/shared";

/** A notification for the bubble in the header (and as push, if the user wants it). */
export interface KfNotification {
    /** id of a registered category (see {@link registerNotificationCategories}) */
    category: string;
    title: string;
    body?: string;
    /** route in the app (`type` + `id`, only short strings), also used for the push */
    data?: INotificationData;
    /** replaces an older unread notification with the same key (e.g. one packing list per day) */
    dedupeKey?: string;
}

export interface KfNotifyResult {
    /** users the notification was stored for (category enabled) */
    stored: number;
    /** users a push was sent to */
    pushed: number;
}

/**
 * Notification center of the core. Get it via {@link getNotifier}. Respects the settings of each user
 * (category off → nothing, push off → only in the bubble).
 */
export interface KfNotifier {
    notify(userIds: string[], notification: KfNotification): Promise<KfNotifyResult>;
}

const KF_NOTIFIER: unique symbol = Symbol.for("kaelteflow.notifier") as any;
const KF_NOTIFICATION_CATEGORIES: unique symbol = Symbol.for("kaelteflow.notificationCategories") as any;

type Registry = Record<symbol, unknown>;

/** Core: registers the notification center. */
export function registerNotifier(notifier: KfNotifier): void {
    (globalThis as unknown as Registry)[KF_NOTIFIER] = notifier;
}

/** Modules: the notification center of the core (`null` if the core doesn't provide one). */
export function getNotifier(): KfNotifier | null {
    return ((globalThis as unknown as Registry)[KF_NOTIFIER] as KfNotifier | undefined) ?? null;
}

function categoryMap(): Map<string, INotificationCategory & { owner: string }> {
    const registry = globalThis as unknown as Registry;
    return (registry[KF_NOTIFICATION_CATEGORIES] ??= new Map()) as Map<string, INotificationCategory & { owner: string }>;
}

/**
 * Registers categories (settings page "Benachrichtigungen"). Modules call it in `init()` and
 * {@link unregisterNotificationCategories} in `destroy()`. Ids should be prefixed with the module id.
 */
export function registerNotificationCategories(owner: string, categories: INotificationCategory[]): void {
    for (const category of categories) categoryMap().set(category.id, { ...category, owner });
}

export function unregisterNotificationCategories(owner: string): void {
    for (const [id, category] of categoryMap()) if (category.owner === owner) categoryMap().delete(id);
}

/** All registered categories (core). */
export function getNotificationCategories(): INotificationCategory[] {
    return [...categoryMap().values()].map(({ owner: _owner, ...category }) => category);
}
