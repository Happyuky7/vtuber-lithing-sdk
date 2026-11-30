# Manifest reference

Every extension ZIP has `manifest.json` at its root.

```json
{
  "id": "com.yourname.scene-tools",
  "name": "Scene Tools",
  "version": "1.0.0",
  "type": "plugin",
  "sdkVersion": "1.0.0",
  "entry": "dist/index.js",
  "locales": "locales",
  "description": "Adds extension-owned objects to the avatar scene.",
  "capabilities": ["controls", "integration"],
  "dependencies": []
}
```

| Field | Required | Description |
| --- | --- | --- |
| `id` | yes | Stable unique id: letters, numbers, `.`, `_` and `-`. Changing it creates a different extension with empty storage and no approvals. Reverse-domain style (`com.yourname.tool`) avoids clashes. |
| `name` | yes | Name shown in Settings and in the consent dialog. |
| `version` | yes | Your release version. Semantic Versioning is recommended. |
| `type` | no | Must be `"plugin"` for installable extensions; that is also the default. |
| `sdkVersion` | recommended | Runtime contract you built against, normally `SDK_VERSION` from the package (`"1.0.0"`). See [below](#sdkversion). |
| `entry` | no | Relative path to the bundled `.js` or `.mjs` ES module, `index.js` by default. No absolute paths or `..`. The file must exist in the ZIP. |
| `locales` | yes | Relative folder with the translation files; `<locales>/en.json` must exist. |
| `description` | no | Short summary shown in Settings. |
| `capabilities` | no | Protected areas the extension uses (table below). Unknown values are rejected. |
| `network` | no | Hostnames beyond the local network that `api.network` may reach, once the user approves them. Requires the `network` capability. See [below](#network). |
| `consent` | no | Text the user must accept before the first activation. See [below](#consent). |
| `dependencies` | no | Ids of built-in modules enabled together with the plugin. Disabling one of those modules also disables the plugins that need it. |

## Capabilities

| Capability | Grants |
| --- | --- |
| `tracking` | Read the avatar: `avatar.snapshot()`, `avatar.expressions()` |
| `controls` | A sidebar panel: `ui.createPanel()` |
| `integration` | Event bus, assets, scene objects, collisions |
| `expressions` | Drive avatar expressions: `avatar.setExpression()`; since SDK 1.1.0 also play the user's animations: `avatar.playAnimation()` |
| `network` | Native HTTP: `network.request()` |
| `hotkeys` | Global keyboard shortcuts (desktop): `hotkeys.register()` |
| `overlay` | Floating elements and modals over the stage: `ui.overlay()`, `ui.modal()` |
| `avatar-loader` | Reserved; grants nothing yet |

Request only what you use. The consent dialog lists the capabilities to the user.

## `sdkVersion`

The minimum runtime contract your extension needs. The application (contract `1.0.0` for Vtuber-Lithing 1.0.0, `1.1.0` for Vtuber-Lithing 1.1.0) runs an extension when both:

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

## Approval

Before activating a plugin the application shows its own dialog when there is something the user has not approved yet:

- `network` lists a host that was never approved, or
- `consent.version` is newer than the version the user accepted.

The dialog shows the consent text and checkboxes, the requested capabilities and the network hosts. **Enable** stores the approval and starts the extension; **Cancel** or Escape leaves it disabled. Approvals are kept when a new ZIP with the same `id` is installed; a new host or a higher consent version is asked for on the next start.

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
