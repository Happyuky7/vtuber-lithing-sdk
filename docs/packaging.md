# Packaging and publishing

## Build

Bundle your code and the SDK into a single ES module, normally `dist/index.js`, with Vite library mode or any bundler that outputs ESM. The application loads only the file named by `entry`; TypeScript sources are not executed.

## ZIP layout

```text
my-extension.zip
├── manifest.json
├── dist/index.js
├── locales/en.json
├── locales/…
├── assets/…
├── README.md
└── LICENSE
```

`manifest.json` must be at the root of the archive, not inside a folder. Leave out `node_modules`, caches, logs and source maps you do not want to publish. Including `src/` is fine for open-source extensions.

In the examples repository, `pnpm package` builds every example and writes these ZIPs to `artifacts/`.

## Install and test

1. In Vtuber-Lithing open **Settings** and turn on **Enable extension system**.
2. Choose **Install .zip extension** under **Plugins** and select the ZIP.
3. Enable the plugin. Errors during activation appear in the status line; `api.log()` output goes to the developer console.

Installing a ZIP with the same `id` replaces the previous version and keeps its storage and the user's approvals. The update is installed disabled; the user enables it again.

## Android

Plugins install on the Android app too:

1. Copy the ZIP to the phone (Downloads, a cloud drive, a USB transfer).
2. Open **Settings**, turn on **Enable extension system** and tap **Install .zip extension** under **Plugins**. The system file picker opens; choose the ZIP.
3. Enable the plugin. Its panel appears under the **Modules** tab, since the phone's bottom bar has no Plugins tab.

The files are unpacked to `Documents/Vtuber-Lithing/Extensions/<id>`. Test on a phone before claiming Android support: there is no hover, no physical keyboard and no global hotkeys (`api.hotkeys.supported` is false), the app can be backgrounded at any time (`onSuspend()`), and overlays must leave room for the bottom bar. `api.app.platform` tells the two apart.

## Versioning

- Keep `id` unchanged forever; bump `version` for every release.
- Run `npx vtuber-lithing-sdk validate <folder or zip>`: it applies the installer's rules, so a ZIP it accepts installs.
- Set `sdkVersion` in the manifest to the `SDK_VERSION` of the package you build with. The application refuses a plugin that needs a newer contract or a different major version, so users get a clear message instead of a broken plugin.
- Optional features from a later minor version: check `sdkSatisfies(this.api.sdkVersion, '1.1.0')` and degrade gracefully.
- Increase `consent.version` only when users must accept the text again.
- State the minimum Vtuber-Lithing version in your README.

## Publishing

Extensions may be free or commercial. They must follow the [Plugin Policy](https://github.com/Happyuky7/Vtuber-Lithing/blob/master/PLUGIN_POLICY.md) and [Content Policy](https://github.com/Happyuky7/Vtuber-Lithing/blob/master/CONTENT_POLICY.md), must not present themselves as official Vtuber-Lithing releases, and must not redistribute the application.

## Security

The installer validates ids, paths, archive size, entry, locales, capabilities, network hosts and the SDK version, and the user approves network hosts and consent before the first start, but extension JavaScript runs inside the application with the same access as the application itself. Users should only install extensions from authors they trust; as an author, publish your source or a clear description of what your extension does.
