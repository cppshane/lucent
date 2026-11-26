/**
 * Twitch / YouTube / Kick embed URLs (same rules as stream sidebar player).
 */
export function buildStreamEmbedUrl(channelLogin: string): string {
  if (channelLogin.startsWith('yt-')) {
    const id = channelLogin.slice(3);
    const q = new URLSearchParams();
    q.set('autoplay', '1');
    q.set('playsinline', '1');
    return `https://www.youtube.com/embed/${encodeURIComponent(id)}?${q.toString()}`;
  }

  if (channelLogin.startsWith('kick-')) {
    const slug = channelLogin.slice(5);
    const q = new URLSearchParams();
    q.set('autoplay', 'true');
    return `https://player.kick.com/${encodeURIComponent(slug)}?${q.toString()}`;
  }

  const params = new URLSearchParams();
  params.set('channel', channelLogin);
  params.set('autoplay', 'true');
  params.set('muted', 'false');
  const parents = new Set<string>([
    typeof window !== 'undefined' ? window.location.hostname : 'localhost',
    'localhost',
    '127.0.0.1',
  ]);
  parents.forEach((p) => params.append('parent', p));
  return `https://player.twitch.tv/?${params.toString()}`;
}
