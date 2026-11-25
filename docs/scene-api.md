# Scene API

The scene API adds extension-owned 3D objects to the avatar scene without exposing the renderer. Every method requires the `integration` capability. Objects are disposed automatically when the extension stops.

## Coordinates

The scene uses metres with Y up. The avatar stands at the origin facing the camera (+Z); its head is roughly 1.3–1.6 m high depending on the model. Rotations are in radians, applied in XYZ order. Objects live in world space and do not follow the avatar.

## Primitives

```ts
const id = this.api.scene.addPrimitive({
  kind: 'box',            // 'box' | 'sphere' | 'cone' | 'torus'
  color: '#806cf0',       // #rrggbb; anything else uses the default violet
  position: [0.4, 1.2, 0],
  rotation: [0, 0.4, 0],
  scale: 1
});
```

Base sizes at scale 1: box 0.18 m, sphere radius 0.1 m, cone 0.1 × 0.22 m, torus radius 0.11 m. Without a position, primitives appear at `[0, 1, 0]`.

## 3D models

```ts
const url = this.api.assets.url('assets/prop.glb');
const id = await this.api.scene.addModel(url, {
  normalize: true,
  position: [0.5, 1.1, 0],
  scale: 0.4
});
```

- Supports `.gltf` (with its referenced files inside the extension) and `.glb`.
- Only URLs returned by `api.assets.url()` are accepted.
- `normalize` (default `true`) centres the model and fits its largest side to one unit before your transform, so `scale` becomes the size in metres. Pass `false` to keep the model's own units.

## Transform and visibility

```ts
this.api.scene.setTransform(id, { position: [x, y, z], rotation: [rx, ry, rz], scale: 0.5 });
this.api.scene.setVisible(id, false);
```

Omitted transform fields keep their current values. A numeric scale is clamped to 0.001–100; an array sets each axis. Both methods throw `Unknown scene object` for ids that do not belong to your extension.

## Removing

```ts
this.api.scene.remove(id);
```

Removes and disposes the object. Unknown ids are ignored.

## Performance

- Load each model once and reuse or toggle it instead of loading it again.
- Prefer low-poly models, few materials and compressed textures; many users stream games on the same PC.
- Only call `setTransform()` when something changed, and stop timers and animation loops while your feature is idle.
- Remove objects you no longer need.
