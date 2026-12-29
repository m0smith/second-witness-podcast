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

const ROOT = path.resolve(__dirname, '..');
const SCHEDULES = fs.readdirSync(path.join(ROOT, 'data'))
  .filter(name => /^cfm-\d{4}-.+\.json$/.test(name))
  .sort()
  .map(name => require(path.join(ROOT, 'data', name)));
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


// Study pages stream JSON strings across multiple scripts. Decode the strings
// without executing publisher JavaScript, then read only the page metadata.
function parseStudyPage(html, uri) {
  const chunks = html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g);
  const payload = Array.from(chunks, match => JSON.parse(match[1])).join('');
  const meta = payload.split('"meta":{').slice(1).find(part =>
    part.includes('"canonicalUrl":"' + uri + '?'));
  if (!meta) throw new Error('Missing study metadata for ' + uri);
  const title = meta.match(/"seoTitle":("(?:\\.|[^"\\])*")/)?.[1];
  const audio = meta.match(/"audio":(\[[^\]]*\])/)?.[1];
  // Exclude navigation and breadcrumbs from the lesson's references.
  const body = html.split('<div class="body-block">')[1]?.split('</article>')[0] || '';
  return { meta: { title: title && JSON.parse(title), audio: audio ? JSON.parse(audio) : [] }, body };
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

function renderFeed(previous, title, description, week, items, source, now = new Date()) {
  // Keep GUIDs stable and keep previously published items accessible. A repeated
  // resource is listed once, with the newest week's description.
  const currentItems = items.map(item => `    <item>
      <title>${xml(item.title)}</title>
      <description>${xml(week.label)} — ${xml(week.reading)}</description>
      <link>${xml(item.pageUrl)}</link>
      <guid isPermaLink="false">${xml(item.mediaUrl)}</guid>
      <enclosure url="${xml(item.mediaUrl)}" length="0" type="audio/mpeg"/>
    </item>`);
  const guid = item => item.match(/<guid[^>]*>([^<]+)<\/guid>/)?.[1];
  const seen = new Set();
  const rssItems = [...currentItems, ...(previous.match(/    <item>[\s\S]*?<\/item>/g) || [])]
    .filter(item => { const id = guid(item); if (!id || seen.has(id)) return false; seen.add(id); return true; })
    .join('\n');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
    <title>${xml(title)}</title>
    <link>${xml(source)}</link>
    <description>${xml(description)}</description>
    <language>en-us</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
${rssItems}
  </channel></rss>\n`;
  // Preserve the previous build date when nothing else changed.
  const withoutBuildDate = value => value.replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, '');
  return withoutBuildDate(rss) === withoutBuildDate(previous) ? previous : rss;
}

function writeFeed(filename, title, description, week, items) {
  const filepath = path.join(ROOT, filename);
  const previous = fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : '';
  const source = SCHEDULES.find(s => s.weeks.includes(week)).source;
  fs.writeFileSync(filepath, renderFeed(previous, title, description, week, items, source));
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
    'Come, Follow Me — Complete Audio',
    'The weekly Come, Follow Me lesson, assigned scriptures, and audio-capable resources referenced by the lesson.',
    week,
    visibleAllItems
  );
  if (webItems.length && webItems.length === webChapters.length) writeFeed(
    'web.xml',
    'Come, Follow Me — World English Bible',
    'Weekly Come, Follow Me readings in the public-domain World English Bible.',
    week,
    visibleWebItems
  );
  writeFeed(
    'liahona.xml',
    'Come, Follow Me — Referenced Liahona',
    'Audio editions of Liahona/general conference messages referenced by the weekly Come, Follow Me lesson.',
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
  parseStudyPage, studyLinks, lessonUriForWeek, chaptersForWeek, renderFeed,
  parseDate, weekForDate, expandReading, dayNumber, itemsThroughToday, xml, linksFromHtml,
};

