// Live fleet telemetry — probes every raj property at runtime and tracks which are online.
// Served from the same wolfwdavid.github.io origin, so the probes are plain same-origin HEADs.

import { SITES, siteUrl, type FleetSite } from './sites';

export type SiteStatus = 'unknown' | 'online' | 'offline';

export const fleet = $state({
	status: Object.fromEntries(SITES.map((s) => [s.name, 'unknown'])) as Record<string, SiteStatus>,
	online: 0,
	probed: 0,
	total: SITES.length
});

async function probe(site: FleetSite): Promise<void> {
	let ok = false;
	try {
		const res = await fetch(siteUrl(site), { method: 'HEAD', cache: 'no-store' });
		ok = res.ok;
	} catch {
		ok = false;
	}
	fleet.status[site.name] = ok ? 'online' : 'offline';
	fleet.probed += 1;
	if (ok) fleet.online += 1;
}

let started = false;

export function startFleetProbe(concurrency = 12): void {
	if (started) return;
	started = true;
	const queue = [...SITES];
	const worker = async () => {
		for (let s = queue.shift(); s; s = queue.shift()) await probe(s);
	};
	for (let i = 0; i < concurrency; i++) void worker();
}
