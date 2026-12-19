# Expressions

Extensions with the `expressions` capability can drive the expressions of the loaded VRM avatar: a smile when a donation arrives, a blush while something runs, a surprised face on a raid. Since SDK 1.1.0 they can also play the user's [VRM animations](#animations).

```json
"capabilities": ["expressions", "integration"]
```

## API

```ts
api.avatar.expressions(): AvatarExpressionInfo[];               // tracking or expressions
api.avatar.setExpression(name: string, weight = 1): boolean;    // expressions
api.avatar.clearExpression(name?: string): void;                // expressions
```

- `expressions()` lists what the loaded avatar has: `{ name, kind }`, where `kind` is `preset` for VRM presets (`happy`, `angry`, `sad`, `relaxed`, `surprised`, `aa`, `blink`…) and `custom` for model-specific ones. Ask again after `avatar-loaded`; another avatar has other expressions.
- `setExpression(name, weight)` holds `name` at `weight`, clamped to 0–1. Weight 0 releases it. It returns `false` when the loaded avatar has no such expression; the request is kept and applies as soon as an avatar that has it is loaded. `neutral` and empty names throw.
- `clearExpression(name)` releases one of your expressions; `clearExpression()` releases all of them.

## How it combines

Every frame the avatar shows the **highest** weight among:

- face tracking (mouth, blinks, gaze, happy/angry/surprised when those are enabled),
- the expressions the user switched on in the Expressions tab or with hotkeys,
- every extension's requests.

So an extension can add an expression but never mute what the user is doing or another extension's request. When you release an expression it goes back to whatever tracking or the user sets. Blink, mouth and look overrides declared in the VRM still apply (for example a model whose `happy` closes the eyes).

Everything your extension set is released automatically when it stops.

## Example: react to stream events

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

export class CheerFace extends VtuberTrackingExtension {
  private timer?: number;

  protected override onActivate(): void {
    this.api.capabilities.require('expressions');
    this.listen('stream-event', (event) => {
      if (event.type !== 'bits' && event.type !== 'superchat') return;
      const applied = this.api.avatar.setExpression('happy', 1);
      if (!applied) this.api.log('This avatar has no happy expression');
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.api.avatar.clearExpression('happy'), 3000);
    });
    this.addCleanup(() => window.clearTimeout(this.timer));
  }
}

export const extension = new CheerFace();
```

The manifest needs `"capabilities": ["expressions", "integration"]` (`integration` for `listen()`).

## Example: let the user choose

```ts
const select = document.createElement('select');
const fill = () => {
  select.replaceChildren(...this.api.avatar.expressions().map((expression) => new Option(expression.name, expression.name)));
};
fill();
this.listen('avatar-loaded', (event) => { if (!event.preview) fill(); });
select.addEventListener('change', () => {
  this.api.avatar.clearExpression();
  this.api.avatar.setExpression(select.value, 0.8);
});
```

## Animations

Users import VRM Animation (`.vrma`) clips into each avatar's profile (the **Animations** section of the Expressions tab; see the [user guide](../guide/expressions.md#animations-vrma)). With the `expressions` capability your extension can list and play them, for example a wave on a raid or a dance on a big donation. It cannot import clips of its own.

```ts
api.avatar.animations(): string[];                                       // expressions, SDK 1.1.0
api.avatar.playAnimation(name: string, options?: { loop?: boolean }): boolean; // expressions, SDK 1.1.0
api.avatar.stopAnimation(): void;                                        // expressions, SDK 1.1.0
```

- `animations()` returns the names of the open avatar's animations, as the user named them. Ask again after `avatar-loaded`: another avatar has another list.
- `playAnimation(name, options)` plays the animation called `name` (case-insensitive) over tracking. It moves the body and arms; face tracking, the eyes and the mouth keep working and the head still follows the user. It plays once, or until stopped when `loop` is `true`; without `loop` it uses the user's own **Loop** choice for that clip. A clip already playing hands over with a short cross-fade. It returns `false` when there is no animation with that name or no VRM avatar on the stage (a PNGTuber, the VTube Studio screen, the home screen).
- `stopAnimation()` fades out whatever animation is playing, including one the user started.

`playAnimation()` throws `The extension is no longer active.` once deactivation has started; `stopAnimation()` keeps working in `onDeactivate()` and your cleanups. A looping animation you started does not stop by itself when your extension stops, so stop it in a cleanup.

### Checking for SDK 1.1.0

The animation methods do not exist in a host older than SDK 1.1.0 (Vtuber-Lithing 1.1.0). If your extension must run there too, keep `"sdkVersion": "1.0.0"` in the manifest and check before calling them:

```ts
import { sdkSatisfies } from 'vtuber-lithing-sdk';

const canAnimate = sdkSatisfies(this.api.sdkVersion, '1.1.0');
if (canAnimate && this.api.avatar.animations().length) {
  // offer the animation features
}
```

If animations are essential to your extension, put `"sdkVersion": "1.1.0"` in the manifest instead: older apps then refuse it and tell the user to update (see [Manifest](manifest.md#sdkversion)).

### Example: wave on a raid

```ts
import { VtuberTrackingExtension, sdkSatisfies } from 'vtuber-lithing-sdk';

export class RaidWave extends VtuberTrackingExtension {
  protected override onActivate(): void {
    this.api.capabilities.require('expressions');
    if (!sdkSatisfies(this.api.sdkVersion, '1.1.0')) {
      this.api.log('Animations need Vtuber-Lithing 1.1.0 or newer');
      return;
    }
    this.listen('stream-event', (event) => {
      if (event.type !== 'raid') return;
      // The user names the clip; "wave" is only this example's convention.
      if (!this.api.avatar.playAnimation('wave', { loop: false })) {
        this.api.log('No animation called "wave" on this avatar');
      }
    });
  }
}

export const extension = new RaidWave();
```

The manifest needs `"capabilities": ["expressions", "integration"]`. Let the user pick the clip from `animations()` in your panel rather than relying on a fixed name.

## Outfits

Since SDK 1.2.0. The user can group the parts of a VRM avatar into named outfits (**Avatar → Outfits**): each outfit hides some meshes (glasses, a jacket, a hat…) and can turn on toggle shape keys. Outfits belong to one avatar.

```ts
api.avatar.outfits(): AvatarOutfitInfo[];         // tracking or expressions
api.avatar.outfit(): AvatarOutfitInfo | null;     // tracking or expressions
api.avatar.wearOutfit(idOrName: string): boolean; // expressions
api.avatar.takeOffOutfit(): boolean;              // expressions
```

- `outfits()` lists the current avatar's outfits as `{ id, name }`, in the user's order. `name` is what the user typed, and empty when they gave none (the app then shows "Outfit 2"), so keep the `id` when the user picks one in your panel.
- `outfit()` is the outfit being worn, or `null` for the avatar as authored.
- `wearOutfit(idOrName)` wears an outfit by id, or else by name (case-insensitive), as if the user had clicked it: the choice is saved with the avatar and survives a restart. Wearing the outfit already on changes nothing. It returns `false` when there is no such outfit or no VRM avatar on the stage (a PNGTuber, the VTube Studio screen, the home screen).
- `takeOffOutfit()` goes back to the avatar as authored, and returns `false` when no VRM avatar is on the stage.
- The `outfit-change` event (needs `integration`) tells you when the outfit changes, also when the user changes it. See [Events](events.md#outfit-change).

Both calls that change the outfit throw `The extension is no longer active.` once deactivation has started. An outfit you put on stays on after your extension stops: it is the user's avatar, so put back what you changed in a cleanup if that matters.

### Example: hat for a few seconds on a raid

```ts
import { VtuberTrackingExtension, sdkSatisfies } from 'vtuber-lithing-sdk';

export class RaidHat extends VtuberTrackingExtension {
  protected override onActivate(): void {
    if (!sdkSatisfies(this.api.sdkVersion, '1.2.0')) return this.api.log('Outfits need Vtuber-Lithing 1.2.0 or newer');
    this.listen('stream-event', (event) => {
      if (event.type !== 'raid') return;
      const before = this.api.avatar.outfit();
      if (!this.api.avatar.wearOutfit('Party hat')) return this.api.log('No outfit called "Party hat" on this avatar');
      window.setTimeout(() => {
        if (before) this.api.avatar.wearOutfit(before.id);
        else this.api.avatar.takeOffOutfit();
      }, 15000);
    });
  }
}

export const extension = new RaidHat();
```

The manifest needs `"capabilities": ["expressions", "integration"]`. Clear the timer in `onDeactivate()` in a real extension. Stream Integrations rules can also wear an outfit for a few seconds without any extension.

## Tips

- Partial weights (0.3–0.6) blend better with tracking than a hard 1.
- Release what you set when the reason ends; do not rely on deactivation only.
- PNGTuber avatars have no VRM expressions or animations: `expressions()` is empty, `setExpression()` returns `false`, `playAnimation()` returns `false` and `wearOutfit()` returns `false`.
