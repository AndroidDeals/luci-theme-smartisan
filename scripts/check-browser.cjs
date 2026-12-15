const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

const css = fs.readFileSync('htdocs/luci-static/smartisan/cascade.css', 'utf8');
const menu = fs.readFileSync('htdocs/luci-static/resources/menu-smartisan.js', 'utf8');
const monitor = fs.readFileSync('htdocs/luci-static/resources/view/smartisan/monitor.js', 'utf8');
const footer = fs.readFileSync('ucode/template/themes/smartisan/footer.ut', 'utf8').split('<script>')[1].split('</script>')[0];
const header = fs.readFileSync('ucode/template/themes/smartisan/header.ut', 'utf8')
    .split('<div class="smartisan-shell">')[1].split('<main id="maincontent">')[0];
const card = (id, content) => `<div id="${id}" class="cbi-section"><h3>${id[0].toUpperCase() + id.slice(1)}</h3><div>${content}</div></div>`;
const progressRow = '<tr class="tr"><td class="td">Status</td><td class="td"><div class="cbi-progressbar" title="32 MiB / 64 MiB (50%)"><div style="width:50%"></div></div></td></tr>';
const progress = `<table class="table">${progressRow}</table>`;
const device = ['Hostname', 'Model', 'Firmware Version', 'Uptime', 'Load Average'].map(label =>
    `<tr class="tr"><td class="td">${label}</td><td class="td">Device data</td></tr>`).join('');
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>${css}</style><body data-page="admin-status-overview"><div class="smartisan-shell">${header}
<main id="maincontent"><div id="smartisan-overview-loading" class="spinning" role="status" hidden>正在加载概览…</div><div id="view">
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
navigation.renderSidebar(mode);
`;
const overviewBoot = `
const args = new URLSearchParams(location.search);
const firstSample = new Promise(resolve => { window.releaseSample = resolve; });
const rpc = { declare: ({ method }) => async () => {
    if (method === 'board') return { hostname: 'router' };
    if (method === 'history' && args.has('recorded')) {
        const now = Date.now();
        return { now, samples: Array.from({ length: 13 }, (_, i) => ({
            time: now - 62000 + i * 5000, load: 0.5, cpu: 20, up: 1234500000, down: 987654321000
        })) };
    }
    if (method === 'info') {
        await firstSample;
        return args.has('fail') ? {} : { load: [32768, 65535, 0], memory: { total: 1024, free: 512 }, root: { total: 64, used: 32 } };
    }
    return [];
} };
const network = { getWANNetworks: async () => [], getWAN6Networks: async () => [] };
const poll = { add: refresh => { window.refreshMonitor = refresh; } };
L.require = async name => {
    if (name === 'menu-smartisan') return navigation.initOverview();
    return new Function('baseclass', 'rpc', 'network', 'poll', 'L', '_', ${JSON.stringify(monitor)})({ extend: value => value }, rpc, network, poll, L, _);
};
${footer}
`;

(async () => {
    const browser = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {});
    try {
        const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, reducedMotion: 'no-preference' });
        await page.route('http://smartisan.test/**', route => {
            const start = new URL(route.request().url()).searchParams.has('monitor') ? overviewBoot : 'navigation.initOverview();';
            return route.fulfill({ contentType: 'text/html', body: `${fixture}<script>${boot}${start}</script>` });
        });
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

        await page.goto('http://smartisan.test/admin/status/p0?monitor');
        const loading = page.locator('#smartisan-overview-loading');
        const dashboard = page.locator('.smartisan-monitor');
        await loading.waitFor({ state: 'visible' });
        assert.equal(await box('#system'), null);
        assert.equal(await dashboard.count(), 0);
        await page.evaluate(() => window.releaseSample());
        await dashboard.waitFor({ state: 'visible' });
        assert.equal(await box('#system'), null);
        assert.ok(await box('#network'));
        const loadPath = dashboard.locator('.sm-graph g.sm-links path').first();
        const firstPoint = await loadPath.getAttribute('d');
        assert.match(firstPoint, /^M[^L]+$/);
        assert.equal(await dashboard.locator('.sm-graph text.sm-axis.sm-links').count(), 5);

        await page.reload();
        await page.evaluate(() => window.releaseSample());
        await dashboard.waitFor({ state: 'visible' });
        assert.match(await loadPath.getAttribute('d'), /^M[^L]+L/);
        assert.ok(await dashboard.getByText('1-minute load average', { exact: true }).isVisible());
        await dashboard.getByRole('button', { name: 'Show LuCI details' }).click();
        assert.ok(await box('#memory'));
        await dashboard.getByRole('button', { name: 'Hide LuCI details' }).click();
        assert.equal(await box('#memory'), null);

        await page.evaluate(() => {
            const key = 'smartisan.monitor.history.v1:router';
            const samples = JSON.parse(sessionStorage.getItem(key));
            const now = Date.now();
            sessionStorage.setItem(key, JSON.stringify([
                { ...samples[0], time: now - 301000 },
                { ...samples[1], time: now - 60000 }
            ]));
        });
        await page.reload();
        await page.evaluate(() => window.releaseSample());
        await dashboard.waitFor({ state: 'visible' });
        assert.match(await loadPath.getAttribute('d'), /^M[^ML]+M[^ML]+$/);
        assert.equal(await dashboard.locator('.sm-graph g.sm-links circle').count(), 2);

        await page.goto('http://smartisan.test/admin/status/p0?monitor&fail');
        await loading.waitFor({ state: 'visible' });
        await page.evaluate(() => window.releaseSample());
        await page.locator('#system').waitFor({ state: 'visible' });
        assert.equal(await dashboard.count(), 0);

        const newTab = await browser.newPage();
        await newTab.route('http://smartisan.test/**', route => route.fulfill({ contentType: 'text/html', body: `${fixture}<script>${boot}${overviewBoot}</script>` }));
        await newTab.goto('http://smartisan.test/admin/status/p0?monitor&recorded');
        await newTab.evaluate(() => window.releaseSample());
        const recordedPlot = newTab.locator('.sm-graph g.sm-links path').first();
        await recordedPlot.waitFor({ state: 'attached' });
        assert.equal((await recordedPlot.getAttribute('d')).split('L').length, 13);
        assert.equal(await newTab.evaluate(() => Object.keys(sessionStorage).some(key => key.startsWith('smartisan.monitor.history'))), false);
        const bandwidth = newTab.locator('.sm-plot').filter({ has: newTab.getByRole('heading', { name: 'Bandwidth' }) });
        assert.deepEqual(await bandwidth.locator('.sm-current span').allTextContents(), ['↑ 1.2 GB/s', '↓ 987.7 GB/s']);
        for (const width of [320, 390, 1024, 1440]) {
            await newTab.setViewportSize({ width, height: 850 });
            assert.ok(await bandwidth.evaluate(card => {
                const { left, right } = card.getBoundingClientRect();
                return Array.from(card.querySelectorAll('.sm-current span, .sm-graph text')).every(label => {
                    const bounds = label.getBoundingClientRect();
                    return bounds.left >= left && bounds.right <= right;
                });
            }), `Bandwidth labels fit at ${width}px`);
        }
        await newTab.close();
        console.log('PASS: overview loading, history and fallback, editors, loading button, sidebar state and mobile focus');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
