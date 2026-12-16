// Exercise the installed LuCI templates without starting an HTTP server.
import runtime from 'luci.runtime';
import { entityencode, striptags } from 'html';

const env = {
	entityencode, striptags, _: text => text,
	ctx: { request_path: ['admin', 'status', 'overview'] },
	dispatcher: { lang: 'en', build_url: () => '/' },
	http: { prepare_content: () => {}, write: text => print(text) },
	ubus: { call: () => ({ model: 'Test <router>', hostname: 'boot-router' }) }
};
const luci = runtime(env);
const html = render(() => luci.render_any('themes/smartisan/header'));
const start = index(html, '<section class="smartisan-monitor sm-pending">');
const end = index(html, '<script src=');
assert(start >= 0 && end > start);
assert(index(html, 'Test &#60;router&#62;') >= 0);
assert(index(html, 'Test <router>') < 0);
print(substr(html, start, end - start));
env.dispatcher.lang = 'zh_Hans';
assert(index(render(() => luci.render_any('themes/smartisan/header')), '硬件信息') >= 0);
assert(index(render(() => luci.render_any('themes/smartisan/header', { blank_page: true })), 'smartisan-monitor') < 0);
env.ctx.request_path = ['admin', 'system', 'system'];
assert(index(render(() => luci.render_any('themes/smartisan/header')), 'smartisan-monitor') < 0);
