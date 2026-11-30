export type ExceptionRuleGroup =
  | 'browser'
  | 'extension'
  | 'in-app-browser'
  | 'framework'
  | 'network'
  | 'project';

// A rule drops an exception when every pattern it sets matches the same
// exception in the event's list. A rule with no pattern matches nothing.
export type ExceptionRule = {
  readonly group: ExceptionRuleGroup;
  readonly id: string;
  readonly message?: RegExp;
  readonly reason: string;
  readonly type?: RegExp;
  // The file of the frame closest to the throw.
  readonly url?: RegExp;
};

export type ExceptionFrame = {
  readonly filename?: string | null;
  readonly source?: string | null;
};

export type CapturedException = {
  readonly stacktrace?: { readonly frames?: readonly ExceptionFrame[] | null } | null;
  readonly type?: string | null;
  readonly value?: string | null;
};

export type ExceptionEvent = {
  readonly event?: string;
  readonly properties?: Readonly<Record<string, unknown>>;
};

export declare const EXCEPTION_RULES: readonly ExceptionRule[];

export declare function matchException(
  exceptions: unknown,
  rules?: readonly ExceptionRule[]
): ExceptionRule | undefined;

export type BeforeSendOptions = {
  // An array replaces the defaults; a function maps them.
  readonly rules?:
    | readonly ExceptionRule[]
    | ((defaults: readonly ExceptionRule[]) => readonly ExceptionRule[]);
};

// For `before_send` in posthog-js, posthog-node and posthog-react-native.
export declare function createBeforeSend(
  options?: BeforeSendOptions
): <TEvent extends ExceptionEvent | null>(event: TEvent) => TEvent | null;
