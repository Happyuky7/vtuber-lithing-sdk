# Localization

Extensions carry their own translations. The application never translates extension text for you.

## Files

Put one JSON file per language in the folder named by `locales` in your manifest:

| File | Language |
| --- | --- |
| `en.json` | English. **Required**, used as the fallback. |
| `es.json` | Spanish |
| `pt.json` | Portuguese |
| `fr.json` | French |
| `de.json` | German |
| `it.json` | Italian |
| `ru.json` | Russian |
| `ja.json` | Japanese |
| `ko.json` | Korean |
| `zh-CN.json` | Simplified Chinese |

Each file is a flat object of keys to strings:

```json
{
  "panel.title": "My extension",
  "status.avatar": "{name} · {count} expressions"
}
```

## Using translations

```ts
const title = this.api.i18n.t('panel.title');
const status = this.api.i18n.t('status.avatar', { name: 'Mika', count: 12 });
```

- Keys missing in the current language fall back to `en.json`; keys missing there too are returned as-is, which makes mistakes easy to spot.
- `{name}` placeholders are replaced by the matching variable.
- `api.i18n.locale` is the application language and `api.i18n.availableLocales` the files that were found.

## Language changes

When the user switches the application language, enabled extensions are stopped and started again so they can rebuild their interface. Create every visible string inside `onActivate()` rather than at module load.
