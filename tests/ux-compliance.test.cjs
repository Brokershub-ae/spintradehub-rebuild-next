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

test('quick quote is an explicit quotation workflow rather than listing creation', () => {
  const experience = read('components/SiteExperience.tsx');
  const quote = read('app/quote/page.tsx');
  assert.match(experience, /href="\/quote"/);
  assert.doesNotMatch(experience, /quick-quote-button" href="\/create-post"/);
  assert.match(quote, /Rough quotation calculator/);
  assert.match(quote, /not invent supplier pricing/);
  assert.match(quote, /window\.print/);
  assert.match(quote, /role="status"/);
  assert.match(quote, /role="alert"/);
});

test('WCAG claim is transparent and backed by axe-core dependency', () => {
  const statement = read('app/accessibility/page.tsx');
  const packageJson = JSON.parse(read('package.json'));
  assert.match(statement, /not an independent certification/);
  assert.match(statement, /Report an accessibility issue/);
  assert.match(statement, /WCAG 2\.1 Level AA/);
  assert.ok(packageJson.devDependencies['axe-core']);
});

test('public mutation forms use server-verified Cloudflare Turnstile', () => {
  const contactApi = read('app/api/contact/route.ts');
  const verifyApi = read('app/api/turnstile/verify/route.ts');
  const widget = read('components/TurnstileWidget.tsx');
  const contact = read('app/contact/page.tsx');
  const quote = read('app/quote/page.tsx');
  const login = read('app/login/page.tsx');
  const signup = read('app/signup/page.tsx');
  assert.match(contactApi, /verifyTurnstileToken/);
  assert.match(contactApi, /turnstileToken/);
  assert.match(verifyApi, /verification-failed/);
  assert.match(widget, /challenges\.cloudflare\.com\/turnstile/);
  assert.match(contact, /action="contact"/);
  assert.match(contact, /action="brand_request"/);
  assert.match(quote, /action="quick_quote"/);
  assert.match(login, /\/api\/turnstile\/verify/);
  assert.match(signup, /\/api\/turnstile\/verify/);
});

test('message notifications skip historical replay and remain compact', () => {
  const auth = read('lib/auth-context.tsx');
  const toastContext = read('lib/toast-context.tsx');
  const toastContainer = read('components/ToastContainer.tsx');
  assert.match(auth, /receivedInitialSnapshot = false/);
  assert.match(auth, /if \(!receivedInitialSnapshot\)/);
  assert.match(auth, /messagePreview\.slice\(0, 90\)/);
  assert.match(auth, /duration: 3500/);
  assert.match(toastContext, /setToasts\(\(\) => \[newToast\]\)/);
  assert.match(toastContainer, /WebkitLineClamp: 2/);
});
