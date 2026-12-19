import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = fileURLToPath(new URL('..', import.meta.url));

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const {outputText} = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const {navLinks} = require(path.join(root, 'src/lib/nav.ts'));
const {isAdmin} = require(path.join(root, 'src/lib/session.ts'));
const messages = {
  zh: JSON.parse(fs.readFileSync(path.join(root, 'messages/zh.json'), 'utf8')),
  en: JSON.parse(fs.readFileSync(path.join(root, 'messages/en.json'), 'utf8')),
};

// ---- who counts as an administrator -------------------------------------------
const signedIn = (app_metadata) => ({
  user: {id: 'member', email: 'member@connect.polyu.hk', app_metadata, user_metadata: {}}
});

assert.equal(isAdmin(null), false, 'a visitor who is not signed in is not an administrator');
assert.equal(isAdmin(signedIn({})), false, 'a member without a role is not an administrator');
assert.equal(
  isAdmin(signedIn({provider: 'email', providers: ['email']})),
  false,
  'the sign-in provider Supabase records for an account is not a role',
);
assert.equal(isAdmin(signedIn({role: 'member'})), false, 'another role name does not count');
assert.equal(isAdmin(signedIn({role: 'Admin'})), false, 'the role has to match exactly');
assert.equal(isAdmin(signedIn({role: 'admin'})), true, 'the role recorded for the account makes an administrator');

// Members can edit their own profile metadata, so a role written there must never count.
const selfDeclared = {
  user: {id: 'member', app_metadata: {}, user_metadata: {role: 'admin'}}
};
assert.equal(isAdmin(selfDeclared), false, 'a role in the member-editable profile metadata does not count');

// ---- the header offers the dashboard link to administrators only ---------------
const PUBLIC = ['/', '/learn', '/assignments', '/leaderboard', '/me'];
const hrefs = (admin) => navLinks(admin).map((link) => link.href);

assert.deepEqual(hrefs(false), PUBLIC, 'visitors and members see the five public links');
assert.deepEqual(hrefs(true), [...PUBLIC, '/admin'], 'administrators get a sixth link, to the dashboard, last');

for (const {href, labelKey} of navLinks(true)) {
  const zh = messages.zh.nav[labelKey];
  const en = messages.en.nav[labelKey];
  assert.ok(typeof zh === 'string' && zh.trim() !== '', `"${href}": the Chinese label "${labelKey}" exists`);
  assert.ok(typeof en === 'string' && en.trim() !== '', `"${href}": the English label "${labelKey}" exists`);
}

console.log('Audited the header links: who counts as an administrator and which links they get');
console.log('Validated that every header link has a label in both languages');
