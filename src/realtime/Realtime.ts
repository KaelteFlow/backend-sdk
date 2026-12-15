import {IFineGradedScopeContext, RequiredScopes} from "@kaelteflow/shared";

// =============================================================================
// Realtime (Socket.IO, implemented by the core, used by core and modules)
// =============================================================================
// The SDK only holds the interfaces and the registry. Connections, login and the permission checks live in the core
// (core/backend/src/realtime).

/** Logged in account that subscribes to a channel or sends a message. */
export interface IRealtimeClient {
    userId: string;
    /** Entry of the channel, e.g. the id of a tool (missing = the whole channel) */
    key?: string;
}

/**
 * A channel clients can subscribe to. Who may do that is checked when subscribing, before every delivery and before
 * every message – with the current permissions, not the ones of the login.
 *
 * At least one of `scopes` and `authorize` is required, otherwise the channel is rejected. With both, both have to fit.
 *
 * ```ts
 * export default class ModuleToolpool implements IBackendModule {
 *     // Clients subscribe to "m/toolpool/tools"
 *     channels = [{ name: "tools", scopes: "GET_TOOLS" }];
 * }
 *
 * await getRealtimeService()?.emit("m/toolpool/tools", "changed", { id });
 * ```
 */
export interface IRealtimeChannel<Message = unknown> {
    /** `a-z`, `0-9`, `-`. Modules: without prefix, the core adds `m/<module id>/` */
    name: string;
    scopes?: RequiredScopes;
    /** Context of the permission check, e.g. `key => ({ object: key })`. Default: none */
    context?(key: string | undefined): IFineGradedScopeContext | Promise<IFineGradedScopeContext>;
    /** Further check, e.g. only the owner. `() => true` = every logged in account */
    authorize?(client: IRealtimeClient): boolean | Promise<boolean>;
    /**
     * Message of a client. Without it clients can only listen. The content is not checked by the core!
     * The returned value is sent back to the sender.
     */
    onMessage?(message: Message, client: IRealtimeClient): unknown;
    /** `onMessage` doesn't change anything and also works with an expired license */
    readOnlySafe?: boolean;
}

/** Implemented and registered by the core – modules get it via {@link getRealtimeService}. */
export interface IRealtimeService {
    /**
     * Sends an event to all clients of the channel that may still see it.
     * @param channel full name, e.g. `m/toolpool/tools`
     * @param key only clients that subscribed to this entry
     */
    emit(channel: string, event: string, data: unknown, key?: string): Promise<void>;
    /** Number of connected clients of a channel */
    subscribers(channel: string, key?: string): number;
}

// Registry – kept on globalThis, so core and modules share it even with separate package copies
const REGISTRY_KEY = Symbol.for("kaelteflow.realtime");

/** Core: registers the realtime service. */
export function registerRealtimeService(service: IRealtimeService): void {
    (globalThis as unknown as Record<symbol, IRealtimeService | undefined>)[REGISTRY_KEY] = service;
}

/** The realtime service of the core (`null` if the core doesn't provide one). */
export function getRealtimeService(): IRealtimeService | null {
    return (globalThis as unknown as Record<symbol, IRealtimeService | undefined>)[REGISTRY_KEY] ?? null;
}
