#!/usr/bin/env node
/**
 * Generate a podcast RSS feed for a Come, Follow Me scripture reading.
 *
 * Uses the Church study pages and official Church-hosted audio URLs.
 * Defaults to the week containing today; pass --date YYYY-MM-DD to generate
 * another week.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SCHEDULES = fs.readdirSync(path.join(ROOT, 'data'))
  .filter(name => /^cfm-\d{4}-.+\.json$/.test(name))
  .sort()
  .map(name => require(path.join(ROOT, 'data', name)));
const EPISODE_ARTWORK = require('../data/episode-artwork.json');
const SITE = 'https://www.churchofjesuschrist.org';
const WEB_AUDIO_INDEX = 'https://ebible.org/eng-web/audio/';
const WEB_TEXT_BASE = 'https://ebible.org/eng-web/';
const WEB_AUDIO_BOOK_NAMES = {
  Genesis:'Genesis', Exodus:'Exodus', Leviticus:'Leviticus', Numbers:'Numbers',
  Deuteronomy:'Deuteronomy', Joshua:'Joshua', Judges:'Judges', Ruth:'Ruth',
  '1 Samuel':'First Samuel', '2 Samuel':'Second Samuel', '1 Kings':'First Kings',
  '2 Kings':'Second Kings', '1 Chronicles':'First Chronicles', '2 Chronicles':'Second Chronicles',
  Ezra:'Ezra', Nehemiah:'Nehemiah', Esther:'Esther', Job:'Job', Psalms:'Psalms',
  Proverbs:'Proverbs', Ecclesiastes:'Ecclesiastes', Isaiah:'Isaiah', Jeremiah:'Jeremiah',
  Lamentations:'Lamentations', Ezekiel:'Ezekiel', Daniel:'Daniel', Hosea:'Hosea',
  Joel:'Joel', Amos:'Amos', Obadiah:'Obadiah', Jonah:'Jonah', Micah:'Micah',
  Nahum:'Nahum', Habakkuk:'Habakkuk', Zephaniah:'Zephaniah', Haggai:'Haggai',
  Zechariah:'Zechariah', Malachi:'Malachi',
  'Matthew': 'Matthew',
  'Mark': 'Mark',
  'Luke': 'Luke',
  'John': 'John',
  'Acts': 'Acts',
  'Romans': 'Romans',
  '1 Corinthians': 'First Corinthians',
  '2 Corinthians': 'Second Corinthians',
  'Galatians': 'Galatians',
  'Ephesians': 'Ephesians',
  'Philippians': 'Philippians',
  'Colossians': 'Colossians',
  '1 Thessalonians': 'First Thessalonians',
  '2 Thessalonians': 'Second Thessalonians',
  '1 Timothy': 'First Timothy',
  '2 Timothy': 'Second Timothy',
  'Titus': 'Titus',
  'Philemon': 'Philemon',
  'Hebrews': 'Hebrews',
  'James': 'James',
  '1 Peter': 'First Peter',
  '2 Peter': 'Second Peter',
  '1 John': 'First John',
  '2 John': 'Second John',
  '3 John': 'Third John',
  'Jude': 'Jude',
  'Revelation': 'Revelations',
};

const BOOK_CHAPTERS = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34,
  Joshua: 24, Judges: 21, Ruth: 4, '1 Samuel': 31, '2 Samuel': 24,
  '1 Kings': 22, '2 Kings': 25, '1 Chronicles': 29, '2 Chronicles': 36,
  Ezra: 10, Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31,
  Ecclesiastes: 12, Isaiah: 66, Jeremiah: 52, Lamentations: 5, Ezekiel: 48,
  Daniel: 12, Hosea: 14, Joel: 3, Amos: 9, Obadiah: 1, Jonah: 4, Micah: 7,
  Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4,
  'Matthew': 28,
  'Mark': 16,
  'Luke': 24,
  'John': 21,
  'Acts': 28,
  'Romans': 16,
  '1 Corinthians': 16,
  '2 Corinthians': 13,
  'Galatians': 6,
  'Ephesians': 6,
  'Philippians': 4,
  'Colossians': 4,
  '1 Thessalonians': 5,
  '2 Thessalonians': 3,
  '1 Timothy': 6,
  '2 Timothy': 4,
  'Titus': 3,
  'Philemon': 1,
  'Hebrews': 13,
  'James': 5,
  '1 Peter': 5,
  '2 Peter': 3,
  '1 John': 5,
  '2 John': 1,
  '3 John': 1,
  'Jude': 1,
  'Revelation': 22,
  'Joseph Smith—Matthew': 1,
};

const BOOKS = {
  Genesis: ['gen', 'ot'], Exodus: ['ex', 'ot'], Leviticus: ['lev', 'ot'],
  Numbers: ['num', 'ot'], Deuteronomy: ['deut', 'ot'], Joshua: ['josh', 'ot'],
  Judges: ['judg', 'ot'], Ruth: ['ruth', 'ot'], '1 Samuel': ['1-sam', 'ot'],
  '2 Samuel': ['2-sam', 'ot'], '1 Kings': ['1-kgs', 'ot'], '2 Kings': ['2-kgs', 'ot'],
  '1 Chronicles': ['1-chr', 'ot'], '2 Chronicles': ['2-chr', 'ot'], Ezra: ['ezra', 'ot'],
  Nehemiah: ['neh', 'ot'], Esther: ['esth', 'ot'], Job: ['job', 'ot'],
  Psalms: ['ps', 'ot'], Proverbs: ['prov', 'ot'], Ecclesiastes: ['eccl', 'ot'],
  Isaiah: ['isa', 'ot'], Jeremiah: ['jer', 'ot'], Lamentations: ['lam', 'ot'],
  Ezekiel: ['ezek', 'ot'], Daniel: ['dan', 'ot'], Hosea: ['hosea', 'ot'],
  Joel: ['joel', 'ot'], Amos: ['amos', 'ot'], Obadiah: ['obad', 'ot'],
  Jonah: ['jonah', 'ot'], Micah: ['micah', 'ot'], Nahum: ['nahum', 'ot'],
  Habakkuk: ['hab', 'ot'], Zephaniah: ['zeph', 'ot'], Haggai: ['hag', 'ot'],
  Zechariah: ['zech', 'ot'], Malachi: ['mal', 'ot'],
  'Matthew': ['matt', 'nt'],
  'Mark': ['mark', 'nt'],
  'Luke': ['luke', 'nt'],
  'John': ['john', 'nt'],
  'Acts': ['acts', 'nt'],
  'Romans': ['rom', 'nt'],
  '1 Corinthians': ['1-cor', 'nt'],
  '2 Corinthians': ['2-cor', 'nt'],
  'Galatians': ['gal', 'nt'],
  'Ephesians': ['eph', 'nt'],
  'Philippians': ['philip', 'nt'],
  'Colossians': ['col', 'nt'],
  '1 Thessalonians': ['1-thes', 'nt'],
  '2 Thessalonians': ['2-thes', 'nt'],
  '1 Timothy': ['1-tim', 'nt'],
  '2 Timothy': ['2-tim', 'nt'],
  'Titus': ['titus', 'nt'],
  'Philemon': ['philem', 'nt'],
  'Hebrews': ['heb', 'nt'],
  'James': ['james', 'nt'],
  '1 Peter': ['1-pet', 'nt'],
  '2 Peter': ['2-pet', 'nt'],
  '1 John': ['1-jn', 'nt'],
  '2 John': ['2-jn', 'nt'],
  '3 John': ['3-jn', 'nt'],
  'Jude': ['jude', 'nt'],
  'Revelation': ['rev', 'nt'],
  'Joseph Smith—Matthew': ['js-m', 'pgp'],
};

const WEB_TEXT_CODES = {
  'Matthew': 'MAT',
  'Mark': 'MRK',
  'Luke': 'LUK',
  'John': 'JHN',
  'Acts': 'ACT',
  'Romans': 'ROM',
  '1 Corinthians': '1CO',
  '2 Corinthians': '2CO',
  'Galatians': 'GAL',
  'Ephesians': 'EPH',
  'Philippians': 'PHP',
  'Colossians': 'COL',
  '1 Thessalonians': '1TH',
  '2 Thessalonians': '2TH',
  '1 Timothy': '1TI',
  '2 Timothy': '2TI',
  'Titus': 'TIT',
  'Philemon': 'PHM',
  'Hebrews': 'HEB',
  'James': 'JAS',
  '1 Peter': '1PE',
  '2 Peter': '2PE',
  '1 John': '1JN',
  '2 John': '2JN',
  '3 John': '3JN',
  'Jude': 'JUD',
  'Revelation': 'REV',
};

function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function weekForDate(date) {
  const t = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return SCHEDULES.flatMap(schedule => schedule.weeks)
    .find(w => t >= parseDate(w.start).getTime() && t <= parseDate(w.end).getTime());
}

function lessonUriForWeek(week) {
  const schedule = SCHEDULES.find(s => s.weeks.includes(week));
  return week.lessonUri || new URL(schedule.source).pathname.replace(/^\/study/, '') + '/' + week.week;
}

function expandReading(reading) {
  reading = reading.replace(/1 and 2 ([A-Za-z]+)/g, '1 $1; 2 $1')
    .replace(/1[–-]3 John/g, '1 John; 2 John; 3 John');
  const result = [];
  let currentBook = null;
  for (const raw of reading.split(';')) {
    const part = raw.trim();
    const match = part.match(/^(.+?)\s+(\d+(?:[–-]\d+)?)$/);
    const continuation = part.match(/^(\d+(?:[–-]\d+)?)$/);
    let spec;
    if (match) {
      currentBook = match[1];
      spec = match[2];
    } else if (continuation && currentBook) {
      spec = continuation[1];
    } else if (BOOKS[part]) {
      currentBook = part;
      spec = null;
    } else {
      throw new Error(`Unsupported reading segment: ${part}`);
    }
    if (!BOOKS[currentBook]) throw new Error(`Unknown book: ${currentBook}`);
    if (spec) {
      const [start, end = start] = spec.split(/[–-]/).map(Number);
      for (let chapter = start; chapter <= end; chapter++) result.push({ book: currentBook, chapter });
    } else {
      const chapterCount = BOOK_CHAPTERS[currentBook];
      if (!chapterCount) throw new Error(`Missing chapter count for whole-book reading: ${currentBook}`);
      for (let chapter = 1; chapter <= chapterCount; chapter++) result.push({ book: currentBook, chapter });
    }
  }
  return result;
}

async function resolveAudio({ book, chapter }) {
  const [slug, volume] = BOOKS[book];
  const uri = chapter == null ? `/scriptures/${volume}/${slug}` : `/scriptures/${volume}/${slug}/${chapter}`;
  const data = await fetchContent(uri);
  const audio = data?.meta?.audio || [];
  const mediaUrl = audio.map(a => a.mediaUrl).find(Boolean);
  if (!mediaUrl) throw new Error(`No audio URL for ${book} ${chapter}`);
  return { mediaUrl, pageUrl: `${SITE}/study${uri}?lang=eng` };
}

let webAudioIndexCache;
const webBookPageCache = new Map();

async function fetchHtml(url) {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`${response.status} loading ${url}`);
  return response.text();
}

function decodeHtml(s) {
  return s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
}

function linksFromHtml(html, base) {
  return [...html.matchAll(/href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi)].map(m => ({
    href: new URL(decodeHtml(m[1]), base).href,
    text: decodeHtml(m[2]).trim()
  }));
}

async function resolveWebAudio({ book, chapter }) {
  if (!webAudioIndexCache) webAudioIndexCache = await fetchHtml(WEB_AUDIO_INDEX);
  const wantedBook = WEB_AUDIO_BOOK_NAMES[book];
  if (!wantedBook) throw new Error(`No WEB audio book mapping for ${book}`);

  const bookLink = linksFromHtml(webAudioIndexCache, WEB_AUDIO_INDEX)
    .find(link => link.text.toLowerCase() === wantedBook.toLowerCase());
  if (!bookLink) throw new Error(`No WEB audio directory found for ${book}`);

  let bookHtml = webBookPageCache.get(bookLink.href);
  if (!bookHtml) {
    bookHtml = await fetchHtml(bookLink.href);
    webBookPageCache.set(bookLink.href, bookHtml);
  }

  const mp3s = linksFromHtml(bookHtml, bookLink.href).filter(link => /\.mp3$/i.test(link.href));
  // These directory pages contain one recording per chapter in chapter order.
  // Some historical filenames contain typos/duplicate sequence numbers, so do
  // not manufacture filenames; resolve from the publisher's directory listing.
  const unique = [];
  const seen = new Set();
  for (const item of mp3s) {
    const normalized = item.text.replace(/ \(\d+\)(?=\.mp3$)/i, '');
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    unique.push(item);
  }
  const item = unique[chapter - 1];
  if (!item) throw new Error(`No WEB audio URL found for ${book} ${chapter}`);

  const bookInfo = BOOKS[book];
  const abbreviation = WEB_TEXT_CODES[book] || (Array.isArray(bookInfo) ? bookInfo[0] : bookInfo);
  return {
    mediaUrl: item.href,
    pageUrl: abbreviation ? `${WEB_TEXT_BASE}${String(abbreviation).toUpperCase()}${String(chapter).padStart(2,'0')}.htm` : WEB_AUDIO_INDEX
  };
}

function xml(s) {
  return String(s).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
}


// Locate a complete JSON object rather than allowing optional fields to leak
// from a different metadata object elsewhere in the streamed page.
function jsonObjectAt(text, start) {
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

function sourceAuthors(structuredData) {
  try {
    const parsed = typeof structuredData === 'string' ? JSON.parse(structuredData) : structuredData;
    const author = parsed?.mainEntity?.author || parsed?.author;
    return [...new Set([author].flat().filter(a => a && typeof a.name === 'string')
      .map(a => a.name.trim().replace(/\s+/g, ' ')).filter(Boolean))];
  } catch {
    // Optional publisher metadata must never prevent audio resolution.
    return [];
  }
}

// Study pages stream JSON strings across multiple scripts. Decode the strings
// without executing publisher JavaScript, then read only the page metadata.
function parseStudyPage(html, uri) {
  const chunks = html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g);
  const payload = Array.from(chunks, match => JSON.parse(match[1])).join('');
  let meta;
  for (const match of payload.matchAll(/"meta":\s*\{/g)) {
    const candidate = jsonObjectAt(payload, match.index + match[0].length - 1);
    if (typeof candidate?.canonicalUrl === 'string' && candidate.canonicalUrl.split('?')[0] === uri) {
      meta = candidate;
      break;
    }
  }
  if (!meta) throw new Error('Missing study metadata for ' + uri);
  // Exclude navigation and breadcrumbs from the lesson's references.
  const body = html.split('<div class="body-block">')[1]?.split('</article>')[0] || '';
  return { meta: { title: meta.seoTitle, audio: Array.isArray(meta.audio) ? meta.audio : [],
    authors: sourceAuthors(meta.structuredData) }, body };
}

async function fetchContent(uri) {
  const response = await fetch(SITE + '/study' + uri + '?lang=eng');
  if (!response.ok) throw new Error(response.status + ' resolving ' + uri);
  return parseStudyPage(await response.text(), uri);
}

function studyLinks(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const found = new Set();
  for (const m of text.matchAll(/(?:https:\/\/www\.churchofjesuschrist\.org)?\/study\/([^"'?\\\s<>]+)(?:\?[^"'\\\s<>]*)?/g)) {
    found.add('/' + m[1]);
  }
  return [...found];
}

async function linkedAudioForLesson(lesson) {
  const links = studyLinks(lesson.body);
  const assets = [];
  for (const uri of links) {
    if (uri.startsWith('/scriptures/')) continue;
    try {
      const data = await fetchContent(uri);
      const mediaUrl = (data?.meta?.audio || []).map(a => a.mediaUrl).find(Boolean);
      if (!mediaUrl) continue;
      const title = data?.meta?.title || data?.title || uri.split('/').pop().replaceAll('-', ' ');
      assets.push({
        title,
        authors: data.meta.authors,
        mediaUrl,
        pageUrl: `${SITE}/study${uri}?lang=eng`,
        uri,
        liahona: uri.startsWith('/general-conference/') || uri.startsWith('/liahona/') || uri.includes('/magazines/')
      });
    } catch (error) {
      console.warn('Skipping linked asset', uri, error.message);
    }
  }
  return assets;
}

function dayNumber(week, now) {
  const start = parseDate(week.start);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.min(7, Math.floor((today - start) / 86400000) + 1));
}

function itemsThroughToday(items, week, now) {
  if (!items.length) return [];
  const day = dayNumber(week, now);
  const count = Math.max(1, Math.ceil(items.length * day / 7));
  return items.slice(0, count);
}

const CHURCH_SOURCE = 'The Church of Jesus Christ of Latter-day Saints';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const FEED_BASE = 'https://m0smith.github.io/second-witness-podcast/';
const ARTWORK_BASE = FEED_BASE + 'artwork/';
const FEED_METADATA = {
  'podcast.xml': {
    title: 'Second Witness — Come, Follow Me: Complete Audio',
    artwork: 'complete-audio',
    description: 'Study the weekly Come, Follow Me lesson by listening to the lesson audio, assigned scriptures, and available referenced resources. New weekly selections are published together. Second Witness is an independent, unofficial listening hub linking to Church-hosted audio.'
  },
  'liahona.xml': {
    title: 'Second Witness — Come, Follow Me: Referenced Talks',
    artwork: 'referenced-talks',
    description: 'Discover the general conference messages and Liahona or other magazine articles referenced in the assigned Come, Follow Me lesson, when audio is available. Updated weekly. Second Witness is independent and unofficial; audio remains hosted by the original publisher.'
  },
  'web.xml': {
    title: 'Second Witness — Come, Follow Me: World English Bible',
    artwork: 'world-english-bible',
    description: 'Listen to the assigned Bible chapters in the World English Bible, a public-domain translation, alongside your weekly Come, Follow Me study. Published weekly when publisher audio is available. Second Witness links to eBible.org audio and is independent and unofficial.'
  }
};

function episodeSource(pageUrl) {
  let url;
  try { url = new URL(pageUrl); } catch { return { kind: 'resource', label: 'Original publisher' }; }
  if (url.hostname === 'ebible.org' || url.hostname === 'www.ebible.org') {
    return { kind: 'web', label: 'World English Bible (eBible.org)' };
  }
  if (url.hostname !== 'www.churchofjesuschrist.org' && url.hostname !== 'churchofjesuschrist.org') {
    return { kind: 'resource', label: 'Original publisher' };
  }
  const uri = url.pathname.replace(/^\/study/, '');
  if (/^\/manual\/come-follow-me-for-home-and-church-[^/]+\/[^/]+$/.test(uri)) {
    return { kind: 'lesson', label: 'Come, Follow Me — ' + CHURCH_SOURCE };
  }
  if (uri.startsWith('/scriptures/')) return { kind: 'scripture', label: CHURCH_SOURCE };
  const conference = uri.match(/^\/general-conference\/(\d{4})\/(\d{2})\//);
  if (conference) {
    const month = MONTHS[Number(conference[2]) - 1];
    const edition = month ? month + ' ' + conference[1] : conference[1];
    return { kind: 'conference', label: edition + ' General Conference — ' + CHURCH_SOURCE };
  }
  if (/^\/(?:liahona\/|magazines\/liahona\/)/.test(uri)) {
    return { kind: 'liahona', label: 'Liahona — ' + CHURCH_SOURCE };
  }
  if (uri.includes('/magazines/')) return { kind: 'magazine', label: CHURCH_SOURCE };
  return { kind: 'resource', label: CHURCH_SOURCE };
}

function episodeTitle(item) {
  const title = item.title || 'Untitled resource';
  if (episodeSource(item.pageUrl).kind !== 'conference') return title;
  const authors = (item.authors || []).filter(name => name && !title.includes(name));
  return authors.length ? title + ' — ' + authors.join('; ') : title;
}

function episodeDescription(week, item) {
  const { kind, label } = episodeSource(item.pageUrl);
  const prefix = {
    lesson: 'Official Come, Follow Me lesson audio',
    scripture: 'Assigned scripture reading',
    web: 'Assigned Bible reading (World English Bible)',
    conference: 'General conference message referenced in the lesson',
    liahona: 'Liahona article referenced in the lesson',
    magazine: 'Magazine article referenced in the lesson',
    resource: 'Audio resource referenced in the lesson'
  }[kind];
  const title = item.title || 'Untitled resource';
  const names = Array.isArray(item.authors) ? item.authors.filter(Boolean) : [];
  const attribution = names.length ? (kind === 'conference' ? 'Speaker: ' : 'Author: ') + names.join('; ') + '.' : '';
  const period = week.start && week.end ? ' (' + week.start + ' to ' + week.end + ')' : '';
  // Factual titles, attributions and curriculum data only; no copied summary
  // prose or generated religious commentary.
  return [
    prefix + ': ' + title + '.',
    attribution,
    'Study week: ' + week.label + ' — ' + week.reading + period + '.',
    'Original source: ' + label + '.',
    item.pageUrl ? 'Source: ' + item.pageUrl : ''
  ].filter(Boolean).join('\n\n');
}

// RSS descriptions may contain escaped HTML. Keep the URL visible as the
// anchor text as well as its destination, so clients that strip formatting
// still have the original source URL to copy.
function episodeDescriptionHtml(week, item) {
  return episodeDescription(week, item).split('\n\n').map(paragraph => {
    if (item.pageUrl && paragraph === 'Source: ' + item.pageUrl) {
      let url;
      try { url = new URL(item.pageUrl); } catch { /* plain text fallback */ }
      if (url && ['https:', 'http:'].includes(url.protocol)) {
        return '<p>Original source link: <a href="' + xml(item.pageUrl) + '">' + xml(item.pageUrl) + '</a></p>';
      }
    }
    return '<p>' + xml(paragraph) + '</p>';
  }).join('\n');
}

function decodeXml(value) {
  return value.replace(/&(?:lt|gt|amp|quot|apos);/g,
    entity => ({ '&lt;':'<', '&gt;':'>', '&amp;':'&', '&quot;':'"', '&apos;':"'" })[entity]);
}

// Only approved, attributable images; no search or remote image requests.
// Unknown, ambiguous, or conflicting attribution inherits the channel artwork.
function episodePortrait(pageUrl, title, description) {
  let url;
  try { url = new URL(pageUrl); } catch { return null; }
  if (url.protocol !== 'https:' ||
      !['www.churchofjesuschrist.org', 'churchofjesuschrist.org'].includes(url.hostname)) return null;
  const kind = episodeSource(pageUrl).kind;
  const archived = EPISODE_ARTWORK.archivedSpeakers[url.pathname];
  const eligible = ['conference', 'liahona', 'magazine'].includes(kind);
  const exactArchive = archived && (title === archived.title || title === archived.title + ' — ' + archived.speaker);
  if (!eligible && !exactArchive) return null;
  const attributions = [...description.matchAll(/<p>(?:Speaker|Author): ([^<]+)\.<\/p>/g)];
  if (attributions.length > 1) return null;
  const author = attributions.length ? decodeXml(attributions[0][1]).trim().replace(/\s+/g, ' ') :
    exactArchive ? archived.speaker : null;
  if (!author || (archived && author !== archived.speaker)) return null;
  return Object.hasOwn(EPISODE_ARTWORK.portraits, author) ? EPISODE_ARTWORK.portraits[author] : null;
}

function withEpisodeArtwork(item) {
  // Remove our previous credit and item image before resolving the current
  // registry, so license withdrawals and changed mappings take effect.
  const clean = item.replace(/\n      <itunes:image\b[^>]*\/>/g, '')
    .replace(/\n?&lt;p class=&quot;second-witness-artwork-credit&quot;&gt;[\s\S]*?&lt;\/p&gt;/g, '');
  const field = tag => clean.match(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>'))?.[1];
  const link = field('link'), title = field('title'), description = field('description');
  if (!link || !title || description == null) return clean;
  const portrait = episodePortrait(decodeXml(link), decodeXml(title), decodeXml(description));
  if (!portrait) return clean;
  const credit = '<p class="second-witness-artwork-credit">Speaker photo: ' +
    xml(portrait.creator) + ' — <a href="' + xml(portrait.sourceUrl) + '">' +
    xml(portrait.title) + ' (Wikimedia Commons)</a> (' +
    '<a href="' + xml(portrait.licenseUrl) + '">' + xml(portrait.license) +
    '</a>; original, unmodified image). Photo identification does not imply endorsement.</p>';
  return clean.replace('</description>', () => '\n' + xml(credit) + '</description>')
    .replace('\n      <guid', () => '\n      <itunes:image href="' + xml(portrait.imageUrl) + '"/>\n      <guid');
}

// Upgrade old weekly-only descriptions in place from existing public metadata.
// If the original lesson cannot be identified unambiguously, leave it intact.
// No historical page/audio fetches on the recurring publish path.
function enrichArchivedItem(item) {
  const field = tag => item.match(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>'))?.[1];
  const description = field('description');
  const candidates = SCHEDULES.flatMap(s => s.weeks)
    .filter(w => xml(w.label + ' — ' + w.reading) === description);
  if (candidates.length !== 1) return item;
  const title = field('title'), link = field('link');
  if (!title || !link) return item;
  const rich = xml(episodeDescriptionHtml(candidates[0], { title: decodeXml(title), pageUrl: decodeXml(link) }));
  return item.replace(/<description>[\s\S]*?<\/description>/, () => '<description>' + rich + '</description>');
}

// Parse only our generated RSS format. Fail closed instead of silently dropping
// items if the input is missing or has an unexpected structure.
function parsePublishedFeed(previous) {
  const match = previous.match(/^<\?xml[^>]+\?>\s*<rss\b[^>]*>\s*<channel>([\s\S]*?)<\/channel>\s*<\/rss>\s*$/);
  if (!match) throw new Error('Unexpected RSS document structure');
  const channel = match[1];
  const index = channel.search(/\s*<item>/);
  const header = index === -1 ? channel : channel.slice(0, index);
  const body = index === -1 ? '' : channel.slice(index);
  const items = body.match(/    <item>[\s\S]*?<\/item>/g) || [];
  if (body.replace(/    <item>[\s\S]*?<\/item>/g, '').trim() ||
      /<\/?item\b/.test(header) || items.some(item => /<item\b/.test(item.slice(10)))) {
    throw new Error('Unexpected RSS item structure');
  }
  const seen = new Set();
  for (const item of items) {
    const id = item.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1];
    if (!id || seen.has(id) || (item.match(/<guid\b/g) || []).length !== 1) {
      throw new Error('Missing or duplicate episode GUID');
    }
    seen.add(id);
  }
  const source = header.match(/<link>([^<]+)<\/link>/)?.[1];
  if (!source || !source.startsWith('https://')) throw new Error('Missing or invalid existing channel link');
  return { items, source };
}

function itemGuid(item) {
  return item.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1];
}

function itemPubDate(item) {
  return item.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1];
}

function dateForRss(date) {
  if (!Number.isFinite(date.getTime())) throw new Error('Invalid episode publication date');
  return date.toUTCString().replace(/GMT$/, '+0000');
}

// Git's first recorded commit is evidence for legacy feed publication, not a
// claim about the original publisher's recording date or exact Pages deploy time.
// Search local first-parent history only when a GUID needs a date; no fetch.
function historicalPubDates(root, filename, wantedGuids) {
  if (!Object.hasOwn(FEED_METADATA, filename)) throw new Error('Unsupported feed: ' + filename);
  const wanted = new Set(wantedGuids);
  const dates = new Map();
  if (!wanted.size) return dates;
  const git = args => execFileSync('git', args, {cwd:root, encoding:'utf8', stdio:['ignore','pipe','pipe'], maxBuffer: 64 * 1024 * 1024});
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'false') {
      console.warn('Full Git history unavailable; cannot backfill legacy publication dates');
      return dates;
    }
    const history = git(['log','--first-parent','--reverse','--format=%H%x09%cI','--',filename]).trim();
    for (const line of history ? history.split('\n') : []) {
      const [sha, committed] = line.split('\t');
      if (!/^[0-9a-f]{40,64}$/.test(sha)) throw new Error('Unexpected Git history entry');
      let snapshot;
      try { snapshot = git(['show',sha + ':' + filename]); }
      catch (err) {
        // A deletion in history has no blob to inspect. Do not invent dates.
        if (/does not exist in|exists on disk, but not in/.test(String(err.stderr))) continue;
        throw err;
      }
      for (const item of snapshot.match(/    <item>[\s\S]*?<\/item>/g) || []) {
        const id = itemGuid(item);
        if (wanted.has(id)) {
          const existing = itemPubDate(item);
          dates.set(id, existing || dateForRss(new Date(committed)));
          wanted.delete(id);
        }
      }
      if (!wanted.size) break;
    }
  } catch (err) {
    console.warn('Local Git publication history unavailable; unverified legacy dates left unset: ' + err.message.split('\n')[0]);
  }
  return dates;
}

function withVerifiedPubDate(item, dates) {
  if (itemPubDate(item)) return item;
  const date = dates.get(itemGuid(item));
  return date ? item.replace(/\n      <guid\b/, '\n      <pubDate>' + xml(date) + '</pubDate>\n      <guid') : item;
}

function missingPubDateGuids(previous) {
  return (previous.match(/    <item>[\s\S]*?<\/item>/g) || [])
    .filter(item => !itemPubDate(item)).map(itemGuid).filter(Boolean);
}

function renderChannel(previous, title, description, rssItems, sourceXml, now, artwork, filename) {
  // Use a 144px RSS thumbnail and a separate podcast-client cover.
  const artworkTags = artwork ? '\n    <itunes:image href="' + xml(ARTWORK_BASE + artwork + '.jpg') + '"/>' +
    '\n    <image>\n      <url>' + xml(ARTWORK_BASE + artwork + '-rss.jpg') + '</url>' +
    '\n      <title>' + xml(title) + '</title>\n      <link>' + sourceXml + '</link>' +
    '\n      <width>144</width>\n      <height>144</height>\n    </image>' : '';
  const channelTags = filename ? '\n    <atom:link href="' + xml(FEED_BASE + filename) + '" rel="self" type="application/rss+xml"/>' +
    '\n    <itunes:author>Second Witness</itunes:author>\n    <itunes:category text="Religion &amp; Spirituality"><itunes:category text="Christianity"/></itunes:category>' +
    '\n    <itunes:explicit>false</itunes:explicit>\n    <itunes:type>episodic</itunes:type>' : '';
  const rss = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>\n' +
    '    <title>' + xml(title) + '</title>\n    <link>' + sourceXml + '</link>\n' +
    '    <description>' + xml(description) + '</description>\n    <language>en-us</language>' + channelTags + artworkTags +
    '\n    <lastBuildDate>' + now.toUTCString() + '</lastBuildDate>\n' +
    rssItems + '\n  </channel></rss>\n';
  // Preserve the previous build date when nothing else changed.
  const withoutBuildDate = value => value.replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, '');
  return withoutBuildDate(rss) === withoutBuildDate(previous) ? previous : rss;
}

function renderFeed(previous, title, description, week, items, source, now = new Date(), artwork, filename, historyDates = new Map()) {
  const archived = (previous.match(/    <item>[\s\S]*?<\/item>/g) || []);
  const previousByGuid = new Map(archived.map(item => [itemGuid(item), item]));
  const currentItems = items.map(item => {
    const id = xml(item.mediaUrl);
    const existing = previousByGuid.get(id);
    // Never replace an established date with the latest run date. Missing
    // historical dates are left unset unless we have local commit evidence.
    const publication = (existing && itemPubDate(existing)) || historyDates.get(id) ||
      (!existing ? dateForRss(now) : '');
    const dateTag = publication ? '      <pubDate>' + xml(publication) + '</pubDate>\n' : '';
    return '    <item>\n' +
      '      <title>' + xml(episodeTitle(item)) + '</title>\n' +
      '      <description>' + xml(episodeDescriptionHtml(week, item)) + '</description>\n' +
      '      <link>' + xml(item.pageUrl) + '</link>\n' + dateTag +
      '      <guid isPermaLink="false">' + id + '</guid>\n' +
      '      <enclosure url="' + id + '" length="0" type="audio/mpeg"/>\n    </item>';
  });
  const seen = new Set();
  const rssItems = [...currentItems, ...archived.map(enrichArchivedItem).map(item => withVerifiedPubDate(item, historyDates))]
    .filter(item => { const id = itemGuid(item); if (!id || seen.has(id)) return false; seen.add(id); return true; })
    .map(withEpisodeArtwork).join('\n');
  return renderChannel(previous, title, description, rssItems, xml(source), now, artwork, filename);
}

function writeFeed(filename, title, description, week, items) {
  const filepath = path.join(ROOT, filename);
  const previous = fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : '';
  const source = SCHEDULES.find(s => s.weeks.includes(week)).source;
  const allPreviousGuids = new Set((previous.match(/    <item>[\s\S]*?<\/item>/g) || []).map(itemGuid));
  const wanted = [...missingPubDateGuids(previous), ...items.map(item => xml(item.mediaUrl)).filter(id => !allPreviousGuids.has(id))];
  const dates = historicalPubDates(ROOT, filename, wanted);
  fs.writeFileSync(filepath, renderFeed(previous, title, description, week, items, source, new Date(), FEED_METADATA[filename].artwork, filename, dates));
}

function refreshFeedMetadata(previous, filename, now = new Date(), historyDates = new Map()) {
  const meta = FEED_METADATA[filename];
  if (!meta) throw new Error('Unsupported feed: ' + filename);
  const parsed = parsePublishedFeed(previous);
  // Preserve item order, identifiers and media; local legacy description
  // enrichment, approved episode art and evidence-backed dates are the only item changes.
  return renderChannel(previous, meta.title, meta.description, parsed.items.map(enrichArchivedItem)
    .map(item => withVerifiedPubDate(item, historyDates)).map(withEpisodeArtwork).join('\n'), parsed.source, now, meta.artwork, filename);
}

function refreshAllMetadata(root = ROOT, now = new Date()) {
  // Validate and render every feed before writing any of them.
  const rendered = Object.keys(FEED_METADATA).map(filename => {
    const filepath = path.join(root, filename);
    const previous = fs.readFileSync(filepath, 'utf8');
    const dates = historicalPubDates(root, filename, missingPubDateGuids(previous));
    return [filepath, refreshFeedMetadata(previous, filename, now, dates)];
  });
  for (const [filepath, contents] of rendered) fs.writeFileSync(filepath, contents);
}

function chaptersForWeek(week) {
  if (week.chapterReading) return expandReading(week.chapterReading);
  if (week.topic === 'christmas') return [
    { book: 'Psalms', chapter: 35 },
    { book: 'Isaiah', chapter: 25 },
    { book: 'Isaiah', chapter: 44 },
    { book: 'Isaiah', chapter: 51 },
    { book: 'Zephaniah', chapter: 3 },
    { book: 'Isaiah', chapter: 53 },
    { book: 'Hosea', chapter: 13 },
  ];
  if (week.topic) throw new Error(`Unsupported topical week: "${week.reading}".`);
  return expandReading(week.reading);
}

async function main() {
  if (process.argv.includes('--metadata-only')) {
    if (process.argv.length !== 3) throw new Error('--metadata-only cannot be combined with other arguments');
    refreshAllMetadata();
    console.log('Refreshed existing feed metadata without publisher access.');
    return;
  }
  const dateArg = process.argv.indexOf('--date');
  const date = dateArg >= 0 ? parseDate(process.argv[dateArg + 1]) : new Date();
  const week = weekForDate(date);
  if (!week) throw new Error('No Come, Follow Me curriculum week found for that date.');
  const chapters = chaptersForWeek(week);
  const scriptureItems = [];
  for (const chapter of chapters) {
    const media = await resolveAudio(chapter);
    scriptureItems.push({
      title: chapter.chapter == null ? chapter.book : `${chapter.book} ${chapter.chapter}`,
      ...media
    });
    process.stdout.write(`Resolved ${chapter.book} ${chapter.chapter}\n`);
  }

  const webItems = [];
  const webChapters = chapters.filter(chapter => BOOKS[chapter.book][1] !== 'pgp');
  for (const chapter of webChapters) {
    try {
      const media = await resolveWebAudio(chapter);
      webItems.push({ title: `${chapter.book} ${chapter.chapter} — World English Bible`, ...media });
    } catch (error) {
      console.warn(`WEB audio unavailable: ${error.message}; retaining previous WEB feed`);
      webItems.length = 0;
      break;
    }
  }

  // The lesson itself is part of the complete feed, not merely the resources
  // it links to. Church study content exposes an official audio rendition when
  // one is available.
  const lessonUri = lessonUriForWeek(week);
  const lesson = await fetchContent(lessonUri);
  const lessonMediaUrl = (lesson?.meta?.audio || []).map(a => a.mediaUrl).find(Boolean);
  const lessonItems = lessonMediaUrl ? [{
    title: lesson?.meta?.title || lesson?.title || `Come, Follow Me — ${week.label}`,
    authors: lesson.meta.authors,
    mediaUrl: lessonMediaUrl,
    pageUrl: `${SITE}/study${lessonUri}?lang=eng`
  }] : [];
  if (!lessonItems.length) {
    console.warn(`No official lesson audio found for ${lessonUri}`);
  }

  const linked = await linkedAudioForLesson(lesson);
  const liahonaItems = linked.filter(item => item.liahona);

  // Publish the complete week's content in one batch. The workflow runs once
  // per week, so subscribers see the lesson and all available resources at once.
  const allItems = [...lessonItems, ...scriptureItems, ...linked];
  const visibleAllItems = allItems;
  const visibleLiahonaItems = liahonaItems;
  const visibleWebItems = webItems;

  writeFeed(
    'podcast.xml',
    FEED_METADATA['podcast.xml'].title,
    FEED_METADATA['podcast.xml'].description,
    week,
    visibleAllItems
  );
  if (webItems.length && webItems.length === webChapters.length) writeFeed(
    'web.xml',
    FEED_METADATA['web.xml'].title,
    FEED_METADATA['web.xml'].description,
    week,
    visibleWebItems
  );
  writeFeed(
    'liahona.xml',
    FEED_METADATA['liahona.xml'].title,
    FEED_METADATA['liahona.xml'].description,
    week,
    visibleLiahonaItems
  );

  console.log(`Wrote podcast.xml: ${visibleAllItems.length} episodes for ${week.label}`);
  console.log(`Wrote web.xml: ${visibleWebItems.length} World English Bible episodes for ${week.label}`);
  console.log(`Wrote liahona.xml: ${visibleLiahonaItems.length} referenced Liahona/general conference messages for ${week.label}`);
}

if (require.main === module) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  parseStudyPage, studyLinks, lessonUriForWeek, chaptersForWeek, renderFeed, refreshFeedMetadata, refreshAllMetadata, historicalPubDates,
  episodeDescription, episodeDescriptionHtml, episodeTitle, episodeSource, enrichArchivedItem, FEED_METADATA,
  parseDate, weekForDate, expandReading, dayNumber, itemsThroughToday, xml, linksFromHtml,
};


