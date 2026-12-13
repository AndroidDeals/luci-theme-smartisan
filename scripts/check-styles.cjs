// Developer-only audit. LuCI and the offline preview use the same unbuilt CSS.
const fs = require('node:fs');
const path = require('node:path');
const postcss = require('postcss');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const css = postcss.parse(read('htdocs/luci-static/smartisan/cascade.css'));
const preview = read('preview/index.html');
const helpers = postcss.parse(preview.match(/<style>([\s\S]*?)<\/style>/)[1]);
const properties = new Set(['--zone-color-rgb']); // supplied by the LuCI firewall widget
const adapters = new Set(['admin-system-package-manager', 'admin-network-diagnostics',
    'admin-system-startup', 'admin-status-overview', 'admin-status-realtime']);
let issues = 0;
function report(node, message) {
    issues++;
    console.error(`${node.root() === css ? 'cascade.css' : 'preview <style>'}:${node.source.start.line}: ${message}`);
}
function checkScope(parent) {
    const seen = new Set();
    for (const node of parent.nodes) {
        const key = node.type === 'rule' ? [...node.selectors].sort().join(', ') : node.prop;
        if (key && seen.has(key)) report(node, `重复规则或属性：${key}`);
        if (key) seen.add(key);
        if (node.nodes) checkScope(node);
    }
}
css.walkDecls(/^--/, d => properties.add(d.prop));
for (const sheet of [css, helpers]) {
    checkScope(sheet);
    sheet.walkRules(rule => {
        if (sheet === css && rule.selector.includes('#preview-')) report(rule, '预览专用选择器进入主题');
        for (const match of rule.selector.matchAll(/\[data-page\^?=["']([^"']+)/g)) {
            if (!adapters.has(match[1])) report(rule, `新页面特例需审核：${match[1]}`);
        }
    });
    sheet.walkDecls(d => {
        for (const [, name] of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
            if (!properties.has(name)) report(d, `未定义变量：${name}`);
        }
        if (d.prop.startsWith('--')) return;
        if (/^(?:min-)?height$/.test(d.prop) && /^(?:2(?:\.25|\.375|\.5|\.75)?rem|(?:32|36|38|40|44)px)$/.test(d.value))
            report(d, '请引用 --control-* 或组件变量');
        if (d.prop === 'border-radius' && /^(?:[.\d]+(?:px|rem))$/.test(d.value))
            report(d, '请引用 --radius-*');
        if (/^(?:min-|max-)?(?:width|height)$/.test(d.prop) && /\bdata-page\b/.test(d.parent.selector || '') && /\d(?:px|rem)/.test(d.value))
            report(d, '不要按路由写死控件尺寸');
    });
}
const templates = 'ucode/template/themes/smartisan/';
for (const file of ['preview/index.html', 'htdocs/luci-static/resources/menu-smartisan.js',
    ...['header.ut', 'footer.ut', 'sysauth.ut'].map(f => templates + f)]) {
    read(file).split('\n').forEach((line, i) => {
        if (/style=["'][^"']*(?:width|height|padding|margin|gap)\s*:\s*[.\d]+(?:px|rem)|\.style\.(?:cssText|width|height|padding|margin|gap)\s*=/.test(line)) {
            issues++;
            console.error(`${file}:${i+1}: 请将静态布局移入样式表`);
        }
    });
}
if (issues) process.exitCode = 1;
else console.log('PASS: 样式作用域、变量引用、组件尺寸、页面特例与行内布局');
