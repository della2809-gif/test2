const videoId = /^[A-Za-z0-9_-]{11}$/;
const mainHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const embedHosts = new Set(['youtube-nocookie.com', 'www.youtube-nocookie.com']);

export function youtubeIdFromUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  const input = value.trim();
  if (!input) return null;
  try {
    const url = new URL(/^[\w.-]+\//.test(input) ? `https://${input}` : input);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    let id;
    if (url.hostname === 'youtu.be') id = /^\/([\w-]+)\/?$/.exec(url.pathname)?.[1];
    else if (mainHosts.has(url.hostname)) {
      id = url.pathname === '/watch' ? url.searchParams.get('v')
        : /^\/(?:shorts|live|embed)\/([\w-]+)\/?$/.exec(url.pathname)?.[1];
    } else if (embedHosts.has(url.hostname)) id = /^\/embed\/([\w-]+)\/?$/.exec(url.pathname)?.[1];
    return typeof id === 'string' && videoId.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function youtubeVideo(id) {
  if (typeof id !== 'string' || !videoId.test(id)) return null;
  return {
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    embed: `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`,
    watch: `https://www.youtube.com/watch?v=${id}`,
  };
}
