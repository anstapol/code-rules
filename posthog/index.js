// Exceptions that say nothing about the app: browser noise, browser
// extensions, in-app browsers, framework control flow and dropped
// connections. Seeded from Sentry's default inbound filters
// (sentry-javascript eventFilters.ts, relay-filter browser_extensions.rs) and
// from what the projects' own PostHog filters dropped.
// docs/posthog.md says what may and may not go in this list.

const EXTENSION_URL =
  /^(?:chrome|moz|safari(?:-web)?|ms-browser)-extension:\/\/|^chrome:\/\/|webkit-masked-url/;

export const EXCEPTION_RULES = [
  {
    group: 'browser',
    id: 'script-error',
    message: /^(?:Javascript error: )?Script error\.?(?: on line 0)?$/,
    reason:
      'A cross-origin script threw, and the browser hides its message and stack, so nothing in it can be acted on.'
  },
  {
    group: 'browser',
    id: 'resize-observer',
    message: /^ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)\.?$/,
    reason:
      'A ResizeObserver callback resized what it observes, and the browser delivers the rest next frame. Nothing breaks.'
  },
  {
    group: 'browser',
    id: 'media-play-interrupted',
    message: /^The play\(\) request was interrupted/,
    reason: 'A pause() or a removed element cut off a play() call. The media element still works.'
  },
  {
    group: 'extension',
    id: 'extension-frame',
    reason: 'The code that threw is a browser extension, not the app.',
    url: EXTENSION_URL
  },
  {
    group: 'extension',
    id: 'wallet-extension',
    message:
      /Cannot redefine property: (?:window\.)?(?:solana|ethereum)|Cannot set property (?:ethereum|solana) of #<Window>|can't redefine non-configurable property "solana"|window\.ethereum/,
    reason: 'A crypto wallet extension injects a script that redefines window.ethereum or window.solana.'
  },
  {
    group: 'extension',
    id: 'ad-blocker',
    message: /Cannot redefine property: googletag|vv\(\)\.getRestrictions is not a function/,
    reason: 'An ad blocker stubs Google Tag Manager, and the tag script throws on the stub.'
  },
  {
    group: 'extension',
    id: 'extension-context',
    message:
      /Extension context invalidated|can't access dead object|Permission denied to access property |webkit-masked-url:/,
    reason: 'An extension touched the page after it was reloaded or reached for a DOM node that is gone.'
  },
  {
    group: 'in-app-browser',
    id: 'android-webview-bridge',
    message: /Java object is gone$|Java exception was raised during method invocation$/,
    reason:
      "The Android WebView of an in-app browser (Facebook, Instagram, TikTok) collected its JavaScript bridge while the page ran."
  },
  {
    group: 'in-app-browser',
    id: 'injected-webview-script',
    message:
      /window\.webkit\.messageHandlers|__firefox__|_gCrWeb|Can't find variable: (?:gmo|_AutofillCallbackHandler)/,
    reason:
      'A script the browser app injects (Chrome or Firefox on iOS, the Google and Instagram apps) looked for its native bridge.'
  },
  {
    group: 'in-app-browser',
    id: 'ios-translate',
    message: /^undefined is not an object \(evaluating 'a\.[A-Z]'\)$/,
    reason: 'The page translation script of Chrome on iOS threw on its own minified code.'
  },
  {
    group: 'in-app-browser',
    id: 'cefsharp',
    message: /Object Not Found Matching Id:\d+, MethodName:simulateEvent/,
    reason: 'CefSharp, a .NET app that embeds Chromium, called into the page and lost its own object.'
  },
  {
    group: 'framework',
    id: 'next-control-flow',
    message: /^NEXT_(?:REDIRECT|NOT_FOUND|HTTP_ERROR_FALLBACK)\b/,
    reason:
      'redirect(), notFound(), forbidden() and unauthorized() throw these on purpose, and Next.js handles them.'
  },
  {
    group: 'framework',
    id: 'abort-error',
    reason: 'An AbortController cancelled the work on purpose, usually because the user navigated away.',
    type: /^AbortError$/
  },
  {
    group: 'framework',
    id: 'abort-message',
    message:
      /^(?:The user aborted a request|signal is aborted without reason|The operation was aborted|Fetch is aborted)\.?\s*$/,
    reason: 'An AbortController cancelled the work on purpose, reported without the AbortError type.'
  },
  {
    group: 'network',
    id: 'network-error',
    message:
      /^(?:Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.|Network request failed)(?: \(.+\))?$/,
    reason:
      'The browser lost the connection, an ad blocker refused the request, or a navigation cut it off. An outage of the API itself still shows in its server errors.',
    type: /^TypeError$/
  }
];

const NO_URL = new Set(['', '<anonymous>', '[native code]']);

function text(value) {
  return typeof value === 'string' ? value : '';
}

// The file of the frame closest to the throw: the last frame with a real one.
function topUrl(exception) {
  const frames = exception.stacktrace?.frames;
  if (!Array.isArray(frames)) {
    return '';
  }
  // A plain loop: this runs in every browser that loads the app.
  for (let index = frames.length - 1; index >= 0; index -= 1) {
    const frame = frames[index];
    const url = text(frame?.filename) || text(frame?.source);
    if (!NO_URL.has(url)) {
      return url;
    }
  }
  return '';
}

function matches(rule, exception) {
  if (!(rule.type || rule.message || rule.url)) {
    return false;
  }
  return (
    (!rule.type || rule.type.test(text(exception.type))) &&
    (!rule.message || rule.message.test(text(exception.value))) &&
    (!rule.url || rule.url.test(topUrl(exception)))
  );
}

export function matchException(exceptions, rules = EXCEPTION_RULES) {
  if (!Array.isArray(exceptions)) {
    return;
  }
  const list = exceptions.filter((exception) => typeof exception === 'object' && exception !== null);
  return rules.find((rule) => list.some((exception) => matches(rule, exception)));
}

// $exception_list, or the type and message of an SDK that predates it.
function exceptionsOf(properties) {
  if (Array.isArray(properties?.$exception_list)) {
    return properties.$exception_list;
  }
  return [{ type: properties?.$exception_type, value: properties?.$exception_message }];
}

export function createBeforeSend(rules = EXCEPTION_RULES) {
  return (event) => {
    if (event?.event !== '$exception') {
      return event;
    }
    return matchException(exceptionsOf(event.properties), rules) ? null : event;
  };
}
