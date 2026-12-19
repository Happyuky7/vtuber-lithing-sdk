import type { ExtensionCapability } from './types.js';
/**
 * Highest manifest format this package describes. Put it in your manifest as
 * `"manifestVersion"`. A manifest without `manifestVersion` is format 0.
 */
export declare const MANIFEST_VERSION = 1;
/** One manifest format: the fields it adds and the first SDK and application that read it. */
export interface ManifestFormat {
    readonly version: number;
    /** Lowest `sdkVersion` a manifest of this format may declare. */
    readonly sinceSdk: string;
    /** First Vtuber-Lithing version that reads this format. */
    readonly sinceApp: string;
    /** Fields this format adds to the previous one. */
    readonly fields: readonly string[];
}
/** Every manifest format, oldest first. A new format is one more line here. */
export declare const MANIFEST_FORMATS: readonly ManifestFormat[];
/** Fields valid in every format: `$schema` is for editors, `manifestVersion` names the format. */
export declare const MANIFEST_META_FIELDS: readonly string[];
/** Largest icon file accepted, in bytes. */
export declare const MANIFEST_ICON_MAX_BYTES: number;
/** Every capability the application knows. */
export declare const MANIFEST_CAPABILITIES: readonly ExtensionCapability[];
/** `author`: a name, or a name with a link and an e-mail address. */
export type ManifestAuthor = string | {
    name: string;
    url?: string;
    email?: string;
};
/** `consent`: locale keys of the text shown before the first activation. */
export interface ManifestConsent {
    version: number;
    title: string;
    text: string;
    confirmations?: string[];
}
/** `permissions` (format 1). */
export interface ManifestPermissions {
    /** Locale key, by capability, of why the extension needs it; shown in the approval dialog. */
    reasons?: Partial<Record<ExtensionCapability, string>>;
}
/** What `manifest.json` may contain. */
export interface ExtensionManifestFile {
    /** For editors only: the JSON Schema that describes this file. */
    $schema?: string;
    /** Manifest format (0 when missing). */
    manifestVersion?: number;
    id: string;
    name: string;
    version: string;
    type?: 'plugin';
    sdkVersion?: string;
    entry?: string;
    locales: string;
    description?: string;
    capabilities?: ExtensionCapability[];
    network?: string[];
    consent?: ManifestConsent;
    dependencies?: string[];
    /** Format 1. */
    author?: ManifestAuthor;
    /** Format 1: `https://` address of the extension's page. */
    homepage?: string;
    /** Format 1: SPDX identifier or expression, such as `MIT`. */
    license?: string;
    /** Format 1: relative path to a PNG or SVG inside the ZIP. */
    icon?: string;
    /** Format 1: oldest Vtuber-Lithing version the extension runs on. */
    minAppVersion?: string;
    /** Format 1. */
    permissions?: ManifestPermissions;
}
/** A manifest after the checks: defaults filled in, `author` always an object. */
export interface CheckedManifest extends Omit<ExtensionManifestFile, '$schema' | 'author' | 'manifestVersion'> {
    manifestVersion: number;
    type: 'plugin';
    entry: string;
    capabilities: ExtensionCapability[];
    network: string[];
    dependencies: string[];
    author?: {
        name: string;
        url?: string;
        email?: string;
    };
}
/**
 * Why a manifest is refused:
 * - `manifest-too-new`: its format is newer than the reader knows (update the application).
 * - `app-too-old`: `minAppVersion` is newer than the application (update the application).
 * - `field-needs-format`: a field of a newer format than the manifest declares.
 * - `format-needs-sdk`: the format needs a newer `sdkVersion` than the manifest declares.
 * - `invalid`: anything else.
 */
export type ManifestIssueCode = 'manifest-too-new' | 'app-too-old' | 'field-needs-format' | 'format-needs-sdk' | 'invalid';
export interface ManifestIssue {
    code: ManifestIssueCode;
    /** English description. */
    message: string;
    /** Values for a translated message: `field`, `required`, `declared`, `available`. */
    params: Record<string, string>;
}
export interface ManifestCheck {
    /** Set when there are no errors. */
    manifest?: CheckedManifest;
    /** Format the manifest declares (0 when missing). */
    manifestVersion: number;
    errors: ManifestIssue[];
    /** Accepted but worth fixing: unknown fields, fields ignored in a manifest without `manifestVersion`. */
    warnings: string[];
}
export interface ManifestReader {
    /** Highest format the reader understands; `MANIFEST_VERSION` by default. */
    manifestVersion?: number;
    /** The application's version, to check `minAppVersion`. Left out, only its form is checked. */
    appVersion?: string;
}
/** Format that introduced `field`, or undefined for an unknown field. */
export declare function manifestFieldFormat(field: string): number | undefined;
/** Fields a manifest of `version` may contain. */
export declare function manifestFields(version: number): string[];
/**
 * Compares two application versions (`1.2.0`, `1.2.0-beta.1`): negative when
 * `a` is older, positive when newer, 0 when equal. A pre-release is older than
 * its release.
 */
export declare function compareAppVersions(a: string, b: string): number;
/** Same rule as `valid_host_pattern` in the application's backend. */
export declare function isValidHostPattern(pattern: unknown): pattern is string;
/** Relative path inside the extension: no absolute paths, `..` or backslashes. */
export declare function isSafeRelativePath(path: unknown): path is string;
/** Why `icon` is not acceptable as a path, or undefined. */
export declare function iconPathProblem(icon: unknown): string | undefined;
/** Why the icon file's content is not acceptable, or undefined. */
export declare function iconFileProblem(icon: string, bytes: Uint8Array): string | undefined;
/**
 * Applies the installer's rules to a parsed `manifest.json`. The application
 * refuses a manifest with errors; warnings are only logged.
 *
 * Fields of a newer format than the manifest declares are errors, except in a
 * manifest without `manifestVersion` (written before formats existed), where
 * they are ignored with a warning. An explicit `"manifestVersion": 0` is the
 * original format, checked strictly. Unknown fields are ignored with a warning.
 */
export declare function checkManifest(value: unknown, reader?: ManifestReader): ManifestCheck;
//# sourceMappingURL=manifest.d.ts.map