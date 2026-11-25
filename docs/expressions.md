# Expressions

Extensions with the `expressions` capability can drive the expressions of the loaded VRM avatar: a smile when a donation arrives, a blush while something runs, a surprised face on a raid.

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

## Tips

- Partial weights (0.3–0.6) blend better with tracking than a hard 1.
- Release what you set when the reason ends; do not rely on deactivation only.
- PNGTuber avatars have no VRM expressions: `expressions()` is empty and `setExpression()` returns `false`.
