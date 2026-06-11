<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="panel">
	<header>{title}</header>
	<div class="body">
		{@render children()}
	</div>
</section>

<style>
	.panel {
		background: rgba(4, 10, 28, 0.72);
		border: 1px solid rgba(90, 160, 255, 0.28);
		box-shadow:
			0 0 18px rgba(40, 110, 255, 0.12),
			inset 0 0 24px rgba(30, 80, 220, 0.07);
		backdrop-filter: blur(3px);
		clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
		pointer-events: auto;
	}

	header {
		font-family: 'Rajdhani', sans-serif;
		font-weight: 600;
		font-size: 0.72rem;
		letter-spacing: 0.32em;
		color: #8fc6ff;
		padding: 0.45rem 0.8rem 0.35rem;
		border-bottom: 1px solid rgba(90, 160, 255, 0.22);
		text-shadow: 0 0 8px rgba(90, 160, 255, 0.7);
	}

	.body {
		padding: 0.6rem 0.8rem 0.7rem;
	}
</style>
