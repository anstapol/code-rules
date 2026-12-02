// The feature taxonomy of docs/features-pattern.md, checked on the file tree:
// which files may sit at a feature root and which directories a role may be
// promoted to. Call it from a test; the pure checks take paths, the others
// read the directory relative to where the test runs.
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

// One file per role, always plural. A workspace adds its own through
// `extraRoleFiles`.
export const ROLE_FILES = [
  'actions',
  'constants',
  'helpers',
  'hooks',
  'index',
  'queries',
  'schemas',
  'server',
  'tools',
  'types',
  'workflows'
];

// A role grown too big for one file becomes a directory of the same name.
// `components` is only ever a directory.
export const ROLE_DIRS = [
  'actions',
  'components',
  'helpers',
  'hooks',
  'queries',
  'schemas',
  'tools',
  'workflows'
];

// The filenames the Next.js App Router acts on.
export const ROUTE_FILES = [
  'apple-icon',
  'default',
  'error',
  'forbidden',
  'global-error',
  'global-not-found',
  'icon',
  'layout',
  'loading',
  'manifest',
  'not-found',
  'opengraph-image',
  'page',
  'robots',
  'route',
  'sitemap',
  'template',
  'twitter-image',
  'unauthorized'
];

const TEST_FILE = /\.(test|spec)\./;
const TRAILING_Y = /y$/;
// Markdown counts: a note at a feature root has to name a role too.
const SOURCE_FILE = /\.(tsx?|md)$/;

function stemOf(name) {
  return name.split('.')[0];
}

// `hooks.test.tsx` rides along with `hooks`, it is not a component.
function isCompanion(name) {
  return name.split('.').length > 2;
}

function isGenerated(name) {
  return name.includes('.gen.');
}

function rootFileViolation(path, name, { roleDirs = [], roleFiles }) {
  const rule = 'feature-role-files';
  const stem = stemOf(name);
  if (name.endsWith('.tsx') && !isCompanion(name) && !roleFiles.includes(stem)) {
    return {
      message: roleDirs.includes('components')
        ? 'components live in the feature\'s "components/" directory, not at its root'
        : `"${name}" is not a role file`,
      path,
      rule
    };
  }
  if (roleFiles.includes(stem)) {
    return null;
  }
  const plural = [`${stem}s`, stem.replace(TRAILING_Y, 'ies')].find((candidate) =>
    roleFiles.includes(candidate)
  );
  const dirs = roleDirs.length > 0 ? `, or promote it to a role directory (${roleDirs.join(', ')})` : '';
  const hint = plural
    ? `role files are plural — did you mean "${plural}.ts"?`
    : `use one of (${roleFiles.join(', ')})${dirs}`;
  return { message: `"${stem}" is not a role — ${hint}`, path, rule };
}

function strayDirViolation(path, { roleDirs = [] }) {
  return {
    message:
      roleDirs.length > 0
        ? `not a role directory — allowed: ${roleDirs.join(', ')}`
        : 'features here hold no directories — move the file to the feature root',
    path,
    rule: 'feature-role-dirs'
  };
}

function pathViolation(path, root, infra, seenDirs) {
  const [feature, ...rest] = path.slice(root.dir.length + 1).split('/');
  const name = rest.at(-1);
  if (!(feature && name) || infra.has(feature) || isGenerated(name)) {
    return null;
  }
  if (rest.length === 1) {
    return rootFileViolation(path, name, root);
  }
  const dir = `${root.dir}/${feature}/${rest[0]}`;
  if (root.roleDirs?.includes(rest[0]) || seenDirs.has(dir)) {
    return null;
  }
  seenDirs.add(dir);
  return strayDirViolation(`${dir}/`, root);
}

// A stray directory is reported once, not once per file inside it.
export function checkRoot(paths, root) {
  const infra = new Set(root.infraFeatures);
  const seenDirs = new Set();
  return paths.flatMap((path) => pathViolation(path, root, infra, seenDirs) ?? []);
}

// Each root checks only its own files; a root inside another is that root's.
export function checkAll(paths, roots) {
  return roots.flatMap((root) => {
    const nested = roots
      .filter((other) => other.dir.startsWith(`${root.dir}/`))
      .map((other) => `${other.dir}/`);
    const own = paths.filter(
      (path) => path.startsWith(`${root.dir}/`) && !nested.some((inner) => path.startsWith(inner))
    );
    return checkRoot(own, root);
  });
}

// Any directory is allowed in a route tree, only the router's filenames are.
// Tests are exempt.
export function checkRoutes(paths, { dir, files }) {
  const allowed = new Set(files);
  return paths.flatMap((path) => {
    const name = path.slice(dir.length + 1).split('/').at(-1);
    if (!name || isGenerated(name) || TEST_FILE.test(name) || allowed.has(stemOf(name))) {
      return [];
    }
    return [
      {
        message: `"${stemOf(name)}" is not a route file — move it to a feature, or name it one of (${files.join(', ')})`,
        path,
        rule: 'route-files'
      }
    ];
  });
}

function isSkipped(name) {
  return (
    name.startsWith('.') || name === 'node_modules' || name === 'generated' || name.includes('.gen.')
  );
}

function walk(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (isSkipped(entry.name)) {
      return [];
    }
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      return walk(join(dir, entry.name), path);
    }
    return SOURCE_FILE.test(entry.name) ? [path] : [];
  });
}

// Writes are Next server actions in `actions`, TanStack Start POST server
// functions in `mutations`. Each framework accepts only its own name.
const WRITE_ROLE = { next: 'actions', tanstack: 'mutations' };

function rolesFor(framework, roles) {
  const write = WRITE_ROLE[framework];
  if (!write) {
    throw new Error(`Unknown framework "${framework}": use one of ${Object.keys(WRITE_ROLE).join(', ')}`);
  }
  return [...roles.filter((role) => !Object.values(WRITE_ROLE).includes(role)), write].sort();
}

export function checkFeatures({
  dir,
  extraRoleDirs = [],
  extraRoleFiles = [],
  framework = 'next',
  infraFeatures = [],
  nested = []
}) {
  const inner = nested.map((name) => `${dir}/${name}/`);
  const paths = walk(resolve(dir))
    .map((path) => `${dir}/${path}`)
    .filter((path) => !inner.some((prefix) => path.startsWith(prefix)));
  return checkRoot(paths, {
    dir,
    infraFeatures,
    roleDirs: [...rolesFor(framework, ROLE_DIRS), ...extraRoleDirs],
    roleFiles: [...rolesFor(framework, ROLE_FILES), ...extraRoleFiles]
  });
}

export function checkAppRoutes({ dir, extraFiles = [] }) {
  return checkRoutes(
    walk(resolve(dir)).map((path) => `${dir}/${path}`),
    { dir, files: [...ROUTE_FILES, ...extraFiles] }
  );
}

// One line per violation, so a failed assertion says what to fix.
export function formatViolations(violations) {
  return violations.map(({ message, path, rule }) => `✖ ${path}\n  [${rule}] ${message}`).join('\n');
}
