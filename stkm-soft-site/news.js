/* STKM_SOFT — Actualités tech (flux RSS automatique) */

const NEWS_CACHE_TTL = 20 * 60 * 1000; // 20 minutes
const NEWS_MAX_ITEMS = 12;

const rssFeeds = {
  fr: 'https://news.google.com/rss/search?q=(technologie+OR+intelligence+artificielle+OR+cybersécurité+OR+applications+mobiles)&hl=fr&gl=FR&ceid=FR:fr',
  en: 'https://news.google.com/rss/search?q=(technology+OR+artificial+intelligence+OR+cybersecurity+OR+mobile+apps)&hl=en&gl=US&ceid=US:en',
  it: 'https://news.google.com/rss/search?q=(tecnologia+OR+intelligenza+artificiale+OR+sicurezza+informatica+OR+app+mobile)&hl=it&gl=IT&ceid=IT:it',
};

const fallbackArticles = [
  {
    id: 'fb-1',
    date: '2026-05-20',
    category: 'ia',
    title: "L'IA générative s'intègre dans les outils du quotidien",
    summary: "Les assistants intelligents arrivent dans la bureautique, le support client et le marketing.",
    url: null,
  },
  {
    id: 'fb-2',
    date: '2026-05-12',
    category: 'mobile',
    title: 'Les apps mobiles privilégient la vitesse et l’offline',
    summary: "En Afrique comme en Europe, les utilisateurs attendent des applications rapides et légères.",
    url: null,
  },
  {
    id: 'fb-3',
    date: '2026-05-05',
    category: 'security',
    title: 'La cybersécurité devient prioritaire pour les PME',
    summary: "Phishing, ransomware et fuites de données touchent aussi les petites structures.",
    url: null,
  },
];

let refreshTimer = null;

function getCurrentLang() {
  return localStorage.getItem('stkm-lang') || 'fr';
}

function getT() {
  return translations[getCurrentLang()] || translations.fr;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripHtml(str) {
  const tmp = document.createElement('div');
  tmp.innerHTML = str;
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

function formatDate(dateStr, lang) {
  const locale = lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDateTime(date, lang) {
  const locale = lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR';
  return date.toLocaleString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCategoryLabel(category, lang) {
  const key = 'newsCat' + category.charAt(0).toUpperCase() + category.slice(1);
  const t = translations[lang] || translations.fr;
  return t[key] || category;
}

function detectCategory(text) {
  const lower = text.toLowerCase();
  if (/ia|ai|intelligen|artificial|chatgpt|openai|gemini|llm/.test(lower)) return 'ia';
  if (/mobile|android|ios|iphone|smartphone|app/.test(lower)) return 'mobile';
  if (/cyber|sécurit|security|hack|ransom|phishing|malware/.test(lower)) return 'security';
  if (/cloud|aws|azure|hosting|serveur|server/.test(lower)) return 'cloud';
  if (/web|site|internet|seo|navigateur|browser/.test(lower)) return 'web';
  return 'tech';
}

function splitTitleSource(title) {
  const parts = title.split(' - ');
  if (parts.length < 2) return { title, source: '' };
  return {
    title: parts.slice(0, -1).join(' - ').trim(),
    source: parts[parts.length - 1].trim(),
  };
}

function normalizeArticle(item, index) {
  const rawTitle = item.title || '';
  const { title, source } = splitTitleSource(rawTitle);
  const description = stripHtml(item.description || item.content || '');
  const date = item.pubDate ? new Date(item.pubDate) : new Date();
  const isoDate = Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  const category = detectCategory(title + ' ' + description);

  return {
    id: 'rss-' + index + '-' + isoDate.slice(0, 10),
    date: isoDate,
    category,
    title,
    summary: description.slice(0, 220) + (description.length > 220 ? '…' : ''),
    url: item.link || null,
    source: item.author || source,
  };
}

function parseRss(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('Invalid RSS');

  return [...doc.querySelectorAll('item')].map((item, index) => {
    const title = item.querySelector('title')?.textContent?.trim() || '';
    const link = item.querySelector('link')?.textContent?.trim() || '';
    const pubDate = item.querySelector('pubDate')?.textContent?.trim() || '';
    const description = stripHtml(item.querySelector('description')?.textContent || '');
    const source = item.querySelector('source')?.textContent?.trim() || '';
    return normalizeArticle({ title, link, pubDate, description, author: source }, index);
  });
}

async function fetchFromRss2Json(rssUrl) {
  const apiUrl = 'https://rss2json.com/api.json?rss_url=' + encodeURIComponent(rssUrl);
  const res = await fetch(apiUrl);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.status !== 'ok' || !data.items?.length) throw new Error('Empty feed');
  return data.items.map(normalizeArticle);
}

async function fetchFromXmlProxy(rssUrl) {
  const proxyUrl = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(rssUrl);
  const res = await fetch(proxyUrl);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  const items = parseRss(text);
  if (!items.length) throw new Error('Empty feed');
  return items;
}

async function fetchLiveNews(rssUrl) {
  const methods = [
    () => fetchFromRss2Json(rssUrl),
    () => fetchFromXmlProxy(rssUrl),
  ];

  let lastError;
  for (const method of methods) {
    try {
      return await method();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('No articles');
}

function getCacheKey(lang) {
  return 'stkm-news-cache-' + lang;
}

function readCache(lang) {
  try {
    const raw = sessionStorage.getItem(getCacheKey(lang));
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (Date.now() - data.fetchedAt > NEWS_CACHE_TTL) return null;
    return data;
  } catch {
    return null;
  }
}

function writeCache(lang, articles) {
  try {
    sessionStorage.setItem(getCacheKey(lang), JSON.stringify({
      fetchedAt: Date.now(),
      articles,
    }));
  } catch { /* quota */ }
}

function renderLoading() {
  const container = document.getElementById('newsList');
  if (!container) return;
  const t = getT();
  container.innerHTML = `
    <div class="news-loading">
      <span class="news-spinner" aria-hidden="true"></span>
      <p>${escapeHtml(t.newsLoading)}</p>
    </div>
  `;
}

function renderArticles(articles, lang, fetchedAt, isLive) {
  const container = document.getElementById('newsList');
  if (!container) return;

  const t = getT();
  const sorted = [...articles]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, NEWS_MAX_ITEMS);

  container.innerHTML = sorted.map((article) => {
    const dateLabel = formatDate(article.date, lang);
    const isoDate = article.date.slice(0, 10);
    const sourceLabel = article.source
      ? t.newsSource.replace('{source}', article.source)
      : getCategoryLabel(article.category, lang);

    const titleHtml = article.url
      ? `<a href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer" class="news-title-link">${escapeHtml(article.title)}</a>`
      : `<h2 class="news-title">${escapeHtml(article.title)}</h2>`;

    const readMore = article.url
      ? `<a href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline news-read-more">${escapeHtml(t.newsReadMore)}</a>`
      : '';

    return `
      <article class="news-card">
        <div class="news-meta">
          <time datetime="${isoDate}">${escapeHtml(dateLabel)}</time>
          <span class="news-tag">${escapeHtml(sourceLabel)}</span>
        </div>
        ${article.url ? `<h2 class="news-title">${titleHtml}</h2>` : titleHtml}
        <p class="news-summary">${escapeHtml(article.summary)}</p>
        ${readMore}
      </article>
    `;
  }).join('');

  const updateEl = document.getElementById('newsLastUpdate');
  if (updateEl) {
    const when = fetchedAt ? formatDateTime(new Date(fetchedAt), lang) : '—';
    updateEl.textContent = (isLive ? t.newsLastUpdateLive : t.newsLastUpdate).replace('{date}', when);
  }

  const noteEl = document.querySelector('.news-note');
  if (noteEl && isLive) noteEl.textContent = t.newsLiveNote;
}

async function loadNews({ force = false } = {}) {
  const lang = getCurrentLang();
  const container = document.getElementById('newsList');
  if (!container) return;

  if (!force) {
    const cached = readCache(lang);
    if (cached) {
      renderArticles(cached.articles, lang, cached.fetchedAt, true);
      return;
    }
  }

  const t = getT();
  renderLoading();

  try {
    const articles = await fetchLiveNews(rssFeeds[lang] || rssFeeds.fr);
    writeCache(lang, articles);
    renderArticles(articles, lang, Date.now(), true);
  } catch {
    renderArticles(fallbackArticles, lang, null, false);
    container.insertAdjacentHTML('afterbegin', `<p class="news-error">${escapeHtml(t.newsError)}</p>`);
  }
}

function startAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => loadNews({ force: true }), NEWS_CACHE_TTL);
}

document.addEventListener('DOMContentLoaded', () => {
  loadNews();
  startAutoRefresh();
});

document.addEventListener('languageChanged', () => loadNews({ force: false }));
