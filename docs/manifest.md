# Manifest reference

Every extension ZIP has `manifest.json` at its root.

```json
{
  "$schema": "./node_modules/vtuber-lithing-sdk/manifest.schema.json",
  "manifestVersion": 1,
  "id": "com.yourname.scene-tools",
  "name": "Scene Tools",
  "version": "1.0.0",
  "type": "plugin",
  "sdkVersion": "1.2.0",
  "minAppVersion": "1.2.0",
  "entry": "dist/index.js",
  "locales": "locales",
  "description": "Adds extension-owned objects to the avatar scene.",
  "author": { "name": "Your Name", "url": "https://example.com" },
  "homepage": "https://example.com/scene-tools",
  "license": "MIT",
  "icon": "assets/icon.svg",
  "capabilities": ["controls", "integration"],
  "permissions": {
    "reasons": { "integration": "permissions.integration" }
  },
  "dependencies": []
}
```

| Field | Format | Required | Description |
| --- | --- | --- | --- |
| `$schema` | any | no | For editors only: path or URL of `manifest.schema.json` (see [Editor support](#editor-support)). Ignored by the application. |
| `manifestVersion` | any | recommended | Manifest format the file uses, a whole number. Missing means `0`, the original format. See [Manifest versions](#manifest-versions). |
| `id` | 0 | yes | Stable unique id: letters, numbers, `.`, `_` and `-`. Changing it creates a different extension with empty storage and no approvals. Reverse-domain style (`com.yourname.tool`) avoids clashes. |
| `name` | 0 | yes | Name shown in Settings and in the consent dialog. |
| `version` | 0 | yes | Your release version. Semantic Versioning is recommended. |
| `type` | 0 | no | Must be `"plugin"` for installable extensions; that is also the default. |
| `sdkVersion` | 0 | recommended (required in format 1) | Runtime contract you built against, normally `SDK_VERSION` from the package (`"1.2.0"`). See [below](#sdkversion). |
| `entry` | 0 | no | Relative path to the bundled `.js` or `.mjs` ES module, `index.js` by default. No absolute paths or `..`. The file must exist in the ZIP. |
| `locales` | 0 | yes | Relative folder with the translation files; `<locales>/en.json` must exist. |
| `description` | 0 | no | Short summary shown in Settings. |
| `capabilities` | 0 | no | Protected areas the extension uses (table below). Unknown values are rejected. |
| `network` | 0 | no | Hostnames beyond the local network that `api.network` may reach, once the user approves them. Requires the `network` capability. See [below](#network). |
| `consent` | 0 | no | Text the user must accept before the first activation. See [below](#consent). |
| `dependencies` | 0 | no | Ids of built-in modules enabled together with the plugin. Disabling one of those modules also disables the plugins that need it. |
| `author` | 1 | no | Who made it: a name (`"Your Name"`, up to 100 characters) or `{ "name", "url", "email" }` with an `https://` url. Shown in Settings. |
| `homepage` | 1 | no | `https://` address of the extension's page. Settings shows a **Website** link that opens it in the browser. |
| `license` | 1 | no | SPDX identifier or expression, such as `MIT`, `Apache-2.0` or `MIT OR Apache-2.0` (`LicenseRef-…` for your own terms). Shown in Settings. |
| `icon` | 1 | no | Relative path to a `.png` or `.svg` inside the ZIP (no `..`, no leading `/`), up to 256 KB. The file must exist and be a real PNG or SVG. Shown next to the name in Settings. |
| `minAppVersion` | 1 | no | Oldest Vtuber-Lithing version the extension runs on, such as `1.2.0` or `1.2.0-beta.1`. Older applications refuse it with "update the application". A pre-release is older than its release: `1.2.0` is refused by `1.2.0-beta.1`. |
| `permissions` | 1 | no | `{ "reasons": { "<capability>": "<locale key>" } }`: why the extension needs each capability, in your own words. See [below](#permissions). |

## Manifest versions

`manifestVersion` tells the application, and anyone reading the file, which fields the manifest may use. Each format adds fields to the previous one and needs a minimum `sdkVersion`:

| `manifestVersion` | Since SDK | Since application | Fields added |
| --- | --- | --- | --- |
| 0 (or missing) | 1.0.0 | 1.0.0 | `id`, `name`, `version`, `type`, `sdkVersion`, `entry`, `locales`, `description`, `capabilities`, `network`, `consent`, `dependencies` |
| 1 | 1.2.0 | 1.2.0 | `author`, `homepage`, `license`, `icon`, `minAppVersion`, `permissions` |

`$schema` and `manifestVersion` are valid in every format. The package exports the table as `MANIFEST_FORMATS` and the newest format as `MANIFEST_VERSION` (`1` in SDK 1.2.0).

The rules, the same in the application's installer and in [`vtuber-lithing-sdk validate`](#validate-before-you-publish):

- **Missing `manifestVersion`** means format 0, the original format, so every manifest written before formats existed keeps working unchanged. A field of a newer format in such a manifest is ignored with a warning (older applications ignored it too); add `"manifestVersion": 1` to use it.
- **`"manifestVersion": 0`** is the original format, declared explicitly: it is checked strictly, like any declared format.
- **A format newer than the application knows** (for example `2` on Vtuber-Lithing 1.2.0) is refused: the message tells the user to update the application.
- **A field of a newer format than the manifest declares** is an error: `"manifestVersion": 0` with `"icon"` is refused with a message naming the field and the format it needs (`1`).
- **A format that needs a newer SDK than `sdkVersion`** is an error: format 1 needs `"sdkVersion": "1.2.0"` or later (and `sdkVersion` must be present). Vtuber-Lithing 1.1 and older already refuse `sdkVersion` 1.2.0, so a format 1 manifest never loads half-understood on an old application.
- **Unknown fields** (typos, or fields of a format the application does not list) are ignored with a warning in the console, so a future application can add fields without breaking older plugins. Unknown keys inside `author` and `permissions` are treated the same way.

## Editor support

The package ships `manifest.schema.json` (JSON Schema draft 2020-12). Point `$schema` at it and VS Code (and other editors) autocomplete fields, show their descriptions and flag mistakes as you type:

```json
{
  "$schema": "./node_modules/vtuber-lithing-sdk/manifest.schema.json",
  "manifestVersion": 1
}
```

The schema is stricter than the application in one way: it flags unknown fields, which are usually typos. It also marks format 1 fields as invalid when `manifestVersion` is missing or 0.

## Validate before you publish

```bash
npx vtuber-lithing-sdk validate .                    # your project folder, after building
npx vtuber-lithing-sdk validate artifacts/my-tool.zip
```

It applies the installer's rules (the same code, `checkManifest()`, exported by the package) and also checks that the entry, `<locales>/en.json` and the icon exist, that the icon is a real PNG or SVG within 256 KB, and that the locale keys used by `consent` and `permissions.reasons` are in `en.json`. It exits with code 1 when the application would refuse the extension; warnings do not fail it.

## Capabilities

| Capability | Grants |
| --- | --- |
| `tracking` | Read the avatar: `avatar.snapshot()`, `avatar.expressions()`; since SDK 1.2.0 also `avatar.outfits()`, `avatar.outfit()` |
| `controls` | A sidebar panel: `ui.createPanel()` |
| `integration` | Event bus, assets, scene objects, collisions |
| `expressions` | Drive avatar expressions: `avatar.setExpression()`; since SDK 1.1.0 also play the user's animations: `avatar.playAnimation()`; since SDK 1.2.0 also wear the user's outfits: `avatar.wearOutfit()` |
| `network` | Native HTTP: `network.request()` |
| `hotkeys` | Global keyboard shortcuts (desktop): `hotkeys.register()` |
| `overlay` | Floating elements and modals over the stage: `ui.overlay()`, `ui.modal()` |
| `avatar-loader` | Reserved; grants nothing yet |

Request only what you use. The consent dialog lists the capabilities to the user.

## `sdkVersion`

The minimum runtime contract your extension needs. The application (contract `1.0.0` for Vtuber-Lithing 1.0.0, `1.1.0` for Vtuber-Lithing 1.1.0, `1.2.0` for Vtuber-Lithing 1.2.0) runs an extension when both:

- the major versions are equal, and
- the application's contract is the same or newer than `sdkVersion`.

Otherwise the installer refuses the ZIP and an extension that is already installed does not start; the message tells the user whether updating the application would help (`"1.2.0"` on a `1.0.0` host) or the extension was built for another major version. Without `sdkVersion` the extension loads with a console warning, as if it declared the host's version. The value must look like `1`, `1.2` or `1.2.3`.

## `network`

```json
"capabilities": ["network"],
"network": ["*.lovense.club", "api.example.com"]
```

`api.network` can always reach the local network (localhost, private LAN addresses, `*.local`). Any other host must be listed here:

- `api.example.com` matches that host only.
- `*.example.com` matches any subdomain (`a.example.com`, `a.b.example.com`) but not `example.com` itself.
- Entries are lower-case hostnames with at least two labels (letters, digits, `-`) after an optional `*.`. Bare `*`, `*.com`, IP addresses and `localhost` are rejected.

The hosts are shown to the user in the consent dialog before the extension starts. Details: [Network](network.md).

## `consent`

```json
"consent": {
  "version": 1,
  "title": "consent.title",
  "text": "consent.text",
  "confirmations": ["consent.age", "consent.terms"]
}
```

| Field | Description |
| --- | --- |
| `version` | Positive integer. Increase it when the text changes in a way users must accept again. |
| `title` | Locale key of the dialog title. |
| `text` | Locale key of the body. Blank lines separate paragraphs; lines starting with `- ` become a list. |
| `confirmations` | Up to 8 locale keys; each becomes a checkbox that must be ticked before **Enable** works. |

Keys use letters, numbers, `.`, `_` and `-` (up to 120 characters) and are read from your locale files, so the dialog appears in the user's language. Details: [Lifecycle](lifecycle.md).

## `permissions`

Format 1. A short reason for each capability, shown under it in the approval dialog:

```json
"capabilities": ["network", "hotkeys"],
"permissions": {
  "reasons": {
    "network": "permissions.network",
    "hotkeys": "permissions.hotkeys"
  }
}
```

In `locales/en.json`:

```json
"permissions.network": "Turns your lights on and off through the Hue bridge on your network.",
"permissions.hotkeys": "Lets you switch scenes with a key while the game has focus."
```

Each value is a locale key (same form as in `consent`) read from your locale files, so the reason appears in the user's language; a key missing from the files shows no reason. Only capabilities listed in `capabilities` may have a reason. A plugin that gives reasons asks the user to approve its capabilities before its first start, even without network hosts or consent, and again only when an update adds a capability (see [Approval](#approval)).

## Approval

Before activating a plugin the application shows its own dialog when there is something the user has not approved yet:

- `network` lists a host that was never approved, or
- `consent.version` is newer than the version the user accepted, or
- the manifest has `permissions.reasons` (format 1) and requests a capability the user has not approved yet.

The dialog shows the consent text and checkboxes, the requested capabilities (with their [reasons](#permissions)) and the network hosts. **Enable** stores the approval and starts the extension; **Cancel** or Escape leaves it disabled. Approvals are kept when a new ZIP with the same `id` is installed; a new host, a higher consent version or (with reasons) a new capability is asked for on the next start.

## Official module ids

Modules are built into the application and updated with it. Use these ids in `dependencies`:

| Id | Module |
| --- | --- |
| `vtuber-lite.avatar-collisions` | Avatar Collisions, required by `api.collisions.spawn()` |
| `vtuber-lite.stream-integrations` | Stream Integrations, source of `stream-event` |
| `vtuber-lite.throwables` | Throwables Playground |
| `vtuber-lite.accessory-studio` | Accessory Studio |
| `vtuber-lite.virtual-camera` | Virtual Camera |
| `vtuber-lite.hand-props` | Hand Props |

The `vtuber-lite.` prefix comes from the project's earlier name. These ids are fixed identifiers: the application stores them in its settings and extensions reference them in `dependencies`, so they are kept as they are for compatibility and will not be renamed to match Vtuber-Lithing.

## Installer checks

The installer refuses the ZIP when:

- `manifest.json` is missing, larger than 1 MB, or invalid.
- The extracted archive (or, on Android, the ZIP itself) exceeds 100 MB, or a path escapes the extension folder.
- `name` or `version` is empty, or `id` or a dependency contains other characters than letters, numbers, `.`, `_` and `-`.
- `type` is not `plugin`, the entry is not an existing `.js`/`.mjs` file, or `locales` is missing or has no `en.json`.
- A capability is unknown.
- A `network` entry is not a valid host pattern, or `network` is set without the `network` capability.
- `consent` is malformed.
- `sdkVersion` is malformed or not compatible with the application.
- `manifestVersion` is not a whole number of 0 or more, or is newer than the application reads.
- A field needs a newer `manifestVersion` than the manifest declares, or the format needs a newer `sdkVersion` (see [Manifest versions](#manifest-versions)).
- `author`, `homepage`, `license`, `minAppVersion` or `permissions` is malformed, `minAppVersion` is newer than the application, or `icon` is not a safe relative `.png`/`.svg` path, is missing from the ZIP, is not a real PNG or SVG, or exceeds 256 KB.
