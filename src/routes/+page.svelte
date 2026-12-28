<script lang="ts">
	import { onMount } from 'svelte';
	import NetworkCanvas from '$lib/NetworkCanvas.svelte';
	import HudPanel from '$lib/HudPanel.svelte';
	import { sim, startSim } from '$lib/sim.svelte';
	import { fleet, startFleetProbe } from '$lib/fleet.svelte';
	import { SITES, siteUrl } from '$lib/sites';

	onMount(() => {
		startSim();
		startFleetProbe();
	});

	const money = (n: number) => '$' + n.toLocaleString('en-US');
</script>

<svelte:head>
	<title>R.A.J. // OPS</title>
</svelte:head>

<NetworkCanvas />

<div class="hud">
	<header class="topbar">
		<h1>R.A.J. <span>// OPS</span></h1>
		<p class="sim-note">
			<strong>SIMULATED DATA</strong> — stats, outreach, clients, agents, generation and replies
			are randomly generated demo figures. Only FLEET is live.
		</p>
		<div class="clock">
			<div class="time">{sim.time}</div>
			<div class="date">{sim.date}</div>
		</div>
	</header>

	<div class="col left">
		<HudPanel title="DAILY STATS">
			<div class="revenue">{money(sim.revenue)}</div>
			<div class="rev-label">REVENUE / MTD</div>
			<div class="row"><span>NEW CLIENTS</span><b>{sim.newClients}</b></div>
			<div class="row"><span>CALLS BOOKED</span><b>{sim.callsBooked}</b></div>
			<div class="row"><span>SHOW RATE</span><b>{sim.showRate}%</b></div>
		</HudPanel>

		<HudPanel title="OUTREACH">
			<div class="row"><span>SENT</span><b>{sim.outreach.sent.toLocaleString()}</b></div>
			<div class="bar"><i style:width="100%"></i></div>
			<div class="row"><span>OPENED</span><b>{sim.outreach.opened.toLocaleString()}</b></div>
			<div class="bar"><i style:width={(sim.outreach.opened / sim.outreach.sent) * 100 + '%'}></i></div>
			<div class="row"><span>REPLIED</span><b>{sim.outreach.replied.toLocaleString()}</b></div>
			<div class="bar"><i style:width={(sim.outreach.replied / sim.outreach.sent) * 100 + '%'}></i></div>
		</HudPanel>

		<HudPanel title="CLIENTS">
			<ul class="clients">
				{#each sim.clients as c (c)}
					<li>▸ {c}</li>
				{/each}
			</ul>
		</HudPanel>

		<HudPanel title="FLEET">
			<div class="row">
				<span>NODES</span><b>{fleet.total}</b>
			</div>
			<div class="row">
				<span>ONLINE</span><b class="online-count">{fleet.online}</b>
			</div>
			<div class="bar"><i style:width={(fleet.probed / fleet.total) * 100 + '%'}></i></div>
			<div class="fleet-grid">
				{#each SITES as s (s.name)}
					<a
						class="cell {fleet.status[s.name]}"
						href={siteUrl(s)}
						target="_blank"
						rel="noopener noreferrer"
						title="{s.label} — {fleet.status[s.name].toUpperCase()}"
					>
						{s.n === 0 ? 'H' : s.n}
					</a>
				{/each}
			</div>
		</HudPanel>
	</div>

	<div class="col right">
		<HudPanel title="AGENTS">
			{#each sim.agents as a (a.name)}
				<div class="agent">
					<div class="row"><span class="aname">{a.name}</span><b>{a.load}%</b></div>
					<div class="atask">{a.task}</div>
					<div class="bar"><i style:width={a.load + '%'}></i></div>
				</div>
			{/each}
		</HudPanel>

		<HudPanel title="GENERATION">
			<div class="row"><span>EMAILS</span><b>{sim.generation.emails.toLocaleString()}</b></div>
			<div class="row"><span>POSTS</span><b>{sim.generation.posts.toLocaleString()}</b></div>
			<div class="row"><span>SCRIPTS</span><b>{sim.generation.scripts.toLocaleString()}</b></div>
		</HudPanel>

		<HudPanel title="REPLIES">
			{#each sim.replies as r (r.at + r.from)}
				<div class="reply">
					<div class="rhead"><span>{r.from}</span><span class="rat">{r.at}</span></div>
					<div class="rtext">“{r.text}”</div>
				</div>
			{/each}
		</HudPanel>
	</div>

	<footer class="ticker" aria-hidden="true">
		<div class="tape">{sim.ticker.repeat(4)}</div>
	</footer>
</div>

<style>
	:global(body) {
		margin: 0;
		background: #02040d;
		color: #cfe6ff;
		font-family: 'Share Tech Mono', monospace;
	}

	.hud {
		position: relative;
		min-height: 100vh;
		min-height: 100dvh;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: clamp(200px, 19vw, 280px) 1fr clamp(200px, 19vw, 280px);
		grid-template-rows: auto 1fr auto;
		gap: 0.8rem;
		padding: 0.9rem 1.1rem;
		pointer-events: none;
	}

	.topbar {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}

	h1 {
		font-family: 'Rajdhani', sans-serif;
		font-weight: 700;
		font-size: 1.5rem;
		letter-spacing: 0.45em;
		margin: 0;
		color: #eaf5ff;
		text-shadow: 0 0 16px rgba(120, 190, 255, 0.9);
	}
	h1 span {
		color: #5f9dff;
		font-weight: 500;
	}

	.sim-note {
		flex: 1;
		margin: 0 1rem;
		text-align: center;
		font-size: 0.74rem;
		letter-spacing: 0.08em;
		color: #ffd27a;
	}

	.clock {
		text-align: right;
	}
	.time {
		font-size: 1.25rem;
		color: #eaf5ff;
		text-shadow: 0 0 12px rgba(120, 190, 255, 0.8);
	}
	.date {
		font-size: 0.7rem;
		letter-spacing: 0.25em;
		color: #6fa3e8;
	}

	.col {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		grid-row: 2;
		min-height: 0;
	}
	.left {
		grid-column: 1;
	}
	.right {
		grid-column: 3;
	}

	.revenue {
		font-size: 1.7rem;
		color: #6cffb0;
		text-shadow: 0 0 14px rgba(80, 255, 160, 0.55);
	}
	.rev-label {
		font-size: 0.62rem;
		letter-spacing: 0.3em;
		color: #6fa3e8;
		margin-bottom: 0.55rem;
	}

	.row {
		display: flex;
		justify-content: space-between;
		font-size: 0.74rem;
		letter-spacing: 0.08em;
		color: #9dc2f2;
		padding: 0.18rem 0;
	}
	.row b {
		color: #eaf5ff;
		font-weight: 400;
		text-shadow: 0 0 8px rgba(120, 190, 255, 0.6);
	}

	.bar {
		height: 3px;
		background: rgba(90, 160, 255, 0.15);
		margin: 0.1rem 0 0.4rem;
	}
	.bar i {
		display: block;
		height: 100%;
		background: linear-gradient(90deg, #2f7dff, #7fd0ff);
		box-shadow: 0 0 8px rgba(90, 170, 255, 0.8);
		transition: width 0.8s ease;
	}

	.clients {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 0.72rem;
		letter-spacing: 0.1em;
	}
	.clients li {
		padding: 0.16rem 0;
		color: #9dc2f2;
	}

	.online-count {
		color: #6cffb0;
		text-shadow: 0 0 8px rgba(80, 255, 160, 0.6);
	}

	.fleet-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(1.35rem, 1fr));
		gap: 2px;
		margin-top: 0.45rem;
		max-height: 9.5rem;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: rgba(90, 160, 255, 0.35) transparent;
	}
	.cell {
		display: flex;
		align-items: center;
		justify-content: center;
		aspect-ratio: 1;
		font-size: 0.52rem;
		text-decoration: none;
		color: #44608f;
		border: 1px solid rgba(90, 160, 255, 0.12);
		background: rgba(20, 40, 90, 0.15);
	}
	.cell.unknown {
		animation: probe-pulse 1.6s ease-in-out infinite;
	}
	.cell.online {
		color: #02040d;
		background: #6cffb0;
		border-color: #6cffb0;
		box-shadow: 0 0 8px rgba(80, 255, 160, 0.7);
		font-weight: 700;
	}
	.cell:hover {
		border-color: rgba(160, 220, 255, 0.8);
		color: #eaf5ff;
	}
	.cell.online:hover {
		color: #02040d;
	}
	@keyframes probe-pulse {
		0%,
		100% {
			opacity: 0.45;
		}
		50% {
			opacity: 1;
		}
	}

	.agent {
		margin-bottom: 0.45rem;
	}
	.aname {
		color: #eaf5ff;
	}
	.atask {
		font-size: 0.62rem;
		color: #5f87c8;
		letter-spacing: 0.12em;
	}

	.reply {
		border-left: 2px solid rgba(90, 160, 255, 0.4);
		padding: 0.25rem 0 0.25rem 0.5rem;
		margin-bottom: 0.45rem;
	}
	.rhead {
		display: flex;
		justify-content: space-between;
		font-size: 0.66rem;
		color: #8fc6ff;
		letter-spacing: 0.08em;
	}
	.rat {
		color: #5f87c8;
	}
	.rtext {
		font-size: 0.72rem;
		color: #cfe6ff;
		margin-top: 0.12rem;
	}

	.ticker {
		grid-column: 1 / -1;
		overflow: hidden;
		border-top: 1px solid rgba(90, 160, 255, 0.25);
		padding-top: 0.4rem;
		font-size: 0.68rem;
		letter-spacing: 0.22em;
		color: #6fa3e8;
		white-space: nowrap;
	}
	.tape {
		display: inline-block;
		animation: scroll 40s linear infinite;
	}
	@keyframes scroll {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(-25%);
		}
	}

	@media (max-width: 900px) {
		.hud {
			grid-template-columns: 1fr 1fr;
			grid-template-rows: auto 1fr 1fr auto;
		}
		.left {
			grid-column: 1;
			grid-row: 2 / 4;
		}
		.right {
			grid-column: 2;
			grid-row: 2 / 4;
		}
	}
</style>
