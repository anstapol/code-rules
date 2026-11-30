# PostHog exception filter

`@anstapol/foundation/posthog` drops exceptions that say nothing about the app before they reach PostHog. Every project uses the same list, so a new kind of noise is fixed once, in this package, and reaches every project with the next tag. Argus reads the same list, so its `errors` bot also leaves out events that were captured before a project upgraded.

It is plain JavaScript with types and no dependencies, and runs in the browser, in Node and in React Native.

## Use it

posthog-js:

```ts
import { createBeforeSend } from '@anstapol/foundation/posthog';

posthog.init(key, {
  before_send: createBeforeSend(),
  capture_exceptions: true
});
```

posthog-node, where the option has the same name:

```ts
import { createBeforeSend } from '@anstapol/foundation/posthog';

const posthog = new PostHog(key, { before_send: createBeforeSend() });
```

posthog-react-native takes the same `before_send` option.

Each SDK also takes an array, so a project that needs its own `before_send` passes `[createBeforeSend(), mine]`.

Install the package as a dependency, not a dev dependency, because the app ships this code:

```bash
pnpm add "@anstapol/foundation@github:anstapol/foundation#v1.0.0"
```

## How a rule matches

A rule drops an `$exception` event when one exception in its `$exception_list` matches every pattern the rule sets:

- `type`: the exception type, such as `TypeError`.
- `message`: the exception value, the text after the type.
- `url`: the file of the frame closest to the throw, skipping `<anonymous>` and `[native code]`.

Events from an SDK without `$exception_list` are read from `$exception_type` and `$exception_message`. Other events pass through untouched.

## The rules

| Group | Rule | Drops |
| --- | --- | --- |
| `browser` | `script-error` | `Script error.`: a cross-origin script threw and the browser hid the rest. |
| `browser` | `resize-observer` | `ResizeObserver loop completed with undelivered notifications.` and `ResizeObserver loop limit exceeded`. |
| `browser` | `media-play-interrupted` | `The play() request was interrupted…` |
| `extension` | `extension-frame` | Anything thrown from a `chrome-extension://`, `moz-extension://`, `safari-web-extension://` or `chrome://` file. |
| `extension` | `wallet-extension` | Wallet extensions redefining `window.ethereum` or `window.solana`. |
| `extension` | `ad-blocker` | Google Tag Manager throwing on an ad blocker's stub. |
| `extension` | `extension-context` | `Extension context invalidated`, `can't access dead object`, `Permission denied to access property`. |
| `in-app-browser` | `android-webview-bridge` | `Java object is gone` from Facebook, Instagram and TikTok in-app browsers. |
| `in-app-browser` | `injected-webview-script` | Scripts of Chrome and Firefox on iOS and the Google and Instagram apps: `window.webkit.messageHandlers`, `__firefox__`, `_gCrWeb`. |
| `in-app-browser` | `ios-translate` | `undefined is not an object (evaluating 'a.L')` from Chrome on iOS translation. |
| `in-app-browser` | `cefsharp` | `Object Not Found Matching Id:…, MethodName:simulateEvent` from CefSharp. |
| `framework` | `next-control-flow` | `NEXT_REDIRECT`, `NEXT_NOT_FOUND`, `NEXT_HTTP_ERROR_FALLBACK;404`: thrown on purpose by `redirect()` and `notFound()`. |
| `framework` | `abort-error`, `abort-message` | Work an `AbortController` cancelled on purpose. |
| `network` | `network-error` | `TypeError` with `Failed to fetch`, `Load failed`, `NetworkError when attempting to fetch resource.` or `Network request failed`. |

The seed list is Sentry's default inbound filters (`DEFAULT_IGNORE_ERRORS` in sentry-javascript and the browser extension filter in Relay), plus what the projects' own filters dropped.

`network-error` also hides a client request to the app's own API that failed. That is a deliberate trade: in the browser it is almost always the connection, an ad blocker or a navigation, and an outage of the API shows in its server errors.

## Change the rules for one project

`createBeforeSend` takes the rule list. Start from `EXCEPTION_RULES` so the shared rules keep updating:

```ts
import { createBeforeSend, EXCEPTION_RULES } from '@anstapol/foundation/posthog';

const rules = [
  ...EXCEPTION_RULES.filter((rule) => rule.group !== 'network'),
  {
    group: 'project',
    id: 'map-tiles',
    message: /^Map tiles timed out$/,
    reason: 'The map vendor times out under load and the map retries.'
  }
];

posthog.init(key, { before_send: createBeforeSend(rules) });
```

A project rule that would help every project belongs in this package instead.

## What goes in the shared list

A rule belongs here when the exception says nothing about the app's code in any project: the browser, an extension, an in-app browser or the framework produced it, or it is a connection the app could not have kept.

These never go in, because they are bugs the app can fix:

- Hydration errors (React `#418`, `#423`, `#425`). A date formatted in the visitor's locale or `Date.now()` in render causes most of them.
- Server Component errors (React `#441`). The digest in the server logs names the cause.
- `ChunkLoadError` and failed dynamic imports. They mean a deploy removed files that open pages still need.
- Anything thrown from the app's own files.

## Add a rule

1. Add it to `EXCEPTION_RULES` in `posthog/index.js` with an `id`, its `group`, a `reason` that says why nothing can be done about it, and anchored patterns. Match the whole message where the browser's wording is fixed, so a real error that only starts the same way is kept.
2. Add the real captured messages to `DROPPED` in `test/posthog.test.js`, and a near miss that must be kept to `KEPT`.
3. Add it to the table above and to `CHANGELOG.md`, then release a tag.

A new rule only drops more, so it is a minor version. Removing a rule or changing the API is a major one.
