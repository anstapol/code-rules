# Changelog

## v1.0.0

- Biome entry points `typescript`, `next-site`, `next-monorepo` and `expo-app`, with grit rules for the [features pattern](docs/features-pattern.md).
- `tsconfig/strict.json` with every type-checking rule, and the `base`, `nextjs` and `react-library` presets on top of it.
- `@anstapol/playbook/conventions`: `checkFeatures()` and `checkAppRoutes()` check the folder layout of the features pattern from a test.
- `@anstapol/playbook/posthog`: `createBeforeSend()` drops exception noise before it reaches PostHog.
