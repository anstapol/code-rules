# Theme tokens only

`tanstack`, `next-site` and `next-monorepo` run the `token-only-colours` grit rule. UI code names colours through theme tokens (`bg-primary`, `text-muted-foreground`, `var(--chart-1)`), so a project restyles every component by redefining its CSS variables. A component that writes `bg-red-500` or `#171717` keeps that colour in every theme.

Tokens are defined in CSS (`--primary`, `--background` and the rest, mapped to Tailwind utilities by `@theme`). CSS files are out of scope: the rule reads `.ts`, `.tsx`, `.js` and `.jsx` only.

`expo-app` does not run it. React Native has no CSS variables, so an Expo app defines its tokens in TypeScript, and the rule would report the token definitions themselves.

## What it reports

| Where | Reported | Allowed |
| --- | --- | --- |
| Class strings | A colour utility with a Tailwind palette colour and shade, or `white` or `black`, with any variant and opacity: `bg-red-500`, `text-slate-900/80`, `hover:border-zinc-200`, `dark:ring-emerald-400`, `from-sky-500`, `bg-black/10`, `text-white`, `data-[state=open]:bg-red-500!` | Any utility whose colour is not a palette name: `bg-primary`, `text-primary-foreground`, `bg-sidebar-accent`, `border-input`, `bg-destructive/10`, `ring-ring`, `bg-transparent`, `text-current`, `bg-(--event)` |
| Arbitrary values | A literal colour inside `[...]`: `bg-[#171717]`, `text-[rgb(23_23_23)]`, `border-[hsl(0_0%_50%)]`, `bg-[oklch(0.5_0.1_20)]`, `text-[color:#fff]`, `shadow-[0_1px_2px_rgba(0,0,0,0.05)]` | `bg-[var(--brand)]`, `text-[color:var(--brand)]`, `bg-[color-mix(in_oklab,var(--primary)_50%,transparent)]`, `shadow-[0_0_0_1px_var(--border)]` |
| Colour properties in objects | A hex or colour function in a string under a colour key: `style={{ color: '#fff' }}`, `{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }`, `{ border: '1px solid #ccc' }`, `{ color: '#2563eb', label: 'Sales' }` | `var(--token)`, `currentColor`, `transparent`, `inherit`, a variable or a call such as `color(key)` |
| Named colours in `style` | `style={{ color: 'red' }}` | `{ color: 'red' }` outside a `style` prop, where it is usually a variant name |
| SVG and icon props | `fill="#000"`, `stroke="rgb(1, 2, 3)"`, `color="#fff"`, `stopColor="white"` | `fill="none"`, `stroke="currentColor"`, `fill="url(#fade)"`, `<Badge color="red" />` |

The colour utilities are `bg`, `text`, `border` and its sides, `outline`, `ring`, `ring-offset`, `inset-ring`, `shadow`, `inset-shadow`, `drop-shadow`, `text-shadow`, `divide`, `placeholder`, `caret`, `accent`, `fill`, `stroke`, `decoration`, `from`, `via` and `to`. The palette is Tailwind v4's: `slate`, `gray`, `zinc`, `neutral`, `stone`, `mauve`, `olive`, `mist`, `taupe`, `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink` and `rose`, shades `50` to `950`.

A colour key is any key ending in `color` or `Color`, or starting with `background`, `border`, `outline`, `boxShadow`, `textShadow`, `textDecoration`, `fill` or `stroke`, camelCase or kebab-case. The colour functions are `rgb`, `rgba`, `hsl`, `hsla`, `hwb`, `lab`, `lch`, `oklab`, `oklch` and `color`.

## Bad and good

```tsx
// Reported
<div className="bg-white text-zinc-900 hover:bg-zinc-100 dark:bg-zinc-900" />
<div className="bg-[#171717]" style={{ borderColor: '#e5e5e5' }} />
<svg fill="#000" />
const STATUS = { ok: 'bg-emerald-500/10 text-emerald-700' };

// Passes
<div className="bg-background text-foreground hover:bg-accent" />
<div className="bg-primary" style={{ borderColor: 'var(--border)' }} />
<svg fill="currentColor" />
const STATUS = { ok: 'bg-success/10 text-success' };
```

A status colour the theme lacks becomes a token: add `--success` to the CSS theme and use `bg-success`.

## What it misses

Biome runs grit rules on one file at a time, on string literals, so the rule cannot see:

- a class built from parts: `` `bg-${colour}-500` ``, `'bg-' + tone`, or a palette name passed through a prop and joined later;
- a colour in a variable used elsewhere: `const RED = '#f00'` under a key that is not a colour key, then `style={{ color: RED }}`;
- a palette colour reached through its CSS variable: `bg-(--color-red-500)`, `var(--color-red-500)`;
- named colours outside a `style` prop and outside SVG paint props, and named colours in shorthands such as `border: '1px solid red'`;
- colours in CSS files, CSS-in-JS template tags (`` css`color: red` `` reads as a template, but only class-like and bracketed colours in it are found) and Markdown;
- a project token that reuses a palette name, such as `--color-gray-100` in `@theme`. It is reported like the palette colour; rename the token.

## Excluded paths

The rule skips tests (`**/*.{test,spec}.{ts,tsx}`, `**/e2e/**`, `**/test/**`), config files, `**/scripts/**`, `**/prisma/**` and email templates (`**/emails/**`, `**/email/templates/**`), where mail clients drop CSS variables. The Next entry points also skip the metadata files that render without the app's CSS: `app/**/opengraph-image.tsx`, `twitter-image.tsx`, `icon.tsx`, `apple-icon.tsx` and `manifest.ts`.

## When a literal colour is right

A brand logo, a third-party brand mark, a fixed chart series, a 3D material or the `themeColor` of a Next viewport keeps its exact colour. Suppress the rule on that line, or for the whole file, with the reason:

```tsx
<svg viewBox="0 0 24 24">
  {/* biome-ignore lint/plugin/token-only-colours: Google's brand colour */}
  <path fill="#4285F4" d="..." />
</svg>
```

```tsx
// biome-ignore-all lint/plugin/token-only-colours: the logo's colours are the brand's
```

A project that keeps React Email templates outside `emails/` or `email/templates/` moves them there, or adds the `biome-ignore-all` line to each template.
