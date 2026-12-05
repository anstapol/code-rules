# @anstapol/playbook

Shared config for my TypeScript projects: Biome config, grit rules, `tsconfig` presets, the feature taxonomy check and a PostHog exception filter ([docs/posthog.md](docs/posthog.md)).

The web entry points also keep UI code on theme tokens, so each project restyles the shared components by redefining CSS variables ([docs/token-only-colours.md](docs/token-only-colours.md)).

Every entry point enforces the same project structure, the [features pattern](docs/features-pattern.md). Beyond it, the rules are those of one reference Next.js monorepo that passes them with zero diagnostics.

The Biome config needs Biome 2.6.8 exactly. Biome is a peer dependency, so the project installs it.

## Entry points

| Export | File | What it is |
| --- | --- | --- |
| `@anstapol/playbook/typescript` | `typescript.json` | The shared base for any TypeScript project: formatter, assist, the recommended rules plus a named set, and the features pattern. Safe for a plain React app with no Next.js and no React Native. |
| `@anstapol/playbook/next-site` | `next-site.json` | `typescript` plus Next.js for one app at the repo root: `process.env` access, pure helpers without framework I/O, default exports where Next, React Email and MDX load them, Tailwind class sorting, theme tokens only. |
| `@anstapol/playbook/next-monorepo` | `next-monorepo.json` | `typescript` plus Next.js and Turborepo: `process.env` access, pure helpers without framework I/O, default exports where Next, React Email and MDX load them, workspace package entry points, Tailwind class sorting, theme tokens only. |
| `@anstapol/playbook/tanstack` | `tanstack.json` | `typescript` plus TanStack Start, for an admin or a site: GET server functions only in `queries`, POST only in `mutations`, none elsewhere, no request I/O in helpers, theme tokens only. In a monorepo, the app extends it from its own nested `biome.json`. |
| `@anstapol/playbook/expo-app` | `expo-app.json` | `typescript` plus Expo and React Native: raw text outside `<Text>`, Expo Router file names and default exports, no `react-native` in helpers, `Pressable` roles, lucide imports by path. |
| `@anstapol/playbook/tsconfig/strict.json` | `tsconfig/strict.json` | Every type-checking rule: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `isolatedModules`, `moduleDetection: force`. Extend it alone only next to a framework base such as `expo/tsconfig.base`. |
| `@anstapol/playbook/tsconfig/base.json` | `tsconfig/base.json` | `strict` plus the environment: ES2022, ESNext modules, bundler resolution, DOM and Node types. |
| `@anstapol/playbook/tsconfig/nextjs.json` | `tsconfig/nextjs.json` | `base` for a Next.js app. |
| `@anstapol/playbook/tsconfig/react-library.json` | `tsconfig/react-library.json` | `base` for a package with React components. |
| `@anstapol/playbook/conventions` | `conventions/index.js` | `checkFeatures({ profile })` and `checkAppRoutes()` check the folder layout of the [features pattern](docs/features-pattern.md) from a test. Each profile accepts the shared roles plus its own write role. |
| `@anstapol/playbook/posthog` | `posthog/index.js` | `createBeforeSend()` for PostHog's `before_send`. |

A project extends one Biome entry point. `next-site`, `next-monorepo`, `tanstack` and `expo-app` already contain all of `typescript`. `next-monorepo` is `next-site` plus the workspace parts: package entry points and a shared `next-config.ts`.

## Rule policy

- The base is Biome's `recommended` preset plus a named list of rules at `error`, the same set the reference project runs. Nothing in this package reports code that the reference project accepts.
- Tightening happens one step at a time. A later tag turns on one rule or one compiler flag, and the reference project fixes its code in the same cycle. A tag never adds several at once.
- Structure is the same in every entry point. `next-site`, `next-monorepo`, `tanstack` and `expo-app` add only what their framework needs, never a different layout. The one difference is the write role each profile adds: `actions` in Next, `mutations` in TanStack Start.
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

### Theme tokens only

`tanstack`, `next-site` and `next-monorepo` run the `token-only-colours` grit rule on `.ts`, `.tsx`, `.js` and `.jsx` files. It reports a Tailwind palette colour (`bg-red-500`, `text-white`, `hover:border-zinc-200/50`), a literal colour in an arbitrary value (`bg-[#171717]`, `text-[rgb(23_23_23)]`), and a hex or colour function in a colour property or SVG paint prop (`style={{ color: '#fff' }}`, `fill="#000"`). Token utilities such as `bg-primary`, `text-primary-foreground` and `bg-destructive/10` pass, and so do `transparent`, `currentColor`, `inherit` and `var(--token)`. CSS files are out of scope: that is where the tokens are defined. `expo-app` does not run it, since React Native defines its tokens in TypeScript.

```tsx
<div className="bg-white text-zinc-900" />           // reported
<div className="bg-background text-foreground" />    // passes
```

It skips tests, config files, scripts, `prisma/` and email templates (`**/emails/**`, `**/email/templates/**`), and in Next the metadata image routes and `app/**/manifest.ts`. A brand logo or a fixed chart series keeps its colour with `// biome-ignore lint/plugin/token-only-colours: <reason>`. [docs/token-only-colours.md](docs/token-only-colours.md) lists every pattern, what the rule cannot see, and the escape.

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
  "extends": ["expo/tsconfig.base.json", "@anstapol/playbook/tsconfig/strict.json"]
}
```

It holds every type-checking rule (see the entry points table) and sets no `target`, `module`, `lib`, `jsx` or `paths`; those belong to the framework base. Projects without one extend `tsconfig/nextjs.json` or `tsconfig/react-library.json` instead, which add the environment on top of it.

## Install

Add it as a git dependency pinned to a tag, next to Biome:

```bash
pnpm add -D @biomejs/biome@2.6.8 "@anstapol/playbook@github:anstapol/playbook#v3.0.0"
```

Use `dependencies` instead of `-D` if the app imports `/posthog`.

Then extend one entry point in the project's root `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.8/schema.json",
  "extends": ["@anstapol/playbook/next-site"],
  "files": {
    "includes": ["**", "!**/*.gen.ts"]
  }
}
```

The package does not set `files`, so each project lists what Biome should read. Run it with `biome check --error-on-warnings .`.

### Where `biome.json` must live

The grit rules are referenced as `./node_modules/@anstapol/playbook/rules/<rule>.grit`. Biome 2.6.8 resolves plugin paths in an extended config from the project's root config, not from the config that declares them. So the root `biome.json` must sit next to a `node_modules` folder that contains this package. In a pnpm workspace, add it to the root `package.json`.

## Local overrides

Anything in the project's `biome.json` is applied after the entry point.

- `overrides` and `plugins` add to the shared ones.
- Setting a rule replaces the shared setting with all its options. To add one path to `noRestrictedImports`, copy the shared `paths` and `patterns` too, or the shared ones are lost.
- Relax a rule only where the project requires it, for the narrowest file pattern, with a comment saying why.

```json
{
  "extends": ["@anstapol/playbook/next-monorepo"],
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
2. Turn it on in `src/typescript.json` if every project should follow it, otherwise in `src/next.json` for every Next.js project, `src/next-monorepo.json` or `src/next-site.json` for one of them, or `src/expo-app.json`. Reference a grit rule as `./node_modules/@anstapol/playbook/rules/<name>.grit`, usually inside an override with `includes`.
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

`test/posthog.test.js` and `test/conventions.test.js` test the PostHog rules and the taxonomy. Then the test installs this package from its local path into a temporary project and checks that:

- every built entry point parses and loads in Biome;
- `typescript.json` uses the recommended preset and declares the Jest globals in tests;
- an ordinary React component (`className`, a text child, a hook) passes `biome check` under `typescript`, `next-site` and `next-monorepo`, and `biome check --write --unsafe` leaves it unchanged;
- a fire-and-forget call handled with `.catch()` passes under every entry point;
- a small feature with relative imports, the database client in `server.ts` and a page component in a route file passes under every entry point (the route file under `next-site`, `next-monorepo` and `expo-app`);
- `next-site` has the same rules as `next-monorepo` and no workspace paths;
- a helper that imports the database client is reported under every entry point;
- a metadata image route that re-exports its sibling passes under `next-site` and `next-monorepo`, and any other re-export in `app/` is still reported;
- each grit rule's fail fixture reports every message the rule has and its pass fixture lints clean under every entry point that ships the rule;
- every line of the `token-only-colours` fail fixture that holds a string reports, so each pattern is covered, not just one;
- `/posthog`, `/conventions` and the `tsconfig` presets resolve.

It needs `git` and `pnpm` on the path.

## Release a tag

1. Run `pnpm build` and `pnpm test`.
2. Bump `version` in `package.json`, add the release to `CHANGELOG.md`, and commit both as `chore: release v1.1.0`.
3. Tag and push the tag:

```bash
git tag v1.1.0
git push origin main v1.1.0
```

4. In each project, update the `#v1.1.0` in the dependency and run `pnpm install`.

A change that makes existing code fail lint or typecheck, or changes an exported API, is a major version. Release tags are protected: a published tag never moves.
