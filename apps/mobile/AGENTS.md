# apps/mobile

Expo SDK 57 · expo-router · TypeScript. See the root `AGENTS.md` for project rules.

## Expo has changed

This is SDK **57**. If you are unsure of an API, read the installed type definitions in
`node_modules/<package>/build/*.d.ts` — they are more authoritative than any doc, and
`docs.expo.dev` may be unreachable from this environment.

Key APIs in use:

- `SQLiteProvider databaseName="quran.db" assetSource={{ assetId: require(...) }}` for
  the bundled read-only DB; `SQLite.openDatabaseAsync` for the user DB.
- `metro.config.js` must keep `.db` in `resolver.assetExts` or the bundle drops the
  database.
- `useFonts(FONT_MAP)` — `FONT_MAP` is empty until the licensed mushaf font is added
  (`src/theme/fonts.ts`). Do not `require()` a font file that isn't there; Metro
  resolves requires statically and the bundle will fail.

## Checks

```bash
npx tsc --noEmit
npx expo export --platform ios --output-dir /tmp/x
```
