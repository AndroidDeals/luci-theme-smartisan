const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const overview = fs.readFileSync(process.env.SMARTISAN_OVERVIEW, 'utf8');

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
<main id="maincontent"><div id="tabmenu" style="display:none"></div><div id="view">
${card('system', `<table class="table">${device}</table>`)}
${card('unsupported', progress).replace('class="cbi-section"', 'class="cbi-section" style="display:none"')}
${card('memory', `<table class="table">${progressRow.repeat(2)}</table>`)}${card('storage', progress)}${card('network', 'Network information')}
<div class="cbi-value"><div data-idref="editor"><textarea rows="30"></textarea></div></div>
<div class="cbi-value"><div class="cbi-value-field"><div data-idref="legacy"><textarea rows="30"></textarea></div></div></div>
<button id="wait" class="btn">正在备份</button><div class="modal"><button class="btn spinning">等待</button></div>
<div class="oc" style="--primary-color: #9a4a19; --text-on-primary: white; --btn-primary-hover: #7c3b14">
<style>.oc .dashboard-btn { background-color: var(--primary-color) !important; color: var(--text-on-primary) !important; }
.oc .dashboard-btn:hover { background: var(--btn-primary-hover) !important; }</style>
<button class="dashboard-btn">Metacubexd</button></div>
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
const dashboardFixture = fixture.replace('<div id="view">', overview + '<div id="view">');
const overviewBoot = `
const args = new URLSearchParams(location.search);
const firstSample = new Promise(resolve => { window.releaseSample = resolve; });
const firstBoard = new Promise(resolve => { window.releaseBoard = resolve; });
const firstHistory = new Promise(resolve => { window.releaseHistory = resolve; });
let infoCalls = 0;
const rpc = { declare: ({ method }) => async () => {
    if (method === 'board') {
        if (args.has('slow')) await firstBoard;
        return { hostname: 'router' };
    }
    if (method === 'history' && args.has('slow')) await firstHistory;
    if (method === 'history' && args.has('recorded')) {
        const now = Date.now();
        return { now, samples: Array.from({ length: 13 }, (_, i) => ({
            time: now - 62000 + i * 5000, load: 0.5, cpu: 20, up: 1234500000, down: 987654321000
        })) };
    }
    if (method === 'info') {
        await firstSample;
        if (++infoCalls === 1 && args.has('fail')) throw new Error('System RPC is not ready');
        return { load: [32768, 65535, 0], memory: { total: 1024, free: 512 }, root: { total: 64, used: 32 } };
    }
    return [];
} };
const network = { getWANNetworks: async () => [], getWAN6Networks: async () => [] };
const poll = { add: refresh => { window.refreshMonitor = refresh; } };
L.require = async name => {
    if (name === 'menu-smartisan') {
        if (args.has('slow')) await new Promise(resolve => { window.releaseMenu = resolve; });
        return navigation.initOverview();
    }
    if (args.has('slow')) await new Promise(resolve => { window.releaseModule = resolve; });
    if (args.has('noModule')) throw new Error('Dashboard module is unavailable');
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
            return route.fulfill({ contentType: 'text/html', body: `${start === overviewBoot ? dashboardFixture : fixture}<script>${boot}${start}</script>` });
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

        const openClash = page.getByRole('button', { name: 'Metacubexd' });
        const background = button => button.evaluate(el => {
            const style = getComputedStyle(el);
            return [style.backgroundImage, style.backgroundColor, style.color];
        });
        for (const dark of [false, true]) {
            await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), dark);
            await page.mouse.move(0, 0);
            assert.deepEqual(await background(openClash), ['none', 'rgb(154, 74, 25)', 'rgb(255, 255, 255)']);
            assert.match((await background(page.locator('#wait')))[0], /^linear-gradient/);
            await openClash.hover();
            assert.deepEqual(await background(openClash), ['none', 'rgb(124, 59, 20)', 'rgb(255, 255, 255)']);
        }
        await page.evaluate(() => document.documentElement.classList.remove('dark'));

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

        await page.evaluate(() => {
            L.env.dispatchpath = ['admin', 'services', 'openclash', 'client'];
            String.prototype.format = function(...values) {
                return this.replace(/%s/g, () => values.shift());
            };
            const client = { title: 'Running status', satisfied: true };
            const openclash = { title: 'OpenClash', satisfied: true,
                action: { type: 'alias', path: 'admin/services/openclash/client' }, children: {
                    client, settings: { title: 'Settings', satisfied: true },
                    restricted: { title: 'Restricted', satisfied: false }
                } };
            const services = { title: 'Services', satisfied: true, children: { openclash } };
            const tree = { children: { admin: { title: 'Admin', satisfied: true, children: { services } } } };
            ui.menu.getChildren = node => Object.entries(node.children || {})
                .filter(([, child]) => child.satisfied && child.title)
                .map(([name, child]) => child.action?.type === 'alias'
                    ? { ...child, name, children: client.children } : { ...child, name });
            navigation.render(tree);
        });
        assert.deepEqual(await page.locator('#tabmenu a').allTextContents(), ['Running status', 'Settings']);
        assert.equal(await page.locator('#tabmenu .active a').getAttribute('href'), '/admin/services/openclash/client');
        assert.equal(await page.locator('#smartisan-breadcrumb').textContent(), 'Services/OpenClash/Running status');

        await page.goto('http://smartisan.test/admin/status/p0?monitor');
        const dashboard = page.locator('.smartisan-monitor');
        await dashboard.waitFor({ state: 'visible' });
        assert.equal(await box('#system'), null);
        assert.equal(await dashboard.locator('.sm-stats strong').first().textContent(), '—');
        assert.equal(await dashboard.locator('.sm-plot').count(), 6);
        assert.ok(await box('#network'));
        await page.evaluate(() => window.releaseSample());
        const loadPath = dashboard.locator('.sm-graph g.sm-links path').first();
        await loadPath.waitFor({ state: 'attached' });
        const firstPoint = await loadPath.getAttribute('d');
        assert.match(firstPoint, /^M[^L]+$/);
        assert.equal(await dashboard.locator('.sm-graph text.sm-axis.sm-links').count(), 5);

        await page.reload();
        await page.evaluate(() => window.releaseSample());
        await loadPath.waitFor({ state: 'attached' });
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
        await loadPath.waitFor({ state: 'attached' });
        assert.match(await loadPath.getAttribute('d'), /^M[^ML]+M[^ML]+$/);
        assert.equal(await dashboard.locator('.sm-graph g.sm-links circle').count(), 2);

        await page.goto('http://smartisan.test/admin/status/p0?monitor&fail');
        await dashboard.waitFor({ state: 'visible' });
        await page.evaluate(() => window.releaseSample());
        assert.equal(await loadPath.count(), 0);
        await dashboard.getByRole('button', { name: 'Show LuCI details' }).click();
        assert.ok(await box('#system'));
        await page.evaluate(() => window.refreshMonitor());
        await loadPath.waitFor({ state: 'attached' });
        assert.ok(await box('#system'));

        await page.goto('http://smartisan.test/admin/status/p0?monitor&noModule');
        await page.locator('#system').waitFor({ state: 'visible' });
        assert.equal(await dashboard.count(), 0);

        const newTab = await browser.newPage();
        await newTab.route('http://smartisan.test/**', route => route.fulfill({ contentType: 'text/html', body: `${dashboardFixture}<script>${boot}${overviewBoot}</script>` }));
        await newTab.clock.install();
        await newTab.goto('http://smartisan.test/admin/status/p0?monitor&recorded&slow');
        const newDashboard = newTab.locator('.smartisan-monitor');
        await newDashboard.waitFor({ state: 'visible' });
        await newTab.clock.fastForward(9000);
        assert.ok(await newDashboard.isVisible());
        assert.equal(await newDashboard.locator('[data-field="hostname"]').textContent(), 'boot-router');
        assert.equal(await newDashboard.locator('[data-field="model"]').textContent(), 'Test <router>');
        assert.equal(await newDashboard.locator('.sm-panel').count(), 14);
        const initial = await newDashboard.elementHandle();
        assert.equal(await newTab.locator('#system').isVisible(), false);
        await newTab.evaluate(() => window.releaseMenu());
        await newTab.clock.fastForward(9000);
        assert.equal(await newTab.locator('#system').isVisible(), false);
        assert.ok(await newTab.locator('#network').isVisible());
        await newTab.evaluate(() => window.releaseModule());
        assert.ok(await initial.evaluate(el => el.isConnected));
        assert.equal(await newDashboard.locator('.sm-graph g').count(), 0);
        await newTab.evaluate(() => window.releaseHistory());
        const recordedPlot = newTab.locator('.sm-graph g.sm-links path').first();
        await recordedPlot.waitFor({ state: 'attached' });
        assert.equal((await recordedPlot.getAttribute('d')).split('L').length, 13);
        await newTab.evaluate(() => { window.releaseBoard(); window.releaseSample(); });
        await newDashboard.getByText('router', { exact: true }).waitFor();
        assert.equal(await newTab.evaluate(() => Object.keys(sessionStorage).some(key => key.startsWith('smartisan.monitor.history'))), false);
        const bandwidth = newTab.locator('.sm-plot').filter({ has: newTab.getByRole('heading', { name: 'Bandwidth' }) });
        const speed = bandwidth.locator('.sm-current span');
        await speed.last().waitFor({ state: 'visible' });
        assert.deepEqual(await speed.allTextContents(), ['↑ 1.2 GB/s', '↓ 987.7 GB/s']);
        assert.equal(await newDashboard.locator('.sm-graph g').count(), 13);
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
