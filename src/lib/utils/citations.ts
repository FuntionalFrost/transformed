import type { Milestone } from '../types';

/**
 * Resolves a canonical external URL for a milestone's paper or reference.
 */
export function getPaperUrl(milestone: Milestone): string | null {
	if (milestone.paperUrl) {
		return milestone.paperUrl;
	}
	if (!milestone.paperRef) {
		return null;
	}
	const ref = milestone.paperRef.trim();
	if (ref.startsWith('arXiv:')) {
		const arxivId = ref.slice('arXiv:'.length).trim();
		return `https://arxiv.org/abs/${arxivId}`;
	}
	if (ref.startsWith('GitHub:')) {
		const repo = ref.slice('GitHub:'.length).trim();
		return `https://github.com/${repo}`;
	}
	return null;
}

/**
 * Generates a formatted BibTeX citation entry for a milestone.
 */
export function generateBibtex(milestone: Milestone): string {
	const key = milestone.id.replace(/[^a-zA-Z0-9_-]/g, '');
	const title = (milestone.paperTitle ?? milestone.title).replace(/[{}]/g, '');
	const authors = milestone.authors.replace(/\s*\([^)]*\)/g, '').trim();
	const url = getPaperUrl(milestone);
	const isArxiv = milestone.paperRef?.startsWith('arXiv:') ?? false;
	const arxivId = isArxiv ? milestone.paperRef!.slice('arXiv:'.length).trim() : null;

	const lines = [
		`@${isArxiv ? 'article' : 'misc'}{${key},`,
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
		// Remove trailing comma on last field
		const lastIdx = lines.length - 1;
		lines[lastIdx] = lines[lastIdx].replace(/,$/, '');
	}

	lines.push('}');
	return lines.join('\n');
}
