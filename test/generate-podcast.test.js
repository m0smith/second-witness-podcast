// Pin a DST-observing zone so date arithmetic is exercised across a DST change (local midnights
// can be 23h apart) on UTC CI runners as well as developer machines. Set before any Date exists.
process.env.TZ = 'America/Denver';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseStudyPage, studyLinks, parseDate, weekForDate, expandReading, dayNumber, itemsThroughToday, xml, linksFromHtml,
} = require('../scripts/generate-podcast.js');
const schedule = require('../data/cfm-2026-old-testament.json');

test('expandReading expands ranges and carries the book across segments', () => {
  assert.deepEqual(expandReading('Genesis 1–2'), [
    { book: 'Genesis', chapter: 1 }, { book: 'Genesis', chapter: 2 },
  ]);
  assert.deepEqual(expandReading('Exodus 19–20; 24'), [
    { book: 'Exodus', chapter: 19 }, { book: 'Exodus', chapter: 20 }, { book: 'Exodus', chapter: 24 },
  ]);
});

test('expandReading handles numbered books and whole-book readings', () => {
  assert.deepEqual(expandReading('1 Samuel 3'), [{ book: '1 Samuel', chapter: 3 }]);
  assert.equal(expandReading('Jonah').length, 4);
});

test('expandReading rejects unsupported segments and unknown books', () => {
  assert.throws(() => expandReading('Introduction to the Old Testament'));
  assert.throws(() => expandReading('Hezekiah 3'), /Unknown book/);
});

test('weekForDate treats start and end as inclusive local dates', () => {
  const week = schedule.weeks[1];
  assert.equal(weekForDate(parseDate(week.start)), week);
  assert.equal(weekForDate(parseDate(week.end)), week);
  assert.equal(weekForDate(parseDate('2000-01-01')), undefined);
});

test('dayNumber is clamped to 1..7', () => {
  const week = { start: '2026-10-12', end: '2026-10-18' };
  assert.equal(dayNumber(week, parseDate('2026-10-12')), 1);
  assert.equal(dayNumber(week, parseDate('2026-10-18')), 7);
  assert.equal(dayNumber(week, parseDate('2026-10-30')), 7);
});

test('itemsThroughToday releases items progressively and never returns none', () => {
  const week = { start: '2026-10-12' };
  const items = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual(itemsThroughToday(items, week, parseDate('2026-10-12')), [1]);
  assert.equal(itemsThroughToday(items, week, parseDate('2026-10-18')).length, 7);
  assert.deepEqual(itemsThroughToday([], week, parseDate('2026-10-12')), []);
});

test('xml escapes markup characters', () => {
  assert.equal(xml(`<a href="x">&'</a>`), '&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;');
});

test('linksFromHtml resolves relative links against the base', () => {
  const links = linksFromHtml('<a href="a/b.mp3">Ch &amp; 1</a>', 'https://example.org/x/');
  assert.deepEqual(links, [{ href: 'https://example.org/x/a/b.mp3', text: 'Ch & 1' }]);
});

test('schedule weeks are Monday-to-Sunday, 7 days long, and contiguous', () => {
  let previousEnd;
  for (const w of schedule.weeks) {
    const start = parseDate(w.start);
    const end = parseDate(w.end);
    assert.equal(start.getDay(), 1, `week ${w.week} should start on Monday`);
    assert.equal(Math.round((end - start) / 86400000), 6, `week ${w.week} should span 7 days`);
    if (previousEnd) {
      assert.equal(Math.round((start - previousEnd) / 86400000), 1, `gap or overlap before week ${w.week}`);
    }
    previousEnd = end;
  }
});

test('weeks from September 28 onward have readings the generator supports', () => {
  // Earlier weeks cite Pearl of Great Price books (Moses, Abraham), which are unsupported.
  for (const w of schedule.weeks.filter(w => w.start >= '2026-09-28')) {
    if (w.topic) {
      assert.equal(w.topic, 'christmas', `week ${w.week}: unsupported topic "${w.topic}"`);
    } else {
      assert.doesNotThrow(() => expandReading(w.reading), `week ${w.week}: ${w.reading}`);
    }
  }
});

test('study pages expose chapter audio across script chunks and only lesson body links', () => {
  const uri = '/scriptures/ot/isa/40';
  const audio = [{ mediaUrl: 'https://example.org/audio' }];
  const payload = JSON.stringify({ meta: { seoTitle: 'Isaiah 40', canonicalUrl: uri + '?lang=en', audio } });
  const chunk = value => '<script>self.__next_f.push([1,' + JSON.stringify(value) + '])</script>';
  const html = '<a href="/study/navigation"></a><div class="body-block"><a href="/study/manual/example?lang=eng"></a></article>'
    + chunk(payload.slice(0, -8)) + chunk(payload.slice(-8));
  const page = parseStudyPage(html, uri);
  assert.deepEqual(page.meta, { title: 'Isaiah 40', audio, authors: [] });
  assert.deepEqual(studyLinks(page.body), ['/manual/example']);
  assert.throws(() => parseStudyPage(html, '/scriptures/ot/isa/4'), /Missing study metadata/);
});


const schedule2027 = require('../data/cfm-2027-new-testament.json');
const { lessonUriForWeek, chaptersForWeek, renderFeed } = require('../scripts/generate-podcast.js');

test('curriculum rollover happens on December 28, not January 1', () => {
  assert.equal(weekForDate(parseDate('2026-12-27')), schedule.weeks.at(-1));
  for (const date of ['2026-12-28', '2027-01-01', '2027-01-03']) {
    assert.equal(weekForDate(parseDate(date)), schedule2027.weeks[0]);
  }
  assert.equal(lessonUriForWeek(schedule2027.weeks[0]), '/manual/come-follow-me-for-home-and-church-new-testament-2027/01');
  assert.equal(weekForDate(parseDate('2027-01-04')), schedule2027.weeks[1]);
  assert.equal(weekForDate(parseDate('2027-12-26')), schedule2027.weeks.at(-1));
  assert.equal(weekForDate(parseDate('2027-12-27')), undefined);
});

test('all 52 official 2027 weeks have contiguous dates, unique lesson links, and supported chapters', () => {
  assert.equal(schedule2027.weeks.length, 52);
  const urls = new Set();
  let previous = parseDate(schedule.weeks.at(-1).end);
  for (const week of schedule2027.weeks) {
    const start = parseDate(week.start), end = parseDate(week.end);
    assert.equal(start.getDay(), 1);
    assert.equal(Math.round((end - start) / 86400000), 6);
    assert.equal(Math.round((start - previous) / 86400000), 1);
    const uri = lessonUriForWeek(week);
    assert.ok(!urls.has(uri));
    urls.add(uri);
    assert.ok(chaptersForWeek(week).length > 0, week.label);
    previous = end;
  }
  assert.match(lessonUriForWeek(weekForDate(parseDate('2027-03-22'))), /\/14$/);
  assert.match(lessonUriForWeek(weekForDate(parseDate('2027-03-29'))), /\/13$/);
});

test('2027 chapter mappings cover combined numbered books, Joseph Smith—Matthew and special weeks', () => {
  assert.deepEqual(expandReading('Matthew 1; Luke 1'), [{ book: 'Matthew', chapter: 1 }, { book: 'Luke', chapter: 1 }]);
  assert.equal(expandReading('1 and 2 Thessalonians').length, 8);
  assert.equal(expandReading('1–3 John; Jude').length, 8);
  assert.deepEqual(expandReading('Joseph Smith—Matthew 1'), [{ book: 'Joseph Smith—Matthew', chapter: 1 }]);
  assert.equal(expandReading('Revelation').length, 22);
  assert.ok(chaptersForWeek(weekForDate(parseDate('2027-03-22'))).some(c => c.book === 'Matthew' && c.chapter === 28));
  assert.ok(chaptersForWeek(schedule2027.weeks.at(-1)).some(c => c.book === 'Luke' && c.chapter === 2));
});

test('feed preserves older items and GUIDs, deduplicates references and is idempotent', () => {
  const first = { title: 'Old episode', mediaUrl: 'https://example.org/old.mp3', pageUrl: 'https://example.org/old' };
  const second = { title: 'New episode', mediaUrl: 'https://example.org/new.mp3', pageUrl: 'https://example.org/new' };
  const render = (previous, items, week, source, day) => renderFeed(previous, 'Test', 'Test', week, items, source, parseDate(day));
  const old = render('', [first], schedule.weeks.at(-1), schedule.source, '2026-12-21');
  const newFeed = render(old, [second, second], schedule2027.weeks[0], schedule2027.source, '2026-12-28');
  assert.equal((newFeed.match(/<item>/g) || []).length, 2);
  assert.ok(newFeed.includes(first.mediaUrl) && newFeed.includes(second.mediaUrl));
  assert.equal(render(newFeed, [second], schedule2027.weeks[0], schedule2027.source, '2026-12-29'), newFeed);
});


const { episodeDescription, episodeTitle, episodeSource, enrichArchivedItem, FEED_METADATA } = require('../scripts/generate-podcast.js');

test('publisher structured attribution uses only the matching metadata object', () => {
  const uri = '/general-conference/2020/10/example';
  const audio = [{ mediaUrl: 'https://example.org/talk.mp3' }];
  const wrong = { meta: { canonicalUrl: '/unrelated?lang=en', structuredData: JSON.stringify({ author: { name: 'Unrelated' } }) } };
  const right = { meta: { canonicalUrl: uri + '?lang=en', seoTitle: 'A talk', audio, structuredData: JSON.stringify({
    mainEntity: { author: [{ name: 'Speaker & Name' }, { name: 'Speaker & Name' }, { name: 'Second Speaker' }] }
  }) } };
  const html = obj => '<script>self.__next_f.push([1,' + JSON.stringify(JSON.stringify(obj)) + '])</script>';
  const result = parseStudyPage(html(wrong) + html(right), uri);
  assert.deepEqual(result.meta, { title: 'A talk', audio, authors: ['Speaker & Name', 'Second Speaker'] });
  right.meta.structuredData = 'not JSON';
  assert.deepEqual(parseStudyPage(html(right), uri).meta.authors, []);
  assert.deepEqual(parseStudyPage(html(right), uri).meta.audio, audio);
});

test('episode descriptions identify the lesson, readings, referenced talks and WEB', () => {
  const week = schedule2027.weeks[0];
  const cases = [
    ['/manual/come-follow-me-for-home-and-church-new-testament-2027/01?lang=eng', 'Official Come, Follow Me lesson audio'],
    ['/scriptures/nt/matt/1?lang=eng', 'Assigned scripture reading'],
    ['/general-conference/2020/10/example?lang=eng', 'General conference message referenced in the lesson'],
    ['/liahona/2027/01/example?lang=eng', 'Liahona article referenced in the lesson'],
    ['/magazines/friend/2027/01/example?lang=eng', 'Magazine article referenced in the lesson'],
    ['/manual/new-testament-stories/example?lang=eng', 'Audio resource referenced in the lesson']
  ];
  for (const [suffix, prefix] of cases) {
    const pageUrl = 'https://www.churchofjesuschrist.org/study' + suffix;
    const description = episodeDescription(week, { title: 'A source', pageUrl });
    assert.ok(description.startsWith(prefix + ': A source.'), description);
    assert.ok(description.includes('December 28–January 3 — Matthew 1; Luke 1'));
    assert.ok(description.includes('2026-12-28 to 2027-01-03'));
    assert.ok(description.includes(pageUrl));
    assert.ok(!description.includes('Speaker:') && !description.includes('Author:'));
  }
  const web = episodeDescription(week, { title: 'Matthew 1', pageUrl: 'https://ebible.org/eng-web/MAT01.htm' });
  assert.match(web, /Assigned Bible reading/);
  assert.match(web, /eBible\.org/);
  assert.equal(episodeSource('https://other.example/general-conference/2020/10/example').kind, 'resource');
});

test('conference speaker, original conference date and XML characters are preserved', () => {
  const week = schedule2027.weeks[0];
  const item = { title: 'Waiting & hoping', authors: ['Jeffrey R. Holland'], pageUrl: 'https://www.churchofjesuschrist.org/study/general-conference/2020/10/57holland?lang=eng&x=1', mediaUrl: 'https://example.org/talk.mp3' };
  assert.equal(episodeTitle(item), 'Waiting & hoping — Jeffrey R. Holland');
  assert.match(episodeDescription(week, item), /Speaker: Jeffrey R\. Holland/);
  assert.match(episodeDescription(week, item), /October 2020 General Conference/);
  const feed = renderFeed('', 'Show', 'Description', week, [item], schedule2027.source);
  assert.match(feed, /<title>Waiting &amp; hoping — Jeffrey R\. Holland<\/title>/);
  assert.match(feed, /lang=eng&amp;x=1/);
  assert.match(feed, /<guid isPermaLink="false">https:\/\/example\.org\/talk\.mp3<\/guid>/);
});

test('legacy descriptions are enriched only when the week is known; GUID and enclosure remain byte-for-byte', () => {
  const previous = '    <item>\n      <title>Personal Peace &amp; Hope</title>\n      <description>December 21–27 — Christmas</description>\n      <link>https://www.churchofjesuschrist.org/study/general-conference/2021/10/46cook?lang=eng</link>\n      <guid isPermaLink="false">https://example.org/old.m4a</guid>\n      <enclosure url="https://example.org/old.m4a" length="0" type="audio/mpeg"/>\n    </item>';
  const upgraded = enrichArchivedItem(previous);
  assert.match(upgraded, /Study week: December 21–27 — Christmas \(2026-12-21 to 2026-12-27\)/);
  assert.match(upgraded, /October 2021 General Conference/);
  assert.match(upgraded, /Personal Peace &amp; Hope/);
  assert.equal(upgraded.replace(/<description>[\s\S]*?<\/description>/, ''), previous.replace(/<description>[\s\S]*?<\/description>/, ''));
  assert.equal(enrichArchivedItem(upgraded), upgraded);
  const unknown = previous.replace('December 21–27 — Christmas', 'Unknown date');
  assert.equal(enrichArchivedItem(unknown), unknown);
});

test('all show titles identify Second Witness and each feed has a distinct description', () => {
  const all = Object.values(FEED_METADATA);
  assert.equal(all.length, 3);
  assert.ok(all.every(m => m.title.startsWith('Second Witness — Come, Follow Me:') && /independent.*unofficial/.test(m.description)));
  assert.equal(new Set(all.map(m => m.description)).size, 3);
});

test('descriptions include a visible, clickable original source page link and preserve the RSS link', () => {
  const { episodeDescriptionHtml } = require('../scripts/generate-podcast.js');
  const week = schedule2027.weeks[0];
  const item = { title: 'A talk', authors: ['Speaker'], pageUrl: 'https://www.churchofjesuschrist.org/study/general-conference/2020/10/57holland?lang=eng&x=1', mediaUrl: 'https://example.org/talk.mp3' };
  const html = episodeDescriptionHtml(week, item);
  assert.ok(html.includes('<a href="' + xml(item.pageUrl) + '">' + xml(item.pageUrl) + '</a>'));
  const rss = renderFeed('', 'Test', 'Test', week, [item], schedule2027.source);
  assert.ok(rss.includes('<description>' + xml(html) + '</description>'));
  assert.ok(rss.includes('<link>' + xml(item.pageUrl) + '</link>'));
  assert.ok(!episodeDescriptionHtml(week, { ...item, pageUrl: 'javascript:bad' }).includes('<a href='));
});

test('coordinated show artwork uses distinct HTTPS JPEGs and standard RSS thumbnails without changing episodes', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const week = schedule2027.weeks[0];
  const now = parseDate('2026-12-28');
  const item = { title: 'Example', pageUrl: 'https://example.org/source', mediaUrl: 'https://example.org/audio.mp3' };
  const artworkBase = 'https://m0smith.github.io/second-witness-podcast/artwork/';
  const expected = {'podcast.xml':'complete-audio','liahona.xml':'referenced-talks','web.xml':'world-english-bible'};
  for (const [filename, slug] of Object.entries(expected)) {
    const meta = FEED_METADATA[filename];
    assert.equal(meta.artwork, slug);
    const old = renderFeed('', meta.title, meta.description, week, [item], schedule2027.source, now);
    const updated = renderFeed(old, meta.title, meta.description, week, [item], schedule2027.source, now, slug);
    assert.ok(updated.includes('xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"'));
    assert.ok(updated.includes('<itunes:image href="' + artworkBase + slug + '.jpg"/>'));
    assert.ok(updated.includes('<url>' + artworkBase + slug + '-rss.jpg</url>'));
    assert.ok(updated.includes('<width>144</width>') && updated.includes('<height>144</height>'));
    for (const file of [slug + '.jpg', slug + '-rss.jpg']) {
      const bytes = fs.readFileSync(path.join(__dirname, '..', 'artwork', file));
      assert.equal(bytes.readUInt16BE(0), 0xffd8);
      assert.ok(bytes.length < 500000, file);
    }
    assert.deepEqual(updated.match(/<item>[\s\S]*?<\/item>/g), old.match(/<item>[\s\S]*?<\/item>/g));
    assert.equal(renderFeed(updated, meta.title, meta.description, week, [item], schedule2027.source, parseDate('2026-12-29'), slug), updated);
  }
});

test('metadata-only refresh retains original episode blocks, order, source link, and build date on repeat', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const week = schedule2027.weeks[0], now = parseDate('2026-12-28');
  const items = [{title:'First',pageUrl:'https://example.org/1',mediaUrl:'https://example.org/1.mp3'},
    {title:'Second',pageUrl:'https://example.org/2',mediaUrl:'https://example.org/2.mp3'}];
  const previous = renderFeed('', 'Old title', 'Old description', week, items, 'https://example.org/?x=1&y=2', now);
  for (const filename of Object.keys(FEED_METADATA)) {
    const refreshed = refreshFeedMetadata(previous, filename, parseDate('2026-12-29'));
    assert.ok(refreshed.includes(FEED_METADATA[filename].title));
    assert.ok(refreshed.includes(FEED_METADATA[filename].artwork + '.jpg'));
    assert.ok(refreshed.includes('<link>https://example.org/?x=1&amp;y=2</link>'));
    assert.deepEqual(refreshed.match(/<item>[\s\S]*?<\/item>/g), previous.match(/<item>[\s\S]*?<\/item>/g));
    assert.equal(refreshFeedMetadata(refreshed, filename, parseDate('2027-01-01')), refreshed);
  }
  const item = previous.match(/    <item>[\s\S]*?<\/item>/)[0];
  assert.throws(() => refreshFeedMetadata(previous.replace('</channel>', item + '\n  </channel>'), 'podcast.xml'), /duplicate/);
  assert.throws(() => refreshFeedMetadata(previous.replace('</item>', ''), 'podcast.xml'), /structure/);
  assert.throws(() => refreshFeedMetadata('', 'podcast.xml'), /structure/);
  assert.throws(() => refreshFeedMetadata(previous, 'unknown.xml'), /Unsupported feed/);
});

test('metadata-only batch validates all three feeds before writing and needs no fetch', () => {
  const { refreshAllMetadata } = require('../scripts/generate-podcast.js');
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'second-witness-meta-'));
  const previous = renderFeed('', 'Old title', 'Old description', schedule2027.weeks[0], [], schedule2027.source);
  const savedFetch = global.fetch;
  global.fetch = () => { throw new Error('No upstream requests permitted'); };
  try {
    for (const filename of Object.keys(FEED_METADATA)) fs.writeFileSync(path.join(root, filename), previous);
    fs.writeFileSync(path.join(root, 'web.xml'), 'invalid');
    assert.throws(() => refreshAllMetadata(root), /structure/);
    assert.equal(fs.readFileSync(path.join(root, 'podcast.xml'), 'utf8'), previous);
    fs.writeFileSync(path.join(root, 'web.xml'), previous);
    refreshAllMetadata(root);
    for (const [filename, meta] of Object.entries(FEED_METADATA)) {
      assert.ok(fs.readFileSync(path.join(root, filename), 'utf8').includes(meta.artwork + '.jpg'));
    }
  } finally {
    global.fetch = savedFetch;
    fs.rmSync(root, {recursive:true, force:true});
  }
});

test('podcast channel metadata has a stable self URL, valid namespaces, curator and classification', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const old = renderFeed('', 'Old', 'Old', schedule2027.weeks[0], [], schedule2027.source);
  for (const file of Object.keys(FEED_METADATA)) {
    const out = refreshFeedMetadata(old, file);
    assert.ok(out.includes('xmlns:atom="http://www.w3.org/2005/Atom"'));
    assert.ok(out.includes('xmlns:content="http://purl.org/rss/1.0/modules/content/"'));
    assert.ok(out.includes('<atom:link href="https://m0smith.github.io/second-witness-podcast/' + file + '" rel="self" type="application/rss+xml"/>'));
    assert.ok(out.includes('<itunes:author>Second Witness</itunes:author>'));
    assert.ok(out.includes('<itunes:category text="Religion &amp; Spirituality"><itunes:category text="Christianity"/></itunes:category>'));
    assert.ok(out.includes('<itunes:explicit>false</itunes:explicit>'));
    assert.ok(out.includes('<itunes:type>episodic</itunes:type>'));
    assert.ok(!out.includes('<itunes:owner>'));
  }
});

test('new publication date stays stable on rerun; legacy dates require evidence', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const week = schedule2027.weeks[0], source = schedule2027.source, item = {title:'Episode',pageUrl:'https://example.org/page',mediaUrl:'https://example.org/audio.mp3'};
  const first = renderFeed('', 'Show', 'Description', week, [item], source, new Date('2026-12-28T13:15:00Z'));
  assert.ok(first.includes('<pubDate>Mon, 28 Dec 2026 13:15:00 +0000</pubDate>'));
  const second = renderFeed(first, 'Show', 'Description', week, [item], source, new Date('2027-01-04T13:15:00Z'));
  assert.equal(second, first);
  const legacy = first.replace(/      <pubDate>[^<]+<\/pubDate>\n/, '');
  const refreshed = refreshFeedMetadata(legacy, 'podcast.xml');
  assert.ok(!refreshed.includes('<pubDate>'));
  const repeated = renderFeed(legacy, 'Show', 'Description', week, [item], source);
  assert.ok(!repeated.includes('<pubDate>'));
  const backfilled = refreshFeedMetadata(legacy, 'podcast.xml', new Date(), new Map([[item.mediaUrl,'Mon, 28 Dec 2026 13:15:00 +0000']]));
  assert.ok(backfilled.includes('<pubDate>Mon, 28 Dec 2026 13:15:00 +0000</pubDate>'));
  assert.equal(refreshFeedMetadata(backfilled, 'podcast.xml', new Date('2027-01-05'), new Map([[item.mediaUrl,'Tue, 29 Dec 2026 13:15:00 +0000']])), backfilled);
});

test('recover earliest observed publication from local first-parent Git history, never guess unseen GUIDs', () => {
  const { historicalPubDates, refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const { execFileSync } = require('node:child_process');
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'second-witness-history-'));
  const git = (args, date) => execFileSync('git', args, {cwd:root, encoding:'utf8', stdio:['ignore','pipe','pipe'],env:{...process.env,...(date?{GIT_AUTHOR_DATE:date,GIT_COMMITTER_DATE:date}:{})}});
  const week = schedule2027.weeks[0], src = schedule2027.source;
  const items = [{title:'First',pageUrl:'https://example.org/a',mediaUrl:'https://example.org/a.mp3'},
    {title:'Later',pageUrl:'https://example.org/b',mediaUrl:'https://example.org/b.mp3'}];
  const file = path.join(root,'podcast.xml');
  const legacy = list => renderFeed('', 'Old', 'Old', week, list, src).replace(/      <pubDate>[^<]+<\/pubDate>\n/g,'');
  try {
    git(['init','-q']);git(['config','user.name','Fixture']);git(['config','user.email','fixture@example.invalid']);
    fs.writeFileSync(file, legacy(items.slice(0,1)));git(['add','podcast.xml']);git(['commit','-qm','First publish'],'2026-12-21T07:15:00Z');
    fs.writeFileSync(file, legacy(items));git(['add','podcast.xml']);git(['commit','-qm','Second publish'],'2026-12-28T07:15:00Z');
    const dates = historicalPubDates(root,'podcast.xml',[...items.map(i=>i.mediaUrl),'https://example.org/unknown']);
    assert.deepEqual([...dates],[[items[0].mediaUrl,'Mon, 21 Dec 2026 07:15:00 +0000'],[items[1].mediaUrl,'Mon, 28 Dec 2026 07:15:00 +0000']]);
    const before = fs.readFileSync(file,'utf8');
    const after = refreshFeedMetadata(before,'podcast.xml',new Date('2026-12-29T07:15:00Z'),dates);
    assert.deepEqual(after.match(/<guid[^>]*>[^<]+<\/guid>/g),before.match(/<guid[^>]*>[^<]+<\/guid>/g));
    assert.deepEqual(after.match(/<enclosure[^>]*\/>/g),before.match(/<enclosure[^>]*\/>/g));
    assert.ok(after.includes('<pubDate>Mon, 21 Dec 2026 07:15:00 +0000</pubDate>'));
    assert.ok(after.includes('<pubDate>Mon, 28 Dec 2026 07:15:00 +0000</pubDate>'));
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
});

test('approved speaker artwork has provenance, attaches to new talks, and survives refresh without duplicate credits', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const { portraits } = require('../data/episode-artwork.json');
  const week = schedule2027.weeks[0], now = parseDate('2026-12-28');
  const speakers = Object.keys(portraits);
  const items = speakers.map((speaker, i) => ({
    title: 'Talk ' + i, authors: [speaker],
    pageUrl: 'https://www.churchofjesuschrist.org/study/general-conference/2026/10/test' + i,
    mediaUrl: 'https://example.org/art-' + i + '.mp3'
  }));
  for (const portrait of Object.values(portraits)) {
    assert.equal(new URL(portrait.imageUrl).hostname, 'upload.wikimedia.org');
    assert.equal(new URL(portrait.sourceUrl).hostname, 'commons.wikimedia.org');
    assert.equal(new URL(portrait.licenseUrl).hostname, 'creativecommons.org');
    assert.ok(portrait.creator && portrait.title && portrait.verification);
  }
  const filename = 'liahona.xml', meta = FEED_METADATA[filename];
  const first = renderFeed('', meta.title, meta.description, week, items, schedule2027.source, now, meta.artwork, filename);
  const episodes = first.match(/<item>[\s\S]*?<\/item>/g);
  for (const [i, episode] of episodes.entries()) {
    const p = portraits[speakers[i]];
    assert.ok(episode.includes('<itunes:image href="' + xml(p.imageUrl) + '"/>'));
    assert.ok(episode.includes(p.licenseUrl) && episode.includes(p.sourceUrl));
    assert.equal((episode.match(/second-witness-artwork-credit/g) || []).length, 1);
  }
  assert.equal(refreshFeedMetadata(first, filename, parseDate('2027-01-04')), first);
  assert.equal(renderFeed(first, meta.title, meta.description, week, items, schedule2027.source, parseDate('2027-01-04'), meta.artwork, filename), first);
  assert.ok(first.includes('<itunes:image href="https://m0smith.github.io/second-witness-podcast/artwork/referenced-talks.jpg"/>'));
});

test('unknown, multiple, unapproved or non-talk authors inherit the show cover; stale art is removed', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const week = schedule2027.weeks[0], now = parseDate('2026-12-28');
  const base = 'https://www.churchofjesuschrist.org/study';
  const items = [
    {authors:['Susan H. Porter'],pageUrl:base+'/general-conference/2024/04/42porter'},
    {authors:['Neil L. Andersen','Jeffrey R. Holland'],pageUrl:base+'/general-conference/2026/10/multiple'},
    {authors:['Jeffrey R. Holland'],pageUrl:base+'/scriptures/nt/matt/1'},
    {authors:['Jeffrey R. Holland'],pageUrl:base+'/manual/come-follow-me-for-home-and-church-new-testament-2027/01'},
    {authors:['Jeffrey R. Holland'],pageUrl:'https://example.org/general-conference/2026/10/fake'},
    {authors:[],pageUrl:base+'/general-conference/2026/10/57holland'},
    {authors:['Neil L. Andersen'],pageUrl:'https://ebible.org/eng-web/MAT01.htm'},
  ].map((item,i)=>({...item,title:'Test '+i,mediaUrl:'https://example.org/fallback-'+i+'.mp3'}));
  const rss = renderFeed('', 'Test', 'Test', week, items, schedule2027.source, now);
  const stale = rss.replace('      <guid', '      <itunes:image href="https://example.org/old.jpg"/>\n      <guid')
    .replace('</description>\n      <link>', '\n&lt;p class=&quot;second-witness-artwork-credit&quot;&gt;old credit&lt;/p&gt;</description>\n      <link>');
  const refreshed = refreshFeedMetadata(stale,'podcast.xml',now);
  assert.deepEqual(refreshed.match(/<item>[\s\S]*?<\/item>/g),rss.match(/<item>[\s\S]*?<\/item>/g));
  for (const item of refreshed.match(/<item>[\s\S]*?<\/item>/g)) {
    assert.doesNotMatch(item, /itunes:image|second-witness-artwork-credit/);
  }
});

test('verified archival talk mapping adds only artwork and credit in metadata-only mode', () => {
  const { refreshFeedMetadata } = require('../scripts/generate-podcast.js');
  const { archivedSpeakers, portraits } = require('../data/episode-artwork.json');
  const week = schedule2027.weeks[0], now = parseDate('2026-12-28');
  const cases = Object.values(archivedSpeakers);
  for (const entry of cases) {
    const item = {title:entry.title,pageUrl:entry.sourceUrl,mediaUrl:'https://example.org/archive.mp3'};
    const rss = renderFeed('', 'Test', 'Test', week, [item], schedule2027.source, now);
    const strip = source => source.replace(/\n      <itunes:image[^>]*\/>/g, '')
      .replace(/\n&lt;p class=&quot;second-witness-artwork-credit&quot;&gt;[\s\S]*?&lt;\/p&gt;/g, '');
    const before = strip(rss);
    const after = refreshFeedMetadata(before,'podcast.xml',now);
    const onlyItem = source => source.match(/<item>[\s\S]*?<\/item>/)[0];
    assert.ok(onlyItem(after).includes(portraits[entry.speaker].imageUrl));
    assert.equal(strip(onlyItem(after)),onlyItem(before));
    assert.equal(refreshFeedMetadata(after,'podcast.xml',parseDate('2027-01-04')),after);
    const mismatch = before.replace('<title>'+entry.title+'</title>','<title>Different title</title>');
    assert.doesNotMatch(onlyItem(refreshFeedMetadata(mismatch,'podcast.xml',now)), /itunes:image/);
  }
});
