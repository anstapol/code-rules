# @anstapol/foundation

The shared base of my TypeScript projects. It ships Biome config, grit rules and a TypeScript `tsconfig`, and the PostHog filter that drops exceptions that say nothing about the app ([docs/posthog.md](docs/posthog.md)).

It was called `@anstapol/code-rules` up to v0.5.0.

Every entry point enforces the same project structure, the [features pattern](docs/features-pattern.md). Beyond it, the rules are those of one reference Next.js monorepo that passes them with zero diagnostics.

The Biome config needs Biome 2.6.8 exactly. Biome is a peer dependency, so the project installs it. A project that only uses the PostHog filter needs no Biome.

## Entry points

| Export | File | What it is |
| --- | --- | --- |
| `@anstapol/foundation/typescript` | `typescript.json` | The shared base for any TypeScript project: formatter, assist, the recommended rules plus a named set, and the features pattern. Safe for a plain React app with no Next.js and no React Native. |
| `@anstapol/foundation/next-site` | `next-site.json` | `typescript` plus Next.js for one app at the repo root: `process.env` access, pure helpers without framework I/O, default exports where Next, React Email and MDX load them, Tailwind class sorting. |
| `@anstapol/foundation/next-monorepo` | `next-monorepo.json` | `typescript` plus Next.js and Turborepo: `process.env` access, pure helpers without framework I/O, default exports where Next, React Email and MDX load them, workspace package entry points, Tailwind class sorting. |
| `@anstapol/foundation/expo-app` | `expo-app.json` | `typescript` plus Expo and React Native: raw text outside `<Text>`, Expo Router file names and default exports, no `react-native` in helpers, `Pressable` roles, lucide imports by path. |
| `@anstapol/foundation/tsconfig/strict.json` | `tsconfig/strict.json` | `strict`, `isolatedModules` and `moduleDetection: force`. |
| `@anstapol/foundation/posthog` | `posthog/index.js` | `createBeforeSend()` for the `before_send` option of posthog-js and posthog-node, and the `EXCEPTION_RULES` it applies. See [docs/posthog.md](docs/posthog.md). |

A project extends one Biome entry point. `next-site`, `next-monorepo` and `expo-app` already contain all of `typescript`. `next-monorepo` is `next-site` plus the workspace parts: package entry points and a shared `next-config.ts`.

## Rule policy

- The base is Biome's `recommended` preset plus a named list of rules at `error`, the same set the reference project runs. Nothing in this package reports code that the reference project accepts.
- Tightening happens one step at a time. A later tag turns on one rule or one compiler flag, and the reference project fixes its code in the same cycle. A tag never adds several at once.
- Structure is the same in every entry point. `next-site`, `next-monorepo` and `expo-app` add only what their framework needs, never a different layout.
- A rule is relaxed only for a file pattern whose framework requires it, and every relaxation is in the table below.
- Run Biome with `--error-on-warnings`.

### Rules turned on beyond `recommended`

`typescript` turns these on at `error`:

- `complexity`: `noExcessiveCognitiveComplexity` (15), `noExcessiveLinesPerFunction` (60, 120 in `.tsx`), `noImplicitCoercions`, `noUselessCatchBinding`, `noUselessFragments`, `noUselessReturn`, `noUselessUndefined`, `useMaxParams`, `useSimplifiedLogicExpression`.
- `correctness`: `noNestedComponentDefinitions`, `noReactPropAssignments`, `noUndeclaredDependencies`, `noUnusedFunctionParameters`, `noUnusedImports`, `noUnusedVariables`. `noReactNativeRawText` is off, and `expo-app` turns it on.
- `nursery`: `noFloatingPromises`, `noMisusedPromises`, `useExhaustiveSwitchCases`. `next-site` and `next-monorepo` add `useTailwindSortedClasses`.
- `performance`: `noBarrelFile`, `noNamespaceImport`, `noReExportAll`, `useTopLevelRegex`.
- `security`: `noDangerouslySetInnerHtml`.
- `style`: `noDefaultExport`, `noExportedImports`, `noIncrementDecrement`, `noMagicNumbers`, `noNestedTernary`, `noNonNullAssertion`, `noParameterAssign`, `noRestrictedImports` (no `memo`, `useCallback` or `useMemo`, because React Compiler memoizes), `useAtIndex`, `useBlockStatements`, `useConsistentArrayType`, `useConsistentArrowReturn`, `useConsistentObjectDefinitions`, `useConsistentTypeDefinitions` (`type`), `useDestructuring`, `useErrorCause`, `useExportType`, `useFilenamingConvention` (kebab-case), `useImportType`, `useNamingConvention` (type parameters may take a `T` prefix, as in `TData`, and a name such as `Type` stays PascalCase), `useObjectSpread`, `useReactFunctionComponents`, `useUnifiedTypeSignatures`.
- `suspicious`: `noBitwiseOperators`, `noConsole` (allows `console.error` and `console.warn`), `noDeprecatedImports`, `noDuplicatedSpreadProps`, `noDuplicateTestHooks`, `noEqualsToNull`, `noEvolvingTypes`, `noExplicitAny`, `noExportsInTest`, `noFocusedTests`, `noImportCycles`, `noLeakedRender`, `noMisplacedAssertion`, `noParametersOnlyUsedInRecursion`, `noReturnAssign`, `noShadow`, `noSkippedTests`, `noTsIgnore`, `useArraySortCompare`, `useAwait`, `useGuardForIn`.

`noUnnecessaryConditions` is off. On Biome 2.6.8 it reports conditions that TypeScript types as reachable, such as a counter that starts at `0` or `item?.cents ?? 0` on a nullable item. A later tag turns it back on once Biome's type inference handles them.

### Relaxations

| Rule | Scope | Reason |
| --- | --- | --- |
| `noExcessiveLinesPerFunction` | 120 lines in `**/*.tsx` | JSX markup puts one attribute per line under the formatter. |
| `noDefaultExport`, `noMagicNumbers` | off in `**/*.config.{ts,mts,cts,js,mjs,cjs}` | Tools load the config's default export, and ports, timeouts and sizes are configuration. |
| `noConsole`, `noMagicNumbers` | off in `**/scripts/**` | A CLI script prints to the terminal. |
| `noExcessiveLinesPerFunction`, `noMagicNumbers`, `useTopLevelRegex`, `noDefaultExport` | off in tests (`**/*.{test,spec}.{ts,tsx}`, `**/e2e/**`, `**/test/**`) | A `describe` callback holds the whole suite, fixtures are literal data, assertion patterns sit next to the assertion, and test runners load default exports. Tests also declare the Jest globals (`describe`, `it`, `test`, `expect`, `jest` and the hooks). |
| `noDefaultExport`, `noExportedImports` | off in `**/app/**`, `**/emails/**`, `**/email/templates/**`, `**/mdx-components.tsx`, `**/mdx-layout.tsx` in `next-site` and `next-monorepo` | Next, React Email and MDX load the default export, and route files re-export. |
| `noBarrelFile`, `noReExportAll` | off in `packages/*/src/index.ts`, `packages/*/src/*/index.ts`, `packages/*/src/*/server.ts`, `tooling/*/index.ts` in `next-monorepo` | A workspace package's public entry points. A shared feature in `packages/*/src/<feature>/` exposes client-safe code through `index.ts` and server code through `server.ts`. |
| `noBarrelFile`, `noReExportAll` | off in `**/app/**/opengraph-image.tsx`, `**/app/**/twitter-image.tsx`, `**/app/**/icon.tsx`, `**/app/**/apple-icon.tsx` in `next-site` and `next-monorepo` | A Next metadata image route may re-export its sibling, as `twitter-image.tsx` does with `opengraph-image.tsx`. |
| `noConsole` | off in `**/prisma/**` in `next-site` and `next-monorepo` | Seed scripts print progress. |
| `noDefaultExport`, `noMagicNumbers` | off in `**/next-config.ts` in `next-monorepo` | A shared Next config factory, loaded like a config file. |
| `noDefaultExport`, `noExportedImports`, `useFilenamingConvention` | off in `**/app/**` in `expo-app` | Expo Router loads the default export, and its file names are fixed: `_layout.tsx`, `[id].tsx`, `+html.tsx`, `(tabs)`. |

`next-site` and `next-monorepo` read the environment through the `no-private-process-env` grit rule: outside `env.ts`, `keys.ts`, config files, `prisma/`, scripts and tests (and `next-config.ts` in `next-monorepo`), only `process.env.NEXT_PUBLIC_*` and `process.env.NEXT_RUNTIME` may be read directly.

## Formatter and assist

All entry points format the same way: 2 spaces, LF, 100 columns, single quotes in JS and double in JSX, semicolons, no trailing commas, one JSX attribute per line. Assist sorts imports, object and JSON keys and JSX attributes, and `biome check` reports anything unsorted. `next-site` and `next-monorepo` also sort Tailwind classes.

## Features pattern

Code is grouped by domain in `features/<domain>/`, or `packages/<name>/src/<domain>/` in a shared package. Each file and folder has one role, and every entry point enforces the same roles:

```text
features/orders/
  actions/        server actions
  components/     exports components only
  hooks.ts        exports use* hooks only
  queries/        reads
  schemas.ts      exports *Schema only
  constants.ts    values only, CONSTANT_CASE names
  helpers.ts      pure functions: no React, no database client
  server.ts       server code and writes, imports the database client
  tools.ts        exports *Tools only, the only place defineTool is called
  types.ts        types only
```

[docs/features-pattern.md](docs/features-pattern.md) lists every role with the exact paths each rule matches and what each file may contain.

## Strict TypeScript

Extend the strict config from the project's `tsconfig.json`, after the framework's own base:

```json
{
  "extends": ["expo/tsconfig.base.json", "@anstapol/foundation/tsconfig/strict.json"]
}
```

It turns on `strict`, `isolatedModules` and `moduleDetection: force`. It sets no `target`, `module`, `lib`, `jsx` or `paths`; those belong to the framework base. Further flags follow the rule policy: one per tag.

## Install

Add it as a git dependency pinned to a tag, next to Biome:

```bash
pnpm add -D @biomejs/biome@2.6.8 "@anstapol/foundation@github:anstapol/foundation#v1.0.0"
```

A project that imports `@anstapol/foundation/posthog` ships that code, so it adds the package to `dependencies` instead, without `-D`.

Then extend one entry point in the project's root `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.8/schema.json",
  "extends": ["@anstapol/foundation/next-site"],
  "files": {
    "includes": ["**", "!**/*.gen.ts"]
  }
}
```

The package does not set `files`, so each project lists what Biome should read. Run it with `biome check --error-on-warnings .`.

### Where `biome.json` must live

The grit rules are referenced as `./node_modules/@anstapol/foundation/rules/<rule>.grit`. Biome 2.6.8 resolves plugin paths in an extended config from the project's root config, not from the config that declares them. So the root `biome.json` must sit next to a `node_modules` folder that contains this package. In a pnpm workspace, add it to the root `package.json`.

### Moving from `@anstapol/code-rules`

v1.0.0 renames the package and the repository. The config and the rules are the same as in v0.5.0.

1. Replace `"@anstapol/code-rules": "github:anstapol/code-rules#v0.5.0"` with `"@anstapol/foundation": "github:anstapol/foundation#v1.0.0"`. Use `dependencies` if the app imports `/posthog`.
2. Replace `@anstapol/code-rules` with `@anstapol/foundation` in `biome.json`, `tsconfig.json` and any doc that links to the package.
3. Run `pnpm install` and `biome check --error-on-warnings .`.
4. Replace a local list of ignored PostHog exceptions with `createBeforeSend()`. Keep a project-only case as a rule with group `project` ([docs/posthog.md](docs/posthog.md)).

### Moving from v0.1.0

[CHANGELOG.md](CHANGELOG.md) lists what was removed and the changes that can report code that passed v0.1.0.

### Moving from `@anstapol/biome-config`

Replace the dependency with `@anstapol/foundation` and change `extends` from `@anstapol/biome-config/base` to `@anstapol/foundation/typescript`. The `base` entry point no longer exists. Suppression comments keep working: grit rules are still reported as `lint/plugin`.

## Local overrides

Anything in the project's `biome.json` is applied after the entry point.

- `overrides` and `plugins` add to the shared ones.
- Setting a rule replaces the shared setting with all its options. To add one path to `noRestrictedImports`, copy the shared `paths` and `patterns` too, or the shared ones are lost.
- Relax a rule only where the project requires it, for the narrowest file pattern, with a comment saying why.

```json
{
  "extends": ["@anstapol/foundation/next-monorepo"],
  "overrides": [
    {
      "includes": ["packages/assets/src/*.js"],
      "linter": {
        "rules": {
          "suspicious": { "noConsole": "off" }
        }
      }
    }
  ]
}
```

A shared grit rule cannot be switched off for a path in config. Suppress it in the file instead, with a reason:

```ts
// biome-ignore-all lint/plugin/no-private-process-env: this script runs in Node at build time
```

## How the entry points are built

Biome 2.6.8 ignores `extends` inside a config that is itself extended, so `next-monorepo.json` cannot extend `typescript.json`. The sources live in `src/`, and `pnpm build` writes each entry point out flat at the repo root: `src/typescript.json` merged with the type file. `next-site` and `next-monorepo` merge `src/next.json` in between, which holds the Next.js and React rules they share. The merge follows Biome's own: `overrides` and `plugins` add up, a rule set in the type file replaces the shared rule, other objects merge.

Never edit the root `typescript.json`, `next-site.json`, `next-monorepo.json` or `expo-app.json` by hand. `pnpm test` fails when they are stale.

## Add or change a rule

Follow the rule policy: one new rule per tag, after the reference project passes it.

1. For a grit rule, write `rules/<name>.grit`. Each `register_diagnostic` message says what to do instead.
2. Turn it on in `src/typescript.json` if every project should follow it, otherwise in `src/next.json` for every Next.js project, `src/next-monorepo.json` or `src/next-site.json` for one of them, or `src/expo-app.json`. Reference a grit rule as `./node_modules/@anstapol/foundation/rules/<name>.grit`, usually inside an override with `includes`.
3. For a grit rule, add two fixtures laid out as files in a consumer project:
   - `test/cases/<name>/fail/...` must report the rule's message.
   - `test/cases/<name>/pass/...` must lint clean under every entry point that ships the rule.
4. Add the rule name to the entry points it belongs to in `test/run.js`.
5. Run `pnpm build` and `pnpm test`, and add the rule to `CHANGELOG.md`.

## Test

```bash
pnpm install
pnpm test
```

`test/posthog.test.js` runs every PostHog rule against the real messages it drops and the near misses it keeps. Then the test installs this package from its local path into a temporary project and checks that:

- every built entry point parses and loads in Biome;
- `typescript.json` uses the recommended preset and declares the Jest globals in tests;
- an ordinary React component (`className`, a text child, a hook) passes `biome check` under `typescript`, `next-site` and `next-monorepo`, and `biome check --write --unsafe` leaves it unchanged;
- a fire-and-forget call handled with `.catch()` passes under every entry point;
- a small feature with relative imports, the database client in `server.ts` and a page component in a route file passes under every entry point (the route file under `next-site`, `next-monorepo` and `expo-app`);
- `next-site` has the same rules as `next-monorepo` and no workspace paths;
- a helper that imports the database client is reported under every entry point;
- a metadata image route that re-exports its sibling passes under `next-site` and `next-monorepo`, and any other re-export in `app/` is still reported;
- each grit rule's fail fixture reports its message and its pass fixture lints clean under every entry point that ships the rule;
- `@anstapol/foundation/posthog` resolves through the package exports, ships its types and drops a matching exception.

It needs `git` and `pnpm` on the path.

## Release a tag

1. Run `pnpm build` and `pnpm test`.
2. Bump `version` in `package.json`, add the release to `CHANGELOG.md`, and commit both as `chore: release v0.3.0`.
3. Tag and push the tag:

```bash
git tag v0.3.0
git push origin main v0.3.0
```

4. In each project, update the `#v0.3.0` in the dependency and run `pnpm install`.

A change that makes existing code fail lint is a major version. So are removing a PostHog rule and changing the `/posthog` API. A new PostHog rule only drops more, so it is a minor version.
