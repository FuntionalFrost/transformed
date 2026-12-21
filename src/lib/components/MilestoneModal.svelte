<script lang="ts">
	import type { Milestone } from '../types';
	import { CATEGORIES } from '../data/timeline';
	import { generateBibtex, getPaperLinks } from '../utils/citations';
	import KatexMath from './KatexMath.svelte';
	import SimulatorRenderer from './interactive/SimulatorRenderer.svelte';

	interface Props {
		milestone: Milestone | null;
		milestones?: Milestone[];
		onSelectMilestone?: (m: Milestone) => void;
		onSelectTag?: (tag: string) => void;
		onClose: () => void;
	}

	let { milestone, milestones = [], onSelectMilestone, onSelectTag, onClose }: Props = $props();

	let copiedModalEqKey = $state<string | null>(null);
	let copiedBibtexId = $state<string | null>(null);
	let pressedOutside = false;

	let category = $derived(milestone ? CATEGORIES[milestone.category] : null);
	let paperLinks = $derived(milestone ? getPaperLinks(milestone) : []);
	let copiedBibtex = $derived(milestone !== null && copiedBibtexId === milestone.id);

	let currentIndex = $derived(milestone ? milestones.findIndex((m) => m.id === milestone.id) : -1);
	let prevMilestone = $derived(currentIndex > 0 ? milestones[currentIndex - 1] : null);
	let nextMilestone = $derived(
		currentIndex >= 0 && currentIndex < milestones.length - 1 ? milestones[currentIndex + 1] : null
	);

	function modalLifecycle(milestoneId: string) {
		return (node: HTMLDialogElement) => {
			if (milestoneId && !node.open) {
				node.showModal();
			}
			node.scrollTo({ top: 0 });
		};
	}

	function handleDialogClose() {
		if (milestone) {
			onClose();
		}
	}

	function isOutsideDialog(e: PointerEvent, dialog: HTMLDialogElement): boolean {
		const r = dialog.getBoundingClientRect();
		return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
	}

	function handlePointerDown(e: PointerEvent & { currentTarget: HTMLDialogElement }) {
		if ('closedBy' in HTMLDialogElement.prototype) return;
		pressedOutside = isOutsideDialog(e, e.currentTarget);
	}

	function handlePointerUp(e: PointerEvent & { currentTarget: HTMLDialogElement }) {
		if ('closedBy' in HTMLDialogElement.prototype) return;
		if (pressedOutside && isOutsideDialog(e, e.currentTarget)) {
			e.currentTarget.close();
		}
		pressedOutside = false;
	}

	function handleDialogKeydown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		if (
			e.target instanceof HTMLElement &&
			['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
		) {
			return;
		}
		if (e.key === 'ArrowLeft' && prevMilestone && onSelectMilestone) {
			e.preventDefault();
			onSelectMilestone(prevMilestone);
		} else if (e.key === 'ArrowRight' && nextMilestone && onSelectMilestone) {
			e.preventDefault();
			onSelectMilestone(nextMilestone);
		}
	}

	async function copyBibtex() {
		if (!milestone) return;
		const id = milestone.id;
		try {
			await navigator.clipboard.writeText(generateBibtex(milestone));
			copiedBibtexId = id;
			setTimeout(() => {
				if (copiedBibtexId === id) {
					copiedBibtexId = null;
				}
			}, 1800);
		} catch (err) {
			console.error('Failed to copy BibTeX', err);
		}
	}
</script>

{#if milestone && category}
	<dialog
		{@attach modalLifecycle(milestone.id)}
		closedby="any"
		aria-labelledby="modal-milestone-title"
		onclose={handleDialogClose}
		onkeydown={handleDialogKeydown}
		onpointerdown={handlePointerDown}
		onpointerup={handlePointerUp}
		class="milestone-dialog relative m-auto max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-2xl border bg-slate-900 p-4 text-slate-100 shadow-2xl sm:p-8 {category.borderClass} {category.glowClass}"
	>
		<!-- Close Button -->
		<button
			type="button"
			onclick={(e) => e.currentTarget.closest('dialog')?.close()}
			class="absolute top-5 right-5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800 font-mono text-sm text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
			aria-label="Close Modal"
		>
			✕
		</button>

		<!-- Header -->
		<div class="border-b border-slate-800 pb-5">
			<div class="mb-2 flex flex-wrap items-center gap-2 pr-10">
				<span
					class="rounded border border-slate-700 bg-slate-800 px-3 py-1 font-mono text-xs font-bold text-slate-200"
				>
					{milestone.period}
				</span>
				<span
					class="rounded-full border px-3 py-0.5 text-xs font-semibold tracking-wider uppercase {category.badgeClass}"
				>
					{category.label}
				</span>
				{#if paperLinks.length > 0}
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					{#each paperLinks as link (link.url)}
						<a
							href={link.url}
							target="_blank"
							rel="noreferrer"
							class="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-950/40 px-2.5 py-0.5 font-mono text-xs text-cyan-300 transition-colors hover:border-cyan-400 hover:bg-cyan-900/50 hover:text-cyan-200"
							title="Open paper or specification"
						>
							<span>{link.label}</span>
							<span aria-hidden="true">↗</span>
						</a>
					{/each}
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{:else if milestone.paperRef}
					<span
						class="rounded border border-slate-800 bg-slate-950/60 px-2.5 py-0.5 font-mono text-xs text-slate-400"
					>
						{milestone.paperRef}
					</span>
				{/if}
				<button
					type="button"
					onclick={copyBibtex}
					class="rounded border border-slate-700/80 bg-slate-800/80 px-2.5 py-0.5 font-mono text-[11px] text-slate-300 transition-colors hover:border-cyan-400 hover:bg-slate-700 hover:text-cyan-200"
					title="Copy BibTeX citation"
				>
					{copiedBibtex ? 'Copied BibTeX!' : 'Copy BibTeX'}
				</button>
			</div>

			<h1
				id="modal-milestone-title"
				class="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
			>
				{milestone.title}
			</h1>
			<p class="mt-1 text-sm font-medium text-cyan-300">
				{milestone.subtitle}
			</p>
			<p class="mt-2 font-mono text-xs text-slate-400">
				Authored by: <span class="text-slate-300">{milestone.authors}</span>
				{#if milestone.paperTitle}
					<span class="ml-1 text-slate-500">· "{milestone.paperTitle}"</span>
				{/if}
			</p>
		</div>

		<!-- Executive Summary -->
		<div
			class="mt-5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-300"
		>
			{milestone.summary}
		</div>

		<!-- Interactive Tool Mount (if available) -->
		{#if milestone.interactiveToolId}
			<div class="mt-6">
				<SimulatorRenderer id={milestone.interactiveToolId} />
			</div>
		{/if}

		<!-- Mathematical Formulations -->
		<div class="mt-8 space-y-6">
			<h2
				class="flex items-center gap-2 text-base font-bold tracking-wider text-slate-200 uppercase"
			>
				<span class="h-2 w-2 shrink-0 rounded-full bg-cyan-400"></span>
				Mathematical Formulations & Equations
			</h2>

			{#each milestone.equations as eq (eq.label)}
				{@const eqKey = `${milestone.id}:${eq.label}`}
				<div class="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
					<div class="mb-2 flex items-center justify-between font-mono text-xs">
						<span class="font-semibold text-cyan-400">{eq.label}</span>
						<button
							type="button"
							onclick={async () => {
								try {
									await navigator.clipboard.writeText(eq.latex);
									copiedModalEqKey = eqKey;
									setTimeout(() => {
										if (copiedModalEqKey === eqKey) {
											copiedModalEqKey = null;
										}
									}, 1800);
								} catch (err) {
									console.error('Failed to copy LaTeX', err);
								}
							}}
							class="rounded border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition-colors hover:border-cyan-400 hover:bg-slate-700 hover:text-cyan-200"
							title="Copy LaTeX formula"
						>
							{copiedModalEqKey === eqKey ? 'Copied!' : 'TeX'}
						</button>
					</div>
					<div class="my-2 overflow-x-auto border-y border-slate-800/50 py-2 text-center">
						<KatexMath latex={eq.latex} displayMode={true} copyable={false} />
					</div>

					{#if eq.terms && eq.terms.length > 0}
						<div class="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
							{#each eq.terms as t (t.symbol)}
								<div class="rounded border border-slate-800/70 bg-slate-900/60 p-2">
									<div
										class="mb-0.5 flex items-center gap-1.5 font-mono font-semibold text-cyan-300"
									>
										<KatexMath latex={t.symbol} />
										<span class="text-slate-400">—</span>
										<span>{t.name}</span>
									</div>
									<p class="text-[11px] leading-normal text-slate-400">
										{t.explanation}
									</p>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Architectural Paradigm Shift -->
		<div class="mt-8">
			<h2
				class="mb-3 flex items-center gap-2 text-base font-bold tracking-wider text-slate-200 uppercase"
			>
				<span class="h-2 w-2 shrink-0 rounded-full bg-emerald-400"></span>
				Architectural Paradigm Shift
			</h2>
			<div class="grid grid-cols-1 gap-4 font-mono text-xs md:grid-cols-2">
				<div class="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4">
					<div class="mb-1 text-[10px] font-bold tracking-wider text-rose-400 uppercase">
						Previous Paradigm:
					</div>
					<p class="font-sans leading-relaxed text-slate-300">
						{milestone.architecturalShift.from}
					</p>
				</div>
				<div class="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
					<div class="mb-1 text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
						Breakthrough Paradigm:
					</div>
					<p class="font-sans leading-relaxed text-slate-100">
						{milestone.architecturalShift.to}
					</p>
				</div>
			</div>
			<div
				class="mt-2 rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-400"
			>
				<strong class="text-slate-300">Underlying Mechanism:</strong>
				{milestone.architecturalShift.mechanism}
			</div>
		</div>

		<!-- Impact on Autonomous Coding Agents -->
		<div class="mt-8">
			<h2
				class="mb-3 flex items-center gap-2 text-base font-bold tracking-wider text-slate-200 uppercase"
			>
				<span class="h-2 w-2 shrink-0 rounded-full bg-violet-400"></span>
				Impact on Autonomous Software Engineering Agents (SEA)
			</h2>
			<ul class="space-y-2">
				{#each milestone.impactOnCodingAgents as impact, i (i)}
					<li
						class="flex items-start gap-2.5 rounded-lg border border-slate-800/60 bg-slate-950/40 p-2.5 text-xs leading-relaxed text-slate-300"
					>
						<span class="mt-0.5 font-bold text-emerald-400">✔</span>
						<span>{impact}</span>
					</li>
				{/each}
			</ul>
		</div>

		<!-- Technical Deep Dive -->
		<div class="mt-8">
			<h2
				class="mb-3 flex items-center gap-2 text-base font-bold tracking-wider text-slate-200 uppercase"
			>
				<span class="h-2 w-2 shrink-0 rounded-full bg-amber-400"></span>
				Technical Deep Dive & Analysis
			</h2>
			<div
				class="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs leading-relaxed text-slate-300"
			>
				<p>{milestone.technicalDeepDive}</p>
			</div>
		</div>

		<!-- Tags & Modal Navigation Footer -->
		<div class="mt-8 space-y-4 border-t border-slate-800 pt-4">
			<div class="flex flex-wrap gap-1.5">
				{#each milestone.tags as tag (tag)}
					{#if onSelectTag}
						<button
							type="button"
							onclick={() => onSelectTag(tag)}
							class="rounded border border-slate-700/60 bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition-colors hover:border-cyan-400/70 hover:bg-slate-700 hover:text-cyan-200"
							title={`Filter timeline by "${tag}"`}
						>
							#{tag}
						</button>
					{:else}
						<span
							class="rounded border border-slate-700/60 bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400"
						>
							#{tag}
						</span>
					{/if}
				{/each}
			</div>

			<div
				class="sticky -bottom-4 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur-sm sm:-bottom-8 sm:-mx-8 sm:px-8"
			>
				{#if milestones.length > 1 && onSelectMilestone}
					<div class="flex items-center gap-2 font-mono text-xs">
						<button
							type="button"
							disabled={!prevMilestone}
							onclick={() => prevMilestone && onSelectMilestone(prevMilestone)}
							class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-200 transition-colors hover:border-cyan-400/70 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
							title={prevMilestone ? `Previous: ${prevMilestone.title}` : 'At first milestone'}
						>
							← Previous
						</button>
						{#if currentIndex >= 0}
							<span class="px-1 text-[11px] text-slate-400">
								{currentIndex + 1} / {milestones.length}
							</span>
						{/if}
						<button
							type="button"
							disabled={!nextMilestone}
							onclick={() => nextMilestone && onSelectMilestone(nextMilestone)}
							class="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-200 transition-colors hover:border-cyan-400/70 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
							title={nextMilestone ? `Next: ${nextMilestone.title}` : 'At last milestone'}
						>
							Next →
						</button>
					</div>
				{/if}

				<button
					type="button"
					onclick={(e) => e.currentTarget.closest('dialog')?.close()}
					class="ml-auto rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-cyan-500"
				>
					Done Reading
				</button>
			</div>
		</div>
	</dialog>
{/if}
