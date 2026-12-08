import {
    CalendarProviderId,
    ICalendarEvent,
    ICalendarEventInput,
    ICalendarSettings,
    ICalendarStatus,
} from "@kaelteflow/shared";

// =============================================================================
// Calendar service (implemented by the core, used by modules)
// =============================================================================

/**
 * Calendar access for modules, provider independent (Microsoft 365, Google, …).
 * Implemented and registered by the core – modules get it via {@link getCalendarService}.
 * All methods never throw for "not configured" – they return `[]` / `null` / `false`.
 */
export interface ICalendarService {
    status(userId: string): Promise<ICalendarStatus>;
    /** Events of the user's calendar in the period (raw – privacy masking is up to the caller). */
    listEvents(userId: string, from: Date, to: Date): Promise<ICalendarEvent[]>;
    /** Creates an event in the user's calendar, returns its id (`null` = not possible / not configured). */
    createEvent(userId: string, input: ICalendarEventInput): Promise<string | null>;
    updateEvent(userId: string, eventId: string, input: ICalendarEventInput): Promise<boolean>;
    deleteEvent(userId: string, eventId: string): Promise<boolean>;
}

// =============================================================================
// Calendar providers (pluggable: Microsoft is built into the core, others can be registered by modules)
// =============================================================================

export interface ICalendarProviderContext {
    customerId: string;
    settings: ICalendarSettings;
    /** OIDC client of the customer (Microsoft: issuer contains the tenant). */
    sso: { server: string; clientId: string; clientSecret?: string };
    user: { id: string; email: string };
    /** Delegated fallback (refresh token stored at the SSO login), `undefined` if not enabled. */
    delegated?: {
        getRefreshToken(): Promise<string | null>;
        saveRefreshToken(token: string): Promise<void>;
    };
}

export interface ICalendarProvider {
    readonly id: CalendarProviderId | string;
    /** Additional OIDC scopes for the delegated fallback (requested at the SSO login). */
    delegatedScopes?(settings: ICalendarSettings): string[];
    listEvents(context: ICalendarProviderContext, from: Date, to: Date): Promise<ICalendarEvent[]>;
    createEvent(context: ICalendarProviderContext, input: ICalendarEventInput): Promise<string>;
    updateEvent(context: ICalendarProviderContext, eventId: string, input: ICalendarEventInput): Promise<void>;
    deleteEvent(context: ICalendarProviderContext, eventId: string): Promise<void>;
}

// =============================================================================
// Registry – kept on globalThis, so core and modules share it even with separate package copies
// =============================================================================

interface CalendarRegistry {
    service: ICalendarService | null;
    providers: Map<string, ICalendarProvider>;
}

const REGISTRY_KEY = Symbol.for("kaelteflow.calendar");

function registry(): CalendarRegistry {
    const store = globalThis as unknown as Record<symbol, CalendarRegistry | undefined>;
    return store[REGISTRY_KEY] ??= { service: null, providers: new Map() };
}

/** Core: registers the calendar service. */
export function registerCalendarService(service: ICalendarService): void {
    registry().service = service;
}

/** Modules: the calendar service of the core (`null` if the core doesn't provide one). */
export function getCalendarService(): ICalendarService | null {
    return registry().service;
}

export function registerCalendarProvider(provider: ICalendarProvider): void {
    registry().providers.set(provider.id, provider);
}

export function getCalendarProvider(id: string): ICalendarProvider | null {
    return registry().providers.get(id) ?? null;
}
