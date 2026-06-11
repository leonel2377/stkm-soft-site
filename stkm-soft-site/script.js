/* ═══════════════════════════════════════════════════
   STKM_SOFT — script.js
   ─ Année footer
   ─ Menu mobile
   ─ Formspree AJAX (avec feedback i18n)
═══════════════════════════════════════════════════ */

// ── Année courante ──────────────────────────────────
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ── Menu mobile ─────────────────────────────────────
const nav    = document.querySelector('.nav');
const toggle = document.querySelector('.nav-toggle');

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  nav.querySelectorAll('.nav-links a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ── Formspree AJAX ──────────────────────────────────
const form     = document.getElementById('contactForm');
const feedback = document.getElementById('formFeedback');
const submitBtn = document.getElementById('formSubmitBtn');

// Messages de feedback traduits (synchronisés avec i18n.js)
const feedbackMessages = {
  fr: {
    sending:  'Envoi en cours…',
    success:  '✓ Message envoyé ! Nous vous répondrons très vite.',
    error:    '✗ Une erreur est survenue. Veuillez réessayer ou nous contacter par email.',
    noId:     '⚠ Formulaire non configuré. Contactez-nous directement par email.',
  },
  en: {
    sending:  'Sending…',
    success:  '✓ Message sent! We will get back to you shortly.',
    error:    '✗ Something went wrong. Please try again or contact us by email.',
    noId:     '⚠ Form not configured. Please contact us directly by email.',
  },
  it: {
    sending:  'Invio in corso…',
    success:  '✓ Messaggio inviato! Ti risponderemo molto presto.',
    error:    '✗ Si è verificato un errore. Riprova o contattaci via email.',
    noId:     '⚠ Modulo non configurato. Contattaci direttamente via email.',
  },
};

function getCurrentLang() {
  return localStorage.getItem('stkm-lang') || 'fr';
}

function showFeedback(type, msg) {
  feedback.className = 'form-feedback ' + type;
  feedback.textContent = msg;
  feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideFeedback() {
  feedback.className = 'form-feedback';
  feedback.textContent = '';
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFeedback();

    const lang   = getCurrentLang();
    const msgs   = feedbackMessages[lang] || feedbackMessages.fr;
    const formId = form.dataset.formspreeId;

    // Sécurité : Form ID non remplacé
    if (!formId || formId === 'VOTRE_FORM_ID') {
      showFeedback('error', msgs.noId);
      return;
    }

    // État "chargement"
    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = msgs.sending;

    const endpoint = 'https://formspree.io/f/' + formId;
    const data     = new FormData(form);

    try {
      const res = await fetch(endpoint, {
        method:  'POST',
        body:    data,
        headers: { 'Accept': 'application/json' },
      });

      if (res.ok) {
        showFeedback('success', msgs.success);
        form.reset();
        submitBtn.textContent = originalLabel;
        submitBtn.disabled    = false;
      } else {
        const body = await res.json().catch(() => ({}));
        const detail = body?.errors?.map(err => err.message).join(', ');
        showFeedback('error', detail ? `✗ ${detail}` : msgs.error);
        submitBtn.textContent = originalLabel;
        submitBtn.disabled    = false;
      }
    } catch {
      showFeedback('error', msgs.error);
      submitBtn.textContent = originalLabel;
      submitBtn.disabled    = false;
    }
  });

  // Efface le feedback quand l'utilisateur retouche le formulaire
  form.addEventListener('input', hideFeedback, { once: false });
}

// ── Animations au scroll ────────────────────────────
const scrollObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        scrollObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

document.querySelectorAll('.animate-on-scroll').forEach((el) => {
  scrollObserver.observe(el);
});
