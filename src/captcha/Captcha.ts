import "reflect-metadata";
import {HttpError} from "routing-controllers";

// =============================================================================
// Captcha (implemented by the core, used by core and modules)
// =============================================================================
// The SDK only holds the interface, the registry and the decorator. Reading the token, the captcha provider
// (Turnstile, …) and the verification itself live in the core – modules just use `@Captcha(...)`.

export const CAPTCHA_METADATA_KEY = "sdk:captcha";

export interface ICaptchaVerifyContext {
    /** IP address of the client (if known). */
    ip?: string;
}

/** A call of an action secured with `@Captcha(...)`. */
export interface ICaptchaCall {
    /** Where the token is, as given to the decorator, e.g. `"body.captcha"`. */
    source: string;
    /** Prototype of the controller and name of the action. */
    target: object;
    propertyKey: string | symbol;
    /** Arguments of the action (parsed and validated by routing-controllers). */
    args: any[];
}

/**
 * Implemented and registered by the core – modules get it via {@link getCaptchaService}.
 * Both methods throw an `HttpError` if the captcha isn't valid (400 missing, 403 invalid, 503 service unavailable).
 */
export interface ICaptchaService {
    /** Verifies a token. */
    assert(token: unknown, context?: ICaptchaVerifyContext): Promise<void>;
    /** Reads the token of an action call from its `source` and verifies it (used by `@Captcha`). */
    guard(call: ICaptchaCall): Promise<void>;
}

// Registry – kept on globalThis, so core and modules share it even with separate package copies
const REGISTRY_KEY = Symbol.for("kaelteflow.captcha");

/** Core: registers the captcha service. */
export function registerCaptchaService(service: ICaptchaService): void {
    (globalThis as unknown as Record<symbol, ICaptchaService | undefined>)[REGISTRY_KEY] = service;
}

/** The captcha service of the core (`null` if the core doesn't provide one). */
export function getCaptchaService(): ICaptchaService | null {
    return (globalThis as unknown as Record<symbol, ICaptchaService | undefined>)[REGISTRY_KEY] ?? null;
}

/**
 * Secures a route with a captcha: the action only runs if the token is valid, otherwise the request is
 * rejected (400 token missing, 403 invalid, 503 captcha service unavailable). Without a captcha service
 * of the core nothing passes.
 *
 * `source` says where the token is: `"<body|query|params|headers|cookies>.<name>"`, e.g. `"body.captcha"`.
 * The action needs a matching parameter (`@Body()`, `@QueryParam("captcha")`, …) or `@Req()`.
 *
 * ```ts
 * @Post("/password")
 * @Captcha("body.captcha")
 * async password(@Body() body: AuthPasswordBodyDto) { … }
 * ```
 */
export function Captcha(source: string): MethodDecorator {
    return function (target: Object, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
        const original = descriptor.value;
        if (typeof original !== "function")
            throw new Error(`@Captcha("${source}") can only be used on methods (${target.constructor.name}.${String(propertyKey)})`);

        Reflect.defineMetadata(CAPTCHA_METADATA_KEY, { source }, target, propertyKey);

        descriptor.value = async function (this: unknown, ...args: any[]) {
            const service = getCaptchaService();
            if (!service) {
                console.error("[Captcha] The core provides no captcha service, rejecting the request.");
                throw new HttpError(503, "Captcha service unavailable");
            }
            await service.guard({ source, target, propertyKey, args });
            return original.apply(this, args);
        };
        return descriptor;
    };
}
