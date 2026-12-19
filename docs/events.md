# Events

Extensions and the application share one event bus. Subscribing and emitting both require the `integration` capability.

```ts
// With the base class: typed, and unsubscribed automatically.
this.listen('avatar-loaded', (event) => this.refresh(event.path));

// With the raw API: keep the unsubscribe function.
const off = this.api.events.on<{ score: number }>('com.yourname.game:score', (detail) => show(detail.score));
off();
```

## Host events

| Event | Payload | When |
| --- | --- | --- |
| `avatar-before-load` | `AvatarLoadEvent` | A VRM avatar is about to load, or a profile preview starts. |
| `avatar-loaded` | `AvatarLoadEvent` | The avatar finished loading and `api.avatar.snapshot()` reflects it. |
| `stream-event` | `StreamEvent` | The Stream Integrations module received a Twitch or YouTube event. |
| `stream-mode` | `ModeEvent` | Desktop stream mode turned on or off. |
| `scene-mode` | `ModeEvent` | Android scene mode (the full-screen stage) turned on or off. |
| `recording` | `ModeEvent` | An Android scene recording started or stopped. |
| `app-suspend` | `{}` | The Android app went to the background. |
| `app-resume` | `{}` | The Android app came back to the foreground. |
| `hand-gesture` | `HandGestureEvent` | The gesture a tracked hand holds changed (hand tracking must be on). |
| `outfit-change` | `OutfitChangeEvent` | The worn outfit changed (SDK 1.2.0). |

```ts
interface AvatarLoadEvent {
  path: string;      // path or URI of the avatar file
  preview?: boolean; // true while the home screen only previews a profile
}
```

Ignore events with `preview: true` when you only care about the avatar being edited or streamed.

### `stream-event`

Emitted for every Twitch and YouTube event the Stream Integrations module receives, after the user connects their accounts in that module. Test events from its panel use `platform: 'test'`.

```ts
interface StreamEvent {
  platform: 'twitch' | 'youtube' | 'test';
  type: 'redemption' | 'bits' | 'subscription' | 'gift' | 'follow' | 'raid' | 'superchat' | 'membership' | 'chat';
  user: string;
  amount: number;    // point cost, bits, gifted subs, raid viewers, Super Chat amount or months
  reward?: string;   // channel-point reward title
  message?: string;
  currency?: string; // Super Chat currency
}
```

```ts
this.listen('stream-event', (event) => {
  if (event.type === 'bits' && event.amount >= 100) {
    this.api.collisions.spawn({ kind: 'star', speed: 4 });
  }
});
```

Declare `"vtuber-lite.stream-integrations"` in your manifest `dependencies` if your extension only makes sense with those events, so the module is enabled together with it.

### Modes and lifecycle

`stream-mode`, `scene-mode` and `recording` carry `{ active: boolean }` (`ModeEvent`) and are emitted only when the value changes. Read the current values at any time with `api.app.state()`, which needs no capability; do not read the application's body classes, they are not part of the API.

```ts
protected override onActivate(): void {
  this.applyMode(this.api.app.state().streamMode);
  this.listen('stream-mode', (event) => this.applyMode(event.active));
  this.listen('recording', (event) => this.api.log(event.active ? 'recording' : 'stopped'));
}
```

`app-suspend` and `app-resume` mirror `api.app.onSuspend()`/`onResume()` (and the base class hooks `onSuspend()`/`onResume()`). The event is only a notification; to finish work before the app is backgrounded use the hook, which the host awaits. See [Lifecycle](lifecycle.md).

### `hand-gesture`

Emitted when the gesture one hand holds steadily changes, and again with `gesture: 'none'` when it is released or the hand leaves the camera. A gesture is reported after it held for about 0.1 s, so a single noisy camera frame never fires it. Only sent while the user has hand tracking on (it is off by default on phones).

```ts
interface HandGestureEvent {
  hand: 'left' | 'right';   // the avatar's hand
  gesture: 'none' | 'open' | 'fist' | 'victory' | 'thumbs-up' | 'thumbs-down'
    | 'pointing' | 'ok' | 'rock' | 'love-you' | 'call-me' | 'finger-heart';
  confidence: number;       // 0-1; 0 for 'none'
}
```

```ts
this.listen('hand-gesture', (event) => {
  if (event.gesture === 'thumbs-up' && event.confidence > 0.6) this.api.log(`${event.hand} hand: 👍`);
});
```

Users can also bind gestures to expressions without any extension (Expressions panel, ✋ next to each expression).

### `outfit-change`

Since SDK 1.2.0. Emitted when the outfit the avatar wears changes, whoever changed it: the user (a click or a key), a Stream Integrations rule, your extension or another one, or a newly loaded avatar wearing a different outfit. Renaming or editing an outfit does not emit it.

```ts
interface OutfitChangeEvent {
  outfit: AvatarOutfitInfo | null;   // now worn; null for the avatar as authored
  previous: AvatarOutfitInfo | null; // worn before
}
```

```ts
this.listen('outfit-change', ({ outfit }) => {
  this.api.log(outfit ? `Now wearing ${outfit.name || outfit.id}` : 'Back to the full model');
});
```

## Custom events

Any extension can emit its own events. Because the bus is shared, prefix names with your extension id so they never clash with host events or other extensions:

```ts
this.api.events.emit('com.yourname.game:round-start', { round: 3 });
```

Names without a prefix are reserved for the application. Payloads should be plain, JSON-like objects.
