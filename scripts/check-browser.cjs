const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

const css = fs.readFileSync('htdocs/luci-static/smartisan/cascade.css', 'utf8');
const menu = fs.readFileSync('htdocs/luci-static/resources/menu-smartisan.js', 'utf8');
const header = fs.readFileSync('ucode/template/themes/smartisan/header.ut', 'utf8')
    .split('<div class="smartisan-shell">')[1].split('<main id="maincontent">')[0];
const card = (id, content) => `<div id="${id}" class="cbi-section"><h3>${id}</h3><div>${content}</div></div>`;
const progressRow = '<tr class="tr"><td class="td">Status</td><td class="td"><div class="cbi-progressbar" title="32 MiB / 64 MiB (50%)"><div style="width:50%"></div></div></td></tr>';
const progress = `<table class="table">${progressRow}</table>`;
const device = ['Hostname', 'Model', 'Firmware Version', 'Uptime', 'Load Average'].map(label =>
    `<tr class="tr"><td class="td">${label}</td><td class="td">Device data</td></tr>`).join('');
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>${css}</style><body data-page="admin-status-overview"><div class="smartisan-shell">${header}
<main id="maincontent"><div id="view">
${card('system', `<table class="table">${device}</table>`)}
${card('unsupported', progress).replace('class="cbi-section"', 'class="cbi-section" style="display:none"')}
${card('memory', `<table class="table">${progressRow.repeat(2)}</table>`)}${card('storage', progress)}${card('network', 'Network information')}
<div class="cbi-value"><div data-idref="editor"><textarea rows="30"></textarea></div></div>
<div class="cbi-value"><div class="cbi-value-field"><div data-idref="legacy"><textarea rows="30"></textarea></div></div></div>
<button id="wait" class="btn">正在备份</button><div class="modal"><button class="btn spinning">等待</button></div>
</div></main></div></div></body>`;

// Supply only the LuCI APIs needed by the production navigation module.
const boot = `
function E(tag, attrs, children) {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
        if (typeof value === 'function') element.addEventListener(name, value);
        else if (value != null) element.setAttribute(name, value);
    }
    if (children != null) element.append(...[].concat(children));
    return element;
}
const _ = text => text;
const L = { url: (...parts) => '/' + parts.join('/'), env: { dispatchpath: location.pathname.slice(1).split('/') } };
const section = name => ({ name, title: name, children: Array.from({ length: 35 }, (_, i) => ({ name: 'p' + i, title: 'Page ' + i })) });
const mode = { name: 'admin', children: ['status', 'system', 'network'].map(section) };
const ui = { menu: { getChildren: node => node.children || [] } };
const navigation = new Function('baseclass', 'ui', 'L', 'E', '_', ${JSON.stringify(menu)})({ extend: value => value }, ui, L, E, _);
navigation.initSidebar();
navigation.initFilter();
navigation.initOverview();
navigation.renderSidebar(mode);
`;

(async () => {
    const browser = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {});
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, reducedMotion: 'no-preference' });
        await page.route('http://smartisan.test/**', route => route.fulfill({ contentType: 'text/html', body: `${fixture}<script>${boot}</script>` }));
        await page.goto('http://smartisan.test/admin/status/p0');
        const box = selector => page.locator(selector).boundingBox();
        const summary = page.locator('.smartisan-device-summary');
        const details = page.locator('.smartisan-device-firmware');
        assert.equal(await summary.count(), 2);
        assert.equal((await summary.nth(0).boundingBox()).y, (await summary.nth(1).boundingBox()).y);
        assert.ok((await details.boundingBox()).y > (await summary.nth(0).boundingBox()).y);
        assert.equal((await box('#memory')).y, (await box('#storage')).y);
        assert.equal((await box('#memory')).height, (await box('#storage')).height);
        const memoryBar = await box('#memory tr:first-child .cbi-progressbar > div');
        const storageBar = await box('#storage .cbi-progressbar > div');
        assert.equal(memoryBar.y, storageBar.y);
        assert.ok(storageBar.width >= memoryBar.width);
        const storageMetric = page.locator('#storage .cbi-progressbar');
        assert.equal(await storageMetric.getAttribute('data-metric-detail'), '32 MiB / 64 MiB');
        await storageMetric.evaluate(el => { el.title = '44 MiB / 64 MiB (69%)'; });
        assert.equal(await storageMetric.getAttribute('data-metric-percent'), '69%');
        assert.equal(await box('#unsupported'), null);
        assert.equal((await box('#system')).width, (await box('#network')).width);
        assert.ok((await box('#memory')).width < (await box('#network')).width);
        for (const editor of await page.locator('textarea').all()) {
            assert.ok(await editor.evaluate(el => Math.abs(el.offsetWidth - el.closest('.cbi-value').clientWidth) <= 1));
            assert.equal(await editor.getAttribute('rows'), '30');
        }

        const idle = await box('#wait');
        await page.locator('#wait').evaluate(el => el.classList.add('spinning'));
        assert.deepEqual(await box('#wait'), idle);
        assert.equal(await page.locator('#wait').evaluate(el => getComputedStyle(el).animationName), 'smartisan-button-shimmer');
        assert.equal(await page.locator('#wait').evaluate(el => getComputedStyle(el, '::before').content), 'none');
        assert.notEqual(await page.locator('.modal button').evaluate(el => getComputedStyle(el).animationName), 'smartisan-button-shimmer');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        assert.equal(await page.locator('#wait').evaluate(el => getComputedStyle(el).animationName), 'none');

        await page.locator('[aria-controls="smartisan-nav-system"]').click();
        const nav = page.locator('#smartisan-nav');
        await nav.evaluate(el => { el.scrollTop = 420; });
        const filter = page.locator('#smartisan-nav-filter');
        await filter.fill('Page 1');
        await filter.clear();
        assert.equal(await nav.evaluate(el => el.scrollTop), 420);
        await page.locator('#smartisan-nav-status a').nth(10).evaluate(el => el.click());
        await page.waitForURL('**/p10');
        assert.equal(await nav.evaluate(el => el.scrollTop), 420);
        assert.equal(await page.locator('[aria-controls="smartisan-nav-system"]').getAttribute('aria-expanded'), 'true');

        await page.setViewportSize({ width: 390, height: 844 });
        assert.ok((await box('#storage')).y > (await box('#memory')).y);
        const toggle = page.locator('#smartisan-sidebar-toggle');
        await toggle.click();
        assert.equal(await page.locator('#smartisan-sidebar').getAttribute('aria-modal'), 'true');
        assert.equal(await page.locator('.smartisan-inset').evaluate(el => el.inert), true);
        assert.equal(await filter.evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Shift+Tab');
        assert.equal(await page.locator('[data-smartisan-theme="dark"]').evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('.smartisan-brand').evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Escape');
        assert.equal(await toggle.evaluate(el => el === document.activeElement), true);
        assert.equal(await page.locator('.smartisan-inset').evaluate(el => el.inert), false);
        console.log('PASS: overview, editors, loading button, sidebar state and mobile focus');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
