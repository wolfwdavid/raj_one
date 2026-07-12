<script lang="ts">
	import { onMount } from 'svelte';

	// Cluster palette sampled from the reference: red, orange, green, cyan, blue, purple, magenta, gold
	const CLUSTER_HUES = [358, 28, 130, 185, 215, 268, 312, 48];
	const PARTICLES = 2400;
	const MAX_DPR = 1.5;

	import { SITES, siteUrl, type FleetSite } from './sites';
	import { fleet } from './fleet.svelte';

	// Fleet gateway nodes — every raj property is a particle in the field.
	// Deterministic golden-angle spiral placement in the outer band, keyed by site number.
	const GOLDEN = 2.399963;
	const fleetAngle = (s: FleetSite) => s.n * GOLDEN;
	const fleetRadius = (s: FleetSite) => 0.55 + 0.4 * ((s.n * 0.618034) % 1);
	const HIT_RADIUS = 13; // px hover hit-test around each fleet node

	// Featured gateway — keeps a permanently visible label pill on its node.
	const FEATURED = SITES.find((s) => s.name === 'raj_two');
	const FEATURED_LABEL = 'RAJ · TWO';

	interface Particle {
		angle: number; // base polar angle
		radius: number; // base distance from core (0..1 of max)
		spin: number; // angular velocity
		wobble: number; // radial oscillation phase
		wobbleAmp: number;
		size: number;
		hue: number;
		sat: number;
		light: number;
		links: number[]; // indices into the particle array
		filament: boolean; // long streak anchored at the core
	}

	let canvas: HTMLCanvasElement;
	let pillEl: HTMLAnchorElement | undefined = $state();
	let pillHot = false; // true while the label pill itself is hovered/focused
	let pillSite: FleetSite | null = $state(null); // fleet node currently under the pointer
	let featuredEl: HTMLAnchorElement | undefined = $state();
	let featuredHot = false; // true while the featured pill is hovered/focused

	function gaussian(): number {
		// Box–Muller, clamped
		const u = Math.random() || 1e-9;
		const v = Math.random() || 1e-9;
		return Math.max(-3, Math.min(3, Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
	}

	function buildParticles(): Particle[] {
		const parts: Particle[] = [];
		for (let i = 0; i < PARTICLES; i++) {
			const cluster = i % CLUSTER_HUES.length;
			const clusterAngle = (cluster / CLUSTER_HUES.length) * Math.PI * 2;
			const angle = clusterAngle + gaussian() * 0.45;
			// skew density toward the core, with a long sparse tail
			const radius = Math.pow(Math.random(), 0.6);
			parts.push({
				angle,
				radius,
				spin: (Math.random() - 0.5) * 0.00022,
				wobble: Math.random() * Math.PI * 2,
				wobbleAmp: 0.004 + Math.random() * 0.012,
				size: 0.8 + Math.random() * 2.1,
				hue: CLUSTER_HUES[cluster] + (Math.random() - 0.5) * 18,
				sat: 75 + Math.random() * 25,
				light: 55 + Math.random() * 25,
				links: [],
				filament: Math.random() < 0.045
			});
		}
		// Link each particle to 1–2 angular/radial neighbours within its cluster
		for (let c = 0; c < CLUSTER_HUES.length; c++) {
			const members = parts
				.map((p, idx) => ({ p, idx }))
				.filter((m) => m.idx % CLUSTER_HUES.length === c)
				.sort((a, b) => a.p.angle * 2 + a.p.radius - (b.p.angle * 2 + b.p.radius));
			for (let j = 1; j < members.length; j++) {
				members[j].p.links.push(members[j - 1].idx);
				if (j > 1 && Math.random() < 0.3) members[j].p.links.push(members[j - 2].idx);
			}
		}
		return parts;
	}

	onMount(() => {
		const ctx = canvas.getContext('2d')!;
		const particles = buildParticles();
		let w = 0,
			h = 0,
			dpr = 1;
		let raf = 0;

		function resize() {
			dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
			w = canvas.clientWidth;
			h = canvas.clientHeight;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		resize();
		window.addEventListener('resize', resize);

		const xy = new Float32Array(PARTICLES * 2);
		const fleetXY = new Float32Array(SITES.length * 2);
		let mx = -1e5,
			my = -1e5;
		let hoveredIdx = -1;

		function onMove(e: MouseEvent) {
			mx = e.clientX;
			my = e.clientY;
		}
		function onLeave() {
			mx = -1e5;
			my = -1e5;
		}
		function onClick() {
			if (hoveredIdx >= 0) {
				window.open(siteUrl(SITES[hoveredIdx]), '_blank', 'noopener');
			}
		}
		window.addEventListener('mousemove', onMove);
		document.addEventListener('mouseleave', onLeave);
		canvas.addEventListener('click', onClick);

		function frame(t: number) {
			const cx = w / 2;
			const cy = h / 2;
			const maxR = Math.min(w, h) * 0.52;
			const rot = t * 0.000018;
			const pulse = 1 + 0.06 * Math.sin(t * 0.0011);

			ctx.globalCompositeOperation = 'source-over';
			ctx.fillStyle = '#02040d';
			ctx.fillRect(0, 0, w, h);

			// positions
			for (let i = 0; i < PARTICLES; i++) {
				const p = particles[i];
				const a = p.angle + rot + p.spin * t;
				const r = (p.radius + Math.sin(t * 0.0008 + p.wobble) * p.wobbleAmp) * maxR;
				xy[i * 2] = cx + Math.cos(a) * r;
				xy[i * 2 + 1] = cy + Math.sin(a) * r * 0.78; // slight vertical squash, like the reference
			}

			ctx.globalCompositeOperation = 'lighter';

			// edges
			ctx.lineWidth = 0.5;
			for (let i = 0; i < PARTICLES; i++) {
				const p = particles[i];
				const x = xy[i * 2];
				const y = xy[i * 2 + 1];
				for (const j of p.links) {
					ctx.strokeStyle = `hsla(${p.hue}, ${p.sat}%, ${p.light}%, 0.14)`;
					ctx.beginPath();
					ctx.moveTo(x, y);
					ctx.lineTo(xy[j * 2], xy[j * 2 + 1]);
					ctx.stroke();
				}
				if (p.filament) {
					ctx.strokeStyle = `hsla(${p.hue}, ${p.sat}%, 80%, 0.05)`;
					ctx.beginPath();
					ctx.moveTo(cx, cy);
					ctx.lineTo(x, y);
					ctx.stroke();
				}
			}

			// particles
			for (let i = 0; i < PARTICLES; i++) {
				const p = particles[i];
				const x = xy[i * 2];
				const y = xy[i * 2 + 1];
				const tw = 0.55 + 0.45 * Math.sin(t * 0.003 + p.wobble * 7);
				ctx.fillStyle = `hsla(${p.hue}, ${p.sat}%, ${p.light}%, ${0.35 + 0.5 * tw})`;
				ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
			}

			// glowing core
			const coreR = maxR * 0.22 * pulse;
			let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
			g.addColorStop(0, 'rgba(225, 245, 255, 0.95)');
			g.addColorStop(0.25, 'rgba(120, 190, 255, 0.55)');
			g.addColorStop(0.6, 'rgba(50, 110, 230, 0.18)');
			g.addColorStop(1, 'rgba(20, 60, 180, 0)');
			ctx.fillStyle = g;
			ctx.beginPath();
			ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
			ctx.fill();

			// fleet nodes — every raj property, orbiting in the outer band
			let hovered = -1;
			let hoveredDist = HIT_RADIUS;
			for (let i = 0; i < SITES.length; i++) {
				const s = SITES[i];
				const a = fleetAngle(s) + rot;
				const r = fleetRadius(s) * maxR;
				const x = cx + Math.cos(a) * r;
				const y = cy + Math.sin(a) * r * 0.78;
				fleetXY[i * 2] = x;
				fleetXY[i * 2 + 1] = y;

				const d = Math.hypot(mx - x, my - y);
				if (d < hoveredDist) {
					hoveredDist = d;
					hovered = i;
				}

				const status = fleet.status[s.name];
				const hue = CLUSTER_HUES[s.n % CLUSTER_HUES.length];
				if (status === 'online') {
					// live property: bright node, pulsing ring, filament back to the core
					ctx.strokeStyle = `hsla(${hue}, 92%, 78%, ${0.14 + 0.08 * Math.sin(t * 0.002 + s.n)})`;
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(cx, cy);
					ctx.lineTo(x, y);
					ctx.stroke();

					const ringR = 6.5 + 1.8 * Math.sin(t * 0.004 + s.n);
					const pg = ctx.createRadialGradient(x, y, 0, x, y, ringR * 2);
					pg.addColorStop(0, 'rgba(240, 252, 255, 0.95)');
					pg.addColorStop(0.4, `hsla(${hue}, 100%, 75%, 0.55)`);
					pg.addColorStop(1, `hsla(${hue}, 100%, 60%, 0)`);
					ctx.fillStyle = pg;
					ctx.beginPath();
					ctx.arc(x, y, ringR * 2, 0, Math.PI * 2);
					ctx.fill();

					ctx.strokeStyle = `hsla(${hue}, 100%, 82%, 0.6)`;
					ctx.lineWidth = 1.2;
					ctx.beginPath();
					ctx.arc(x, y, ringR, 0, Math.PI * 2);
					ctx.stroke();
				} else {
					// offline / unprobed: a dim ember waiting to come online
					const dim = status === 'unknown' ? 0.3 + 0.15 * Math.sin(t * 0.003 + s.n) : 0.22;
					ctx.fillStyle = `hsla(${hue}, 60%, 62%, ${dim})`;
					ctx.fillRect(x - 1.25, y - 1.25, 2.5, 2.5);
				}
			}

			// featured gateway — permanently labelled pill riding its node
			if (FEATURED && featuredEl) {
				const fi = SITES.indexOf(FEATURED);
				const fx = fleetXY[fi * 2];
				const fy = fleetXY[fi * 2 + 1];
				if (featuredHot) {
					ctx.strokeStyle = 'rgba(235, 250, 255, 0.9)';
					ctx.lineWidth = 1.4;
					ctx.beginPath();
					ctx.arc(fx, fy, 11 + Math.sin(t * 0.006) * 1.5, 0, Math.PI * 2);
					ctx.stroke();
				}
				featuredEl.style.left = fx + 'px';
				featuredEl.style.top = fy + 'px';
				featuredEl.style.opacity = '1';
				featuredEl.classList.toggle('flip', fx > w * 0.6);
			}

			// hover highlight + label pill riding the hovered node
			hoveredIdx = hovered;
			canvas.style.cursor = hovered >= 0 ? 'pointer' : '';
			if (hovered >= 0 && SITES[hovered] !== FEATURED) pillSite = SITES[hovered];
			else if (!pillHot) pillSite = null;
			if (pillEl && pillSite) {
				const pi = SITES.indexOf(pillSite);
				const x = fleetXY[pi * 2];
				const y = fleetXY[pi * 2 + 1];
				ctx.strokeStyle = 'rgba(235, 250, 255, 0.9)';
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.arc(x, y, 10 + Math.sin(t * 0.006) * 1.5, 0, Math.PI * 2);
				ctx.stroke();
				pillEl.style.left = x + 'px';
				pillEl.style.top = y + 'px';
				pillEl.classList.toggle('flip', x > w * 0.6);
			}

			// wide ambient halo
			g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.95);
			g.addColorStop(0, 'rgba(40, 90, 220, 0.10)');
			g.addColorStop(1, 'rgba(10, 20, 80, 0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, w, h);

			raf = requestAnimationFrame(frame);
		}
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', resize);
			window.removeEventListener('mousemove', onMove);
			document.removeEventListener('mouseleave', onLeave);
			canvas.removeEventListener('click', onClick);
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

{#if FEATURED}
	<a
		bind:this={featuredEl}
		class="portal featured"
		href={siteUrl(FEATURED)}
		target="_blank"
		rel="noopener noreferrer"
		title={siteUrl(FEATURED)}
		onmouseenter={() => (featuredHot = true)}
		onmouseleave={() => (featuredHot = false)}
		onfocus={() => (featuredHot = true)}
		onblur={() => (featuredHot = false)}
	>
		<span class="dot" aria-hidden="true"></span>
		<span class="label">{FEATURED_LABEL}</span>
		<span class="status">↗</span>
	</a>
{/if}

{#if pillSite}
	{@const status = fleet.status[pillSite.name]}
	<a
		bind:this={pillEl}
		class="portal"
		class:offline={status !== 'online'}
		href={siteUrl(pillSite)}
		target="_blank"
		rel="noopener noreferrer"
		title={siteUrl(pillSite)}
		onmouseenter={() => (pillHot = true)}
		onmouseleave={() => ((pillHot = false), (pillSite = null))}
	>
		<span class="dot" aria-hidden="true"></span>
		<span class="label">{pillSite.label}</span>
		<span class="status">{status === 'online' ? '↗' : status === 'offline' ? 'OFFLINE' : '···'}</span>
	</a>
{/if}

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		display: block;
	}

	.portal {
		position: fixed;
		left: 0;
		top: 0;
		/* nudged to the right of the node so the glowing dot stays visible */
		transform: translate(0.85rem, -50%);
		display: flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.28rem 0.6rem;
		white-space: nowrap;
		text-decoration: none;
		font-family: 'Share Tech Mono', monospace;
		font-size: 0.62rem;
		letter-spacing: 0.2em;
		color: #dff4ff;
		border: 1px solid rgba(120, 210, 255, 0.4);
		border-radius: 999px;
		background: rgba(6, 16, 40, 0.6);
		backdrop-filter: blur(2px);
		box-shadow: 0 0 14px rgba(90, 200, 255, 0.35);
		cursor: pointer;
		pointer-events: auto;
		z-index: 50;
		transition:
			box-shadow 0.25s ease,
			border-color 0.25s ease,
			background 0.25s ease;
	}
	.portal:global(.flip) {
		/* flip to the left of the node near the right edge of the screen */
		transform: translate(calc(-100% - 0.85rem), -50%);
	}
	.portal:hover,
	.portal:focus-visible {
		border-color: rgba(160, 235, 255, 0.95);
		box-shadow: 0 0 24px rgba(120, 220, 255, 0.75);
		background: rgba(12, 30, 70, 0.72);
		outline: none;
	}

	.portal .dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #e8faff;
		box-shadow: 0 0 8px rgba(150, 230, 255, 0.95);
		animation: portal-pulse 1.8s ease-in-out infinite;
	}
	.portal .status {
		color: #8fd6ff;
	}
	.portal.featured {
		opacity: 0; /* revealed on the first frame once positioned */
	}
	.portal.offline {
		border-color: rgba(120, 160, 210, 0.3);
		box-shadow: none;
	}
	.portal.offline .dot {
		background: #7e94b8;
		box-shadow: none;
		animation: none;
	}
	.portal.offline .status {
		color: #5f87c8;
		font-size: 0.55rem;
	}

	@keyframes portal-pulse {
		0%,
		100% {
			opacity: 0.55;
			transform: scale(0.85);
		}
		50% {
			opacity: 1;
			transform: scale(1.15);
		}
	}
</style>
