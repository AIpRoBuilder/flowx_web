const mobileMenu = document.querySelector('.mobile-menu');

if (mobileMenu) {
  mobileMenu.addEventListener('click', (event) => {
    if (event.target.closest('a')) mobileMenu.open = false;
  });

  mobileMenu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
}

function copyWithSelection(text, button) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.left = '-9999px';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    button.focus({ preventScroll: true });
  }
}

document.querySelectorAll('[data-copy-target]').forEach((button) => {
  const label = button.querySelector('.copy-label');
  const defaultLabel = label.textContent;
  const status = button.closest('.agent-prompt, .code-window').querySelector('.copy-result');
  let resetTimer;

  button.addEventListener('click', async () => {
    const text = document.getElementById(button.dataset.copyTarget).textContent.trim();
    let copied = false;

    if (window.isSecureContext && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        // Fall back to selection when clipboard permission is unavailable.
      }
    }

    if (!copied) {
      try {
        copied = copyWithSelection(text, button);
      } catch {
        copied = false;
      }
    }

    label.textContent = copied ? button.dataset.copied : button.dataset.failed;
    status.textContent = label.textContent;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      label.textContent = defaultLabel;
      status.textContent = '';
    }, 3000);
  });
});

// Signal panels: quote carousel
document.querySelectorAll('[data-quote-carousel]').forEach((carousel) => {
  const slides = [...carousel.querySelectorAll('[data-quote-slide]')];
  const counter = carousel.querySelector('[data-quote-counter]');
  const previous = carousel.querySelector('[data-quote-prev]');
  const next = carousel.querySelector('[data-quote-next]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = Math.max(0, slides.findIndex((slide) => !slide.hidden));
  let timer;

  function show(target) {
    index = (target + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== index;
    });
    if (counter) counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  }

  function stop() {
    clearInterval(timer);
  }

  function start() {
    stop();
    if (reducedMotion.matches || slides.length < 2) return;
    timer = setInterval(() => show(index + 1), 8000);
  }

  previous?.addEventListener('click', () => { show(index - 1); start(); });
  next?.addEventListener('click', () => { show(index + 1); start(); });
  carousel.addEventListener('mouseenter', stop);
  carousel.addEventListener('mouseleave', start);
  carousel.addEventListener('focusin', stop);
  carousel.addEventListener('focusout', (event) => {
    if (!carousel.contains(event.relatedTarget)) start();
  });
  show(index);
  start();
});

// Interactive Agent <-> FlowX runtime walkthrough
document.querySelectorAll('[data-interaction-demo]').forEach((demo) => {
  const tabs = [...demo.querySelectorAll('[data-demo-tab]')];
  const panels = [...demo.querySelectorAll('[data-demo-panel]')];
  const counter = demo.querySelector('[data-demo-counter]');
  const prevBtn = demo.querySelector('[data-demo-prev]');
  const nextBtn = demo.querySelector('[data-demo-next]');
  const playBtn = demo.querySelector('[data-demo-play]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = Math.max(0, tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'));
  let timer = null;

  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.textContent = playBtn.dataset.playLabel || 'Play';
    }
  }

  function select(target, focusTab = false) {
    if (tabs.length === 0) return;
    index = (target + tabs.length) % tabs.length;
    tabs.forEach((tab, pos) => {
      const active = pos === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel, pos) => {
      panel.hidden = pos !== index;
    });
    if (counter) {
      counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(tabs.length).padStart(2, '0')}`;
    }
    if (focusTab) tabs[index].focus();
  }

  function toggleAuto() {
    if (timer) {
      stopAuto();
      return;
    }
    if (reducedMotion.matches || tabs.length < 2) return;
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.textContent = playBtn.dataset.pauseLabel || 'Pause';
    }
    timer = setInterval(() => {
      if (index === tabs.length - 1) {
        stopAuto();
      } else {
        select(index + 1);
      }
    }, 3600);
  }

  tabs.forEach((tab, pos) => {
    tab.addEventListener('click', () => {
      stopAuto();
      select(pos);
    });
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stopAuto();
        select(pos + 1, true);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stopAuto();
        select(pos - 1, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        stopAuto();
        select(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        stopAuto();
        select(tabs.length - 1, true);
      }
    });
  });

  prevBtn?.addEventListener('click', () => { stopAuto(); select(index - 1); });
  nextBtn?.addEventListener('click', () => { stopAuto(); select(index + 1); });
  playBtn?.addEventListener('click', toggleAuto);
  if (playBtn && reducedMotion.matches) {
    playBtn.hidden = true;
  }
  select(index);
});

// Tools registry: group filter and full-text search
document.querySelectorAll('[data-registry]').forEach((registry) => {
  const input = document.querySelector('[data-tool-search]');
  const chips = [...document.querySelectorAll('[data-tool-filter]')];
  const rows = [...registry.querySelectorAll('[data-tool-row]')];
  const count = document.querySelector('[data-tool-count]');
  const empty = document.querySelector('[data-registry-empty]');
  let group = 'all';

  function apply() {
    const query = (input?.value || '').trim().toLowerCase();
    let visible = 0;
    rows.forEach((row) => {
      const inGroup = group === 'all' || row.dataset.group === group;
      const matches = !query || row.textContent.toLowerCase().includes(query);
      row.hidden = !(inGroup && matches);
      if (!row.hidden) visible += 1;
    });
    if (count) count.textContent = String(visible);
    if (empty) empty.hidden = visible > 0;
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      group = chip.dataset.toolFilter || 'all';
      chips.forEach((item) => item.setAttribute('aria-pressed', String(item === chip)));
      apply();
    });
  });

  input?.addEventListener('input', apply);
  apply();
});

// Manual: highlight the section currently in view
document.querySelectorAll('[data-manual-nav]').forEach((nav) => {
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (!('IntersectionObserver' in window) || sections.length === 0) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    });
  }, { rootMargin: '-25% 0px -65% 0px' });

  sections.forEach((section) => observer.observe(section));
});

// Live repository numbers where the page shows GitHub stats
const liveStats = document.querySelectorAll('[data-github-stat]');
if (liveStats.length > 0) {
  const GITHUB_REPO = 'AIpRoBuilder/FlowX';
  const CACHE_KEY = 'flowx:github-stats:v1';
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const STALE_MAX_MS = 24 * 60 * 60 * 1000;
  const REQUEST_TIMEOUT_MS = 4500;

  const parseExactCount = (value) => {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return Math.trunc(value);
    if (typeof value === 'string') {
      const cleaned = value.trim().replace(/,/g, '');
      if (/^\d+$/.test(cleaned)) return Number(cleaned);
    }
    return undefined;
  };

  const parseDisplayCount = (value) => {
    const exact = parseExactCount(value);
    if (exact !== undefined) return exact;
    if (typeof value === 'string') {
      const cleaned = value.trim();
      if (/^\d+(\.\d+)?[km]$/i.test(cleaned)) return cleaned;
    }
    return undefined;
  };

  const parseReleaseTag = (value, ensureVPrefix = false) => {
    if (typeof value !== 'string') return undefined;
    const cleaned = value.trim();
    if (!/^v?\d[\w.-]*$/i.test(cleaned)) return undefined;
    return ensureVPrefix && !/^v/i.test(cleaned) ? `v${cleaned}` : cleaned;
  };

  const readCache = () => {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeCache = (entry) => {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore storage quota or private-browsing restrictions.
    }
  };

  const renderStats = (stats) => {
    if (!stats || typeof stats !== 'object') return;
    liveStats.forEach((element) => {
      const value = stats[element.dataset.githubStat];
      if (typeof value === 'number' && Number.isFinite(value)) {
        element.textContent = value.toLocaleString('en-US');
      } else if (typeof value === 'string' && value.trim() !== '') {
        element.textContent = value.trim();
      }
    });
  };

  const fetchJson = async (url, headers) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { headers, signal: controller.signal });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        error.headers = response.headers;
        throw error;
      }
      return { data: await response.json(), headers: response.headers };
    } finally {
      clearTimeout(timer);
    }
  };

  const extractRateLimitReset = (headers) => {
    if (!headers) return undefined;
    if (headers.get('x-ratelimit-remaining') !== '0') return undefined;
    const resetSeconds = Number(headers.get('x-ratelimit-reset'));
    return Number.isFinite(resetSeconds) && resetSeconds > 0
      ? resetSeconds * 1000
      : Date.now() + 10 * 60 * 1000;
  };

  const fetchRepoFallback = async () => {
    const [starsRes, forksRes] = await Promise.allSettled([
      fetchJson(`https://img.shields.io/github/stars/${GITHUB_REPO}.json`),
      fetchJson(`https://img.shields.io/github/forks/${GITHUB_REPO}.json`),
    ]);

    const rawStars = starsRes.status === 'fulfilled' ? starsRes.value.data?.value : undefined;
    const rawForks = forksRes.status === 'fulfilled' ? forksRes.value.data?.value : undefined;
    let stars = parseExactCount(rawStars);
    let forks = parseExactCount(rawForks);

    if (stars === undefined || forks === undefined) {
      try {
        const { data } = await fetchJson(`https://ungh.cc/repos/${GITHUB_REPO}`);
        if (stars === undefined) stars = parseExactCount(data?.repo?.stars);
        if (forks === undefined) forks = parseExactCount(data?.repo?.forks);
      } catch {
        // Fall back to formatted badge counts if available.
      }
    }

    const out = {};
    const finalStars = stars ?? parseDisplayCount(rawStars);
    const finalForks = forks ?? parseDisplayCount(rawForks);
    if (finalStars !== undefined) out.stargazers_count = finalStars;
    if (finalForks !== undefined) out.forks_count = finalForks;
    return out;
  };

  const fetchReleaseFallback = async () => {
    const [shieldsRes, unghRes] = await Promise.allSettled([
      fetchJson(`https://img.shields.io/github/v/release/${GITHUB_REPO}.json`),
      fetchJson(`https://ungh.cc/repos/${GITHUB_REPO}/releases`),
    ]);

    const shieldsTag =
      shieldsRes.status === 'fulfilled' ? parseReleaseTag(shieldsRes.value.data?.value) : undefined;
    const unghReleases =
      unghRes.status === 'fulfilled' && Array.isArray(unghRes.value.data?.releases)
        ? unghRes.value.data.releases
        : undefined;

    const out = {};
    let latest = shieldsTag || parseReleaseTag(unghReleases?.[0]?.tag);
    let count = unghReleases
      ? unghReleases.length + (shieldsTag && !unghReleases.some((item) => item?.tag === shieldsTag) ? 1 : 0)
      : undefined;

    if (latest === undefined || count === undefined) {
      try {
        const { data } = await fetchJson(`https://data.jsdelivr.com/v1/package/gh/${GITHUB_REPO}`);
        const versions = Array.isArray(data?.versions) ? data.versions : undefined;
        if (versions && versions.length > 0) {
          if (latest === undefined) {
            const preferred = versions.find((item) => typeof item === 'string' && item.includes('.')) || versions[0];
            latest = parseReleaseTag(preferred, true);
          }
          if (count === undefined) count = versions.length;
        }
      } catch {
        // Keep whatever partial release info resolved.
      }
    }

    if (latest !== undefined) out.latest_release = latest;
    if (count !== undefined) out.releases_count = count;
    return out;
  };

  const loadGitHubStats = async () => {
    const now = Date.now();
    const cached = readCache();
    const cacheAge = cached && Number.isFinite(cached.updatedAt) ? now - cached.updatedAt : Infinity;

    if (cached?.stats && cacheAge < CACHE_TTL_MS) {
      renderStats(cached.stats);
      return;
    }

    if (cached?.stats && cacheAge < STALE_MAX_MS) {
      renderStats(cached.stats);
    }

    let rateLimitResetAt =
      cached && Number.isFinite(cached.rateLimitResetAt) && cached.rateLimitResetAt > now
        ? cached.rateLimitResetAt
        : undefined;

    const ghHeaders = { Accept: 'application/vnd.github+json' };
    let repoStats;
    let releaseStats;

    if (!rateLimitResetAt) {
      const [repoRes, relRes] = await Promise.allSettled([
        fetchJson(`https://api.github.com/repos/${GITHUB_REPO}`, ghHeaders),
        fetchJson(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=1`, ghHeaders),
      ]);

      if (repoRes.status === 'fulfilled') {
        const stars = parseExactCount(repoRes.value.data?.stargazers_count);
        const forks = parseExactCount(repoRes.value.data?.forks_count);
        if (stars !== undefined || forks !== undefined) {
          repoStats = {};
          if (stars !== undefined) repoStats.stargazers_count = stars;
          if (forks !== undefined) repoStats.forks_count = forks;
        }
        rateLimitResetAt = extractRateLimitReset(repoRes.value.headers) ?? rateLimitResetAt;
      } else if (repoRes.reason?.status === 403 || repoRes.reason?.status === 429) {
        rateLimitResetAt = extractRateLimitReset(repoRes.reason.headers) ?? now + 10 * 60 * 1000;
      }

      if (relRes.status === 'fulfilled' && Array.isArray(relRes.value.data)) {
        releaseStats = {};
        const latest = parseReleaseTag(relRes.value.data[0]?.tag_name);
        if (latest !== undefined) releaseStats.latest_release = latest;
        const lastMatch = relRes.value.headers.get('link')?.match(/[?&]page=(\d+)>;\s*rel="last"/);
        releaseStats.releases_count = lastMatch ? Number(lastMatch[1]) : relRes.value.data.length;
        rateLimitResetAt = extractRateLimitReset(relRes.value.headers) ?? rateLimitResetAt;
      } else if (relRes.status === 'rejected' && (relRes.reason?.status === 403 || relRes.reason?.status === 429)) {
        rateLimitResetAt = extractRateLimitReset(relRes.reason.headers) ?? now + 10 * 60 * 1000;
      }
    }

    const [fallbackRepo, fallbackRelease] = await Promise.all([
      repoStats ? Promise.resolve({}) : fetchRepoFallback(),
      releaseStats ? Promise.resolve({}) : fetchReleaseFallback(),
    ]);

    const freshStats = {
      ...fallbackRepo,
      ...fallbackRelease,
      ...repoStats,
      ...releaseStats,
    };

    if (Object.keys(freshStats).length > 0) {
      const merged = { ...cached?.stats, ...freshStats };
      renderStats(merged);
      writeCache({
        updatedAt: Date.now(),
        ...(rateLimitResetAt ? { rateLimitResetAt } : {}),
        stats: merged,
      });
    } else if (rateLimitResetAt) {
      writeCache({
        updatedAt: cached?.updatedAt ?? 0,
        rateLimitResetAt,
        ...(cached?.stats ? { stats: cached.stats } : {}),
      });
    }
  };

  loadGitHubStats().catch(() => {
    // Static fallbacks in the HTML remain visible.
  });
}