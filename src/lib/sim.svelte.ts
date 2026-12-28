// Simulated agency telemetry — everything on the dashboard ticks from here.

export interface Reply {
	from: string;
	text: string;
	at: string;
}

const FIRST = ['Maya', 'Jordan', 'Priya', 'Marcus', 'Elena', 'Sam', 'Diego', 'Aisha', 'Noah', 'Lena'];
const LAST = ['Chen', 'Alvarez', 'Patel', 'Brooks', 'Kim', 'Okafor', 'Novak', 'Reyes', 'Singh', 'Moreau'];
const REPLY_LINES = [
	'this is exactly what we needed — send the proposal',
	'can we hop on a call thursday?',
	'your competitor analysis was scary accurate',
	'ok the demo sold me. pricing?',
	'we want the full outreach package',
	'who wrote this email? it sounds human',
	'following up — still interested',
	'my cofounder says yes. next steps?',
	'can you handle 3 more brands?',
	'the replies are converting at 2x our old agency'
];
const CLIENT_POOL = [
	'NORTHWIND LABS',
	'HALCYON MEDIA',
	'VECTOR & CO',
	'BLUEPRINT FIT',
	'ORBITAL COFFEE',
	'KESTREL FINANCE',
	'LUMEN DENTAL',
	'PARALLAX GYM',
	'SAFFRON KITCHEN',
	'ATLAS ROOFING',
	'MERIDIAN SPA',
	'QUARTZ REALTY'
];

function pick<T>(arr: T[]): T {
	return arr[Math.floor(Math.random() * arr.length)];
}

function clock(): string {
	return new Date().toLocaleTimeString('en-US', { hour12: false });
}

export const sim = $state({
	time: clock(),
	date: new Date().toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric'
	}),
	revenue: 11300,
	newClients: 3,
	callsBooked: 7,
	showRate: 86,
	outreach: { sent: 1547, opened: 962, replied: 113 },
	generation: { emails: 4210, posts: 318, scripts: 64 },
	agents: [
		{ name: 'SCOUT', task: 'lead scraping', load: 72 },
		{ name: 'QUILL', task: 'copy generation', load: 91 },
		{ name: 'ECHO', task: 'reply handling', load: 64 },
		{ name: 'LEDGER', task: 'invoicing', load: 23 },
		{ name: 'PULSE', task: 'analytics', load: 48 }
	],
	clients: CLIENT_POOL.slice(0, 8),
	replies: [
		{ from: 'Maya Chen', text: 'ok the demo sold me. pricing?', at: clock() },
		{ from: 'Diego Reyes', text: 'we want the full outreach package', at: clock() }
	] as Reply[],
	ticker: 'SIMULATED DATA — ALL SYSTEMS NOMINAL — 5 AGENTS ACTIVE — OUTREACH BATCH 47 RUNNING — NEXT INVOICE CYCLE IN 02:14:33 — '
});

let timers: ReturnType<typeof setInterval>[] = [];

export function startSim(): () => void {
	timers.push(
		setInterval(() => {
			sim.time = clock();
		}, 1000),

		setInterval(() => {
			sim.outreach.sent += Math.floor(Math.random() * 4);
			sim.outreach.opened += Math.floor(Math.random() * 3);
			if (Math.random() < 0.4) sim.outreach.replied += 1;
			sim.generation.emails += Math.floor(Math.random() * 3);
			if (Math.random() < 0.2) sim.generation.posts += 1;
			if (Math.random() < 0.08) sim.generation.scripts += 1;
			for (const a of sim.agents) {
				a.load = Math.max(8, Math.min(99, a.load + Math.floor(Math.random() * 11) - 5));
			}
		}, 1400),

		setInterval(() => {
			if (Math.random() < 0.5) sim.revenue += 25 * Math.floor(Math.random() * 8);
			if (Math.random() < 0.15) sim.callsBooked += 1;
			if (Math.random() < 0.08) {
				sim.newClients += 1;
				sim.clients = [pick(CLIENT_POOL), ...sim.clients].slice(0, 8);
			}
		}, 3000),

		setInterval(() => {
			const reply: Reply = {
				from: `${pick(FIRST)} ${pick(LAST)}`,
				text: pick(REPLY_LINES),
				at: clock()
			};
			sim.replies = [reply, ...sim.replies].slice(0, 5);
		}, 5200)
	);

	return () => {
		for (const t of timers) clearInterval(t);
		timers = [];
	};
}
