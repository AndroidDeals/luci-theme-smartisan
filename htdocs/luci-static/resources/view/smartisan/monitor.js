'use strict';
'require baseclass';
'require rpc';
'require network';
'require poll';

const zh = document.documentElement.lang.startsWith('zh');
const t = (cn, en) => zh ? cn : en;
const missing = '—';
const valid = Number.isFinite;
const interval = Math.max(5, Number(L.env.pollinterval) || 5);
const historyWindow = 300000;
const maxSamples = 60;
const recorderGap = 11000;
const sampleGap = interval * 2200;
const info = rpc.declare({ object: 'system', method: 'info' });
const board = rpc.declare({ object: 'system', method: 'board' });
const routerHistory = rpc.declare({ object: 'smartisan', method: 'history', nobatch: true });
const processes = rpc.declare({ object: 'luci', method: 'getProcessList', expect: { result: [] } });
const connections = rpc.declare({ object: 'luci', method: 'getRealtimeStats', params: ['mode'], expect: { result: [] } });
const mounts = rpc.declare({ object: 'luci', method: 'getMountPoints', expect: { result: [] } });

function size(n) {
	if (!valid(n) || n < 0) return missing;
	const unit = Math.min(4, Math.floor(Math.log10(Math.max(1, n)) / 3));
	return (n / 1000 ** unit).toFixed(unit ? 1 : 0) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB'][unit];
}
const rate = n => valid(n) ? size(n) + '/s' : missing;
const value = n => valid(n) ? String(n) : missing;
const percent = n => valid(n) ? n.toFixed(1) + '%' : missing;
function uptime(seconds) {
	if (!valid(seconds)) return missing;
	const days = Math.floor(seconds / 86400);
	return (days ? days + t(' 天 ', 'd ') : '') + Math.floor(seconds / 3600 % 24) + t(' 小时 ', 'h ') + Math.floor(seconds / 60 % 60) + t(' 分钟', 'm');
}

function restoreHistory(key, now) {
	try {
		const samples = JSON.parse(sessionStorage.getItem(key));
		if (Array.isArray(samples))
			return samples.filter(sample => valid(sample?.time) && sample.time >= now - historyWindow && sample.time <= now).slice(-maxSamples);
	} catch (error) {
		// The overview can still collect samples when browser storage is unavailable.
	}
	return [];
}

// All outside text goes through textContent, including host names and firmware strings.
function el(tag, cls, text) {
	const node = document.createElement(tag);
	node.className = cls;
	if (text != null) node.textContent = text;
	return node;
}
const paths = {
	cpu: 'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
	ram: 'M3 6h18v11H3z M7 10v3m5-3v3m5-3v3M6 17v2m4-2v2m4-2v2m4-2v2',
	disk: 'M3 13l3-9h12l3 9v7H3z M3 13h18M7 16.5h1m3 0h1',
	net: 'M3 7h17l-4-4M21 17H4l4 4',
	links: 'M9 15l6-6M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3',
	proc: 'M2 12h5l3-8 4 16 3-8h5',
	clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
	system: 'M3 4h18v13H3z M12 17v3m-5 0h10',
	speed: 'M3 17a10 10 0 1 1 18 0M12 14l5-5 M11 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0'
};
function icon(key) {
	const span = el('span', 'sm-icon sm-' + key);
	span.setAttribute('aria-hidden', 'true');
	span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
	return span;
}

function chart(key, title, series, format, fixed) {
	const card = el('section', 'sm-panel sm-plot');
	const secondary = series.find(([, , , right]) => right);
	const header = el('div', 'sm-heading');
	const current = el('strong', 'sm-current', missing);
	header.append(icon(key), el('h3', '', title), current);
	const graph = el('div', 'sm-graph');
	graph.innerHTML = '<svg viewBox="0 0 330 144" aria-hidden="true"></svg>';
	const legend = el('div', 'sm-legend');
	series.forEach(([name, label, color]) => legend.append(el('span', 'sm-' + color, label)));
	card.append(header, graph, legend);
	function draw(samples, text, now, gap) {
		current.replaceChildren(...(Array.isArray(text) ? text.map(part => el('span', '', part)) : [text]));
		const start = Math.min(now - interval * 2000, samples[0].time);
		const max = fixed || Math.max(4, Math.ceil(Math.max(0, ...series.flatMap(([name]) => samples.map(s => s[name]).filter(valid))) * 1.1 / 4) * 4);
		const loadMax = secondary && Math.ceil(Math.max(1, ...samples.map(s => s[secondary[0]]).filter(valid)));
		const labels = Array.from({ length: 5 }, (_, i) => String(format(max * (4 - i) / 4)));
		const left = Math.max(48, 8 + Math.max(...labels.map(label => label.length)) * 7);
		const right = secondary ? 294 : 318;
		const x = time => left + (right - left) * (time - start) / (now - start);
		let svg = '<svg viewBox="0 0 330 144" aria-hidden="true">';
		for (let i = 0; i <= 4; i++) {
			const y = 12 + i * 26;
			const fraction = (4 - i) / 4;
			const axis = secondary ? ` class="sm-axis sm-${series[0][2]}"` : '';
			svg += `<path class="sm-gridline" d="M${left} ${y}H${right}"/><text${axis} x="${left - 5}" y="${y + 3}" text-anchor="end">${labels[i]}</text>`;
			if (secondary) svg += `<text class="sm-axis sm-${secondary[2]}" x="${right + 5}" y="${y + 3}">${loadMax * fraction}</text>`;
		}
		for (let i = 0; i <= 3; i++) {
			const time = start + (now - start) * i / 3;
			svg += `<text x="${x(time)}" y="137" text-anchor="${['start','middle','middle','end'][i]}">${new Date(time).toTimeString().slice(0, 8)}</text>`;
		}
		series.forEach(([name, label, color, right]) => {
			const limit = right ? loadMax : max;
			let line = '', previous = 0, point = '', isolated = '', segmentLength = 0;
			for (const sample of samples) {
				if (!valid(sample[name])) { previous = 0; continue; }
				const px = x(sample.time), py = 116 - 104 * Math.min(1, sample[name] / limit);
				if (sample.time - previous > gap) {
					if (segmentLength === 1) isolated += point;
					segmentLength = 0;
				}
				line += (segmentLength ? 'L' : 'M') + px + ' ' + py;
				segmentLength++;
				point = `<circle cx="${px}" cy="${py}" r="2.5" fill="currentColor"/>`;
				previous = sample.time;
			}
			const dash = name === 'total' || name.endsWith('Total') ? 'stroke-dasharray="5 3"' : '';
			svg += `<g class="sm-${color}"><path d="${line}" ${dash} fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>${isolated}${point}</g>`;
		});
		graph.innerHTML = svg + '</svg>';
	}
	return { card, draw };
}

async function wan() {
	const routes = await Promise.all([network.getWANNetworks(), network.getWAN6Networks()]);
	const dev = routes.flat().map(n => n.getL3Device()).find(Boolean);
	return dev ? { iface: dev.getName(), rx: dev.getRXBytes(), tx: dev.getTXBytes() } : {};
}

return baseclass.extend({
	mount(main, loading) {
		if (!loading.isConnected || main.querySelector('.smartisan-monitor')) return;
		const root = el('section', 'smartisan-monitor');
		const stats = el('div', 'sm-stats'), panels = el('div', 'sm-panels'), plots = el('div', 'sm-plots');
		const fields = {};
		function field(parent, key, label, glyph) {
			const block = el('div', glyph ? 'sm-panel sm-stat' : 'sm-cell');
			const caption = el('span', 'sm-caption', label);
			if (glyph) caption.append(icon(glyph));
			fields[key] = el('strong', '', missing);
			block.append(caption, fields[key]);
			parent.append(block);
		}
		field(stats, 'traffic', t('累计流量', 'WAN traffic'), 'net');
		field(stats, 'speed', t('实时速率', 'WAN speed'), 'speed');
		field(stats, 'uptime', t('运行时间', 'Uptime'), 'clock');
		field(stats, 'count', t('活动连接', 'Connections'), 'links');
		function panel(key, title, cells) {
			const box = el('section', 'sm-panel');
			const heading = el('div', 'sm-heading');
			heading.append(icon(key), el('h3', '', title));
			const content = el('div', 'sm-cells sm-cells-' + key);
			cells.forEach(([name, label]) => field(content, name, label));
			box.append(heading, content);
			panels.append(box);
		}
		panel('cpu', t('硬件信息', 'Hardware'), [['model', t('设备型号', 'Model')], ['arch', 'CPU'], ['target', t('目标平台', 'Target')], ['load', t('平均负载', 'Load average')]]);
		panel('system', t('系统信息', 'System'), [['firmware', t('固件版本', 'Firmware')], ['kernel', t('内核版本', 'Kernel')], ['hostname', t('主机名', 'Hostname')], ['time', t('本地时间', 'Local time')]]);
		panel('disk', t('存储信息', 'Storage'), [['ram', t('内存', 'Memory')], ['swap', 'Swap'], ['disk', t('根分区', 'Root filesystem')]]);
		panel('net', t('网络信息', 'Network'), [['iface', t('上行接口', 'WAN device')], ['tx', t('累计上传', 'Sent')], ['rx', t('累计下载', 'Received')]]);
		const plotsByKey = {
			cpu: chart('cpu', t('CPU 与负载', 'CPU & load'), [['cpu',t('CPU 使用率','CPU usage'),'cpu'], ['load',t('1 分钟平均负载','1-minute load average'),'links',true]], n => n + '%', 100),
			ram: chart('ram', t('内存与 Swap', 'Memory & Swap'), [['ram','RAM','cpu'], ['total',t('内存总量','Total RAM'),'net'], ['swap','Swap','links'], ['swapTotal',t('Swap 总量','Total swap'),'ram']], size),
			disk: chart('disk', t('磁盘', 'Disk'), [['disk',t('已用','Used'),'disk'], ['diskTotal',t('总量','Total'),'net']], size),
			net: chart('net', t('实时网络', 'Bandwidth'), [['down',t('下载','Download'),'net'], ['up',t('上传','Upload'),'ram']], rate),
			links: chart('links', t('网络连接', 'Connections'), [['tcp','TCP','cpu'], ['udp','UDP','disk']], n => Math.round(n)),
			proc: chart('proc', t('进程', 'Processes'), [['proc',t('进程数','Processes'),'ram']], n => Math.round(n))
		};
		for (const plot of Object.values(plotsByKey)) plots.append(plot.card);
		const toggle = el('button', 'btn small', t('查看 LuCI 原始数据', 'Show LuCI details'));
		toggle.type = 'button';
		toggle.setAttribute('aria-expanded', 'false');
		toggle.onclick = () => {
			const open = root.classList.toggle('sm-expanded');
			toggle.setAttribute('aria-expanded', String(open));
			toggle.textContent = open ? t('收起原始数据', 'Hide LuCI details') : t('查看 LuCI 原始数据', 'Show LuCI details');
		};
		root.append(stats, panels, plots, toggle);
		loading.replaceWith(root);
		let historyKey, history = [];
		let boardPending = false;
		function show(values) {
			for (const [key, text] of Object.entries(values)) fields[key].textContent = text || missing;
		}
		async function refreshBoard() {
			if (historyKey || boardPending) return;
			boardPending = true;
			try {
				const device = await board();
				if (!device?.hostname || !root.isConnected) return;
				const architecture = Array.from(main.querySelector('.smartisan-device-overview')?.rows || [])
					.find(row => [_('Architecture'), '架构'].includes(row.cells[0]?.textContent.trim()));
				show({ model: device.model, arch: architecture?.cells[1]?.textContent || device.system,
					target: device.release?.target, firmware: device.release?.description, kernel: device.kernel, hostname: device.hostname });
				historyKey = 'smartisan.monitor.history.v1:' + device.hostname;
				const restored = restoreHistory(historyKey, Date.now());
				history = restored.filter(sample => sample.time < (history[0]?.time ?? Infinity)).concat(history).slice(-maxSamples);
			} catch (error) {
				console.warn('Smartisan board info:', error);
			} finally { boardPending = false; }
		}
		let running = false;
		async function refresh() {
			if (running || !root.isConnected || document.hidden) return;
			refreshBoard();
			running = true;
			try {
				const systemInfo = info().then(data => {
					if (data?.memory && root.isConnected) show({
						uptime: uptime(data.uptime), load: data.load?.map(n => (n / 65536).toFixed(2)).join(' · '),
						time: valid(data.localtime) ? new Date(data.localtime * 1000).toISOString().slice(0, 19).replace('T', ' ') : missing,
						ram: size(data.memory.total), swap: size(data.swap?.total)
					});
					return data;
				}).catch(() => null);
				const recorded = await routerHistory().catch(() => null);
				if (!root.isConnected) return;
				const recordedSamples = Array.isArray(recorded?.samples) && valid(recorded.now)
					? recorded.samples.filter(sample => valid(sample?.time) && sample.time >= recorded.now - historyWindow && sample.time <= recorded.now)
					: [];
				let samples = recordedSamples, now = recorded?.now;
				if (!samples.length) {
					const data = await systemInfo;
					if (!data?.memory || !root.isConnected) return;
					const [net, ct, list] = await Promise.all([wan().catch(() => ({})), connections('conntrack').catch(() => []), processes().catch(() => [])]);
					now = Date.now();
					const last = history.at(-1);
					const elapsed = last ? now - last.time : 0;
					const delta = key => elapsed > 0 && elapsed <= sampleGap && last.iface === net.iface &&
						valid(last[key]) && valid(net[key]) && net[key] >= last[key] ? (net[key] - last[key]) * 1000 / elapsed : null;
					const mem = data.memory, swap = data.swap || {};
					const rows = Array.from(main.querySelector('.smartisan-device-overview')?.rows || []);
					const cpuText = rows.find(row => /CPU/i.test(row.cells[0]?.textContent))?.cells[1]?.textContent;
					const disk = data.root || {};
					let diskTotal = disk.total * 1024, used = disk.used * 1024;
					if (!diskTotal) {
						const entries = await mounts().catch(() => []);
						const mount = entries.find(m => m.mount === '/') || entries.find(m => m.mount === '/overlay');
						diskTotal = mount?.size;
						used = diskTotal - mount?.free;
					}
					const connection = ct.at(-1);
					if (!root.isConnected) return;
					history.push({ time: now, ...net, cpu: parseFloat(cpuText?.match(/([\d.]+)\s*%/)?.[1]), load: data.load?.[0] / 65536,
						ram: mem.total - (mem.available ?? mem.free), total: mem.total, swap: swap.total - swap.free, swapTotal: swap.total,
						disk: used, diskTotal, down: delta('rx'), up: delta('tx'), tcp: connection?.[2], udp: connection?.[1],
						count: connection?.[1] + connection?.[2] + connection?.[3], proc: list.length || null });
					while (history.length > maxSamples || now - history[0].time > historyWindow) history.shift();
					if (historyKey) {
						try { sessionStorage.setItem(historyKey, JSON.stringify(history)); } catch (error) { /* optional storage */ }
					}
					samples = history;
				}
				const latest = samples.at(-1);
				const gap = recordedSamples.length ? recorderGap : sampleGap;
				const sample = now - latest.time <= gap ? latest : {};
				const speed = [`↑ ${rate(sample.up)}`, `↓ ${rate(sample.down)}`];
				const count = main.querySelector('.network-status-table ~ table .cbi-progressbar')?.title.split(' / ')[0];
				show({
					traffic: valid(sample.rx) && valid(sample.tx) ? size(sample.rx + sample.tx) : missing,
					speed: speed.join('  '), count: count || value(sample.count),
					disk: size(sample.diskTotal), iface: sample.iface, tx: size(sample.tx), rx: size(sample.rx)
				});
				plotsByKey.cpu.draw(samples, `${percent(sample.cpu)} · ${valid(sample.load) ? sample.load.toFixed(2) : missing}`, now, gap);
				plotsByKey.ram.draw(samples, `${size(sample.ram)} / ${size(sample.total)}`, now, gap);
				plotsByKey.disk.draw(samples, `${size(sample.disk)} / ${size(sample.diskTotal)}`, now, gap);
				plotsByKey.net.draw(samples, speed, now, gap);
				plotsByKey.links.draw(samples, `TCP ${value(sample.tcp)} · UDP ${value(sample.udp)}`, now, gap);
				plotsByKey.proc.draw(samples, value(sample.proc), now, gap);
				await systemInfo;
			} catch (error) {
				console.warn('Smartisan telemetry:', error);
			} finally { running = false; }
		}
		poll.add(refresh, interval);
		refresh();
	}
});
