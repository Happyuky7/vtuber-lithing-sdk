# Changelog

## 1.2.0-beta.1

Pre-release of SDK 1.2.0, published with Vtuber-Lithing 1.2.0-beta.1 (2026-12-19). The runtime contract is `1.2.0` (`SDK_VERSION`); put `"sdkVersion": "1.2.0"` in your manifest. Until the stable SDK 1.2.0 this contract can still change.

For Vtuber-Lithing 1.2.0 (runtime contract `1.2.0`). Extensions built for `1.0.0` and `1.1.0` keep working.

### Outfits

The user can group the parts of a VRM avatar into named outfits (**Avatar → Outfits**: glasses off, no jacket, a hat…). Extensions can now use them:

- `api.avatar.outfits()` and `api.avatar.outfit()` (with `tracking` or `expressions`): the current avatar's outfits as `AvatarOutfitInfo` (`{ id, name }`), and the one being worn (`null` for the avatar as authored).
- `api.avatar.wearOutfit(idOrName)` (with `expressions`): wears an outfit, found by id or else by name (case-insensitive), as if the user had clicked it. Returns `false` when there is no such outfit or no VRM avatar on the stage.
- `api.avatar.takeOffOutfit()` (with `expressions`): back to the avatar as authored.
- New host event `outfit-change` (`OutfitChangeEvent`: `{ outfit, previous }`): the worn outfit changed, whoever changed it (the user, a key, a Stream Integrations rule, an extension), or another avatar was loaded with a different one.

Feature-check before using them: `sdkSatisfies(api.sdkVersion, '1.2.0')`, or set `"sdkVersion": "1.2.0"` in the manifest if your extension needs them.

### Manifest format versions

- New manifest field `manifestVersion`: the manifest format, so the application and authors know which fields a manifest may use. Missing means format 0 (every field until now), so existing manifests keep working unchanged; `"manifestVersion": 0` says the same explicitly and is checked strictly.
- Manifest format 1 (Vtuber-Lithing 1.2.0) adds, all optional: `author` (a name or `{ name, url, email }`), `homepage` (`https://`), `license` (SPDX), `icon` (PNG or SVG in the ZIP, up to 256 KB), `minAppVersion` and `permissions.reasons` (a locale key per capability, shown in the approval dialog; a plugin that gives reasons asks once for its capabilities before its first start, and again when an update adds one). Settings shows the icon, author, license and a link to the homepage. Format 1 needs `"sdkVersion": "1.2.0"` or later.
- The installer refuses a newer format than the application reads, a newer `minAppVersion` (both say to update the application), a field of a newer format than the manifest declares (a format 1 field in a manifest without `manifestVersion` is only ignored with a warning), and a format that needs a newer `sdkVersion` than declared. Unknown fields only log a warning. Table and rules: [Manifest versions](docs/manifest.md#manifest-versions).
- New exports: `MANIFEST_VERSION` (`1`), `MANIFEST_FORMATS` (the format table), `checkManifest()` (the installer's rules), `compareAppVersions()`, `iconPathProblem()`, `iconFileProblem()` and helpers, and the types `ExtensionManifestFile`, `ManifestCheck`, `ManifestIssue` and related.
- `manifest.schema.json` (JSON Schema draft 2020-12) ships with the package: add `"$schema": "./node_modules/vtuber-lithing-sdk/manifest.schema.json"` to the manifest for autocompletion in VS Code. `$schema` is allowed in every format.
- New command `npx vtuber-lithing-sdk validate <folder-or-zip>`: the installer's rules plus the files (entry, `en.json`, icon, locale keys used by `consent` and `permissions`).

## 1.1.0

For Vtuber-Lithing 1.1.0 (runtime contract `1.1.0`). Extensions built for `1.0.0` keep working.

### New in the `expressions` capability

- `api.avatar.animations()`: the names of the VRM animations (`.vrma`) the user imported for the current avatar.
- `api.avatar.playAnimation(name, { loop })`: plays one of them over tracking (face, eyes and mouth keep tracking; the body follows the clip and blends back when it ends). Matching is case-insensitive; `loop` defaults to the user's own setting for that animation. Returns `false` when there is no such animation or no VRM avatar on the stage.
- `api.avatar.stopAnimation()`: fades the playing animation out.

Feature-check before using them: `sdkSatisfies(api.sdkVersion, '1.1.0')`, and set `"sdkVersion": "1.1.0"` in the manifest if your extension needs them.

## 1.0.0

First public release, for Vtuber-Lithing 1.0.0 (runtime contract `1.0.0`).

### Versioning

- `api.sdkVersion` is now the semver version of the runtime contract (`'1.0.0'`), typed `string`. The package version equals the contract version it describes.
- New runtime exports: `SDK_VERSION`, `parseSdkVersion()`, `sdkSatisfies()`.
- New manifest field `sdkVersion`: the minimum contract the extension needs. The application runs an extension when the major versions match and its own contract is the same or newer; otherwise the installer refuses the ZIP and an installed extension does not start. Without `sdkVersion` the extension loads with a console warning.

### New capabilities

- `expressions`: `api.avatar.setExpression(name, weight)`, `clearExpression(name?)` and `expressions()`. Requests blend with tracking and the user's expressions (the highest weight wins) and are released when the extension stops.
- `network`: `api.network.request()` and `isAllowed()`, native HTTP from the application, free of CORS and of Android's cleartext block. Limited to localhost, private LAN addresses, `*.local` and the hosts declared in the new manifest field `network` and approved by the user. No redirects, no proxy, 1 MiB request / 8 MiB response, 100–30000 ms timeout, 8 requests in flight. Errors are `NetworkError`s with a `code`; `isNetworkError()` narrows them.
- `hotkeys`: `api.hotkeys.register()` for system-wide shortcuts on desktop, with conflict reporting (`taken`, `app`, `extension`, `duplicate`, `invalid`, `unsupported` on Android); released automatically. Base class helper `registerHotkey()`.
- `overlay`: `api.ui.overlay()` (host-placed floating elements over the stage, optionally visible in stream mode) and `api.ui.modal()` (full-screen dialogs with confirmations, focus trap and Escape handling), closed automatically when the extension stops.

### Lifecycle

- Manifest `consent` (`version`, `title`, `text`, `confirmations` as locale keys): the application shows it, together with the requested capabilities and network hosts, before the first activation. Declining leaves the extension disabled; approvals survive updates of the same id.
- `api.extension` is now an `ExtensionHandle`: `network` (approved hosts), `consent` (`ConsentRecord`), `disable(reason?)` and `revokeConsent(reason?)`.
- `api.app` (no capability): `platform`, `state()` (`AppState`: stream mode, scene mode, recording, suspended), `onSuspend()` and `onResume()`. Base class hooks `onSuspend()` and `onResume()`.
- Closing the window waits up to 3 s per extension for `onDeactivate()` and the cleanups. On Android, going to the background runs the suspend handlers (awaited up to 3 s).
- Calls that create something after the extension stopped throw `The extension is no longer active.`

### Events

- Typed host events: `HostEventMap` with `avatar-before-load`, `avatar-loaded`, `stream-event` (`StreamEvent`) from Stream Integrations, and new `stream-mode`, `scene-mode`, `recording` (`ModeEvent`), `app-suspend` and `app-resume`. `listen()` infers their payloads.
- `hand-gesture` host event (`HandGestureEvent`, `HandGestureName`): the gesture each tracked hand holds (✌ 👍 👎 🖐 ✊ ☝ 👌 🤘 🤟 🤙 🫰), emitted on change.

### Platform

- Plugins install and run on Android: **Settings → Plugins → Install .zip extension** opens the system file picker; files go to `Documents/Vtuber-Lithing/Extensions`. On phones plugin panels appear under the **Modules** tab.

### Other

- Package renamed to `vtuber-lithing-sdk`, installed from the `sdk` branch.
- New exported types: `AppPlatform`, `AppState`, `AvatarExpressionInfo`, `AvatarLoadEvent`, `CollisionSpawnOptions`, `ConsentRecord`, `ExtensionHandle`, `HostEventName`, `HotkeyFailureReason`, `HotkeyOptions`, `HotkeyRegistration`, `ModalAction`, `ModalHandle`, `ModalOptions`, `ModalResult`, `ModeEvent`, `NetworkError`, `NetworkErrorCode`, `NetworkMethod`, `NetworkRequest`, `NetworkResponse`, `OverlayHandle`, `OverlayOptions`, `OverlayPosition`, `StreamEvent`, `StreamEventType`, `StreamPlatform`.
- Documentation rewritten and expanded, with new guides for expressions, network, hotkeys, overlays and modals, and the extension lifecycle.

### Migrating from the 0.0.1 preview

Breaking changes for code written against the preview (runtime contract `0.0.1`):

- `api.sdkVersion` is `'1.0.0'`, a `string`, no longer the literal `'0.0.1'`. Replace equality checks with `sdkSatisfies(api.sdkVersion, '1.0.0')` and add `"sdkVersion": "1.0.0"` to your manifest.
- `api.extension` gained `network`, `consent`, `disable()` and `revokeConsent()`; `api.avatar` gained `expressions()`, `setExpression()` and `clearExpression()`; `api.ui` gained `overlay()` and `modal()`; `api.app`, `api.network` and `api.hotkeys` are new. Hand-written mocks of `VtuberTrackingExtensionApi` (tests, storybooks) need these members; at least `app.onSuspend` and `app.onResume`, which the base class calls in `activate()`.
- Base class: when `onActivate()` throws, the cleanups registered so far now run (`onDeactivate()` still does not). A cleanup that throws is logged and no longer stops the others.
- Self-made consent or age gates drawn over the page: move them to the manifest `consent` field. The application shows them before your code loads, and `revokeConsent()` replaces "locked" states.
- Elements added to the application's DOM (fixed layers, floating buttons, global `<style>` in `<head>`): use `ui.overlay()` and `ui.modal()`, and keep styles inside your panel.
- Reading `body.stream-mode` or similar classes: listen to `stream-mode`, `scene-mode` and `recording`, or read `api.app.state()`.
- `fetch()` to LAN devices that fail on CORS or Android cleartext: use `api.network.request()` with the `network` capability; declare non-LAN hosts in `network`.
- `keydown` listeners on the window used as emergency shortcuts: use `registerHotkey()`, keeping the window listener as a fallback where `ok` is false.
- `pagehide`/`beforeunload` handlers for cleanup: put the work in `onDeactivate()` (awaited on window close) and, on Android, `onSuspend()`.
- On phones, plugin panels are placed under the **Modules** tab instead of **Plugins**.
