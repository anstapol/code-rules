import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  checkAll,
  checkAppRoutes,
  checkFeatures,
  checkRoot,
  checkRoutes,
  formatViolations
} from '../conventions/index.js';

const root = {
  dir: 'apps/admin/features',
  infraFeatures: ['layout'],
  roleDirs: ['components', 'helpers'],
  roleFiles: ['helpers', 'index', 'queries']
};

const run = (...paths) =>
  checkRoot(
    paths.map((p) => `apps/admin/features/${p}`),
    root
  );

test('a role file passes, a file naming no role does not', () => {
  assert.deepEqual(run('orders/helpers.ts'), []);
  assert.equal(run('orders/utils.ts').length, 1);
});

test('a companion rides along with its role file', () => {
  assert.deepEqual(run('orders/helpers.test.ts', 'orders/queries.server.ts'), []);
});

test("a generated file names no role and is nobody's to place", () => {
  assert.deepEqual(run('orders/route-tree.gen.ts', 'orders/nope/thing.gen.ts'), []);
});

test('a singular stem is called out by name', () => {
  const [violation] = run('orders/query.ts');

  assert.match(violation?.message ?? '', /plural — did you mean "queries\.ts"/);
});

test('a component at a feature root is sent to components/', () => {
  const [violation] = run('orders/table.tsx');

  assert.match(violation?.message ?? '', /components live in/);
  assert.deepEqual(run('orders/components/table.tsx'), []);
});

test('a role that is also a component file stays at the root', () => {
  const [violation] = run('orders/index.tsx');

  assert.equal(violation, undefined);
});

test('a stray directory is reported once, not once per file inside it', () => {
  const violations = run('orders/widgets/a.ts', 'orders/widgets/b.ts', 'orders/widgets/c.tsx');

  assert.equal(violations.length, 1);
  assert.equal(violations[0]?.path, 'apps/admin/features/orders/widgets/');
  assert.match(violations[0]?.message ?? '', /allowed: components, helpers/);
});

test('two features may each have their own stray directory', () => {
  assert.equal(run('orders/widgets/a.ts', 'packs/widgets/a.ts').length, 2);
});

test("depth below a role directory is the author's business", () => {
  assert.deepEqual(run('orders/components/table/row.tsx'), []);
});

test('an infra feature is exempt from every rule', () => {
  assert.deepEqual(run('layout/anything.tsx', 'layout/nope/thing.ts'), []);
});

test('a file beside the features rather than inside one is not ours', () => {
  assert.deepEqual(run('index.ts'), []);
});

test('a root with no role directories rejects every directory', () => {
  const flat = { dir: 'packages/features/src', roleFiles: ['index'] };
  const [violation] = checkRoot(['packages/features/src/cart/emails/a.tsx'], flat);

  assert.match(violation?.message ?? '', /features here hold no directories/);
});

test('each root sees only its own files and knows no other', () => {
  const violations = checkAll(
    ['apps/admin/features/orders/utils.ts', 'apps/www/features/orders/utils.ts'],
    [root, { dir: 'apps/www/features', roleFiles: ['utils'] }]
  );

  assert.equal(violations.length, 1);
  assert.ok(violations[0]?.path.startsWith('apps/admin/'));
});

test('the report names the file, the rule, and the fix', () => {
  assert.equal(
    formatViolations(run('orders/utils.ts')).split('\n')[0],
    '✖ apps/admin/features/orders/utils.ts'
  );
});

test('a nested root is the inner features directory, not a stray directory', () => {
  const outer = { dir: 'features', roleFiles: ['helpers'] };
  const inner = {
    dir: 'features/pages',
    roleDirs: ['components'],
    roleFiles: ['constants']
  };
  const paths = [
    'features/cart/helpers.ts',
    'features/pages/home/constants.ts',
    'features/pages/home/components/hero.tsx',
    'features/pages/home/hero.tsx'
  ];

  const violations = checkAll(paths, [outer, inner]);

  // The outer root never sees `pages/`; the inner one judges the page itself.
  assert.equal(violations.length, 1);
  assert.equal(violations[0]?.path, 'features/pages/home/hero.tsx');
});

test("a route tree allows any directory but only the router's filenames", () => {
  const routeRoot = { dir: 'app', files: ['page', 'layout', 'route'] };
  const violations = checkRoutes(
    [
      'app/page.tsx',
      'app/(marketing)/[slug]/@modal/layout.tsx',
      'app/api/webhook/route.ts',
      'app/page.spec.ts',
      'app/cart/checkout.spec.ts',
      'app/crons/nightly/workflow.ts'
    ],
    routeRoot
  );

  assert.equal(violations.length, 1);
  assert.equal(violations[0]?.path, 'app/crons/nightly/workflow.ts');
  assert.match(violations[0]?.message ?? '', /move it to a feature/);
});

// checkFeatures and checkAppRoutes read the tree relative to the working directory.
function tree(files) {
  const dir = mkdtempSync(join(tmpdir(), 'playbook-conventions-'));
  for (const file of files) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), '');
  }
  return dir;
}

test('checkFeatures reads the tree with the shared taxonomy and the extras', () => {
  const cwd = process.cwd();
  process.chdir(
    tree([
      'features/orders/queries.ts',
      'features/orders/components/table.tsx',
      'features/orders/guide.md',
      'features/orders/utils.ts',
      'features/orders/node_modules/x.ts',
      'features/ui/anything.tsx',
      'features/pages/home/hero.tsx'
    ])
  );
  try {
    const violations = checkFeatures({
      dir: 'features',
      extraRoleFiles: ['guide'],
      profile: 'next-site',
      infraFeatures: ['ui'],
      nested: ['pages']
    });
    assert.deepEqual(
      violations.map((violation) => violation.path),
      ['features/orders/utils.ts']
    );
  } finally {
    process.chdir(cwd);
  }
});

test('each profile adds its own write role to the shared ones', () => {
  const cwd = process.cwd();
  process.chdir(
    tree([
      'features/orders/actions.ts',
      'features/orders/helpers.ts',
      'features/orders/mutations.ts',
      'features/refunds/actions/create.ts',
      'features/refunds/mutations/create.ts'
    ])
  );
  try {
    const paths = (profile) =>
      checkFeatures({ dir: 'features', profile }).map((violation) => violation.path);
    assert.deepEqual(paths('next-site'), [
      'features/orders/mutations.ts',
      'features/refunds/mutations/'
    ]);
    assert.deepEqual(paths('tanstack'), ['features/orders/actions.ts', 'features/refunds/actions/']);
    assert.equal(paths('typescript').length, 4);
    assert.deepEqual(checkFeatures({ dir: 'features', extraRoleFiles: ['tools'], profile: 'typescript' }).length, 4);
    assert.throws(() => checkFeatures({ dir: 'features' }), /Unknown profile/);
  } finally {
    process.chdir(cwd);
  }
});

test('checkAppRoutes allows the App Router files and the extras', () => {
  const cwd = process.cwd();
  process.chdir(tree(['app/page.tsx', 'app/global-not-found.tsx', 'app/(shop)/cart/layout.tsx', 'app/feed.xml/route.ts', 'app/cart/helpers.ts', 'app/llms.txt.ts']));
  try {
    const violations = checkAppRoutes({ dir: 'app', extraFiles: ['llms'] });
    assert.deepEqual(
      violations.map((violation) => violation.path),
      ['app/cart/helpers.ts']
    );
  } finally {
    process.chdir(cwd);
  }
});
