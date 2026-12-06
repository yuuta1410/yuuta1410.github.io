import type { VideoPlatform } from './types';

export const videoLinkError =
  'Use a valid YouTube, Vimeo, TikTok, Instagram, Threads or X media link';

export function isPostEmbed(platform: VideoPlatform): boolean {
  return platform === 'threads' || platform === 'x';
}

export function hasProviderThumbnail(platform: VideoPlatform): boolean {
  return platform === 'youtube' || platform === 'vimeo' || platform === 'tiktok';
}

export type ParsedVideo = {
  platform: VideoPlatform;
  id: string;
  embedUrl: string;
  thumbnailUrl: string;
  vertical: boolean;
};

export function parseVideoUrl(input: string): ParsedVideo | null {
  let url: URL;
  try { url = new URL(input.trim()); } catch { return null; }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    const id = host === 'youtu.be' ? parts[0] : url.searchParams.get('v') ?? (['shorts', 'embed'].includes(parts[0]) ? parts[1] : '');
    if (!id || !/^[\w-]{6,}$/.test(id)) return null;
    return {
      platform: 'youtube', id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&controls=1&loop=1&playlist=${id}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      vertical: parts[0] === 'shorts',
    };
  }

  if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
    const isShareLink = host === 'vimeo.com' && /^\d+$/.test(parts[0] ?? '');
    const id = isShareLink ? parts[0] : [...parts].reverse().find((part) => /^\d+$/.test(part));
    if (!id) return null;
    const shareHash = isShareLink && parts.length === 2 && /^[a-z0-9]{8,}$/i.test(parts[1])
      ? parts[1]
      : '';
    const hash = url.searchParams.get('h') || shareHash;
    return {
      platform: 'vimeo', id,
      embedUrl: `https://player.vimeo.com/video/${id}${hash ? `?h=${encodeURIComponent(hash)}&` : '?'}autoplay=1&muted=0&dnt=1&title=0&byline=0&portrait=0`,
      thumbnailUrl: '', vertical: false,
    };
  }

  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
    const videoIndex = parts.indexOf('video');
    const id = videoIndex >= 0 ? parts[videoIndex + 1] : '';
    if (!id || !/^\d+$/.test(id)) return null;
    return {
      platform: 'tiktok', id,
      embedUrl: `https://www.tiktok.com/player/v1/${id}?autoplay=1&loop=0&rel=0&music_info=0&description=0&force_muted=0&volume_control=1`,
      thumbnailUrl: '', vertical: true,
    };
  }

  if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
    const kindIndex = parts.findIndex((part) =>
      ['reel', 'reels', 'p', 'tv'].includes(part),
    );
    const pathKind = parts[kindIndex];
    const kind = pathKind === 'reels' ? 'reel' : pathKind;
    const id = kind ? parts[kindIndex + 1] : '';
    if (!id || !/^[\w-]+$/.test(id)) return null;
    return {
      platform: 'instagram', id,
      embedUrl: `https://www.instagram.com/${kind}/${id}/embed/`,
      thumbnailUrl: '', vertical: kind === 'reel',
    };
  }
  if (url.protocol !== 'https:' || url.port || url.username || url.password)
    return null;

  if (host === 'threads.com' || host === 'threads.net') {
    const id = url.pathname.match(/^\/(?:@[\w.]+\/post|t)\/([\w-]{5,64})\/?$/)?.[1];
    if (!id) return null;
    return {
      platform: 'threads', id,
      embedUrl: `https://www.threads.com/t/${id}/embed/`,
      thumbnailUrl: '', vertical: false,
    };
  }

  if (['x.com', 'twitter.com', 'mobile.twitter.com'].includes(host)) {
    const id = url.pathname.match(/^\/(?:[\w]{1,15}\/status|i\/web\/status)\/(\d{1,20})(?:\/(?:video|photo)\/[1-9]\d*)?\/?$/)?.[1];
    if (!id) return null;
    return {
      platform: 'x', id,
      embedUrl: `https://platform.x.com/embed/Tweet.html?dnt=true&id=${id}`,
      thumbnailUrl: '', vertical: false,
    };
  }

  return null;
}

export function platformName(platform: VideoPlatform): string {
  return {
    youtube: 'YouTube',
    vimeo: 'Vimeo',
    tiktok: 'TikTok',
    instagram: 'Instagram',
    threads: 'Threads',
    x: 'X',
  }[platform] ?? 'Instagram';
}
