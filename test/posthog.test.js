// Every rule drops the real messages it was written for and keeps real app
// errors. Messages are copied from captured PostHog events.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBeforeSend, EXCEPTION_RULES, matchException } from '../posthog/index.js';

const exception = (type, value, frames) => ({
  event: '$exception',
  properties: {
    $exception_list: [{ stacktrace: frames ? { frames } : undefined, type, value }]
  }
});

const DROPPED = {
  'abort-error': [['AbortError', 'The operation was aborted.']],
  'abort-message': [
    ['Error', 'The user aborted a request.'],
    ['Error', 'signal is aborted without reason']
  ],
  'ad-blocker': [['TypeError', 'Cannot redefine property: googletag']],
  'android-webview-bridge': [['Error', 'Error invoking postMessage: Java object is gone']],
  cefsharp: [
    [
      'Error',
      'Non-Error promise rejection captured with value: Object Not Found Matching Id:3, MethodName:simulateEvent, ParamCount:1'
    ]
  ],
  'extension-context': [['Error', 'Extension context invalidated.']],
  'injected-webview-script': [
    ['TypeError', "undefined is not an object (evaluating 'window.webkit.messageHandlers')"],
    ['ReferenceError', "Can't find variable: __firefox__"]
  ],
  'ios-translate': [['TypeError', "undefined is not an object (evaluating 'a.L')"]],
  'media-play-interrupted': [
    ['AbortError', 'The play() request was interrupted by a call to pause().'],
    ['Error', 'The play() request was interrupted because the media was removed from the document.']
  ],
  'network-error': [
    ['TypeError', 'Failed to fetch'],
    ['TypeError', 'Load failed'],
    ['TypeError', 'NetworkError when attempting to fetch resource.'],
    ['TypeError', 'Failed to fetch (api.example.com)']
  ],
  'next-control-flow': [
    ['Error', 'NEXT_REDIRECT'],
    ['Error', 'NEXT_HTTP_ERROR_FALLBACK;404'],
    ['Error', 'NEXT_NOT_FOUND']
  ],
  'resize-observer': [
    ['Error', 'ResizeObserver loop completed with undelivered notifications.'],
    ['Error', 'ResizeObserver loop limit exceeded']
  ],
  'script-error': [
    ['Error', 'Script error.'],
    ['Error', 'Script error'],
    ['Error', 'Javascript error: Script error. on line 0']
  ],
  'wallet-extension': [
    ['TypeError', 'Cannot redefine property: ethereum'],
    ['TypeError', 'Cannot redefine property: window.ethereum'],
    ['TypeError', 'Cannot set property ethereum of #<Window> which has only a getter'],
    ['TypeError', 'can\'t redefine non-configurable property "solana"']
  ]
};

const KEPT = [
  [
    'Error',
    'Minified React error #418; visit https://react.dev/errors/418?args[]=text&args[]= for the full message'
  ],
  ['Error', 'Minified React error #441; visit https://react.dev/errors/441 for the full message'],
  ['TypeError', "Cannot read properties of undefined (reading 'id')"],
  ['ChunkLoadError', 'Loading chunk 123 failed.'],
  ['Error', 'Failed to fetch the dashboard: 500'],
  ['SyntaxError', 'Failed to fetch'],
  ['PrismaClientKnownRequestError', 'Invalid `prisma.offer.findMany()` invocation: Client network socket disconnected'],
  ['Error', 'Script error in checkout']
];

describe('EXCEPTION_RULES', () => {
  it('have unique ids, a reason and a pattern each', () => {
    const ids = EXCEPTION_RULES.map((rule) => rule.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const rule of EXCEPTION_RULES) {
      assert.ok(rule.reason.length > 20, rule.id);
      assert.ok(rule.type || rule.message || rule.url, rule.id);
    }
  });

  it('each have a test case', () => {
    const tested = new Set([...Object.keys(DROPPED), 'extension-frame']);
    assert.deepEqual(
      EXCEPTION_RULES.map((rule) => rule.id).filter((id) => !tested.has(id)),
      []
    );
  });
});

describe('matchException', () => {
  for (const [id, cases] of Object.entries(DROPPED)) {
    for (const [type, value] of cases) {
      it(`${id} drops ${type}: ${value}`, () => {
        assert.equal(matchException([{ type, value }])?.id, id);
      });
    }
  }

  for (const [type, value] of KEPT) {
    it(`keeps ${type}: ${value}`, () => {
      assert.equal(matchException([{ type, value }]), undefined);
    });
  }

  it('drops an error thrown in an extension, by its top frame', () => {
    const frames = [
      { filename: 'https://example.com/_next/static/chunks/app.js' },
      { filename: 'chrome-extension://abcdef/content.js' }
    ];
    assert.equal(matchException([{ stacktrace: { frames }, type: 'TypeError', value: 'x is not a function' }])?.id, 'extension-frame');
  });

  it('skips anonymous frames when it looks for the top one', () => {
    const frames = [{ filename: 'moz-extension://abcdef/inject.js' }, { filename: '<anonymous>' }];
    assert.equal(matchException([{ stacktrace: { frames }, value: 'boom' }])?.id, 'extension-frame');
  });

  it('keeps an app error that passed through an extension frame', () => {
    const frames = [
      { filename: 'chrome-extension://abcdef/content.js' },
      { filename: 'https://example.com/_next/static/chunks/app.js' }
    ];
    assert.equal(matchException([{ stacktrace: { frames }, value: 'boom' }]), undefined);
  });

  it('matches a cause further down the list', () => {
    const list = [
      { type: 'Error', value: 'Saving failed' },
      { type: 'TypeError', value: 'Failed to fetch' }
    ];
    assert.equal(matchException(list)?.id, 'network-error');
  });

  it('needs type and message on the same exception', () => {
    const list = [
      { type: 'TypeError', value: 'x is undefined' },
      { type: 'Error', value: 'Failed to fetch' }
    ];
    assert.equal(matchException(list), undefined);
  });

  it('reads nothing from input that is not a list', () => {
    assert.equal(matchException(undefined), undefined);
    assert.equal(matchException('Script error.'), undefined);
    assert.equal(matchException([null, 3]), undefined);
  });

  it('takes a project its own rules', () => {
    const rules = [
      ...EXCEPTION_RULES.filter((rule) => rule.group !== 'network'),
      { group: 'project', id: 'map-tiles', message: /^Map tiles timed out$/, reason: 'The map vendor times out.' }
    ];
    assert.equal(matchException([{ type: 'TypeError', value: 'Failed to fetch' }], rules), undefined);
    assert.equal(matchException([{ value: 'Map tiles timed out' }], rules)?.id, 'map-tiles');
  });

  it('ignores a rule with no pattern', () => {
    assert.equal(matchException([{ value: 'x' }], [{ group: 'project', id: 'empty', reason: 'none' }]), undefined);
  });
});

describe('createBeforeSend', () => {
  const beforeSend = createBeforeSend();

  it('drops an exception a rule matches', () => {
    assert.equal(beforeSend(exception('Error', 'Script error.')), null);
  });

  it('passes a real exception through unchanged', () => {
    const event = exception('TypeError', "Cannot read properties of undefined (reading 'id')");
    assert.equal(beforeSend(event), event);
  });

  it('passes other events through, even when they mention a pattern', () => {
    const event = { event: 'note_saved', properties: { $exception_list: [{ value: 'Script error.' }] } };
    assert.equal(beforeSend(event), event);
  });

  it('passes null through', () => {
    assert.equal(beforeSend(null), null);
  });

  it('reads the type and message of an SDK without $exception_list', () => {
    const event = {
      event: '$exception',
      properties: { $exception_message: 'Load failed', $exception_type: 'TypeError' }
    };
    assert.equal(beforeSend(event), null);
  });

  it('extends the defaults with a function', () => {
    const extended = createBeforeSend({
      rules: (defaults) => [
        ...defaults,
        { group: 'project', id: 'tiles', message: /^Tiles timed out$/, reason: 'Vendor timeout.' }
      ]
    });
    assert.equal(extended(exception('Error', 'Tiles timed out')), null);
    assert.equal(extended(exception('Error', 'Script error.')), null);
  });

  it('removes default rules with a function', () => {
    const noNetwork = createBeforeSend({
      rules: (defaults) => defaults.filter((rule) => rule.group !== 'network')
    });
    const event = exception('TypeError', 'Failed to fetch');
    assert.equal(noNetwork(event), event);
  });

  it('replaces the defaults with an array', () => {
    const only = createBeforeSend({
      rules: [{ group: 'project', id: 'tiles', message: /^Tiles timed out$/, reason: 'Vendor timeout.' }]
    });
    const event = exception('Error', 'Script error.');
    assert.equal(only(event), event);
    assert.equal(only(exception('Error', 'Tiles timed out')), null);
  });

  it('keeps an exception with no properties', () => {
    const event = { event: '$exception' };
    assert.equal(beforeSend(event), event);
  });
});
