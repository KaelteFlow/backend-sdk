import {IScopeDefinition, ScopeName} from "@kaelteflow/shared";
import type {IRealtimeChannel} from "../realtime/Realtime";

/** Level of the default groups ("Standardgruppen"): own company (global), customer, object */
export type DefaultRoleLevel = "company" | "customer" | "object";
/** Default groups that exist on every level */
export type DefaultRolePreset = "management" | "office" | "technician" | "accounting";

/**
 * Scopes a module adds to the default groups, e.g.
 * `{ company: { management: ["GET_TOOLS", "PUT_TOOLS"], technician: ["GET_TOOLS"] } }`.
 *
 * The core hands them to the existing default groups once (like a change of its own templates); scopes an
 * administrator removed later are not added again. Custom groups are never changed.
 */
export type ModuleDefaultRoleScopes = Partial<Record<DefaultRoleLevel, Partial<Record<DefaultRolePreset, ScopeName[]>>>>;

export interface ICronjobContext {
    date: Date;
    triggeredAt: Date;
    backend: IBackendContext;
}

export interface ICronJobOptions {
    timezone?: string;          // default "Europe/Berlin"
    noOverlap?: boolean;
    executeTimeout?: number;    // ms
    distributed?: boolean;
    distributedLease?: number;  // ms
    maxExecutions?: number;
    maxRandomDelay?: number;    // ms
}

export interface ICronjobDefinition {
    /** Unique within the module; the core prefixes it with the module id */
    name: string;
    description: string;
    enabled?: boolean;          // default true
    /** Cron expression (with optional seconds field), validated on load */
    expression: string;
    handler: (ctx: ICronjobContext) => any | Promise<any>;

    options?: ICronJobOptions;
}

export interface IBackendModule {
    controllers?: any[];
    middlewares?: string[] | Function[];
    interceptors?: string[] | Function[];

    cronjobs?: ICronjobDefinition[];

    /** Realtime channels of the module, clients subscribe to `m/<module id>/<name>` */
    channels?: IRealtimeChannel<any>[];

    /**
     * Permissions of the module. The core registers them when loading the module: they can then be granted in the
     * groups / account editor (grouped by `group`) and are accepted by the permission endpoints.
     * Names: `A-Z`, `0-9`, `_`, unique across core and modules (otherwise skipped with a warning).
     */
    scopes?: IScopeDefinition[];
    /** Scopes the default groups get (see `ModuleDefaultRoleScopes`) */
    defaultRoleScopes?: ModuleDefaultRoleScopes;

    init?(context: IBackendContext): Promise<void> | void;
    destroy?(): Promise<void> | void;
}

export interface IBackendContext {
}
