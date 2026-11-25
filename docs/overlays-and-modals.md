# Overlays and modals

The `overlay` capability gives you UI drawn by the application above the avatar stage: **overlays** (small floating elements such as a STOP button or a status badge) and **modals** (full-screen dialogs for confirmations, warnings and terms). Use them instead of adding elements to the application's DOM yourself: the host places them, keeps them clear of its own controls on desktop and phones, handles stream mode and focus, and removes them when your extension stops.

```json
"capabilities": ["overlay"]
```

## Overlays

```ts
api.ui.overlay(options?: OverlayOptions): OverlayHandle;

interface OverlayOptions {
  position?: 'top-left' | 'top' | 'top-right' | 'left' | 'center' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right'; // default 'bottom-right'
  showInStreamMode?: boolean; // default false
  visible?: boolean;          // default true
}

interface OverlayHandle {
  readonly element: HTMLElement; // empty container you fill
  update(options: OverlayOptions): void;
  setVisible(visible: boolean): void;
  remove(): void;
}
```

Overlays in the same position stack. Only your content receives clicks; the rest of the stage stays usable. Overlays are hidden on the home screen and while a profile is previewed.

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

export class StopOverlay extends VtuberTrackingExtension {
  protected override onActivate(): void {
    this.api.capabilities.require('overlay');
    const overlay = this.api.ui.overlay({ position: 'bottom-right', showInStreamMode: true });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = this.api.i18n.t('stop');
    button.style.cssText = 'min-width: 96px; min-height: 48px; background: #c81e1e; color: #fff; font-weight: 800;';
    button.addEventListener('click', () => this.api.log('Stop'));
    overlay.element.append(button);
  }
}

export const extension = new StopOverlay();
```

### Stream mode and recordings

| | `showInStreamMode: false` (default) | `showInStreamMode: true` |
| --- | --- | --- |
| Editor | visible | visible |
| Desktop stream mode | hidden | visible, and **captured by OBS** (it captures the window) |
| Android scene mode | hidden | visible on screen |
| Android scene recordings | never included | never included |

Scene recordings capture only the 3D canvas, so no overlay ever appears in them. In desktop stream mode, anything visible in the window ends up on stream: let the user choose, as with a "hide in stream mode" setting mapped to `update({ showInStreamMode })`. Listen to `stream-mode` / `scene-mode` (see [Events](events.md)) if you need to change more than visibility.

## Modals

```ts
api.ui.modal(options: ModalOptions): ModalHandle;

interface ModalOptions {
  title: string;
  text?: string;           // plain text, see below
  badge?: string;          // short label above the title, e.g. '18+' or 'Beta'
  content?: HTMLElement;   // your own content, after text
  confirmations?: Array<{ id: string; label: string }>;
  actions?: Array<{ id: string; label: string; kind?: 'primary' | 'secondary' | 'danger' }>; // default: one OK
  dismissible?: boolean;   // Escape closes with action null; default true
}

interface ModalHandle {
  readonly result: Promise<{ action: string | null; confirmations: Record<string, boolean> }>;
  close(): void;
}
```

- `text` is never parsed as HTML. Blank lines separate paragraphs; consecutive lines starting with `- ` become a bulleted list.
- Every `confirmations` entry is a checkbox. Actions of kind `primary` stay disabled until all of them are ticked.
- `result` resolves once: with the chosen action id, or `null` when dismissed with Escape, closed through `close()`, or closed because the extension stopped.
- While a modal is open, focus stays inside it and keyboard shortcuts do not reach the application behind it.

```ts
const { action, confirmations } = await this.api.ui.modal({
  badge: 'Beta',
  title: this.api.i18n.t('reset.title'),
  text: this.api.i18n.t('reset.text'),
  confirmations: [{ id: 'sure', label: this.api.i18n.t('reset.confirm') }],
  actions: [
    { id: 'cancel', label: this.api.i18n.t('cancel') },
    { id: 'reset', label: this.api.i18n.t('reset.action'), kind: 'primary' }
  ]
}).result;
if (action === 'reset' && confirmations.sure) this.resetEverything();
```

with, in `locales/en.json`:

```json
{
  "reset.text": "This removes every saved rule.\n\n- Rules\n- Cooldowns\n- Statistics"
}
```

For text the user must accept **before** your extension may run at all (age gates, terms), do not build a modal in `onActivate()`: declare `consent` in the manifest and the application shows it before activation. See [Lifecycle](lifecycle.md).

## Rules

- Do not insert elements into the application's own DOM, change its classes or restyle its controls. Put your UI in your panel, overlays and modals.
- Style your own elements with class names prefixed with your extension; a `<style>` element inside your panel is fine.
- Keep overlays small. On phones they share the screen with the top bar and the bottom navigation, which the host leaves room for.
