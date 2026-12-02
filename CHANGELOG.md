# Changelog

## v1.1.0

- Biome entry point `tanstack` for TanStack Start apps: `typescript` plus server functions placed by role. GET server functions live in a feature's `queries`, POST ones in its `mutations`, and none anywhere else. Helpers may not import `@tanstack/react-start/server`.
- `mutations` joins the role files and folders. The lint rules keep each framework on its own write role: server actions in Next's `actions`, POST server functions in TanStack Start's `mutations`.

## v1.0.0

- Biome entry points `typescript`, `next-site`, `next-monorepo` and `expo-app`, with grit rules for the [features pattern](docs/features-pattern.md).
- `tsconfig/strict.json` with every type-checking rule, and the `base`, `nextjs` and `react-library` presets on top of it.
- `@anstapol/playbook/conventions`: `checkFeatures()` and `checkAppRoutes()` check the folder layout of the features pattern from a test.
- `@anstapol/playbook/posthog`: `createBeforeSend()` drops exception noise before it reaches PostHog.
