import "reflect-metadata";

// =============================================================================
// License (implemented by the core, used by core and modules)
// =============================================================================
// The SDK only holds the interfaces, the registry and the `@ReadOnlySafe()` decorator (metadata only). Certificate
// checks, limits and the read-only mode live in the core.

export type KfLicenseState = 'missing' | 'valid' | 'warning' | 'readOnly';
export type KfLimitKind = 'users' | 'customers' | 'objects';

/**
 * License of the installation for modules. Get it via {@link getLicenseInfo}.
 *
 * Feature names of modules (e.g. `hasFeature('modul-xyz')`) have to be registered in the license worker
 * (`LICENSE_FEATURES`), otherwise no certificate contains them.
 */
export interface KfLicenseInfo {
    readonly state: KfLicenseState;
    /** Only `true` in the states `valid` and `warning`. */
    hasFeature(feature: string): boolean;
    /** Limit of the license or `undefined` (= unlimited). */
    limitFor(kind: KfLimitKind): number | undefined;
    /**
     * Throws an `HttpError(403)` with the body `LicenseLimitErrorDto` (`code: 'LICENSE_LIMIT_REACHED'`) if `adding`
     * further entries (default 1) would exceed the limit. Same behaviour as in the core.
     */
    assertWithinLimit(kind: KfLimitKind, adding?: number): Promise<void>;
}

/** Registry key – kept on globalThis, so core and modules share it even with separate package copies. */
export const KF_LICENSE_INFO: unique symbol = Symbol.for("kaelteflow.licenseInfo") as any;

/** Core: registers the license info. */
export function registerLicenseInfo(info: KfLicenseInfo): void {
    (globalThis as unknown as Record<symbol, KfLicenseInfo | undefined>)[KF_LICENSE_INFO] = info;
}

/** Modules: the license info of the core (`null` if the core doesn't provide one). */
export function getLicenseInfo(): KfLicenseInfo | null {
    return (globalThis as unknown as Record<symbol, KfLicenseInfo | undefined>)[KF_LICENSE_INFO] ?? null;
}

export const READ_ONLY_SAFE_METADATA_KEY = "sdk:license:readOnlySafe";

/**
 * Marks a `POST`/`PUT`/… action that doesn't change data (search, export, report). It stays usable while the server
 * is read-only (expired / missing license). `GET`, `HEAD` and `OPTIONS` are always allowed.
 *
 * ```ts
 * @Post("/search")
 * @ReadOnlySafe()
 * async search(@Body() body: SearchDto) { … }
 * ```
 */
export function ReadOnlySafe(): MethodDecorator {
    return function (target: Object, propertyKey: string | symbol) {
        Reflect.defineMetadata(READ_ONLY_SAFE_METADATA_KEY, true, target, propertyKey);
    };
}

/** Core: `true` if the action is marked with `@ReadOnlySafe()`. */
export function isReadOnlySafe(target: Object, propertyKey: string | symbol): boolean {
    return Reflect.getMetadata(READ_ONLY_SAFE_METADATA_KEY, target, propertyKey) === true;
}
