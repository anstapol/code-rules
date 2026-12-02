# Changelog

## v2.0.0

- Biome entry point `tanstack` for TanStack Start apps: `typescript` plus server functions placed by role. GET server functions live in a feature's `queries`, POST ones in its `mutations`, and none anywhere else. Helpers may not import `@tanstack/react-start/server`.
- Breaking: `checkFeatures()` takes a required `profile`, the Biome entry point the workspace extends. Roles are `BASE_ROLES`, shared by every profile, plus `PROFILE_ROLES[profile]`: `actions` for `next-site` and `next-monorepo`, `mutations` for `tanstack`. `ROLE_FILES` and `ROLE_DIRS` are replaced by `BASE_ROLES`, `PROFILE_ROLES` and `rolesFor(profile)`.

## v1.0.0

- Biome entry points `typescript`, `next-site`, `next-monorepo` and `expo-app`, with grit rules for the [features pattern](docs/features-pattern.md).
- `tsconfig/strict.json` with every type-checking rule, and the `base`, `nextjs` and `react-library` presets on top of it.
- `@anstapol/playbook/conventions`: `checkFeatures()` and `checkAppRoutes()` check the folder layout of the features pattern from a test.
- `@anstapol/playbook/posthog`: `createBeforeSend()` drops exception noise before it reaches PostHog.
