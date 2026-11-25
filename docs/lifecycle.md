# Lifecycle

When your extension starts and stops, how users consent to it, how it can turn itself off, and what happens when the application closes or the phone puts it in the background.

## Activation

1. The user enables the plugin (or the application starts with it enabled).
2. The application checks `sdkVersion` (see [Manifest](manifest.md#sdkversion)).
3. If the manifest declares `consent` or `network` hosts the user has not approved yet, the application shows its **approval dialog**. Cancel leaves the plugin disabled; your code is never loaded.
4. Your entry module is imported and `activate(api)` (with the base class, `onActivate()`) runs.

## Consent before activation

Extensions that need the user to accept something first (age confirmation, terms, warnings about hardware) declare it in the manifest instead of drawing their own gate:

```json
"consent": {
  "version": 1,
  "title": "consent.title",
  "text": "consent.text",
  "confirmations": ["consent.age", "consent.terms"]
}
```

```json
{
  "consent.title": "Adults only",
  "consent.text": "This extension is for adult creators.\n\n- You are 18 or older.\n- You follow the rules of the platforms you stream on.",
  "consent.age": "I am 18 or older.",
  "consent.terms": "I accept the terms."
}
```

The application renders the text from your locale files in the user's language, with your plugin name, the capabilities it requests and any network hosts. **Enable** stays disabled until every confirmation is ticked. Accepting is remembered per `consent.version`; raise the version to ask everyone again. Updates of the same `id` keep the acceptance.

Inside the extension, `api.extension.consent` tells you when it was accepted:

```ts
this.api.log('Consent accepted', this.api.extension.consent?.acceptedAt);
```

To let users withdraw, call `revokeConsent()`; the application forgets the acceptance and disables the extension, so it asks again next time:

```ts
const { action } = await this.api.ui.modal({
  title: this.api.i18n.t('consent.title'),
  text: this.api.i18n.t('consent.text'),
  actions: [{ id: 'withdraw', label: this.api.i18n.t('withdraw'), kind: 'danger' }, { id: 'close', label: this.api.i18n.t('close') }]
}).result;
if (action === 'withdraw') {
  await this.stopHardware();
  this.api.extension.revokeConsent();
}
```

(`ui.modal()` needs the `overlay` capability.)

## Disabling yourself

```ts
this.api.extension.disable(reason?: string): void;
this.api.extension.revokeConsent(reason?: string): void;
```

`disable()` has the same effect as the user unticking the plugin in Settings: it is saved as disabled, the reason is shown in the status line, and the extension is deactivated. Both calls return immediately; deactivation follows asynchronously, so do not await anything after them that needs the API. Use it when the extension cannot work (a required device is missing for good, the user declined something essential), not for temporary errors.

## Deactivation

The extension stops when:

- the user disables it or turns off the extension system,
- it calls `disable()` or `revokeConsent()`,
- the application language changes (every extension is stopped and started again with the new locale),
- a new version is installed (updates install disabled),
- a dev build reloads it after a rebuild,
- the window closes.

Then, in order: `onDeactivate()`, your cleanups (reverse order), and the host releases everything created through the API: event listeners, panels, overlays, modals (their `result` resolves with `action: null`), hotkeys, expressions and scene objects. API calls that create something throw `The extension is no longer active.` from the moment deactivation starts; `network.request()` keeps working until your cleanups have finished, so `onDeactivate()` can still switch a device off.

## Closing the application

On desktop, closing the window waits for every extension to stop: each gets up to **3 seconds** for `onDeactivate()` and its cleanups, then the window closes regardless. Stop hardware and send "off" commands there:

```ts
protected override async onDeactivate(): Promise<void> {
  await this.device.stop();      // awaited on window close, up to 3 s
  await this.device.disconnect();
}
```

Send the most important command before your first `await`: `api.network.request()` hands the request to the native side immediately, so it goes out even if the time runs out.

## Android: background and foreground

Android has no close event: the activity is paused, stopped, and may be killed without warning. Instead:

| When | Event | Base class hook | API |
| --- | --- | --- | --- |
| The app goes to the background | `app-suspend` | `onSuspend()` | `api.app.onSuspend(handler)` |
| It comes back | `app-resume` | `onResume()` | `api.app.onResume(handler)` |

The host waits up to 3 seconds for suspend handlers. Your extension stays active in the background, but JavaScript timers may be throttled or paused, so stop anything that must not keep running unattended:

```ts
protected override async onSuspend(): Promise<void> {
  await this.device.stop();
}

protected override onResume(): void {
  this.refreshStatus();
}
```

When the WebView is torn down the host also starts a normal shutdown, without being able to wait for it. `api.app.state().suspended` tells you whether the app is currently in the background. On desktop, minimizing the window does not suspend extensions.
