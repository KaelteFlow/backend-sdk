// =============================================================================
// Push notifications (implemented by the core, used by core and modules)
// =============================================================================

export interface KfPushMessage {
    title: string;
    body?: string;
    /**
     * Only type and ids, never customer data (string values, max. 3 KB), e.g. `{ type: 'job', id: '…' }`.
     * The app maps `type` to a route (modules register their types in the frontend via `KF_PUSH_ROUTES`).
     */
    data?: Record<string, string>;
    /** Replaces an older notification with the same key on the device. */
    collapseKey?: string;
}

export interface KfPushResult {
    /** `true` if the gateway queued the message (large target groups, delivered in the background). */
    queued: boolean;
    /** devices the gateway sends to */
    targeted: number;
    /** sent directly (small target groups): devices accepted by Firebase – not set when queued */
    sent?: number;
    /** sent directly: devices Firebase refused – not set when queued */
    failed?: number;
    /** sent directly: Firebase error reasons with counts, e.g. `{ UNREGISTERED: 1 }` */
    errors?: Record<string, number>;
}

/**
 * Sends push notifications to the devices of users (Android app). Get it via {@link getPushNotifier}.
 * Without the license feature `push` (or with an expired license) `available` is `false` and nothing is sent.
 */
export interface KfPushNotifier {
    readonly available: boolean;
    /** `userIds`: ids of the accounts (only internal accounts receive pushes). */
    notifyUsers(userIds: string[], message: KfPushMessage): Promise<KfPushResult>;
}

/** Registry key – kept on globalThis, so core and modules share it even with separate package copies. */
export const KF_PUSH_NOTIFIER: unique symbol = Symbol.for("kaelteflow.pushNotifier") as any;

/** Core: registers the push notifier. */
export function registerPushNotifier(notifier: KfPushNotifier): void {
    (globalThis as unknown as Record<symbol, KfPushNotifier | undefined>)[KF_PUSH_NOTIFIER] = notifier;
}

/** Modules: the push notifier of the core (`null` if the core doesn't provide one). */
export function getPushNotifier(): KfPushNotifier | null {
    return (globalThis as unknown as Record<symbol, KfPushNotifier | undefined>)[KF_PUSH_NOTIFIER] ?? null;
}
