/* STKM_SOFT — Projets livrés (modifiez ce fichier pour ajouter vos réalisations) */

const projects = [
  {
    id: 1,
    year: '2026',
    type: 'platform',
    image: 'https://stkmsoft.online/icons/icon-512.png',
    urls: {
      fr: 'https://stkmsoft.online/fr',
      en: 'https://stkmsoft.online/en',
      it: 'https://stkmsoft.online/it',
    },
    fr: {
      title: 'BOOKFLOW — Réservation beauté & bien-être',
      desc: 'Plateforme complète pour les pros (agenda, réservations, caisse) et les clients (recherche de salon, RDV en ligne). Coiffure, esthétique, barber, spa, onglerie.',
    },
    en: {
      title: 'BOOKFLOW — Beauty & wellness booking',
      desc: 'Full platform for professionals (calendar, bookings, POS) and clients (find a salon, book online). Hair, beauty, barber, spa, nails.',
    },
    it: {
      title: 'BOOKFLOW — Prenotazioni bellezza & benessere',
      desc: 'Piattaforma completa per i professionisti (agenda, prenotazioni, cassa) e i clienti (cerca un salone, prenota online). Parrucchiere, estetica, barber, spa, unghie.',
    },
  },
];

const projectTypeIcons = {
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
  platform: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
};

function getCurrentLang() {
  return localStorage.getItem('stkm-lang') || 'fr';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTypeLabel(type, lang) {
  const key = 'projectType' + type.charAt(0).toUpperCase() + type.slice(1);
  const t = translations[lang] || translations.fr;
  return t[key] || type;
}

function getProjectUrl(project, lang) {
  if (project.urls) {
    return project.urls[lang] || project.urls.fr || Object.values(project.urls)[0] || null;
  }
  return project.url || null;
}

function renderProjects() {
  const container = document.getElementById('projectsList');
  if (!container) return;

  const lang = getCurrentLang();
  const t = translations[lang] || translations.fr;
  const sorted = [...projects].sort((a, b) => Number(b.year) - Number(a.year));

  if (!sorted.length) {
    container.innerHTML = `<p class="section-subtitle">${escapeHtml(t.projectsSoon)}</p>`;
    return;
  }

  container.innerHTML = sorted.map((project) => {
    const content = project[lang] || project.fr;
    const projectUrl = getProjectUrl(project, lang);

    if (project.image && projectUrl) {
      return `
        <a href="${escapeHtml(projectUrl)}" target="_blank" rel="noopener noreferrer"
          class="project-logo-link" aria-label="${escapeHtml(content.title)}">
          <img src="${escapeHtml(project.image)}" alt="${escapeHtml(content.title)}"
            class="project-logo-img" width="72" height="72" loading="lazy">
        </a>
      `;
    }

    const icon = projectTypeIcons[project.type] || projectTypeIcons.web;
    const linkBtn = projectUrl
      ? `<a href="${escapeHtml(projectUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline project-link">${escapeHtml(t.projectCta)}</a>`
      : `<span class="project-badge">${escapeHtml(t.projectDelivered)}</span>`;

    return `
      <article class="card project-card">
        <div class="project-thumb">
          <div class="project-thumb-icon" aria-hidden="true">${icon}</div>
        </div>
        <div class="project-body">
          <div class="project-meta">
            <span class="news-tag">${escapeHtml(getTypeLabel(project.type, lang))}</span>
            <span class="project-year">${escapeHtml(project.year)}</span>
          </div>
          <h3>${escapeHtml(content.title)}</h3>
          <p>${escapeHtml(content.desc)}</p>
          ${linkBtn}
        </div>
      </article>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', renderProjects);
document.addEventListener('languageChanged', renderProjects);
