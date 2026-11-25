# Hotkeys

With the `hotkeys` capability an extension can register **system-wide** keyboard shortcuts on desktop: they fire while a game, OBS or any other window has focus. Typical uses are panic or stop buttons, scene triggers and toggles.

```json
"capabilities": ["hotkeys"]
```

## API

```ts
api.hotkeys.supported: boolean;
api.hotkeys.register(accelerator: string, handler: () => void, options?: { onRelease?: () => void }): Promise<HotkeyRegistration>;
api.hotkeys.unregisterAll(): Promise<void>;

type HotkeyRegistration =
  | { ok: true; accelerator: string; unregister(): Promise<void> }
  | { ok: false; accelerator: string; reason: HotkeyFailureReason; message: string };
```

`register()` never rejects; it tells you why a shortcut could not be had. `handler` runs on key press, `onRelease` on release. Every hotkey is released when the extension stops. With the base class prefer `this.registerHotkey()`, which also unregisters in your cleanups:

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

export class PanicButton extends VtuberTrackingExtension {
  protected override async onActivate(): Promise<void> {
    const panel = this.createPanel('panel.title');
    const registration = await this.registerHotkey('CommandOrControl+Shift+Space', () => this.stopEverything());
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = registration.ok
      ? this.api.i18n.t('hotkey.ready', { keys: registration.accelerator })
      : this.api.i18n.t('hotkey.failed', { reason: registration.message });
    panel.append(hint);
  }

  private stopEverything(): void {
    this.api.log('Stop pressed');
  }
}

export const extension = new PanicButton();
```

Manifest: `"capabilities": ["controls", "hotkeys"]`.

## Accelerators

Modifiers and one key joined with `+`, case-insensitive:

| Part | Values |
| --- | --- |
| Modifiers | `Shift`, `Control` / `Ctrl`, `Alt` / `Option`, `Super` / `Cmd` / `Command`, `CommandOrControl` / `CmdOrCtrl` (Cmd on macOS, Ctrl elsewhere) |
| Keys | `A`–`Z`, `0`–`9`, `F1`–`F24`, `Space`, `Enter`, `Tab`, `Escape`, `Backspace`, `Delete`, `Insert`, `Home`, `End`, `PageUp`, `PageDown`, arrow keys (`Up`, `Down`, `Left`, `Right`), numpad keys (`Num0`–`Num9`, `NumAdd`…) and punctuation (`Comma`, `Minus`, `Slash`…) |

Examples: `CommandOrControl+Shift+Space`, `Alt+F9`, `Control+Alt+K`. `registration.accelerator` is the normalized form the system registered. Always use at least one modifier: a bare key would stop working in every other application.

## Failure reasons

| `reason` | Meaning |
| --- | --- |
| `unsupported` | Android, or the app is not running natively. `api.hotkeys.supported` is false. |
| `invalid` | The accelerator could not be parsed, or no handler was given. |
| `taken` | Another application or the operating system owns the shortcut. |
| `app` | It is one of Vtuber-Lithing's own shortcuts (reset, center, calibrate, stream mode, toggle UI, expression hotkeys). |
| `extension` | Another extension registered it first. |
| `duplicate` | Your extension already registered it. |

Conflicts with other extensions and with the application's shortcuts are compared ignoring modifier order and aliases (`Ctrl+Shift+K` equals `Shift+Control+K`).

## Mobile and fallbacks

Phones have no global shortcuts. Fall back to a key listener on the window, which works while the app has focus, or to an on-screen button (see [Overlays and modals](overlays-and-modals.md)):

```ts
const registration = await this.registerHotkey('CommandOrControl+Shift+Space', stop);
if (!registration.ok) {
  const onKey = (event: KeyboardEvent) => {
    if (event.ctrlKey && event.shiftKey && event.code === 'Space') stop();
  };
  window.addEventListener('keydown', onKey, true);
  this.addCleanup(() => window.removeEventListener('keydown', onKey, true));
}
```

Let users change your shortcut (stored with `api.storage`) so they can resolve `taken` conflicts themselves.
