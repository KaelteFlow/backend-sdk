import {DynamicCatalog, DynamicValues} from "@kaelteflow/shared";

// =============================================================================
// Dynamic fields (catalog of the core, used by modules)
// =============================================================================

export interface IDynamicFieldAssertOptions {
    /** Stored values: values of fields that are no longer part of the template stay (hidden) */
    existing?: DynamicValues | null;
    /** Values for `source` of switches / computed fields that are not part of the form */
    lookup?: DynamicValues | null;
    /** Drafts: empty required fields are allowed, everything else is checked */
    ignoreRequired?: boolean;
}

/**
 * Field catalog of the core ("Felder" in the administration) for modules, e.g. checklists of the Tool Pool test
 * protocols. Modules only store catalog ids in their templates and values as `{ [fieldId]: value }`.
 * Implemented and registered by the core – modules get it via {@link getDynamicFieldService}.
 */
export interface IDynamicFieldService {
    /** Complete catalog (cached by the core for a short time). */
    getCatalog(): Promise<DynamicCatalog>;
    /**
     * Validates values against template fields (same rules as master data / protocols of systems, computed fields are
     * calculated by the core). Errors throw an `HttpError(400)` with all messages; values of hidden fields are dropped.
     */
    assertValues(fieldIds: string[], input: Record<string, unknown> | undefined | null, options?: IDynamicFieldAssertOptions): Promise<DynamicValues>;
}

/**
 * Tells the core where a module uses catalog fields, so a field can't be deleted while it is still in use.
 * Returns readable names, e.g. `["Werkzeug-Prüfart „Kalibrierung“"]`.
 */
export type DynamicFieldUsageProvider = (fieldId: string) => Promise<string[]>;

// =============================================================================
// Registry – kept on globalThis, so core and modules share it even with separate package copies
// =============================================================================

interface DynamicFieldRegistry {
    service: IDynamicFieldService | null;
    usage: Map<string, DynamicFieldUsageProvider>;
}

const REGISTRY_KEY = Symbol.for("kaelteflow.dynamicFields");

function registry(): DynamicFieldRegistry {
    const store = globalThis as unknown as Record<symbol, DynamicFieldRegistry | undefined>;
    return store[REGISTRY_KEY] ??= { service: null, usage: new Map() };
}

/** Core: registers the dynamic field service. */
export function registerDynamicFieldService(service: IDynamicFieldService): void {
    registry().service = service;
}

/** Modules: the dynamic field service of the core (`null` if the core doesn't provide one). */
export function getDynamicFieldService(): IDynamicFieldService | null {
    return registry().service;
}

/** Modules: reports where catalog fields are used (`id` = module id, registering again replaces it). */
export function registerDynamicFieldUsage(id: string, provider: DynamicFieldUsageProvider): void {
    registry().usage.set(id, provider);
}

/** Modules: removes the usage provider (e.g. in `destroy()`). */
export function unregisterDynamicFieldUsage(id: string): void {
    registry().usage.delete(id);
}

/** Core: usage of a field in all modules (a failing provider is skipped). */
export async function dynamicFieldUsageInModules(fieldId: string): Promise<string[]> {
    const results = await Promise.all([...registry().usage.values()].map(provider => provider(fieldId).catch(() => [] as string[])));
    return results.flat();
}
