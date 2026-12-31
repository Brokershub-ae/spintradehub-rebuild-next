import { chromium } from 'playwright';
import axe from 'axe-core';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:3100';
const routes = ['/', '/feed', '/contact', '/quote', '/accessibility'];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const failures = [];

try {
  for (const route of routes) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
    await page.addScriptTag({ content: axe.source });
    const results = await page.evaluate(async () => window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    }));
    const violations = results.violations.map(violation => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map(node => node.target.join(' ')),
    }));
    console.log(`${route}: ${violations.length} WCAG A/AA violation${violations.length === 1 ? '' : 's'}`);
    if (violations.length) failures.push({ route, violations });
  }

  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ['/quote', '/accessibility']) {
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
    const dimensions = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    if (dimensions.scrollWidth > dimensions.clientWidth) {
      failures.push({
        route,
        violations: [{ id: 'horizontal-overflow', impact: 'serious', help: 'Page wider than 320px viewport', targets: [JSON.stringify(dimensions)] }],
      });
    }
  }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
}
