<div align="center">

![Vtuber-Lithing SDK](https://vtuber-lithing.happyuky7.com/brand/banners/banner-3.jpg)

# Vtuber-Lithing SDK

**Build extensions (plugins / addons) for Vtuber-Lithing in TypeScript.**

[![Version](https://img.shields.io/badge/version-1.2.0--beta.1-06b6d4.svg)](package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-06b6d4.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20Android-22d3ee.svg)](#compatibility)

[**SDK docs**](https://vtuber-lithing.happyuky7.com/docs/sdk/getting-started) · [**Examples**](https://github.com/Happyuky7/vtuber-lithing-sdk-examples) · [**The app**](https://github.com/Happyuky7/Vtuber-Lithing) · [**Website**](https://vtuber-lithing.happyuky7.com/) · [**Discord**](https://discord.gg/shbsVYdBpJ)

</div>

---

TypeScript SDK for building extensions for [Vtuber-Lithing](https://github.com/Happyuky7/Vtuber-Lithing) on desktop and Android: sidebar panels, avatar data and expressions, events (including Twitch and YouTube), storage, translations, 3D objects in the avatar scene, native HTTP to the local network, global hotkeys, floating overlays and modals, and a consent step the application shows before your extension runs.

| Repository | What |
| --- | --- |
| [Vtuber-Lithing](https://github.com/Happyuky7/Vtuber-Lithing) | The application (Windows, Linux, Android) |
| [vtuber-lithing-sdk](https://github.com/Happyuky7/vtuber-lithing-sdk) | TypeScript SDK for extensions (plugins / addons) |
| [vtuber-lithing-sdk-examples](https://github.com/Happyuky7/vtuber-lithing-sdk-examples) | Ready-to-build example extensions |
| [lithing-native-tracking-rs](https://github.com/Happyuky7/lithing-native-tracking-rs) | Native motion tracking engine in Rust (face and hands; body next) |

## Install

```bash
pnpm add -D vtuber-lithing-sdk@github:Happyuky7/vtuber-lithing-sdk
```

The compiled `dist/` is committed in this repository, so installing from git needs no build step.

## Minimal extension

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

class HelloExtension extends VtuberTrackingExtension {
  protected override onActivate(): void {
    const panel = this.createPanel('panel.title');
    this.listen('avatar-loaded', () => {
      const avatar = this.api.avatar.snapshot();
      panel.append(`${avatar.name ?? 'Avatar'} · ${avatar.expressions.length} expressions`);
    });
  }
}

export const extension = new HelloExtension();
```

`manifest.json`:

```json
{
  "id": "com.yourname.hello",
  "name": "Hello",
  "version": "1.0.0",
  "type": "plugin",
  "sdkVersion": "1.0.0",
  "entry": "dist/index.js",
  "locales": "locales",
  "capabilities": ["controls", "tracking", "integration"]
}
```

With a `locales/en.json`, bundle it to `dist/index.js` and install the ZIP from **Settings → Plugins → Install .zip extension** (desktop or Android).

## Documentation

1. [Getting started](docs/getting-started.md): first extension, step by step.
2. [API reference](docs/api-reference.md): every method and the capability it needs.
3. [Events](docs/events.md): avatar loads, Twitch/YouTube events, stream/scene mode, recording, app suspend and custom events.
4. [Scene API](docs/scene-api.md): primitives, 3D models, coordinates and performance.
5. [Expressions](docs/expressions.md): drive avatar expressions on top of tracking.
6. [Network](docs/network.md): native HTTP to the local network and approved hosts.
7. [Hotkeys](docs/hotkeys.md): system-wide keyboard shortcuts on desktop.
8. [Overlays and modals](docs/overlays-and-modals.md): floating elements over the stage and full-screen dialogs.
9. [Lifecycle](docs/lifecycle.md): consent, disabling yourself, shutdown and Android backgrounding.
10. [Manifest](docs/manifest.md): every field, approvals and the installer checks.
11. [Localization](docs/localization.md): translation files and fallback.
12. [Packaging and publishing](docs/packaging.md): ZIP layout, testing on desktop and Android, versioning and policies.

Upgrading from the 0.0.1 preview? See the [changelog](CHANGELOG.md#migrating-from-the-001-preview).

## Compatibility

| SDK package | `api.sdkVersion` / `SDK_VERSION` | `MANIFEST_VERSION` | Vtuber-Lithing |
| --- | --- | --- | --- |
| 1.2.0 | 1.2.0 | 1 | 1.2.0 or newer (adds the outfit calls and manifest format 1) |
| 1.1.0 | 1.1.0 | 0 (not exported) | 1.1.0 or newer (adds the animation calls) |
| 1.0.0 | 1.0.0 | 0 (not exported) | 1.0.0 or newer |

`api.sdkVersion` is the semver version of the runtime contract. The package version equals the contract version it describes; a pre-release package such as `1.2.0-beta.1` describes the contract it will become (`SDK_VERSION` is `"1.2.0"`), and it can still change until the stable `1.2.0` is out. Put `SDK_VERSION` in your manifest as `sdkVersion`: the application runs extensions that need the same major version and no newer contract than its own, and refuses the others with a clear message.

### Manifest format

`"manifestVersion"` in `manifest.json` says which fields the manifest may use; missing means format 0, the original format. Format 1 (SDK 1.2.0) adds `author`, `homepage`, `license`, `icon`, `minAppVersion` and `permissions.reasons`, and needs `"sdkVersion": "1.2.0"` or later. An application refuses a newer format than it reads, with "update the application". Table and rules: [Manifest versions](docs/manifest.md#manifest-versions).

For autocompletion in VS Code, add `"$schema": "./node_modules/vtuber-lithing-sdk/manifest.schema.json"` to the manifest. Before publishing, check the folder or ZIP with the installer's own rules:

```bash
npx vtuber-lithing-sdk validate .
npx vtuber-lithing-sdk validate artifacts/my-extension.zip
```

The runtime contract in `src/types.ts` mirrors `src/sdk/types.ts` in the application, and `src/manifest.ts` (format table and installer rules) is the same file as `src/sdk/manifest.ts` there.

## Development

```bash
pnpm install
pnpm build      # writes dist/; commit it together with the source
```

## License

The SDK is released under the MIT License (see [LICENSE](LICENSE)), separately from the application. Extensions built with this SDK may use any license; they must follow the application's [Plugin Policy](https://github.com/Happyuky7/Vtuber-Lithing/blob/master/PLUGIN_POLICY.md).

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://happyuky7.com"><img src="https://avatars.githubusercontent.com/u/58347721?v=4?s=100" width="100px;" alt="Happyuky7"/><br /><sub><b>Happyuky7</b></sub></a><br /><a href="https://github.com/Happyuky7/vtuber-lithing-sdk/commits?author=Happyuky7" title="Code">💻</a> <a href="https://github.com/Happyuky7/vtuber-lithing-sdk/commits?author=Happyuky7" title="Documentation">📖</a> <a href="#example-Happyuky7" title="Examples">💡</a> <a href="#maintenance-Happyuky7" title="Maintenance">🚧</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!

## Part of Vtuber-Lithing

| Repository | What |
| --- | --- |
| [Vtuber-Lithing](https://github.com/Happyuky7/Vtuber-Lithing) | The application (Windows, Linux, Android) |
| [vtuber-lithing-sdk](https://github.com/Happyuky7/vtuber-lithing-sdk) | TypeScript SDK for extensions (plugins / addons) |
| [vtuber-lithing-sdk-examples](https://github.com/Happyuky7/vtuber-lithing-sdk-examples) | Ready-to-build example extensions |
| [lithing-native-tracking-rs](https://github.com/Happyuky7/lithing-native-tracking-rs) | Native motion tracking engine in Rust (face and hands; body next) |

Website and documentation: <https://vtuber-lithing.happyuky7.com/> · Community: [Discord](https://discord.gg/shbsVYdBpJ)

## Star History

<a href="https://www.star-history.com/#Happyuky7/vtuber-lithing-sdk&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Happyuky7/vtuber-lithing-sdk&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=Happyuky7/vtuber-lithing-sdk&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=Happyuky7/vtuber-lithing-sdk&type=Date" />
  </picture>
</a>

---

<div align="center">

**Happy coding!** 💚

</div>
