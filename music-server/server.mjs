import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isHuggingFaceSpace = Boolean(process.env.SPACE_ID || process.env.SPACE_HOST);
const PORT = Number(process.env.PORT || (isHuggingFaceSpace ? 7860 : 8787));
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_PLAYLIST_TRACKS = 100;

let cachedCookiesPath = null;
let cookiesInitialized = false;

function getCookiesFilePath() {
  if (cookiesInitialized) return cachedCookiesPath;
  cookiesInitialized = true;

  const explicitPath = (process.env.YTDLP_COOKIES_PATH || '').trim();
  if (explicitPath && fs.existsSync(explicitPath)) {
    cachedCookiesPath = explicitPath;
    return cachedCookiesPath;
  }

  let rawCookies = process.env.YTDLP_COOKIES || '';
  const b64Cookies = (process.env.YTDLP_COOKIES_B64 || '').trim();
  if (!rawCookies && b64Cookies) {
    try {
      rawCookies = Buffer.from(b64Cookies, 'base64').toString('utf8');
    } catch (_) {
      rawCookies = '';
    }
  }

  if (rawCookies && rawCookies.trim()) {
    const tmpPath = path.join(os.tmpdir(), 'mylove-ytdlp-cookies.txt');
    try {
      fs.writeFileSync(tmpPath, rawCookies.replace(/\r\n/g, '\n'), { mode: 0o600 });
      cachedCookiesPath = tmpPath;
    } catch (e) {
      console.warn('Failed to write YTDLP_COOKIES temp file:', e?.message || e);
    }
  }

  return cachedCookiesPath;
}

// Cache key -> { streamUrl, contentType, expiresAt }
const streamCache = new Map();
// Deduplicate concurrent yt-dlp calls for the same key
const inflightResolves = new Map();

function findYtDlpBinary() {
  if (process.env.YTDLP_PATH && fs.existsSync(process.env.YTDLP_PATH)) {
    return process.env.YTDLP_PATH;
  }
  const localWin = path.join(__dirname, 'bin', 'yt-dlp.exe');
  if (fs.existsSync(localWin)) return localWin;

  const localUnix = path.join(__dirname, 'bin', 'yt-dlp');
  if (fs.existsSync(localUnix)) return localUnix;

  return 'yt-dlp';
}

function runYtDlp(args, timeoutMs = 45000, options = {}) {
  const bin = findYtDlpBinary();
  const cookiesPath = options.skipCookies ? null : getCookiesFilePath();
  const finalArgs = cookiesPath ? ['--cookies', cookiesPath, ...args] : args;
  return new Promise((resolve, reject) => {
    const child = spawn(bin, finalArgs, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGKILL');
        reject(new Error(`yt-dlp timed out after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        if (code === 0) {
          resolve(stdout.trim());
        } else {
          reject(new Error(stderr.trim() || `yt-dlp exited with code ${code}`));
        }
      }
    });
  });
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range',
  });
  res.end(body);
}

function isSpotifyUrl(rawUrl) {
  return /(^|[/.])(spotify\.com|spotify\.link)/i.test(rawUrl);
}

function isYouTubeUrl(rawUrl) {
  return /(^|[/.])(youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(rawUrl);
}

async function resolveSpotifyLink(rawUrl) {
  let targetUrl = rawUrl.trim();

  // Follow short spotify.link redirects if needed
  if (/spotify\.link/i.test(targetUrl)) {
    const redirectRes = await fetch(targetUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    targetUrl = redirectRes.url || targetUrl;
  }

  const match = targetUrl.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track)\/([a-zA-Z0-9]+)/i);
  if (!match) {
    throw new Error('Invalid Spotify URL. Expected a playlist, album, or track link.');
  }

  const kind = match[1].toLowerCase();
  const id = match[2];
  const embedUrl = `https://open.spotify.com/embed/${kind}/${id}`;

  const res = await fetch(embedUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
    },
  });

  if (!res.ok) {
    throw new Error(`Spotify embed returned HTTP ${res.status}`);
  }

  const html = await res.text();
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!nextDataMatch) {
    throw new Error('Could not parse Spotify playlist data. Make sure the playlist is Public.');
  }

  const nextData = JSON.parse(nextDataMatch[1]);
  const entity = nextData?.props?.pageProps?.state?.data?.entity;
  if (!entity) {
    throw new Error('Spotify playlist entity was empty. Make sure the playlist is Public.');
  }

  const playlistTitle = entity.name || entity.title || 'Spotify Playlist';
  const playlistArtwork = entity?.coverArt?.sources?.[0]?.url || '';
  let tracks = [];

  if (Array.isArray(entity.trackList) && entity.trackList.length > 0) {
    const rawItems = entity.trackList.slice(0, MAX_PLAYLIST_TRACKS);
    tracks = await mapWithConcurrency(rawItems, 8, async (item) => {
      const title = (item.title || 'Untitled').trim();
      const artist = (item.subtitle || 'Spotify Artist').replace(/\u00A0/g, ' ').trim();
      const durationSec = item.duration ? Math.round(Number(item.duration) / 1000) : undefined;
      const artwork = (await fetchSpotifyTrackArtwork(item.uri)) || playlistArtwork;
      return {
        title,
        artist,
        durationSec,
        artwork,
        query: `${title} - ${artist}`,
        sourceUrl: '',
        sourceType: 'spotify',
      };
    });
  } else if (kind === 'track' && entity.title) {
    const title = String(entity.title).trim();
    const artist = String(entity.subtitle || 'Spotify Artist').replace(/\u00A0/g, ' ').trim();
    const artwork = (await fetchSpotifyTrackArtwork(entity.uri)) || playlistArtwork;
    tracks = [
      {
        title,
        artist,
        durationSec: entity.duration ? Math.round(Number(entity.duration) / 1000) : undefined,
        artwork,
        query: `${title} - ${artist}`,
        sourceUrl: '',
        sourceType: 'spotify',
      },
    ];
  }

  if (tracks.length === 0) {
    throw new Error('No tracks found in this Spotify playlist (ensure it is Public).');
  }

  return {
    source: 'spotify',
    playlistTitle,
    playlistArtwork,
    totalCount: tracks.length,
    tracks,
  };
}

const spotifyArtworkCache = new Map();

async function fetchSpotifyTrackArtwork(trackUri) {
  const match = String(trackUri || '').match(/spotify:track:([a-zA-Z0-9]+)/i);
  if (!match) return '';
  const trackId = match[1];
  if (spotifyArtworkCache.has(trackId)) {
    return spotifyArtworkCache.get(trackId);
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(`https://open.spotify.com/track/${trackId}`)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const thumb = String(json?.thumbnail_url || '').trim();
      if (thumb) {
        spotifyArtworkCache.set(trackId, thumb);
        return thumb;
      }
    }
  } catch (_) {}
  return '';
}

async function mapWithConcurrency(items, concurrency, mapper) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIdx < items.length) {
        const idx = nextIdx++;
        results[idx] = await mapper(items[idx], idx);
      }
    })
  );
  return results;
}

function pickBestThumbnail(entry, videoId) {
  if (typeof entry?.thumbnail === 'string' && entry.thumbnail.startsWith('http')) {
    return entry.thumbnail;
  }
  if (Array.isArray(entry?.thumbnails) && entry.thumbnails.length > 0) {
    const valid = entry.thumbnails.filter((t) => t && typeof t.url === 'string' && t.url.startsWith('http'));
    if (valid.length > 0) {
      return valid[valid.length - 1].url;
    }
  }
  if (videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  return '';
}

async function resolveYouTubeLink(rawUrl) {
  const targetUrl = rawUrl.trim();
  const output = await runYtDlp(
    [
      '--flat-playlist',
      '--dump-single-json',
      '--no-warnings',
      '--ignore-errors',
      '--playlist-end',
      String(MAX_PLAYLIST_TRACKS),
      targetUrl,
    ],
    60000
  );

  const json = JSON.parse(output);
  const playlistTitle = json.title || 'YouTube Playlist';

  const rawEntries = Array.isArray(json.entries) ? json.entries : [json];
  const tracks = [];

  for (const entry of rawEntries) {
    if (!entry) continue;
    const title = String(entry.title || '').trim();
    if (!title || title === '[Private video]' || title === '[Deleted video]') continue;

    const videoId = entry.id || '';
    const entryUrl =
      entry.webpage_url ||
      (entry.url && String(entry.url).startsWith('http')
        ? entry.url
        : videoId
          ? `https://www.youtube.com/watch?v=${videoId}`
          : '');

    if (!entryUrl) continue;

    const artist = String(entry.uploader || entry.channel || entry.artist || 'YouTube').trim();
    const durationSec = entry.duration ? Math.round(Number(entry.duration)) : undefined;
    const artwork = pickBestThumbnail(entry, videoId);

    tracks.push({
      title,
      artist,
      durationSec,
      artwork,
      query: `${title} ${artist}`.trim(),
      sourceUrl: entryUrl,
      sourceType: 'youtube',
    });
  }

  if (tracks.length === 0) {
    throw new Error('No playable videos found in this YouTube link.');
  }

  const playlistArtwork = pickBestThumbnail(json, '') || tracks[0]?.artwork || '';

  return {
    source: 'youtube',
    playlistTitle,
    playlistArtwork,
    totalCount: tracks.length,
    tracks,
  };
}

function guessContentType(streamUrl) {
  const lower = streamUrl.toLowerCase();
  if (lower.includes('mime=audio%2Fmp4') || lower.includes('mime=audio/mp4')) return 'audio/mp4';
  if (lower.includes('mime=audio%2Fwebm') || lower.includes('mime=audio/webm')) return 'audio/webm';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  return 'audio/mp4';
}

async function resolveAudioUrl({ url, q }) {
  const cleanUrl = (url || '').trim();
  const cleanQuery = (q || '').trim();

  const cacheKey = cleanUrl ? `url:${cleanUrl}` : `q:${cleanQuery.toLowerCase()}`;
  const cached = streamCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  if (inflightResolves.has(cacheKey)) {
    return inflightResolves.get(cacheKey);
  }

  const task = (async () => {
    const target = cleanUrl || `ytsearch1:${cleanQuery} audio`;
    const formatSelector = 'bestaudio[ext=m4a]/bestaudio[ext=mp4]/bestaudio';

    const out = await runYtDlp([
      '-f',
      formatSelector,
      '--no-playlist',
      '--no-warnings',
      '-g',
      target,
    ]);

    const streamUrl = out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.startsWith('http'));

    if (!streamUrl) {
      throw new Error('yt-dlp did not return a playable audio stream URL');
    }

    const resolved = {
      streamUrl,
      contentType: guessContentType(streamUrl),
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    streamCache.set(cacheKey, resolved);
    return resolved;
  })();

  inflightResolves.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflightResolves.delete(cacheKey);
  }
}

async function handleAudioProxy(req, res, params, isHeadOnly) {
  const rawUrl = params.get('url') || '';
  const rawQ = params.get('q') || '';
  if (!rawUrl.trim() && !rawQ.trim()) {
    sendJson(res, 400, { error: 'Provide ?url= or ?q=' });
    return;
  }

  const cacheKey = rawUrl.trim() ? `url:${rawUrl.trim()}` : `q:${rawQ.trim().toLowerCase()}`;
  let resolved = await resolveAudioUrl({ url: rawUrl, q: rawQ });

  const forwardHeaders = {};
  if (req.headers.range) {
    forwardHeaders.Range = req.headers.range;
  }

  let upstream = await fetch(resolved.streamUrl, {
    method: isHeadOnly ? 'HEAD' : 'GET',
    headers: forwardHeaders,
  });

  // Re-resolve once if cached CDN link expired
  if ((upstream.status === 403 || upstream.status === 410) && streamCache.has(cacheKey)) {
    streamCache.delete(cacheKey);
    resolved = await resolveAudioUrl({ url: rawUrl, q: rawQ });
    upstream = await fetch(resolved.streamUrl, {
      method: isHeadOnly ? 'HEAD' : 'GET',
      headers: forwardHeaders,
    });
  }

  if (!upstream.ok && upstream.status !== 206) {
    sendJson(res, 502, { error: `Upstream audio returned HTTP ${upstream.status}` });
    return;
  }

  const outHeaders = {
    'Content-Type': upstream.headers.get('content-type') || resolved.contentType,
    'Accept-Ranges': upstream.headers.get('accept-ranges') || 'bytes',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  };

  const contentLength = upstream.headers.get('content-length');
  if (contentLength) outHeaders['Content-Length'] = contentLength;

  const contentRange = upstream.headers.get('content-range');
  if (contentRange) outHeaders['Content-Range'] = contentRange;

  res.writeHead(upstream.status, outHeaders);

  if (isHeadOnly || !upstream.body) {
    res.end();
    return;
  }

  const nodeStream = Readable.fromWeb(upstream.body);
  nodeStream.on('error', () => {
    if (!res.destroyed) res.destroy();
  });
  req.on('close', () => {
    nodeStream.destroy();
  });
  nodeStream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Range',
    });
    res.end();
    return;
  }

  const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsed.pathname;

  try {
    if (pathname === '/' || pathname === '/health') {
      let ytdlpVersion = null;
      try {
        ytdlpVersion = await runYtDlp(['--version'], 5000, { skipCookies: true });
      } catch (e) {
        ytdlpVersion = null;
      }
      sendJson(res, 200, {
        ok: Boolean(ytdlpVersion),
        service: 'mylove-music-server',
        port: PORT,
        ytdlpVersion,
        ytdlpBinary: findYtDlpBinary(),
        cookiesConfigured: Boolean(getCookiesFilePath()),
      });
      return;
    }

    if (pathname === '/playlist') {
      const targetUrl = parsed.searchParams.get('url') || '';
      if (!targetUrl.trim()) {
        sendJson(res, 400, { error: 'Missing ?url= parameter' });
        return;
      }

      if (isSpotifyUrl(targetUrl)) {
        const result = await resolveSpotifyLink(targetUrl);
        sendJson(res, 200, result);
        return;
      }

      if (isYouTubeUrl(targetUrl)) {
        const result = await resolveYouTubeLink(targetUrl);
        sendJson(res, 200, result);
        return;
      }

      sendJson(res, 400, { error: 'Unsupported URL. Paste a Spotify or YouTube link.' });
      return;
    }

    if (pathname === '/stream') {
      const urlParam = parsed.searchParams.get('url') || '';
      const qParam = parsed.searchParams.get('q') || '';
      if (!urlParam.trim() && !qParam.trim()) {
        sendJson(res, 400, { error: 'Provide ?url= or ?q=' });
        return;
      }
      const result = await resolveAudioUrl({ url: urlParam, q: qParam });
      sendJson(res, 200, {
        streamUrl: result.streamUrl,
        contentType: result.contentType,
      });
      return;
    }

    if (pathname === '/audio') {
      await handleAudioProxy(req, res, parsed.searchParams, req.method === 'HEAD');
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error(`[${pathname}] Error:`, err);
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`myLove music server listening on http://0.0.0.0:${PORT}`);
  console.log(`yt-dlp binary: ${findYtDlpBinary()}`);
});
