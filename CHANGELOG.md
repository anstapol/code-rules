# Changelog

## v2.0.0

`tsconfig/strict.json`, and so every preset, turns on five more checks. Code that passed v1 can fail to typecheck:

- `noUncheckedIndexedAccess`: `list[0]` and `record[key]` may be `undefined`. Check them, use `.at()` with a fallback, or destructure with a default.
- `erasableSyntaxOnly`: no `enum`, `namespace` or `constructor(public x)`. Use an `as const` object with a derived type, and declare fields.
- `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`.

`base.json` no longer sets `esModuleInterop`; TypeScript 6 and later always use it.

## v1.1.1

- `checkAppRoutes()` allows `global-not-found`, the App Router's root 404 file.

## v1.1.0

- `tsconfig/base.json`, `tsconfig/nextjs.json` and `tsconfig/react-library.json` on top of `strict.json`, for apps and packages to extend directly.
- `@anstapol/playbook/conventions`: `checkFeatures()` and `checkAppRoutes()` check the folder layout of the features pattern from a test.

## v1.0.0

- Renamed from `@anstapol/code-rules`. The Biome and TypeScript config is unchanged.
- New `@anstapol/playbook/posthog`: `createBeforeSend()` for PostHog's `before_send`, with default `EXCEPTION_RULES` that each app can extend, trim or replace.
- Biome is an optional peer dependency.

## v0.5.0

### Rules

- `noUnnecessaryConditions` is off. Biome 2.6.8 infers types narrower than TypeScript does and reports conditions that can go either way: a field that starts at the literal `0` and is incremented, `item?.cents ?? 0` where the item is nullable, and a property only some array elements set. The reference project has four of these and no real violation left. A later tag turns the rule back on by itself once Biome's inference handles these cases.
- `useNamingConvention` no longer strips the `T` from a type parameter that is plain PascalCase. v0.4.1 read `Type` as the prefix `T` plus `ype` and reported it, along with `Target` and `Tag`. `TData` still passes and `k` is still reported.

A `biome-ignore lint/suspicious/noUnnecessaryConditions` comment is now unused, and `--error-on-warnings` fails on it. Delete the comment.

## v0.4.1

### Rules

- `useNamingConvention` allows a `T` prefix on type parameters, as in `TData` and `TFieldValues`. Biome 2.6 reports these names under `strictCase` because `T` and the next letter are two consecutive capitals, while Biome 2.5.15 accepted them. The rest of the name must still be PascalCase, so `k` is still reported.

This only relaxes a rule, so code that passed v0.4.0 still passes.

## v0.4.0

Needs Biome 2.6.8 exactly. Biome 2.6 rejects the v0.3.0 config, so a project on Biome 2.6 must use this tag, and a project on Biome 2.5.15 must stay on v0.3.0.

### Rules

- `useSortedClasses` is now `useTailwindSortedClasses`, its Biome 2.6 name. `next-site` and `next-monorepo` keep it at `error` with the safe fix.
- Biome 2.6 moved `noReactNativeRawText` from `nursery` to `correctness` and made it recommended, so it fired on plain web JSX. The base turns it off, and `expo-app` turns it on at `error` as before.

## v0.3.0

### Entry points

- New `next-site` entry point for a single Next.js app at the repo root, with `app/` and `features/` and no workspace packages. It has every Next.js and React rule of `next-monorepo`: `no-private-process-env`, Next imports banned in helpers, default exports in `app/`, email templates and MDX files, `noConsole` off in `prisma/`, Tailwind class sorting and the Tailwind CSS parser. It leaves out the workspace package barrels (`packages/*`, `tooling/*`) and the shared `next-config.ts`, which `no-private-process-env` also no longer skips there.
- The features pattern is the same as in every other entry point.
- The shared Next.js rules live in `src/next.json`. `next-monorepo` and `next-site` both build from it. `next-monorepo.json` has the same rules as in v0.2.0, with its overrides in a different order.

### Rules

- `next-site` and `next-monorepo` turn off `noBarrelFile` and `noReExportAll` in Next metadata image routes: `**/app/**/opengraph-image.tsx`, `**/app/**/twitter-image.tsx`, `**/app/**/icon.tsx` and `**/app/**/apple-icon.tsx`. A `twitter-image.tsx` that re-exports its `opengraph-image.tsx` now passes.

This only relaxes rules, so code that passed v0.2.0 still passes.

## v0.2.0

The config now matches one reference Next.js monorepo, which passes it with zero diagnostics, plus the features pattern in the shared base. Maximum strictness is replaced by a policy of tightening one rule or compiler flag per tag.

### Rules

- The base uses Biome's `recommended` preset plus a named list of rules, instead of every stable rule at `error`. Every other rule is no longer on, including `noImplicitBoolean`, `useExportsLast`, `noAwaitInLoops`, `noVoid`, `useNumericSeparators`, `noUndeclaredVariables`, `noEnum`, `noContinue` and `noExcessiveLinesPerFile`.
- Options follow the reference project: cognitive complexity 15 (was 10), `noConsole` allows `console.error` and `console.warn`, and the other rules use Biome's default options.
- `noProcessEnv`, `noProcessGlobal`, `noNodejsModules` and `noUndeclaredEnvVars` are off. `next-monorepo` keeps `no-private-process-env`.
- Assist sorts imports, keys and JSX attributes. It no longer sorts interface members or CSS properties, or removes duplicate classes.
- No `lodash`, `underscore`, `dayjs` or `moment` ban. The only global import ban is `memo`, `useCallback` and `useMemo`.
- `useAwait` is no longer relaxed in server actions.
- The ban on `../` imports and the rule that only `db/`, `database/` and repositories may import the database client are removed from every entry point.

### Features pattern

- The same features pattern applies in every entry point and lives in `typescript`.
- Role rules match by path inside a feature: `**/features/**/<file>` and `**/src/*/<file>`. `types/**` is no longer a role folder. `constants.ts` still counts anywhere.
- `useComponentExportOnlyModules` applies only to `**/features/*/components/**` and `**/src/*/components/**`.
- Helpers and `tools.ts` may not import the database client: `@prisma/client`, `drizzle-orm`, `expo-sqlite` or `@*/database/client`.

### Entry points

- `next-monorepo` also allows barrel files in workspace package entry points, default exports in email templates and MDX files, `noConsole` in `prisma/`, and treats `next-config.ts` like a config file. `no-private-process-env` skips config files, `next-config.ts`, `prisma/`, scripts and tests.
- `expo-app` keeps only Expo and React Native rules: `noReactNativeRawText`, Expo Router file names and default exports, no `react-native` in helpers, `pressable-role` and `lucide-by-path`.
- Tests declare the Jest globals.
- `docs/features-pattern.md` documents every role, the paths each rule matches and what each file may contain. It ships in the package.

### Removed grit rules

`routes-only`, `no-raw-colors`, `no-raw-numbers`, `no-raw-primitives`, `danger-in-kit`, `no-inline-styles` and `one-primary-action` are no longer in the package. A project that wants one keeps its own copy.

### Formatter

- Line width is 100 columns, up from 80.
- `formatter.expand`, `arrowParentheses`, `bracketSameLine`, `quoteProperties`, `operatorLinebreak`, `formatWithErrors`, `useEditorconfig` and the CSS formatter settings are no longer set, so Biome's defaults apply.

### TypeScript

`tsconfig/strict.json` keeps `strict`, `isolatedModules` and `moduleDetection: force`. These flags are removed: `allowUnreachableCode: false`, `allowUnusedLabels: false`, `checkJs`, `erasableSyntaxOnly`, `exactOptionalPropertyTypes`, `forceConsistentCasingInFileNames`, `noFallthroughCasesInSwitch`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`, `noUncheckedIndexedAccess`, `noUncheckedSideEffectImports`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`.

### Can report code that passed v0.1.0

- Lines up to 100 columns are joined by the formatter. Run `biome check --write`.
- `useLiteralKeys` is on again through `recommended`. Its fix is unsafe: `biome check --write --unsafe`.
- `useAwait` reports a server action with nothing to await.
- A `tools.ts` that imports the database client is reported, and so is a helper that imports `drizzle-orm`, `expo-sqlite` or `@prisma/client`.

## v0.1.0

First release: `typescript`, `next-monorepo` and `expo-app` Biome entry points with every stable rule at `error`, grit rules and `tsconfig/strict.json`.
