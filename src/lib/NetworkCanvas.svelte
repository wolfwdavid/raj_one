<script lang="ts">
	import { onMount } from 'svelte';

	// Cluster palette sampled from the reference: red, orange, green, cyan, blue, purple, magenta, gold
	const CLUSTER_HUES = [358, 28, 130, 185, 215, 268, 312, 48];
	const PARTICLES = 2400;
	const MAX_DPR = 1.5;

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
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		display: block;
	}
</style>
