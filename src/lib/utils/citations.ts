import type { Milestone } from '../types';

export interface PaperLink {
	label: string;
	url: string;
	arxivId?: string;
}

/**
 * Resolves all canonical external paper or repository links for a milestone.
 * Supports single refs and `·`-delimited multi-paper refs (e.g. `arXiv:2001.08361 · arXiv:2005.14165`).
 */
export function getPaperLinks(milestone: Milestone): PaperLink[] {
	const links: PaperLink[] = [];

	if (milestone.paperUrl) {
		links.push({
			label: milestone.paperRef ?? 'Reference',
			url: milestone.paperUrl
		});
		return links;
	}

	if (!milestone.paperRef) {
		return links;
	}

	const parts = milestone.paperRef
		.split('·')
		.map((part) => part.trim())
		.filter(Boolean);

	for (const part of parts) {
		if (part.startsWith('arXiv:')) {
			const arxivId = part.slice('arXiv:'.length).trim();
			if (arxivId) {
				links.push({
					label: `arXiv:${arxivId}`,
					url: `https://arxiv.org/abs/${arxivId}`,
					arxivId
				});
			}
		} else if (part.startsWith('GitHub:')) {
			const repo = part.slice('GitHub:'.length).trim();
			if (repo) {
				links.push({
					label: `GitHub: ${repo}`,
					url: `https://github.com/${repo}`
				});
			}
		}
	}

	return links;
}

/**
 * Resolves the primary canonical external URL for a milestone's paper or reference.
 */
export function getPaperUrl(milestone: Milestone): string | null {
	return getPaperLinks(milestone)[0]?.url ?? null;
}

/**
 * Generates a formatted BibTeX citation entry for a milestone.
 */
export function generateBibtex(milestone: Milestone): string {
	const key = milestone.id.replace(/[^a-zA-Z0-9_-]/g, '');
	const title = (milestone.paperTitle ?? milestone.title).replace(/[{}]/g, '');
	const authors = milestone.authors.replace(/\s*\([^)]*\)/g, '').trim();
	const primaryLink = getPaperLinks(milestone)[0] ?? null;
	const arxivId = primaryLink?.arxivId ?? null;
	const url = primaryLink?.url ?? null;

	const lines = [
		`@${arxivId ? 'article' : 'misc'}{${key},`,
		`  title = {${title}},`,
		`  author = {${authors}},`,
		`  year = {${milestone.year}},`
	];

	if (arxivId) {
		lines.push(`  eprint = {${arxivId}},`);
		lines.push(`  archivePrefix = {arXiv},`);
	} else if (milestone.paperRef) {
		lines.push(`  note = {${milestone.paperRef}},`);
	}

	if (url) {
		lines.push(`  url = {${url}}`);
	} else {
		const lastIdx = lines.length - 1;
		lines[lastIdx] = lines[lastIdx].replace(/,$/, '');
	}

	lines.push('}');
	return lines.join('\n');
}
