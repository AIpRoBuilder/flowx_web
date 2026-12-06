const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const site = 'https://www.flow-x.work/';
const imageUrl = `${site}assets/social-card.png`;
const demoUrl = `${site}assets/picture-workflow-demo.html`;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pairs = [
  { key: 'home', en: 'index.html', zh: 'index.zh-CN.html', enUrl: site, zhUrl: `${site}index.zh-CN.html`, type: 'SoftwareSourceCode' },
  { key: 'why', en: 'why.html', zh: 'why.zh-CN.html', enUrl: `${site}why.html`, zhUrl: `${site}why.zh-CN.html`, type: 'WebPage' },
  { key: 'tools', en: 'tools.html', zh: 'tools.zh-CN.html', enUrl: `${site}tools.html`, zhUrl: `${site}tools.zh-CN.html`, type: 'WebPage' },
  { key: 'showcase', en: 'showcase.html', zh: 'showcase.zh-CN.html', enUrl: `${site}showcase.html`, zhUrl: `${site}showcase.zh-CN.html`, type: 'CollectionPage' },
  { key: 'manual', en: 'manual.html', zh: 'manual.zh-CN.html', enUrl: `${site}manual.html`, zhUrl: `${site}manual.zh-CN.html`, type: 'TechArticle' },
];

function pageEntries(pair) {
  const alternates = { en: pair.enUrl, 'zh-CN': pair.zhUrl, 'x-default': pair.enUrl };
  return [
    { file: pair.en, language: 'en', url: pair.enUrl, locale: 'en_US', alternateLocale: 'zh_CN', alternates, type: pair.type },
    { file: pair.zh, language: 'zh-CN', url: pair.zhUrl, locale: 'zh_CN', alternateLocale: 'en_US', alternates, type: pair.type },
  ];
}

const pages = pairs.flatMap(pageEntries);

function tags(source, name) {
  return [...source.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))
  );
}

function only(items, description) {
  assert.equal(items.length, 1, `expected exactly one ${description}`);
  return items[0];
}

for (const page of pages) {
  test(`${page.language} ${page.file} has consistent SEO metadata`, () => {
    const html = read(page.file);
    const links = tags(html, 'link');
    const metas = tags(html, 'meta');
    const meta = (key, value) => only(metas.filter((item) => item[key] === value), value).content;

    assert.match(html, new RegExp(`<html lang="${page.language}">`));
    assert.ok(html.match(/<title>([^<]+)<\/title>/)?.[1]);
    assert.ok(meta('name', 'description'));
    const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1];
    assert.ok(head, 'expected a head element');
    assert.equal(
      only(tags(head, 'meta').filter((item) => item.name === 'google-site-verification'), 'Google site verification').content,
      'z1j2lOwTCyCSmdxdT_rCZAdQoIIs76KouPiEtdd7D3k'
    );
    assert.equal(
      only(tags(head, 'meta').filter((item) => item.name === 'baidu-site-verification'), 'Baidu site verification').content,
      'codeva-i7WjuOg6xc'
    );
    assert.equal(
      only(tags(head, 'meta').filter((item) => item.name === 'yandex-verification'), 'Yandex site verification').content,
      'f1fecc89b8e0a217'
    );
    assert.equal(only(links.filter((item) => item.rel === 'canonical'), 'canonical link').href, page.url);
    const languageLinks = links.filter((item) => item.rel === 'alternate' && item.hreflang);
    assert.equal(languageLinks.length, Object.keys(page.alternates).length);
    for (const [language, url] of Object.entries(page.alternates)) {
      assert.equal(only(languageLinks.filter((item) => item.hreflang === language), `${language} alternate`).href, url);
    }

    assert.equal(meta('property', 'og:url'), page.url);
    assert.equal(meta('property', 'og:locale'), page.locale);
    assert.equal(meta('property', 'og:locale:alternate'), page.alternateLocale);
    assert.ok(meta('property', 'og:title'));
    assert.ok(meta('property', 'og:description'));
    assert.equal(meta('property', 'og:image'), imageUrl);
    assert.equal(meta('property', 'og:image:type'), 'image/png');
    assert.equal(meta('property', 'og:image:width'), '1200');
    assert.equal(meta('property', 'og:image:height'), '630');
    assert.ok(meta('property', 'og:image:alt'));
    assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
    assert.ok(meta('name', 'twitter:title'));
    assert.ok(meta('name', 'twitter:description'));
    assert.equal(meta('name', 'twitter:image'), imageUrl);
    assert.ok(meta('name', 'twitter:image:alt'));

    const json = only([...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)], 'structured data');
    const structured = JSON.parse(json[1]);
    assert.equal(structured['@type'], page.type);
    assert.equal(structured.url, page.url);
    assert.equal(structured.inLanguage, page.language);
    if (page.type === 'SoftwareSourceCode') {
      assert.equal(structured.codeRepository, 'https://github.com/AIpRoBuilder/FlowX');
    }

    assert.match(html, /href="styles\.css"/);
    assert.match(html, /src="assets\/site\.js" defer/);
    assert.match(html, /class="skip-link" href="#main"/);
    assert.match(html, /<main id="main">/);
  });
}

test('social preview is a 1200 by 630 PNG', () => {
  const image = fs.readFileSync(path.join(root, 'assets/social-card.png'));
  assert.deepEqual(image.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
});

test('sitemap lists canonical pages with reciprocal language links', () => {
  const sitemap = read('sitemap.xml');
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
  const expected = [...pairs.flatMap((pair) => [pair.enUrl, pair.zhUrl]), demoUrl];
  assert.equal(entries.length, expected.length);
  assert.deepEqual(entries.map((entry) => entry.match(/<loc>(.*?)<\/loc>/)?.[1]), expected);
  for (const [index, entry] of entries.slice(0, pages.length).entries()) {
    const page = pages[index];
    const languageLinks = tags(entry, 'xhtml:link');
    assert.equal(languageLinks.length, Object.keys(page.alternates).length);
    for (const [language, url] of Object.entries(page.alternates)) {
      const link = only(languageLinks.filter((item) => item.hreflang === language), `${language} sitemap alternate`);
      assert.equal(link.rel, 'alternate');
      assert.equal(link.href, url);
    }
  }
  assert.equal(tags(entries.at(-1), 'xhtml:link').length, 0, 'example page is English-only');
});

test('showcase pages feature the interactive picture workflow example', () => {
  for (const file of ['showcase.html', 'showcase.zh-CN.html']) {
    const html = read(file);
    const links = tags(html, 'a').filter((item) => item.href === 'assets/picture-workflow-demo.html');
    assert.ok(links.some((item) => item.class === 'example-card'), `${file} has a featured example card`);
  }
});

test('example page has its own canonical and share metadata', () => {
  const html = read('assets/picture-workflow-demo.html');
  const links = tags(html, 'link');
  const metas = tags(html, 'meta');
  assert.equal(only(links.filter((item) => item.rel === 'canonical'), 'example canonical').href, demoUrl);
  assert.ok(metas.some((item) => item.name === 'description'));
  assert.equal(
    only(metas.filter((item) => item.name === 'yandex-verification'), 'example Yandex verification').content,
    'f1fecc89b8e0a217'
  );
  assert.equal(only(metas.filter((item) => item.property === 'og:url'), 'example og:url').content, demoUrl);
});

test('example preview GIF is published and used by both showcase pages', () => {
  const gif = fs.readFileSync(path.join(root, 'assets/picture-workflow-demo.gif'));
  assert.equal(gif.subarray(0, 6).toString('ascii'), 'GIF89a');
  assert.equal(gif.readUInt16LE(6), 1024);
  assert.equal(gif.readUInt16LE(8), 720);
  for (const file of ['showcase.html', 'showcase.zh-CN.html']) {
    assert.match(read(file), /src="assets\/picture-workflow-demo\.gif"/);
  }
});

test('tools pages ship the full 23-tool registry with filters', () => {
  for (const file of ['tools.html', 'tools.zh-CN.html']) {
    const html = read(file);
    assert.equal([...html.matchAll(/data-tool-row/g)].length, 23, `${file} lists every MCP tool`);
    assert.ok(html.includes('describe_workflow(workflow_id)'), `${file} includes describe_workflow`);
    assert.equal([...html.matchAll(/data-tool-filter=/g)].length, 4, `${file} has four filter chips`);
    assert.match(html, /data-tool-search/);
    assert.match(html, /data-registry-empty/);
  }
});

test('showcase pages list capability blueprints, recorded demo, and every examples folder file', () => {
  for (const file of ['showcase.html', 'showcase.zh-CN.html']) {
    const html = read(file);
    assert.equal([...html.matchAll(/class="capability-card"/g)].length, 4, `${file} lists four capability blueprints`);
    assert.equal([...html.matchAll(/class="folder-row"/g)].length, 4, `${file} lists four executable example files`);
    assert.equal([...html.matchAll(/data-copy-target="prompt-/g)].length, 4, `${file} makes every capability prompt copyable`);
    assert.ok(html.includes('assets/picture-workflow-demo.html'), `${file} links the recorded demo`);
    for (const name of ['_demo_agent.py', 'sdk_quickstart.py', 'sdk_evolve.py', 'sdk_guided_repair.py']) {
      assert.ok(html.includes(`examples/${name}`), `${file} links examples/${name}`);
    }
    assert.doesNotMatch(html, /case-grid|recipe-grid/, `${file} drops the old case and recipe sections`);
  }
});

test('manual pages expose the setup, FAQ, and capability anchors used across the site', () => {
  for (const file of ['manual.html', 'manual.zh-CN.html']) {
    const html = read(file);
    for (const id of ['capability', 'requirements', 'install', 'configure', 'mcp', 'agent-skill', 'first-build', 'sdk', 'a2a', 'architecture', 'guardrails', 'faq']) {
      assert.match(html, new RegExp(`id="${id}"`), `${file} has #${id}`);
    }
  }
});

test('homepages ship the workflow diagram hero, aligned experience comparison, 4-step usage flow, supported agents, and copyable prompt', () => {
  for (const file of ['index.html', 'index.zh-CN.html']) {
    const html = read(file);
    assert.match(html, /class="hero-wordmark">Flow<span class="brand-x">X<\/span></, `${file} includes two-tone FlowX in Hero slogan`);
    assert.match(html, /class="hero-flow-card"/, `${file} includes Hero workflow-building flow diagram`);
    assert.match(html, /class="pain-compare-stack"/, `${file} includes 1-to-1 aligned experience comparison`);
    assert.equal([...html.matchAll(/class="pain-pillar"/g)].length, 3, `${file} has 3 experience comparison pillars`);
    assert.equal([...html.matchAll(/class="pain-pair-row"/g)].length, 9, `${file} has 9 aligned comparison rows`);
    assert.doesNotMatch(html, /class="portal-grid"/, `${file} omits redundant bottom portal cards`);
    assert.match(html, /data-interaction-demo/);
    assert.equal([...html.matchAll(/data-demo-tab/g)].length, 4, `${file} has 4 interactive demo tabs`);
    assert.equal([...html.matchAll(/data-demo-panel/g)].length, 4, `${file} has 4 interactive demo panels`);
    assert.match(html, /id="supported-agents"/, `${file} includes supported agents section`);
    assert.equal([...html.matchAll(/class="agent-logo-card/g)].length, 12, `${file} lists 12 mainstream agents with icons`);
    const agentIcons = [...html.matchAll(/src="(assets\/agents\/[^"]+\.svg)"/g)].map((m) => m[1]);
    assert.equal(agentIcons.length, 12, `${file} renders 12 local official agent icons`);
    for (const iconPath of agentIcons) {
      assert.ok(fs.existsSync(path.join(root, iconPath)), `${file} icon exists: ${iconPath}`);
    }
    assert.doesNotMatch(html, /id="how-it-works"|id="examples"/, `${file} drops removed homepage sections`);
    assert.ok(html.includes('Skill') && html.includes('MCP'), `${file} highlights Skill and MCP`);
    assert.doesNotMatch(html, /describe_workflow|run_service|run_step|begin_evolve|reset_session/, `${file} stays jargon-free without low-level function names`);
    assert.doesNotMatch(html, /Upgraded Skill|Skill 2\.0|增强版 Skill|升级版 Skill/i, `${file} avoids forbidden positioning terms`);
  }
});

test('all internal links and copy targets resolve across every HTML page', () => {
  for (const page of pages) {
    const html = read(page.file);
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, targetId] of html.matchAll(/data-copy-target="([^"]+)"/g)) {
      assert.ok(ids.has(targetId), `${page.file} has copy target #${targetId}`);
    }
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/i.test(href)) continue;
      const [filePart, hashPart] = href.split('#');
      const targetFile = filePart || page.file;
      const fullPath = path.join(root, targetFile);
      assert.ok(fs.existsSync(fullPath), `${page.file} links existing file ${targetFile}`);
      if (hashPart && targetFile.endsWith('.html')) {
        const targetHtml = read(targetFile);
        assert.match(targetHtml, new RegExp(`\\bid="${hashPart}"`), `${page.file} anchor ${href} exists in ${targetFile}`);
      }
    }
  }
});

test('every page links the four product surfaces', () => {
  for (const page of pages) {
    const html = read(page.file);
    const suffix = page.language === 'zh-CN' ? '.zh-CN.html' : '.html';
    for (const name of ['why', 'tools', 'showcase', 'manual']) {
      assert.ok(html.includes(`href="${name}${suffix}"`), `${page.file} links ${name}${suffix}`);
    }
  }
});

test('crawler files and the compatibility redirect are included in deployments', () => {
  assert.match(read('robots.txt'), new RegExp(`Sitemap: ${site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}sitemap\\.xml`));
  const redirect = read('index.en.html');
  assert.match(redirect, /content="0; url=index\.html"/);
  assert.match(redirect, /window\.location\.search \+ window\.location\.hash/);
  assert.equal(only(tags(redirect, 'link').filter((item) => item.rel === 'canonical'), 'redirect canonical').href, site);
  assert.match(read('nginx.conf'), /location = \/index\.en\.html\s*\{[^}]*return 301 \/\$is_args\$args;/);
  const dockerfile = read('Dockerfile');
  assert.match(dockerfile, /COPY \*\.html \/usr\/share\/nginx\/html\//);
  assert.match(dockerfile, /COPY robots\.txt sitemap\.xml \/usr\/share\/nginx\/html\//);
  assert.match(dockerfile, /COPY assets \/usr\/share\/nginx\/html\/assets/);
});

test('both homepages bind all live GitHub repo stats in Moments of the loop', () => {
  const expectedKeys = ['latest_release', 'stargazers_count', 'forks_count', 'releases_count'];
  const snapshots = ['index.html', 'index.zh-CN.html'].map((file) => {
    const html = read(file);
    const matches = [...html.matchAll(/data-github-stat="([^"]+)">([^<]+)</g)];
    assert.deepEqual(
      matches.map(([, key]) => key),
      expectedKeys,
      `${file} binds ${expectedKeys.join(', ')}`
    );
    return Object.fromEntries(matches.map(([, key, value]) => [key, value]));
  });
  assert.deepEqual(snapshots[0], snapshots[1], 'EN and ZH homepages share identical fallback values');
});

function runSiteStatsHarness({ fetchImpl, storage = new Map() }) {
  const elements = [
    { dataset: { githubStat: 'latest_release' }, textContent: 'v1.0.3' },
    { dataset: { githubStat: 'stargazers_count' }, textContent: '239' },
    { dataset: { githubStat: 'forks_count' }, textContent: '12' },
    { dataset: { githubStat: 'releases_count' }, textContent: '5' },
  ];
  const localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
  };
  const document = {
    querySelector: (selector) => (selector === '.mobile-menu' ? { addEventListener() {}, open: false } : null),
    querySelectorAll: (selector) => (selector === '[data-github-stat]' ? elements : []),
  };
  const context = vm.createContext({
    AbortController,
    clearTimeout,
    document,
    fetch: fetchImpl,
    setTimeout,
    window: { isSecureContext: true, localStorage, matchMedia: () => ({ matches: false }) },
  });
  vm.runInContext(read('assets/site.js'), context);
  return {
    storage,
    values: () => Object.fromEntries(elements.map((el) => [el.dataset.githubStat, el.textContent])),
  };
}

test('site.js updates live GitHub stats via fallbacks when api.github.com is rate-limited', async () => {
  const calls = [];
  const jsonResponse = (body, status = 200, headers = {}) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(headers),
    json: async () => body,
  });

  const storage = new Map();
  const harness = runSiteStatsHarness({
    storage,
    fetchImpl: async (url) => {
      calls.push(url);
      if (url.startsWith('https://api.github.com/')) {
        return jsonResponse(
          { message: 'API rate limit exceeded' },
          403,
          { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 1800) }
        );
      }
      if (url.endsWith('/stars/AIpRoBuilder/FlowX.json')) return jsonResponse({ value: '1.2k' });
      if (url.endsWith('/forks/AIpRoBuilder/FlowX.json')) return jsonResponse({ value: '15' });
      if (url === 'https://ungh.cc/repos/AIpRoBuilder/FlowX') {
        return jsonResponse({ repo: { stars: 1234, forks: 15 } });
      }
      if (url.endsWith('/v/release/AIpRoBuilder/FlowX.json')) return jsonResponse({ value: 'v1.0.6' });
      if (url === 'https://ungh.cc/repos/AIpRoBuilder/FlowX/releases') {
        return jsonResponse({
          releases: [{ tag: 'v1.0.5' }, { tag: 'v1.0.4' }, { tag: 'v1.0.3' }, { tag: 'v1.0.2' }, { tag: 'v1.0.1' }, { tag: 'v1.0.0' }, { tag: 'v1' }],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
  });

  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(harness.values(), {
    latest_release: 'v1.0.6',
    stargazers_count: '1,234',
    forks_count: '15',
    releases_count: '8',
  });

  // Subsequent load (e.g., switching EN <-> ZH) uses fresh cache with zero network requests.
  calls.length = 0;
  const secondLoad = runSiteStatsHarness({
    storage,
    fetchImpl: async () => {
      throw new Error('should not fetch while cache is fresh');
    },
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(calls.length, 0);
  assert.deepEqual(secondLoad.values(), {
    latest_release: 'v1.0.6',
    stargazers_count: '1,234',
    forks_count: '15',
    releases_count: '8',
  });
});