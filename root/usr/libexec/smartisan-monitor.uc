'use strict';

import { glob, open, readfile, rename, writefile } from 'fs';
import { connect } from 'ubus';
import { statvfs } from 'luci.core';

const file = '/var/run/smartisan-monitor/history.json';
const interval = 5000;
const retention = 300000;

function milliseconds(monotonic) {
	const timestamp = clock(monotonic);
	return timestamp[0] * 1000 + int(timestamp[1] / 1000000);
}

function cpuTimes() {
	const row = match(readfile('/proc/stat', 512), /^cpu\s+([^\n]+)/);
	if (!row) return null;
	const times = map(slice(split(trim(row[1]), /\s+/), 0, 8), n => int(n));
	let total = 0;
	for (let ticks in times) total += ticks;
	return { total, idle: times[3] + times[4] };
}

function memory() {
	let values = {};
	for (let line in split(readfile('/proc/meminfo') ?? '', '\n')) {
		const entry = match(line, /^(MemTotal|MemAvailable|MemFree|SwapTotal|SwapFree):\s+([0-9]+)\s+kB/);
		if (entry) values[entry[1]] = int(entry[2]) * 1024;
	}
	return values;
}

function wan(bus) {
	const interfaces = bus?.call('network.interface', 'dump')?.interface ?? [];
	for (let target in ['0.0.0.0', '::']) {
		const routes = filter(interfaces, iface => iface.up && iface.l3_device &&
			length(filter(iface.route ?? [], route => route.target == target && route.mask == 0 && !route.table)));
		sort(routes, (a, b) => (a.metric ?? 0) - (b.metric ?? 0) || strcmp(a.interface, b.interface));
		for (let route in routes) {
			const name = route.l3_device;
			if (!match(name, /^[^\/]+$/) || name in ['.', '..']) continue;
			const stats = bus.call('network.device', 'status', { name })?.statistics;
			if (stats)
				return { iface: name, rx: stats.rx_bytes, tx: stats.tx_bytes,
					index: readfile(`/sys/class/net/${name}/ifindex`) };
		}
	}
	return {};
}

function connections() {
	const count = readfile('/proc/sys/net/netfilter/nf_conntrack_count');
	const fd = open('/proc/net/nf_conntrack', 'r') ?? open('/proc/net/ip_conntrack', 'r');
	let result = { count: count != null ? int(count) : null };
	if (!fd) return result;
	result.tcp = 0;
	result.udp = 0;
	for (let line = fd.read('line'); line; line = fd.read('line')) {
		const protocol = match(line, /^(ipv[46]\s+[0-9]+\s+)?(tcp|udp)\s/);
		if (protocol) result[protocol[2]]++;
	}
	fd.close();
	return result;
}

let history = [];
try {
	const saved = json(readfile(file) ?? '[]');
	if (type(saved) == 'array') history = saved;
} catch (error) {
	// An unreadable history should not prevent new samples from being recorded.
}
let previous, previousCPU, previousWAN;
while (true) {
	const tick = milliseconds(true), now = milliseconds(false);
	let elapsed = previous ? tick - previous.tick : 0;
	// NTP can step the wall clock at startup. Do not keep points on the old timeline.
	const clockStep = previous ? now - previous.time - elapsed : 0;
	if (clockStep > interval || clockStep < -interval) history = [];
	const bus = connect();
	const net = wan(bus);
	bus?.disconnect();
	const cpu = cpuTimes();
	const ticks = cpu && previousCPU ? cpu.total - previousCPU.total : 0;
	const delta = key => elapsed > 0 && elapsed <= interval * 2.2 && previousWAN &&
		previousWAN.iface == net.iface && previousWAN.index == net.index &&
		net[key] != null && previousWAN[key] != null && net[key] >= previousWAN[key]
		? (net[key] - previousWAN[key]) * 1000.0 / elapsed : null;

	const mem = memory(), disk = statvfs('/');
	const available = mem.MemAvailable ?? mem.MemFree;
	const load = match(readfile('/proc/loadavg'), /^([0-9.]+)/);
	const ct = connections();
	push(history, {
		time: now,
		cpu: ticks > 0 && elapsed <= interval * 2.2 ? max(0, min(100, (1 - (cpu.idle - previousCPU.idle) / (ticks * 1.0)) * 100)) : null,
		load: load ? +load[1] : null,
		ram: mem.MemTotal != null && available != null ? mem.MemTotal - available : null,
		total: mem.MemTotal,
		swap: mem.SwapTotal != null && mem.SwapFree != null ? mem.SwapTotal - mem.SwapFree : null,
		swapTotal: mem.SwapTotal,
		disk: disk ? (disk.blocks - disk.bfree) * disk.frsize : null,
		diskTotal: disk ? disk.blocks * disk.frsize : null,
		iface: net.iface, rx: net.rx, tx: net.tx, down: delta('rx'), up: delta('tx'),
		count: ct.count, tcp: ct.tcp, udp: ct.udp, proc: length(glob('/proc/[0-9]*')) || null
	});
	history = filter(history, sample => sample?.time >= now - retention && sample.time <= now);
	if (length(history) > 61) history = slice(history, -61);
	if (writefile(file + '.new', sprintf('%J', history)) == null || !rename(file + '.new', file))
		die('Could not save Smartisan monitoring history');
	previous = { tick, time: now };
	previousCPU = cpu;
	previousWAN = net;
	sleep(max(1, interval - (milliseconds(true) - tick)));
}
