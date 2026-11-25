import type { NetworkError } from './types.js';
/**
 * Version of the runtime contract described by this package. Put it in your
 * manifest as `"sdkVersion"`: the application refuses extensions that need a
 * newer contract than it provides, or a different major version.
 */
export declare const SDK_VERSION = "1.0.0";
/** Parses `major.minor.patch` (missing parts count as 0). Returns undefined for anything else. */
export declare function parseSdkVersion(version: string): [number, number, number] | undefined;
/**
 * True when a host offering `available` can run an extension built for
 * `required`: same major version, and `available` is not older.
 */
export declare function sdkSatisfies(available: string, required: string): boolean;
/** Narrows an error thrown by `api.network.request()`. */
export declare function isNetworkError(error: unknown): error is NetworkError;
//# sourceMappingURL=version.d.ts.map