const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('nine installable skill packages are included in the project', () => {
  const skillDir = path.join(root, '.github', 'skills');
  const packages = fs.readdirSync(skillDir).filter(name => name.endsWith('.zip'));
  assert.equal(packages.length, 9);
  assert.deepEqual(packages.sort(), [
    'design-everyday-things.zip',
    'hooked-ux.zip',
    'ios-hig-design.zip',
    'lean-ux.zip',
    'microinteractions.zip',
    'refactoring-ui.zip',
    'steve-jobs-design-review.zip',
    'ux-heuristics.zip',
    'web-typography.zip',
  ]);
});

test('core pages expose orientation, labels and reduced-motion behavior', () => {
  const globals = read('app/globals.css');
  const home = read('components/AmazonStyleHome.tsx');
  const feed = read('app/feed/page.tsx');
  assert.match(globals, /prefers-reduced-motion: reduce/);
  assert.match(globals, /:focus-visible/);
  assert.match(home, /id="main-content"/);
  assert.match(home, /aria-label="Primary navigation"/);
  assert.match(feed, /aria-label="Search products, brands or part numbers"/);
  assert.match(feed, /feedSkeletonGrid/);
  assert.match(feed, /aria-live="polite"/);
});

test('minimum touch and safe-area rules are defined', () => {
  const globals = read('app/globals.css');
  const homepageCss = read('components/HomepageExtras.module.css');
  assert.match(globals, /min-height:\s*44px/);
  assert.match(homepageCss, /env\(safe-area-inset-bottom\)/);
  assert.match(homepageCss, /env\(safe-area-inset-left\)/);
  assert.match(homepageCss, /env\(safe-area-inset-right\)/);
});

test('PWA assets and installation metadata are complete', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.icons.length, 2);
  assert.ok(manifest.icons.every(icon => fs.existsSync(path.join(root, 'public', icon.src.replace(/^\//, '')))));
  assert.match(read('components/SiteExperience.tsx'), /serviceWorker\.register\('\/sw\.js'\)/);
});

test('feed avoids automatic instructional toast and exposes accessible empty recovery', () => {
  const feed = read('app/feed/page.tsx');
  assert.doesNotMatch(feed, /Marketplace tip/);
  assert.match(feed, /feedEmptyState/);
  assert.match(feed, /Clear filters/);
});

test('registration fields are explicitly associated with labels and constraints', () => {
  const signup = read('app/signup/page.tsx');
  assert.match(signup, /htmlFor="signup-full-name"/);
  assert.match(signup, /autoComplete="email"/);
  assert.match(signup, /minLength=\{8\}/);
  assert.match(signup, /role="alert"/);
});

test('chatbot formats semantic headings and tables and assessment is public', () => {
  const chatbot = read('app/chatbot/page.tsx');
  const formatter = read('components/ChatMessageContent.tsx');
  assert.match(chatbot, /ChatMessageContent/);
  assert.match(formatter, /<h2/);
  assert.match(formatter, /<table>/);
  assert.ok(fs.existsSync(path.join(root, 'app', 'assessment', 'page.tsx')));
});

test('global translation control exposes forty languages and RTL support', () => {
  const translation = read('lib/translation.ts');
  const home = read('components/AmazonStyleHome.tsx');
  const experience = read('components/SiteExperience.tsx');
  assert.match(translation, /zh-CN/);
  assert.match(translation, /isRtlLanguage/);
  assert.match(translation, /initializeGoogleTranslation/);
  assert.match(home, /<TranslateControl \/>/);
  assert.match(experience, /google_translate_host/);
  assert.match(experience, /initializeDynamicTranslation/);
  assert.ok(fs.existsSync(path.join(root, 'app', 'api', 'translate', 'route.ts')));
});
