# API reference

Every extension receives one `api` object (`VtuberTrackingExtensionApi`). With the base class it is available as `this.api` from `onActivate()` onwards.

Calls into a protected area throw `Capability '<name>' is required.` when the manifest did not request that capability. Calls that create something (panels, overlays, modals, scene objects, hotkeys, expressions, animations) throw `The extension is no longer active.` once deactivation has started, for example from a timer you forgot to clear. Some things keep working inside `onDeactivate()` and your cleanups: `network.request()`, so you can tell a device to stop, and `avatar.setExpression(name, 0)` / `clearExpression()` / `stopAnimation()`, which release.

| Capability | Grants |
| --- | --- |
| `tracking` | `avatar.snapshot()`, `avatar.expressions()`; since SDK 1.2.0 also `avatar.outfits()`, `avatar.outfit()` |
| `controls` | `ui.createPanel()` |
| `integration` | `events`, `assets`, `scene`, `collisions` |
| `expressions` | `avatar.setExpression()`, `avatar.clearExpression()`, `avatar.expressions()`; since SDK 1.1.0 also `avatar.animations()`, `avatar.playAnimation()`, `avatar.stopAnimation()`; since SDK 1.2.0 also `avatar.outfits()`, `avatar.outfit()`, `avatar.wearOutfit()`, `avatar.takeOffOutfit()` |
| `network` | `network.request()`, `network.isAllowed()` |
| `hotkeys` | `hotkeys.register()`, `hotkeys.unregisterAll()` |
| `overlay` | `ui.overlay()`, `ui.modal()` |
| `avatar-loader` | Reserved for avatar source adapters; grants nothing yet. |
| none | `sdkVersion`, `extension`, `capabilities`, `i18n`, `app`, `storage`, `log` |

## `VtuberTrackingExtension` (base class)

```ts
abstract class VtuberTrackingExtension {
  protected api: VtuberTrackingExtensionApi;
  protected abstract onActivate(): void | Promise<void>;
  protected onDeactivate(): void | Promise<void>;
  protected onSuspend(): void | Promise<void>;
  protected onResume(): void;
  protected createPanel(translationKey: string): HTMLElement;
  protected listen<K extends keyof HostEventMap>(eventName: K, listener: (detail: HostEventMap[K]) => void): void;
  protected listen<T>(eventName: string, listener: (detail: T) => void): void;
  protected registerHotkey(accelerator: string, handler: () => void, options?: HotkeyOptions): Promise<HotkeyRegistration>;
  protected addCleanup(cleanup: () => void | Promise<void>): void;
}
```

- `onActivate()` runs when the user enables the extension (after the host's consent dialog, if your manifest has one). Throw to refuse to start: the error is shown to the user, the cleanups registered so far run (`onDeactivate()` does not, since the start never finished) and everything created through the API is released.
- `onDeactivate()` runs when the extension stops: disabled by the user or by itself, reloaded, language change, or application exit. It runs before the cleanups. On window close the application waits for it (see [Lifecycle](lifecycle.md)).
- `onSuspend()` / `onResume()` run when the Android app goes to the background and comes back. The host waits up to 3 s for `onSuspend()`.
- `createPanel(key)` creates a sidebar panel titled with the translation of `key`.
- `listen()` subscribes to a bus event and unsubscribes automatically. Host events are typed.
- `registerHotkey()` registers a global hotkey and releases it on deactivation. Check `ok` on the result.
- `addCleanup()` registers work to run on deactivation, in reverse order of registration. A cleanup that throws is logged and the others still run.

Without the base class, export an object with `activate(api)` that may return a cleanup function:

```ts
export const extension = {
  activate(api) {
    const panel = api.ui.createPanel('Hello');
    return () => panel.remove();
  }
};
```

The entry module may export `extension`, a default export, or the module itself; it must provide `activate`.

## `sdkVersion`

```ts
readonly sdkVersion: string; // '1.1.0' in Vtuber-Lithing 1.1.0
```

Semver version of the runtime contract the application implements. The package exports helpers:

```ts
import { SDK_VERSION, isNetworkError, parseSdkVersion, sdkSatisfies } from 'vtuber-lithing-sdk';

SDK_VERSION;                         // '1.1.0': the contract this package describes
parseSdkVersion('1.2');              // [1, 2, 0]; undefined for anything that is not a version
sdkSatisfies(api.sdkVersion, '1.1.0'); // same major and not older
```

Put `SDK_VERSION` in your manifest as `"sdkVersion"`; the application refuses extensions it cannot run (see [Manifest](manifest.md#sdkversion)). Use `sdkSatisfies()` at runtime only for optional features added in a later minor version.

| SDK | Application | Added |
| --- | --- | --- |
| `1.0.0` | Vtuber-Lithing 1.0.0 | The contract described on these pages |
| `1.1.0` | Vtuber-Lithing 1.1.0 | `avatar.animations()`, `avatar.playAnimation()`, `avatar.stopAnimation()` |
| `1.2.0` | Vtuber-Lithing 1.2.0 | `avatar.outfits()`, `avatar.outfit()`, `avatar.wearOutfit()`, `avatar.takeOffOutfit()`, the `outfit-change` event |

To use a 1.1.0 feature in an extension that also runs on 1.0.0, keep `"sdkVersion": "1.0.0"` and check first: `if (sdkSatisfies(this.api.sdkVersion, '1.1.0')) { … }`. See [Checking for SDK 1.1.0](expressions.md#checking-for-sdk-110).

## `extension`

```ts
readonly extension: {
  id: string; name: string; version: string;
  capabilities: readonly ExtensionCapability[];
  network: readonly string[];      // manifest network hosts the user approved
  consent?: { version: number; acceptedAt: string }; // when the manifest declares consent
  disable(reason?: string): void;
  revokeConsent(reason?: string): void;
};
```

`disable()` turns the extension off as if the user had unticked it; `reason` is shown in the status line. `revokeConsent()` also forgets the accepted consent, so the host asks again on the next enable. Both return immediately; deactivation (and your `onDeactivate()`) follows asynchronously. See [Lifecycle](lifecycle.md).

## `capabilities`

```ts
has(capability: ExtensionCapability): boolean;
require(capability: ExtensionCapability): void; // throws when missing
```

Call `require()` at the start of `onActivate()` to fail early with a clear message.

## `i18n`

```ts
readonly locale: string;                       // for example 'en', 'es', 'pt', 'ja', 'zh-CN'
readonly availableLocales: readonly string[];  // locale files found for this extension
has(key: string): boolean;
t(key: string, variables?: Record<string, string | number>): string;
```

`t()` falls back to English, then to the key itself, and replaces `{name}` placeholders. See [Localization](localization.md).

## `app`

```ts
readonly platform: 'desktop' | 'mobile';
state(): AppState; // { platform, streamMode, sceneMode, recording, suspended }
onSuspend(handler: () => void | Promise<void>): () => void;
onResume(handler: () => void): () => void;
```

No capability needed. `state()` returns the current values of the modes announced by the `stream-mode`, `scene-mode` and `recording` [events](events.md). `onSuspend()`/`onResume()` return an unsubscribe function; the base class wires them to `onSuspend()`/`onResume()` for you.

## `ui`

```ts
createPanel(title: string): HTMLElement;              // controls
overlay(options?: OverlayOptions): OverlayHandle;     // overlay
modal(options: ModalOptions): ModalHandle;            // overlay
```

`createPanel()` adds a `<section>` with an `<h3>` title to the editor sidebar, shown under the **Plugins** tab on desktop (the tab appears only while an enabled plugin has a panel) and under the **Modules** tab on phones. Append your own elements; the application's button, label, input and `.hint` styles apply. The panel is removed when the extension stops.

`overlay()` and `modal()` are host-rendered floating elements over the stage and full-screen dialogs. Use them instead of adding elements to the application's DOM. See [Overlays and modals](overlays-and-modals.md).

## `events` · `integration`

```ts
emit<T>(name: string, detail?: T): void;
on<T>(name: string, listener: (detail: T) => void): () => void;
```

One bus is shared by the application and every extension. `on()` returns an unsubscribe function, also called automatically on deactivation. See [Events](events.md) for the host events and naming rules.

## `storage`

```ts
get<T>(key: string, fallback?: T): T | undefined;
set<T>(key: string, value: T): void;
remove(key: string): void;
```

Values are stored as JSON, namespaced by extension id, and persist across restarts and updates as long as the id stays the same. Keys may contain letters, numbers, `.`, `-` and `_`, up to 80 characters; other keys throw. `get()` returns `fallback` when the key is missing or unreadable.

## `assets` · `integration`

```ts
url(relativePath: string): string;
```

Returns a URL for a file inside your installed extension, for `<img>`, `<audio>`, `fetch()` or `scene.addModel()`. Paths must be relative, use only letters, numbers, `_`, `.`, `/` and `-`, and may not contain `..`.

## `avatar`

```ts
snapshot(): AvatarSnapshot;                        // tracking
expressions(): AvatarExpressionInfo[];             // tracking or expressions
setExpression(name: string, weight?: number): boolean; // expressions
clearExpression(name?: string): void;              // expressions
animations(): string[];                            // expressions, SDK 1.1.0
playAnimation(name: string, options?: { loop?: boolean }): boolean; // expressions, SDK 1.1.0
stopAnimation(): void;                             // expressions, SDK 1.1.0
outfits(): AvatarOutfitInfo[];                     // tracking or expressions, SDK 1.2.0
outfit(): AvatarOutfitInfo | null;                 // tracking or expressions, SDK 1.2.0
wearOutfit(idOrName: string): boolean;             // expressions, SDK 1.2.0
takeOffOutfit(): boolean;                          // expressions, SDK 1.2.0
```

`snapshot()` is a read-only copy of the current avatar state: whether a VRM is loaded, its metadata name and the names of its expressions. Take a fresh snapshot after the `avatar-loaded` event instead of caching it.

`expressions()` lists the loaded VRM's expressions as `{ name, kind: 'preset' | 'custom' }`. `setExpression()` holds an expression at `weight` (0–1, default 1) on top of tracking and the user's own expressions; `clearExpression()` releases one or all of yours. Everything you set is released when the extension stops. See [Expressions](expressions.md).

`animations()` lists the names of the VRM animations (`.vrma`) the user imported for the open avatar. `playAnimation()` plays one by name (case-insensitive) over tracking, once unless `loop` is `true` (default: the user's own choice for that clip), and returns `false` when there is no such animation or no VRM avatar on the stage. `stopAnimation()` fades out the playing animation, whoever started it. See [Animations](expressions.md#animations).

`outfits()` lists the outfits the user made for the open avatar as `{ id, name }` (`name` is empty when the user gave none) and `outfit()` returns the one being worn, or `null` for the avatar as authored. `wearOutfit()` wears one by id, or else by name (case-insensitive), as if the user had clicked it: the choice is saved with the avatar and the Outfits panel follows. It returns `false` when there is no such outfit or no VRM avatar on the stage. `takeOffOutfit()` goes back to the avatar as authored. Listen to `outfit-change` (needs `integration`) to learn when the outfit changes. See [Outfits](expressions.md#outfits).

## `scene` · `integration`

```ts
addPrimitive(options: PrimitiveOptions): string;
addModel(assetUrl: string, options?: ModelOptions): Promise<string>;
setTransform(objectId: string, transform: Transform3D): void;
setVisible(objectId: string, visible: boolean): void;
remove(objectId: string): void;
```

Objects belong to your extension and are disposed when it stops. Details and coordinates: [Scene API](scene-api.md).

## `collisions` · `integration`

```ts
spawn(options?: { kind?: 'ball' | 'cube' | 'star' | 'can'; color?: number; speed?: number; size?: number }): void;
```

Throws an object at the avatar through the official Avatar Collisions module. Add `"vtuber-lite.avatar-collisions"` to your manifest `dependencies` so the module is enabled with your extension.

## `network` · `network`

```ts
request(options: NetworkRequest): Promise<NetworkResponse>;
isAllowed(url: string): boolean;
```

Native HTTP from the application, free of CORS and of Android's cleartext-traffic block, limited to the local network and the hosts your manifest declares and the user approved. Rejects with a `NetworkError` (`code`: `blocked`, `invalid`, `too-large`, `timeout`, `unreachable`, `busy`, `unsupported`). Non-2xx statuses do not throw. See [Network](network.md).

## `hotkeys` · `hotkeys`

```ts
readonly supported: boolean;
register(accelerator: string, handler: () => void, options?: { onRelease?: () => void }): Promise<HotkeyRegistration>;
unregisterAll(): Promise<void>;
```

System-wide shortcuts on desktop. `register()` never rejects: it resolves with `{ ok: true, accelerator, unregister() }` or `{ ok: false, accelerator, reason, message }`. On Android `supported` is false and every registration fails with `unsupported`. Hotkeys are released when the extension stops. See [Hotkeys](hotkeys.md).

## `log`

```ts
log(message: string, data?: unknown): void;
```

Writes to the developer console prefixed with your extension id.

## Types

All types are exported from `vtuber-lithing-sdk`:

`AppPlatform`, `AppState`, `AvatarExpressionInfo`, `AvatarLoadEvent`, `AvatarSnapshot`, `CollisionSpawnOptions`, `ConsentRecord`, `ExtensionCapability`, `ExtensionCleanup`, `ExtensionHandle`, `ExtensionMetadata`, `HostEventMap`, `HostEventName`, `HotkeyFailureReason`, `HotkeyOptions`, `HotkeyRegistration`, `ModalAction`, `ModalHandle`, `ModalOptions`, `ModalResult`, `ModeEvent`, `ModelOptions`, `NetworkError`, `NetworkErrorCode`, `NetworkMethod`, `NetworkRequest`, `NetworkResponse`, `OverlayHandle`, `OverlayOptions`, `OverlayPosition`, `PrimitiveKind`, `PrimitiveOptions`, `StreamEvent`, `StreamEventType`, `StreamPlatform`, `Transform3D`, `VtuberTrackingExtensionApi`, `VtuberTrackingExtensionModule`.

Runtime exports: `VtuberTrackingExtension`, `SDK_VERSION`, `sdkSatisfies`, `parseSdkVersion`, `isNetworkError`.
