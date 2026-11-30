# PostHog exception filter

`@anstapol/foundation/posthog` drops exceptions that say nothing about the app: browser noise, extensions, in-app browsers, framework control flow and dropped connections. The rules are in [`posthog/index.js`](../posthog/index.js), seeded from Sentry's default inbound filters.

Install it in `dependencies`, since the app ships it.

```ts
import { createBeforeSend } from '@anstapol/foundation/posthog';

posthog.init(key, { before_send: createBeforeSend() });
```

The same option works in posthog-node and posthog-react-native.

## Override or extend

```ts
// extend
createBeforeSend({ rules: (defaults) => [...defaults, myRule] });
// remove some
createBeforeSend({ rules: (defaults) => defaults.filter((rule) => rule.group !== 'network') });
// replace
createBeforeSend({ rules: [myRule] });
```

A rule has an `id`, a `group`, a `reason`, and `type`, `message` or `url` patterns (`url` is the file of the frame closest to the throw). It drops an event when one exception in `$exception_list` matches all of the patterns it sets.

## Never add

These are bugs in the app: hydration errors (React #418, #423, #425), Server Component errors (#441), `ChunkLoadError`, and anything thrown from the app's own files.
