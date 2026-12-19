# Getting started

Build your first Vtuber-Lithing extension: a sidebar panel with a button that reads the loaded avatar.

## Modules and plugins

Vtuber-Lithing has two kinds of add-ons:

| | Modules | Plugins |
| --- | --- | --- |
| Examples | Accessory Studio, Avatar Collisions, Throwables, Stream Integrations, Virtual Camera | Anything built with this SDK |
| Where they come from | Built into the application | Installed by the user from a ZIP file |
| Updates | With each application release | Whenever their author publishes a new ZIP |
| Editor tab | **Modules** | **Plugins** (**Modules** on phones) |
| API | Internal | This SDK only |

This SDK builds **plugins**. A plugin can use modules (for example, throw objects through Avatar Collisions) by listing them in `dependencies`.

## Requirements

- Vtuber-Lithing 1.0.0 or newer (desktop or Android).
- Node.js 20 or newer and pnpm 9 or newer.
- Basic TypeScript knowledge.

## 1. Start from an example

The quickest start is copying an example from the [examples repository](https://github.com/Happyuky7/vtuber-lithing-sdk-examples):

```bash
git clone --branch examples https://github.com/Happyuky7/Vtuber-Lithing.git vtuber-lithing-examples
cd vtuber-lithing-examples
pnpm install
pnpm build
```

Copy `basic-controls/` to a new folder and rename it. The rest of this page builds the same thing from scratch.

## 2. Project layout

```text
my-extension/
├── src/
│   ├── index.ts            Exports the extension instance
│   └── MyExtension.ts      Your extension class
├── locales/
│   ├── en.json             Required English fallback
│   └── es.json             Optional extra languages
├── assets/                 Images, audio or 3D models the extension ships
├── manifest.json           What the application reads first
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── LICENSE
```

## 3. Install the SDK

```bash
pnpm add -D vtuber-lithing-sdk@github:Happyuky7/vtuber-lithing-sdk typescript vite
```

The SDK is installed from the [vtuber-lithing-sdk](https://github.com/Happyuky7/vtuber-lithing-sdk) repository. It contains the base class and every type, and is bundled into your extension at build time.

## 4. Write the extension

`src/MyExtension.ts`:

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

export class MyExtension extends VtuberTrackingExtension {
  protected override onActivate(): void {
    this.api.capabilities.require('controls');
    this.api.capabilities.require('tracking');

    const panel = this.createPanel('panel.title');
    const output = document.createElement('output');
    const button = document.createElement('button');
    button.textContent = this.api.i18n.t('button.read');
    button.addEventListener('click', () => {
      const avatar = this.api.avatar.snapshot();
      output.textContent = avatar.loaded
        ? this.api.i18n.t('status.avatar', { name: avatar.name ?? 'Avatar', count: avatar.expressions.length })
        : this.api.i18n.t('status.none');
    });
    panel.append(button, output);
  }
}
```

`src/index.ts`:

```ts
import { MyExtension } from './MyExtension';

export const extension = new MyExtension();
```

The application imports your bundle and calls `extension.activate(api)` when the user enables it. Panels, listeners and scene objects created through the API are released automatically when the user disables it.

## 5. Add translations

`locales/en.json`:

```json
{
  "panel.title": "My extension",
  "button.read": "Read avatar",
  "status.avatar": "{name} · {count} expressions",
  "status.none": "No avatar is loaded."
}
```

See [Localization](localization.md) for the other languages.

## 6. Write the manifest

`manifest.json`:

```json
{
  "$schema": "./node_modules/vtuber-lithing-sdk/manifest.schema.json",
  "manifestVersion": 1,
  "id": "com.yourname.my-extension",
  "name": "My Extension",
  "version": "1.0.0",
  "type": "plugin",
  "sdkVersion": "1.2.0",
  "entry": "dist/index.js",
  "locales": "locales",
  "description": "Reads the loaded avatar.",
  "author": "Your Name",
  "license": "MIT",
  "capabilities": ["controls", "tracking"],
  "dependencies": []
}
```

`$schema` lets your editor autocomplete the fields. `manifestVersion` is the manifest format (1 adds `author`, `license`, `homepage`, `icon`, `minAppVersion` and `permissions`; see [Manifest versions](manifest.md#manifest-versions)). `sdkVersion` is the SDK contract you build against (`SDK_VERSION` in the package); the application refuses plugins that need a newer one. To also run on Vtuber-Lithing 1.0 and 1.1, leave out `manifestVersion` and the format 1 fields and set `sdkVersion` to the oldest contract you use. Request only the capabilities you use. Every field is described in the [manifest reference](manifest.md).

## 7. Build

`vite.config.ts` bundles everything into one ES module:

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'index.js' }
  }
});
```

```bash
pnpm vite build
```

## 8. Package and install

Zip `manifest.json`, `dist/`, `locales/`, `assets/`, `README.md` and `LICENSE` so that `manifest.json` sits at the root of the archive. In Vtuber-Lithing open **Settings**, turn on **Enable extension system**, choose **Install .zip extension** under **Plugins** and enable the installed plugin. Your panel appears in the editor under the **Plugins** tab.

The examples repository includes `pnpm package`, which builds and zips every example the same way. See [Packaging and publishing](packaging.md).

## Next steps

- [API reference](api-reference.md): every method and the capability it needs.
- [Events](events.md): react to avatar loads and Twitch or YouTube events.
- [Scene API](scene-api.md): add primitives and 3D models next to the avatar.
- [Expressions](expressions.md): make the avatar smile, blush or react (`expressions`).
- [Network](network.md): talk to devices and apps on the local network without CORS (`network`).
- [Hotkeys](hotkeys.md): system-wide keyboard shortcuts on desktop (`hotkeys`).
- [Overlays and modals](overlays-and-modals.md): floating buttons over the stage and full-screen dialogs (`overlay`).
- [Lifecycle](lifecycle.md): consent before activation, disabling yourself, clean shutdown and Android backgrounding.
