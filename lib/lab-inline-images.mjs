const marker = /^\[\[사진:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp))\|([^\]\r\n]{0,160})\]\]\r?$/gm;
export const maxInlineImages = 10;
export const maxPostBody = 24000;

export function inlineImageMarker(path, alt) {
  return `[[사진:${path}|${alt.replace(/[\]\r\n]/g, ' ').slice(0, 160)}]]`;
}

export function inlineImages(body) {
  return [...body.matchAll(marker)].map((match) => ({
    path: match[1], alt: match[2], start: match.index, end: match.index + match[0].length,
  }));
}

export function bodyWithoutImages(body) {
  return body.replace(marker, '');
}

export function bodySegments(body) {
  const segments = [];
  let cursor = 0;
  for (const image of inlineImages(body)) {
    if (cursor < image.start) segments.push({ text: body.slice(cursor, image.start), start: cursor });
    segments.push(image);
    cursor = image.end;
  }
  if (cursor < body.length) segments.push({ text: body.slice(cursor), start: cursor });
  return segments;
}

export function insertInlineImage(body, position, path, alt) {
  const token = inlineImageMarker(path, alt);
  // Insert after the current line so a heading or an existing image stays intact.
  const lineEnd = body.indexOf('\n', position);
  const index = lineEnd === -1 ? body.length : lineEnd;
  const before = body.slice(0, index);
  const after = body.slice(index);
  const inserted = (before ? '\n\n' : '') + token + (after.startsWith('\n\n') ? '' : '\n');
  return { body: before + inserted + (after || '\n'), caret: before.length + inserted.length };
}
