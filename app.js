/* =============================================
   FADEFLOW — APP.JS
   Navigation, copy buttons and the prompt library.
   No scroll animations: every page works without JavaScript.
   ============================================= */

// ---- Navbar: shadow once scrolled, mobile menu ----
const nav = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');

if (nav) {
  window.addEventListener('scroll', () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 20);
  }, { passive: true });
}

if (hamburger && nav) {
  const setOpen = open => {
    nav.classList.toggle('is-open', open);
    hamburger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  hamburger.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => setOpen(false)));
}

// Mark the current page in the nav
const page = location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav-links a').forEach(a => {
  if (a.getAttribute('href') === page) a.classList.add('active');
});

// ---- Copy buttons (free resources) ----
const copyText = async text => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/contexts without the async clipboard API
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
};
document.querySelectorAll('[data-copy]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const src = document.getElementById(btn.dataset.copy);
    if (!src) return;
    const ok = await copyText(src.textContent.trim());
    const label = btn.querySelector('.copy-label') || btn;
    if (!label.dataset.text) label.dataset.text = label.textContent;
    label.textContent = ok ? 'Copied ✓' : 'Select & copy';
    btn.classList.toggle('is-copied', ok);
    if (!ok) {
      const range = document.createRange();
      range.selectNodeContents(src);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      label.textContent = label.dataset.text;
      btn.classList.remove('is-copied');
    }, 2000);
  });
});

// ---- Prompt library: search + category filter ----
const lookSearch = document.getElementById('look-search');
if (lookSearch) {
  const cards = [...document.querySelectorAll('.look-card')];
  const groups = [...document.querySelectorAll('.look-group')];
  const chips = [...document.querySelectorAll('.lib-chip')];
  const count = document.getElementById('look-count');
  const empty = document.getElementById('look-empty');
  const noun = count.dataset.noun || 'looks';
  let cat = 'all';
  const apply = () => {
    const q = lookSearch.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach(c => {
      const ok = (cat === 'all' || c.dataset.cat === cat) && (!q || c.dataset.text.includes(q));
      c.hidden = !ok;
      if (ok) shown++;
    });
    groups.forEach(g => { g.hidden = !g.querySelector('.look-card:not([hidden])'); });
    count.textContent = `${shown} of ${cards.length} ${noun}`;
    empty.hidden = shown > 0;
  };
  const reset = () => {
    lookSearch.value = '';
    cat = 'all';
    chips.forEach(c => c.classList.toggle('active', c.dataset.filter === 'all'));
    apply();
  };
  chips.forEach(chip => chip.addEventListener('click', () => {
    cat = chip.dataset.filter;
    chips.forEach(c => c.classList.toggle('active', c === chip));
    apply();
  }));
  lookSearch.addEventListener('input', apply);
  document.getElementById('look-reset').addEventListener('click', reset);
  document.getElementById('look-reset-2').addEventListener('click', reset);
}

/* ---------- Email gate (free guides) ---------- */
document.querySelectorAll('[data-gate]').forEach(form => {
  const input = form.querySelector('input[type=email]');
  const btn = form.querySelector('button[type=submit]');
  const msg = form.querySelector('.gate-msg');
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('is-bad', !!bad); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Please type a valid email.', true); input.focus(); return; }
    const data = { email, resource: form.dataset.resource, link: form.dataset.link,
                   page: location.href.split('#')[0], date: new Date().toISOString() };
    const qs = new URLSearchParams(data).toString();
    btn.disabled = true;
    say('Sending…');
    // Apps Script web apps do not send CORS headers, so this is fire-and-forget (no-cors).
    // The fields go in both the URL (e.parameter) and the body (e.postData).
    const sends = form.dataset.endpoints.split(' ').filter(Boolean).map(url =>
      fetch(url + '?' + qs, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) }));
    const results = await Promise.allSettled(sends);
    if (results.some(r => r.status === 'fulfilled')) {
      say('Done! Check your inbox at ' + email + '. It can take a minute, so look in Promotions or Spam too.');
      input.value = '';
    } else {
      say('Something went wrong. Please try again in a moment.', true);
    }
    btn.disabled = false;
  });
});
