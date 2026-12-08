import { bodyWithoutImages } from './lab-inline-images.mjs';

export const searchMaxLength = 80;
export const searchPageSize = 12;
export const searchPageLimit = 500;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function searchInput(value) {
  const query = typeof value === 'string' ? value.slice(0, searchMaxLength).trim().replace(/\s+/gu, ' ') : '';
  const words = [...new Set(query.toLowerCase().split(' '))];
  const terms = /[\p{L}\p{N}]/u.test(query) && words.length <= 6 ? words : [];
  return { query, terms };
}

// Quote literal regexes for PostgREST as well as escaping regexp metacharacters.
// Keep both the column names and the operators fixed.
export function postSearchFilter(terms, routineSlugs) {
  const scope = `or(section.in.(articles,challenges),and(section.eq.store,routine_slug.in.(${routineSlugs.join(',')})))`;
  const predicates = terms.map((word) => {
    const pattern = '"' + escapeRegex(word).replace(/[\\"]/g, '\\$&') + '"';
    return `or(title.imatch.${pattern},body.imatch.${pattern})`;
  });
  return `and(${[scope, ...predicates].join(',')})`;
}

export function searchExcerpt(body, terms) {
  const text = bodyWithoutImages(body).replace(/(^|\n)\s*#{1,3}\s+/g, '$1').replace(/\s+/gu, ' ').trim();
  const expression = new RegExp(terms.toSorted((a, b) => b.length - a.length).map(escapeRegex).join('|'), 'iu');
  const firstMatch = terms.length ? expression.exec(text) : null;
  const start = Math.max(0, (firstMatch?.index ?? 0) - 28);
  const end = start + 155;
  return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

export function highlightedParts(value, terms) {
  const expression = new RegExp(terms.toSorted((a, b) => b.length - a.length).map(escapeRegex).join('|'), 'giu');
  let index = 0;
  const result = [];
  for (const match of value.matchAll(expression)) {
    if (index < match.index) result.push({ value: value.slice(index, match.index), index });
    result.push({ value: match[0], index: match.index, match: true });
    index = match.index + match[0].length;
  }
  if (index < value.length) result.push({ value: value.slice(index), index });
  return result;
}
