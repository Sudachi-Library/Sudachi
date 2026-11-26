// The installed app as a share target (manifest share_target, GET ?title=&text=&url=): a link shared from Crunchyroll, Netflix,
// Steam, Goodreads, Spotify, Letterboxd, IMDb, MyAnimeList or AniList opens Add, already filled in and looked up. Nothing is
// saved until you tap Add (Zest 1.0.0's caption target, for media). Pure: no DOM, so the tests run it in Node.
const unslug = (s) => decodeURIComponent(String(s || '')).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
const SITES = [
  [/store\.steampowered\.com\/app\/(\d+)(?:\/([^/?#]+))?/i, (m) => ({ site: 'Steam', kind: 'game', src: 'steam', extId: m[1], slug: m[2] })],
  [/crunchyroll\.com\/(?:[a-z-]{2,5}\/)?series\/[^/]+\/([^/?#]+)/i, (m) => ({ site: 'Crunchyroll', kind: 'anime', slug: m[1] })],
  [/crunchyroll\.com\/(?:[a-z-]{2,5}\/)?watch\/[^/]+\/([^/?#]+)/i, (m) => ({ site: 'Crunchyroll', kind: 'anime' })],
  [/myanimelist\.net\/(anime|manga)\/(\d+)(?:\/([^/?#]+))?/i, (m) => ({ site: 'MyAnimeList', kind: m[1].toLowerCase(), malId: m[2], slug: m[3] })],
  [/anilist\.co\/(anime|manga)\/(\d+)(?:\/([^/?#]+))?/i, (m) => ({ site: 'AniList', kind: m[1].toLowerCase(), src: 'anilist', extId: m[2], slug: m[3] })],
  [/letterboxd\.com\/film\/([^/?#]+)/i, (m) => ({ site: 'Letterboxd', kind: 'movie', slug: m[1] })],
  [/boxd\.it\//i, () => ({ site: 'Letterboxd', kind: 'movie' })],
  [/goodreads\.com\/(?:\w+\/)?book\/show\/(\d+)(?:[-.]([^/?#]+))?/i, (m) => ({ site: 'Goodreads', kind: 'book', src: 'goodreads', extId: m[1], slug: m[2] })],
  [/open\.spotify\.com\/(?:intl-[a-z]+\/)?album\//i, () => ({ site: 'Spotify', kind: 'album' })],
  [/music\.apple\.com\/[^/]+\/album\/([^/?#]+)/i, (m) => ({ site: 'Apple Music', kind: 'album', slug: m[1] })],
  [/imdb\.com\/(?:[a-z]{2}\/)?title\/(tt\d+)/i, (m) => ({ site: 'IMDb', kind: 'movie', src: 'imdb', extId: m[1] })],
  [/netflix\.com\/(?:[a-z-]+\/)?title\/\d+/i, () => ({ site: 'Netflix', kind: 'show' })],
  [/(?:primevideo|amazon)\.[a-z.]+\/.*\/detail\//i, () => ({ site: 'Prime Video', kind: 'show' })],
  [/(?:disneyplus|hulu|max|tv\.apple)\.com\//i, () => ({ site: 'a streaming app', kind: 'show' })],
];
/** Words around a link that are not the title: "Check out X on Netflix", "Watch X now", "X | Steam", quotes, the link itself. */
function cleanTitle(t, site) {
  let s = String(t || '').replace(/https?:\/\/\S+/g, ' ').replace(/[“”«»"]/g, '"').replace(/\s+/g, ' ').trim();
  const q = /"([^"]{2,120})"/.exec(s); if (q) return q[1].trim();
  s = s.replace(/^(check out|watch|listen to|i(?:'|’)m (?:watching|reading|playing|listening to)|now (?:watching|playing)|read)\s+/i, '')
    .replace(/\s+(?:on|at|via)\s+(?:netflix|crunchyroll|steam|spotify|goodreads|letterboxd|imdb|myanimelist|anilist|prime video|disney\+|apple music|youtube)\b.*$/i, '')
    .replace(/\s*[|–—-]\s*(?:netflix|crunchyroll|steam|spotify|goodreads|letterboxd|imdb|myanimelist|anilist|apple music)\b.*$/i, '')
    .replace(/^(?:save \d+% on|buy)\s+/i, '').replace(/\s+on steam$/i, '').replace(/[!.:]+$/, '').trim();
  return s.length > 1 && s.length <= 160 ? s : '';
}
/** {title?, text?, url?} from the share sheet → { kind, title, site, src?, extId?, malId? } or null when nothing usable came. */
export function parseShared({ title = '', text = '', url = '' } = {}) {
  const all = `${url} ${text} ${title}`, link = (/https?:\/\/\S+/.exec(all) || [''])[0];
  let hit = null;
  for (const [re, fn] of SITES) { const m = re.exec(link || all); if (m) { hit = fn(m); break; } }
  const fromText = cleanTitle(title, hit?.site) || cleanTitle(text, hit?.site);
  let name = fromText || (hit?.slug && !/^\d+$/.test(hit.slug) ? unslug(hit.slug.replace(/^\d+[-.]?/, '')) : '');
  if (hit?.kind === 'album') { const by = /^(.+?)\s+(?:by|-|–)\s+(.+)$/.exec(name); if (by) { name = by[1].trim(); hit.creator = by[2].replace(/\s+on (?:spotify|apple music).*$/i, '').trim(); } }
  if (!name && !hit) return null;
  return { kind: hit?.kind || '', title: name.slice(0, 160), site: hit?.site || '', ...(hit?.src ? { src: hit.src, extId: hit.extId } : {}), ...(hit?.malId ? { malId: hit.malId } : {}), ...(hit?.creator ? { creator: hit.creator } : {}), link: link.slice(0, 400) };
}
