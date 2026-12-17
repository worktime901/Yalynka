/* Yalynky Shop — site logic */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const canHover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const isPhoneNow = () => innerWidth < 640;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (k, v) => window.I18N ? I18N.t(k, v) : k;
  const WA = '380681139262';
  const fmtNum = n => {
    const s = String(Math.round(Number(n)));
    const sep = (window.I18N && I18N.lang === 'en') ? ',' : '\u00a0';
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  };

  /* ================= PHONE MASK ================= */
  function maskPhone(v) {
    let d = String(v || '').replace(/\D/g, '');
    if (d.startsWith('380')) d = d.slice(2);
    else if (d.startsWith('38')) d = d.slice(2);
    if (d && d[0] !== '0') d = '0' + d;
    d = d.slice(0, 10);
    let out = '+38';
    if (d.length) out += ' (' + d.slice(0, 3);
    if (d.length >= 3) out += ')';
    if (d.length > 3) out += ' ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }
  function bindPhoneMask(el) {
    if (!el) return;
    el.addEventListener('focus', () => { if (!el.value) el.value = '+38 (0'; });
    el.addEventListener('input', () => { el.value = maskPhone(el.value); });
    el.addEventListener('blur', () => { if (el.value.replace(/\D/g, '').length <= 3) el.value = ''; });
  }

  /* ================= PRODUCTS (ціни 7000–10000 грн: окрема неокругла ціна для кожної моделі та висоти) ================= */
  const IMG = n => `img/w/${n}.webp`;
  const P = [
    { c: 'green', f: 'kov-green', d: 32, s: { '1.50': 7152, '1.80': 7388, '2.10': 7626, '2.30': 7781, '2.50': 7937, '2.80': 8173, '3.00': 8331, '3.50': 8726, '4.00': 9164, '5.00': 9961 } },
    { c: 'green', f: 'fin-green', d: 20, s: { '1.50': 7064, '1.80': 7673, '2.10': 8282, '2.30': 8727, '2.50': 9129 } },
    { c: 'green', f: 'vid-green', d: 33, s: { '1.50': 7216, '1.80': 7694, '2.10': 8131, '2.30': 8419, '2.50': 8747, '3.00': 9484 } },
    { c: 'green', f: 'santa', d: 12, nw: 1, s: { '1.80': 7633, '2.20': 8538, '2.50': 9213 } },
    { c: 'blue', f: 'kov-blue', d: 30, s: { '1.50': 7099, '1.80': 7316, '2.10': 7574, '2.30': 7712, '2.50': 7891, '3.00': 8266, '4.00': 9078, '5.00': 9848 } },
    { c: 'blue', f: 'fin-blue', d: 20, s: { '1.50': 7167, '1.80': 7746, '2.10': 8283, '2.30': 8676, '2.50': 9066 } },
    { c: 'blue', f: 'lap-blue', d: 24, s: { '1.50': 7368, '1.80': 7782, '2.10': 8236, '2.30': 8541, '2.50': 8807, '3.00': 9556 } },
    { c: 'blue', f: 'kov2-blue', d: 25, s: { '1.50': 7281, '1.80': 7713, '2.10': 8104, '2.30': 8396, '2.50': 8687, '3.00': 9402 } },
    { c: 'snow', f: 'ver-snow', d: 22, s: { '1.50': 7369, '1.80': 7917, '2.20': 8648, '2.50': 9197 } },
    { c: 'snow', f: 'kov-snow', d: 37, s: { '1.50': 7191, '1.80': 7676, '2.10': 8161, '2.30': 8486, '2.50': 8809, '3.00': 9617 } },
    { c: 'snow', f: 'bel-snow', d: 28, s: { '1.50': 7303, '1.80': 7914, '2.10': 8526, '2.30': 8931, '2.50': 9337 } },
    { c: 'snow', f: 'pot-snow', d: 42, pot: 1, s: { '0.70': 7023, '1.10': 8341 } }
  ];
  const isTall = p => Object.keys(p.s).some(k => parseFloat(k) >= 3);
  const fmt = n => fmtNum(n) + ' ' + T('cur');
  const name = p => T('pn_' + p.f), clr = p => T('cl_' + p.c);
  const old = (v, d) => { let o = Math.round(v / (1 - d / 100)); if (o % 10 === 0) o += 7; return o; };

  /* ================= FAVOURITES ================= */
  const FAV_LS = 'yalynky-favs-v1';
  let favs = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_LS) || '[]');
    if (Array.isArray(raw)) favs = new Set(raw.filter(code => P.some(p => p.f === code)));
  } catch (e) { }
  const saveFavs = () => { try { localStorage.setItem(FAV_LS, JSON.stringify([...favs])); } catch (e) { } };

  const box = $('#products');
  const favEmpty = $('#favEmpty');
  let activeFilter = 'all';

  function updateFavTab() {
    const tab = $('.tab[data-f="fav"]');
    if (!tab) return;
    tab.textContent = favs.size ? `${T('tab_fav')} (${favs.size})` : T('tab_fav');
  }
  function matchesFilter(p, f) {
    if (f === 'all') return true;
    if (f === 'tall') return isTall(p);
    if (f === 'pot') return !!p.pot;
    if (f === 'fav') return favs.has(p.f);
    return p.c === f;
  }

  function renderProducts() {
    const prev = {};
    $$('.p', box).forEach(c => {
      const on = $('.sizes .on', c);
      prev[c.dataset.i] = { s: on && on.dataset.s };
    });
    const again = Object.keys(prev).length > 0;
    const hint = T(canHover ? 'hint_hover' : 'hint_touch');
    box.innerHTML = P.map((p, i) => {
      const k = Object.keys(p.s), st = prev[i] || {};
      const sel = st.s && Object.prototype.hasOwnProperty.call(p.s, st.s) ? st.s : k[Math.min(1, k.length - 1)];
      const isFav = favs.has(p.f);
      const hide = !matchesFilter(p, activeFilter);
      return `<div class="p rv${again ? ' in' : ''}${hide ? ' hide' : ''}" data-c="${p.c}" data-f="${p.f}" data-i="${i}">
 <div class="p-img"><span class="badge">−${p.d}%</span>${p.nw ? `<span class="badge new">${T('new')}</span>` : ''}<button type="button" class="fav${isFav ? ' on' : ''}" aria-pressed="${isFav}" aria-label="${T(isFav ? 'fav_rm' : 'fav')}">${isFav ? '♥' : '♡'}</button>
  <img src="${IMG(p.f)}" alt="${T('alt')} ${name(p)}" loading="lazy" decoding="async" width="600" height="600"><img class="alt" src="${IMG(p.f + '2')}" alt="" loading="lazy" decoding="async"><span class="hint">${hint}</span></div>
 <div class="p-body"><small>${T('cast')} · ${clr(p)}</small><h3>${name(p)}</h3>
  <div class="sizes" role="group" aria-label="${name(p)}">${k.map(z => `<button type="button" class="${z === sel ? 'on' : ''}" aria-pressed="${z === sel}" data-s="${z}">${z} ${T('m')}</button>`).join('')}</div>
  <div class="price"><b>${fmt(p.s[sel])}</b><s>${fmt(old(p.s[sel], p.d))}</s></div>
  <button type="button" class="btn btn-red buy">${T('buy')}</button></div></div>`;
    }).join('');
    updateFavTab();
    if (favEmpty) favEmpty.hidden = !(activeFilter === 'fav' && favs.size === 0);
  }
  renderProducts();

  /* ================= LIGHTBOX (повноекранний перегляд фото) ================= */
  const lbBox = $('#lightbox'), lbOv = $('#lbOv'), lbImg = $('#lbImg'), lbCap = $('#lbCap'),
    lbX = $('#lbClose'), lbPrev = $('#lbPrev'), lbNext = $('#lbNext'), lbDots = $('#lbDots');
  let lbGallery = [], lbIdx = 0, lbLastFocus = null;
  function lbShow() {
    if (!lbGallery.length) return;
    const it = lbGallery[lbIdx];
    lbImg.src = it.src; lbImg.alt = it.alt || '';
    lbCap.textContent = lbGallery.length > 1 ? `${it.cap} · ${lbIdx + 1} / ${lbGallery.length}` : it.cap;
    lbPrev.hidden = lbNext.hidden = lbGallery.length < 2;
    lbDots.hidden = lbGallery.length < 2;
    [...lbDots.children].forEach((d, i) => {
      d.classList.toggle('on', i === lbIdx);
      d.setAttribute('aria-current', i === lbIdx ? 'true' : 'false');
    });
  }
  function openLightbox(gallery, idx) {
    if (!lbBox || !gallery.length) return;
    lbGallery = gallery; lbIdx = idx || 0; lbLastFocus = document.activeElement;
    lbDots.innerHTML = '';
    gallery.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lb-dot' + (i === lbIdx ? ' on' : '');
      b.setAttribute('aria-label', `${i + 1} / ${gallery.length}`);
      b.addEventListener('click', e => { e.stopPropagation(); lbIdx = i; lbShow(); });
      lbDots.appendChild(b);
    });
    lbShow();
    lbBox.classList.add('open'); lbOv.classList.add('open');
    lbBox.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('lock');
    setTimeout(() => lbX && lbX.focus({ preventScroll: true }), 40);
  }
  function closeLightbox() {
    if (!lbBox || !lbBox.classList.contains('open')) return;
    lbBox.classList.remove('open'); lbOv.classList.remove('open');
    lbBox.setAttribute('aria-hidden', 'true');
    const dr = $('#drawer');
    if (!dr || !dr.classList.contains('open')) document.documentElement.classList.remove('lock');
    lbLastFocus && lbLastFocus.focus && lbLastFocus.focus({ preventScroll: true });
  }
  function lbStep(d) {
    if (lbGallery.length < 2) return;
    lbIdx = (lbIdx + d + lbGallery.length) % lbGallery.length;
    lbShow();
  }
  if (lbBox) {
    lbX.addEventListener('click', closeLightbox);
    lbOv.addEventListener('click', closeLightbox);
    lbBox.addEventListener('click', e => { if (e.target === lbBox) closeLightbox(); });
    lbPrev.addEventListener('click', e => { e.stopPropagation(); lbStep(-1); });
    lbNext.addEventListener('click', e => { e.stopPropagation(); lbStep(1); });
    addEventListener('keydown', e => {
      if (!lbBox.classList.contains('open')) return;
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft') { lbStep(-1); return; }
      if (e.key === 'ArrowRight') { lbStep(1); return; }
      if (e.key === 'Tab') {
        const list = [lbX, lbPrev, lbNext, ...lbDots.children].filter(el => el && !el.hidden && el.offsetParent !== null);
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    /* велике фото в розділі «Чому ми» — теж у повний екран */
    $$('.why-img img').forEach(im => im.addEventListener('click', () =>
      openLightbox([{ src: im.currentSrc || im.src, alt: im.alt || '', cap: im.alt || '' }], 0)));
  }

  function selectSize(card, s) {
    const p = P[card.dataset.i];
    if (!p || !Object.prototype.hasOwnProperty.call(p.s, s)) return;
    $$('.sizes button', card).forEach(b => {
      const on = b.dataset.s === s;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const v = p.s[s];
    $('.price b', card).textContent = fmt(v);
    $('.price s', card).textContent = fmt(old(v, p.d));
  }

  box.addEventListener('click', e => {
    const card = e.target.closest('.p'); if (!card) return;
    const p = P[card.dataset.i], t = e.target;
    if (t.dataset.s) {
      selectSize(card, t.dataset.s);
    } else if (t.closest('.fav')) {
      const btn = t.closest('.fav');
      const on = !favs.has(p.f);
      if (on) favs.add(p.f); else favs.delete(p.f);
      saveFavs();
      btn.classList.toggle('on', on);
      btn.textContent = on ? '♥' : '♡';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', T(on ? 'fav_rm' : 'fav'));
      updateFavTab();
      if (activeFilter === 'fav') {
        card.classList.toggle('hide', !on);
        if (favEmpty) favEmpty.hidden = favs.size > 0;
      }
      burst(e.clientX, e.clientY, 18, true);
    } else if (t.closest('.buy')) {
      window.YS && YS.buy && YS.buy(card, e);
    } else if (t.closest('.p-img')) {
      const wrapImgs = $$('img', t.closest('.p-img'));
      const gallery = wrapImgs.map(im => ({ src: im.currentSrc || im.src, alt: im.alt || `${name(p)} — ${clr(p)}`, cap: im.alt || `${name(p)} — ${clr(p)}` }));
      const altIm = wrapImgs[1];
      const start = altIm && parseFloat(getComputedStyle(altIm).opacity) > .5 ? 1 : 0;
      openLightbox(gallery, start);
    }
  });

  /* filter */
  function filt(f) {
    activeFilter = f || 'all';
    $$('.tab').forEach(t => {
      const on = t.dataset.f === activeFilter;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    $$('.p', box).forEach(card => {
      const p = P[card.dataset.i];
      const show = matchesFilter(p, activeFilter);
      card.classList.toggle('hide', !show);
      if (show && activeFilter === 'tall') {
        const cur = $('.sizes .on', card);
        if (!cur || parseFloat(cur.dataset.s) < 3) {
          const tallKey = Object.keys(p.s).find(k => parseFloat(k) >= 3);
          if (tallKey) selectSize(card, tallKey);
        }
      }
    });
    if (favEmpty) favEmpty.hidden = !(activeFilter === 'fav' && favs.size === 0);
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => filt(t.dataset.f)));
  $$('.color,.cat').forEach(c => c.addEventListener('click', e => {
    e.preventDefault();
    filt(c.dataset.f);
    $('#shop').scrollIntoView({ behavior: 'smooth' });
  }));
  const favShowAll = $('#favShowAll');
  if (favShowAll) favShowAll.addEventListener('click', () => filt('all'));

  /* ================= MENU ================= */
  const burger = $('#burger'), menu = $('#menu'), header = $('header');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => {
    if (menu.classList.contains('open') && header && !header.contains(e.target)) setMenu(false);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  });

  /* ================= MARQUEE ================= */
  const marquee = () => { $('#mq').innerHTML = T('mq').split('|').map(x => `<span>${x}</span>`).join('').repeat(2); };
  marquee();

  /* ================= FAQ ================= */
  function syncFaqHeights() {
    $$('.q.open .a').forEach(a => { a.style.maxHeight = a.scrollHeight + 'px'; });
  }
  $$('.q button').forEach(b => b.addEventListener('click', () => {
    const q = b.parentElement, a = b.nextElementSibling;
    const open = !q.classList.contains('open');
    q.classList.toggle('open', open);
    b.setAttribute('aria-expanded', String(open));
    a.style.maxHeight = open ? a.scrollHeight + 'px' : 0;
  }));

  /* ================= CALLBACK FORM ================= */
  const cForm = $('#form'), cName = $('#cName'), cPhone = $('#cPhone'), cInterest = $('#cInterest');
  const cOk = $('#ok'), cOkWa = $('#okWa'), cOkAgain = $('#okAgain');
  bindPhoneMask(cPhone);
  const cRules = {
    cName: v => v.trim().length >= 2 || T('err_name'),
    cPhone: v => v.replace(/\D/g, '').length === 12 || T('err_phone')
  };
  function checkContact(id) {
    const f = $('#' + id); if (!f) return true;
    const res = cRules[id](f.value), wrap = f.closest('.fld');
    if (wrap) {
      wrap.classList.toggle('err', res !== true);
      const msg = $('.msg', wrap); if (msg) msg.textContent = res === true ? '' : res;
    }
    return res === true;
  }
  Object.keys(cRules).forEach(id => {
    const f = $('#' + id);
    if (f) f.addEventListener('input', () => { if (f.closest('.fld').classList.contains('err')) checkContact(id); });
  });
  let lastCallback = null;
  function syncCallbackWa() {
    if (!cOkWa || !lastCallback) return;
    const msg = `${T('ct_wa_intro')}\n${T('wa_order_name')}: ${lastCallback.name}\n${T('wa_order_phone')}: ${lastCallback.phone}\n${lastCallback.interest}`;
    cOkWa.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  }
  if (cForm) {
    cForm.addEventListener('submit', e => {
      e.preventDefault();
      const ok = Object.keys(cRules).map(checkContact).every(Boolean);
      if (!ok) {
        const first = $('.fld.err input', cForm); first && first.focus();
        cForm.classList.remove('shake'); void cForm.offsetWidth; cForm.classList.add('shake');
        return;
      }
      const entry = {
        date: new Date().toISOString(),
        name: cName.value.trim(),
        phone: cPhone.value,
        interest: cInterest ? cInterest.value : '',
        lang: window.I18N ? I18N.lang : 'uk'
      };
      lastCallback = entry;
      try {
        const all = JSON.parse(localStorage.getItem('yalynky-callbacks') || '[]');
        all.push(entry);
        localStorage.setItem('yalynky-callbacks', JSON.stringify(all));
      } catch (err) { }
      syncCallbackWa();
      cForm.style.display = 'none';
      cOk.style.display = 'block';
      const r = cOk.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + 20, 60);
    });
  }
  if (cOkAgain) cOkAgain.addEventListener('click', () => {
    cForm.reset();
    $$('.fld.err', cForm).forEach(w => { w.classList.remove('err'); const m = $('.msg', w); if (m) m.textContent = ''; });
    cOk.style.display = 'none';
    cForm.style.display = 'grid';
    cName && cName.focus();
  });

  /* ================= COUNTDOWN ================= */
  const cd = ['cdD', 'cdH', 'cdM', 'cdS'].map(id => document.getElementById(id));
  const cdBoxes = $('.cd-boxes'), cdEyebrow = $('#cdEyebrow'), cdTitle = $('#cdTitle');
  const z = n => String(n).padStart(2, '0');
  function syncCountdownCopy() {
    const now = new Date();
    const m = now.getMonth(), d = now.getDate();
    if (m === 0 && d <= 7) {
      if (cdEyebrow) cdEyebrow.textContent = T('cd_ny_eyebrow');
      if (cdTitle) cdTitle.textContent = T('cd_ny_title');
      if (cdBoxes) cdBoxes.hidden = true;
      return false;
    }
    const offSeason = m < 10;
    if (cdEyebrow) cdEyebrow.textContent = T(offSeason ? 'cd_eyebrow_off' : 'cd_eyebrow');
    if (cdTitle) cdTitle.textContent = T(offSeason ? 'cd_title_off' : 'cd_title');
    if (cdBoxes) cdBoxes.hidden = false;
    return true;
  }
  function tick() {
    if (!syncCountdownCopy()) return;
    const now = new Date(), d = new Date(now.getFullYear() + 1, 0, 1) - now;
    const v = [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60];
    v.forEach((x, i) => { const s = z(Math.max(0, x)); if (cd[i] && cd[i].textContent !== s) cd[i].textContent = s; });
  }
  tick(); setInterval(tick, 1000);

  /* ================= GARLAND ================= */
  let lastGarlandW = 0;
  function garland() {
    const w = innerWidth;
    lastGarlandW = w;
    const step = isPhoneNow() ? 54 : 70, n = Math.ceil(w / step) + 1;
    const cols = ['#ffd45e', '#ff4d5e', '#5ee08a', '#6ab7ff', '#fff4dc'];
    let path = 'M0,6 ', b = '';
    for (let i = 0; i < n; i++) {
      const x = i * step; path += `Q${x + step / 2},30 ${x + step},6 `;
      const c = cols[i % 5];
      b += `<rect x="${x + step / 2 - 2}" y="17" width="4" height="5" fill="#2c4a33"/><ellipse class="bulb" cx="${x + step / 2}" cy="28" rx="5" ry="7.5" fill="${c}" style="animation-delay:${(i % 3) * .6}s"/>`;
    }
    $('#garland').innerHTML = `<svg viewBox="0 0 ${n * step} 44" preserveAspectRatio="xMinYMin slice"><path d="${path}" fill="none" stroke="#1f3a27" stroke-width="2"/>${b}</svg>`;
  }
  garland();

  /* ================= REVEAL + COUNTERS ================= */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .1, rootMargin: '0px 0px -30px 0px' });
  $$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 4) * .07 + 's'; io.observe(el); });

  let countersDone = false;
  function formatCounters() {
    $$('[data-count]').forEach(el => {
      const to = +el.dataset.count;
      el.textContent = fmtNum(to) + (to > 1000 ? '+' : '');
    });
  }
  function counters() {
    if (reduce) { countersDone = true; formatCounters(); return; }
    $$('[data-count]').forEach(el => {
      const to = +el.dataset.count; let t0;
      const step = ts => {
        t0 = t0 || ts;
        const k = Math.min((ts - t0) / 1800, 1);
        el.textContent = fmtNum(Math.floor(to * (1 - Math.pow(1 - k, 3)))) + (to > 1000 ? '+' : '');
        if (k < 1) requestAnimationFrame(step);
        else { el.textContent = fmtNum(to) + (to > 1000 ? '+' : ''); countersDone = true; }
      };
      requestAnimationFrame(step);
    });
  }

  /* ================= HEADLINE SPLIT + PRELOADER ================= */
  let splitH1 = () => { };
  (function () {
    const h = $('#h1'); let k = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return; if (/^\s+$/.test(w)) { frag.append(' '); return; }
          const ws = document.createElement('span'); ws.className = 'w';
          [...w].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.animationDelay = (.1 + k++ * .03) + 's'; ws.append(s); });
          frag.append(ws);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(h);
    splitH1 = () => { k = 0; walk(h); };
    let done = false;
    const go = () => {
      if (done) return; done = true;
      $('#pre').classList.add('out'); document.body.classList.add('loaded');
      setTimeout(counters, 500);
      const st = $('#stage').getBoundingClientRect();
      setTimeout(() => burst(st.left + st.width / 2, st.top + st.height * .15, isPhoneNow() ? 40 : 80), 900);
    };
    const start = performance.now();
    const ready = () => setTimeout(go, Math.max(0, 900 - (performance.now() - start)));
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
    setTimeout(go, 2500);
  })();

  /* ================= FX: sparks + cursor trail (delta-time) ================= */
  const fx = $('#fx'), fc = fx.getContext('2d');
  let FP = [], fxRun = false, fxLast = 0;
  const fxSize = () => { fx.width = innerWidth; fx.height = innerHeight; };
  fxSize();
  const SPR = ['255,226,160', '255,250,240', '236,75,94', '90,230,140', '120,190,255'].map(c => {
    const s = document.createElement('canvas'); s.width = s.height = 32; const g = s.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.25, `rgba(${c},.8)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return s;
  });
  function kickFx() {
    if (!fxRun) { fxRun = true; fxLast = performance.now(); requestAnimationFrame(fxLoop); }
  }
  function burst(x, y, n = 40, small) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (small ? 2 : 3) + Math.random() * (small ? 3 : 6);
      FP.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, l: 1, d: .014 + Math.random() * .014, s: (small ? 10 : 14) + Math.random() * 12, k: Math.random() < .55 ? (Math.random() < .5 ? 0 : 1) : 2 + (Math.random() * 3 | 0), g: .1 });
    }
    if (FP.length > 600) FP.splice(0, FP.length - 600);
    kickFx();
  }
  window.burst = burst;
  function fxLoop(now) {
    const dt = Math.min(Math.max((now - fxLast) / 1000, 0), 0.05) * 60; // normalized to 60Hz steps
    fxLast = now;
    fc.clearRect(0, 0, fx.width, fx.height);
    fc.globalCompositeOperation = 'lighter';
    const damp = Math.pow(.97, dt);
    let alive = 0;
    for (const p of FP) {
      p.l -= p.d * dt; if (p.l <= 0) continue; alive++;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= damp;
      const s = p.s * p.l; fc.globalAlpha = p.l; fc.drawImage(SPR[p.k], p.x - s / 2, p.y - s / 2, s, s);
    }
    fc.globalAlpha = 1;
    if (alive) { if (FP.length > alive * 2) FP = FP.filter(p => p.l > 0); requestAnimationFrame(fxLoop); }
    else { FP = []; fxRun = false; fc.clearRect(0, 0, fx.width, fx.height); }
  }
  addEventListener('click', e => {
    if (e.target.closest('input,select,textarea,label,.sizes,.fav,.buy,.p-img,.why-img,#music,.light-btn,#burger,#cartBtn,.drawer,.cart-ov,.toast,.lang,.wa,.modal,.modal-ov,.lb,.lb-ov')) return;
    burst(e.clientX, e.clientY, isPhoneNow() ? 18 : 32);
  });
  if (canHover && !reduce) {
    let last = 0;
    addEventListener('mousemove', e => {
      const now = performance.now(); if (now - last < 24) return; last = now;
      FP.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5), vy: Math.random() * .8 + .2, l: 1, d: .035, s: 8 + Math.random() * 8, k: Math.random() < .5 ? 0 : 1, g: .02 });
      kickFx();
    }, { passive: true });
  }

  /* ================= SNOW (delta-time + adaptive count) ================= */
  let syncSnowCount = () => { };
  (function () {
    if (reduce) return;
    const c = $('#snow'), x = c.getContext('2d');
    let W, H, MX = -999, MY = -999, run = false, last = performance.now();
    const rs = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
    rs();
    const flake = document.createElement('canvas'); flake.width = flake.height = 16;
    const fg = flake.getContext('2d'), gr = fg.createRadialGradient(8, 8, 0, 8, 8, 8);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    fg.fillStyle = gr; fg.fillRect(0, 0, 16, 16);
    const F = [];
    const mk = () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 3.5 + 2, s: Math.random() * .7 + .35, w: Math.random() * 6.28, o: Math.random() * .5 + .4 });
    syncSnowCount = () => {
      rs();
      const target = isPhoneNow() ? 45 : 110;
      while (F.length < target) F.push(mk());
      if (F.length > target) F.length = target;
    };
    syncSnowCount();
    if (canHover) addEventListener('mousemove', e => { MX = e.clientX; MY = e.clientY; }, { passive: true });
    function loop(now) {
      if (document.hidden) { run = false; return; }
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05) * 60;
      last = now;
      x.clearRect(0, 0, W, H);
      for (const p of F) {
        p.y += p.s * dt; p.w += .012 * dt; p.x += Math.sin(p.w) * .45 * dt;
        const dx = p.x - MX, dy = p.y - MY, d2 = dx * dx + dy * dy;
        if (d2 < 9000) { const d = Math.sqrt(d2) || 1; p.x += dx / d * 2.5 * dt; p.y += dy / d * 1.5 * dt; }
        if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
        if (p.x > W + 8) p.x = -8;
        else if (p.x < -8) p.x = W + 8;
        x.globalAlpha = p.o; x.drawImage(flake, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      requestAnimationFrame(loop);
    }
    const kick = () => { if (!run && !document.hidden) { run = true; last = performance.now(); requestAnimationFrame(loop); } };
    document.addEventListener('visibilitychange', kick); kick();
  })();

  /* ================= DEBOUNCED RESIZE ================= */
  let resizeTimer;
  addEventListener('resize', () => {
    fxSize();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncSnowCount();
      if (Math.abs(innerWidth - lastGarlandW) > 10) garland();
      syncFaqHeights();
    }, 120);
  });

  /* ================= LIGHT BUTTON ================= */
  const lightBtnEl = $('#lightBtn'); let lit = false;
  const lightTxt = () => {
    lightBtnEl.textContent = T(lit ? 'light_off' : 'light_on');
    lightBtnEl.setAttribute('aria-pressed', String(lit));
  };
  lightTxt();
  lightBtnEl.addEventListener('click', () => {
    lit = !lit; window.YTree && window.YTree.setLit(lit);
    lightBtnEl.classList.toggle('on', lit); lightTxt();
    const r = $('#stage').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * .12, isPhoneNow() ? 50 : 100);
  });

  /* ================= SCROLL PROGRESS ================= */
  const prog = $('#progress'); let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { prog.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`; ticking = false; });
  }, { passive: true });

  /* ================= MAGNETIC BUTTONS (desktop) ================= */
  if (canHover && !reduce) $$('.hero .btn,.banner .btn').forEach(b => {
    b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; });
    b.addEventListener('mouseleave', () => b.style.transform = '');
  });

  /* ================= JINGLE BELLS (public domain), synthesized ================= */
  (function () {
    const b = $('#music'); let ac = null, playing = false, pausedByTab = false, timer = null;
    const F = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
    const song = 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4'.split(' ');
    function bell(fr, t, d) {
      if (!ac) return;
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = fr; o2.frequency.value = fr * 2.01;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + Math.max(d, .35) * 1.6);
      o.connect(g); o2.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + 2); o2.stop(t + 2);
    }
    function play() {
      if (!ac || !playing) return;
      let t = ac.currentTime + .1; const q = .26;
      for (const n of song) { const d = parseFloat(n.slice(1)) * q; bell(F[n[0]], t, d); t += d; }
      timer = setTimeout(() => { if (playing && !document.hidden) play(); }, (t - ac.currentTime) * 1000 + 400);
    }
    function stopAudio() {
      clearTimeout(timer); timer = null;
      if (ac) { try { ac.close(); } catch (e) { } ac = null; }
    }
    function startAudio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ac = new AC();
        if (ac.state === 'suspended' && ac.resume) ac.resume().catch(() => { });
        play();
        return true;
      } catch (e) { ac = null; return false; }
    }
    b.addEventListener('click', () => {
      if (playing) {
        playing = false; pausedByTab = false;
        b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
        stopAudio();
      } else {
        playing = startAudio();
        b.classList.toggle('on', playing);
        b.setAttribute('aria-pressed', String(playing));
        if (playing) { const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 30); }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (!playing) return;
      if (document.hidden) { pausedByTab = true; stopAudio(); }
      else if (pausedByTab) { pausedByTab = false; startAudio(); }
    });
  })();

  /* ================= OFFER MODAL ================= */
  (function () {
    const btn = $('#offerBtn'), modal = $('#offerModal'), ov = $('#offerOv'), x = $('#offerClose');
    if (!btn || !modal || !ov) return;
    let lastFocus = null;
    const focusables = () => $$('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])', modal).filter(el => el.offsetParent !== null);
    function open() {
      lastFocus = document.activeElement;
      modal.classList.add('open'); ov.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('lock');
      setTimeout(() => x && x.focus({ preventScroll: true }), 40);
    }
    function close() {
      if (!modal.classList.contains('open')) return;
      modal.classList.remove('open'); ov.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      const dr = $('#drawer');
      if (!dr || !dr.classList.contains('open')) document.documentElement.classList.remove('lock');
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    }
    btn.addEventListener('click', open);
    ov.addEventListener('click', close);
    x && x.addEventListener('click', close);
    addEventListener('keydown', e => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        const list = focusables(); if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  })();

  /* ================= WHATSAPP / MESSENGERS ================= */
  const waLinks = () => $$('#wa,.wa-link').forEach(a => { a.href = `https://wa.me/${WA}?text=${encodeURIComponent(T('wa_msg'))}`; });
  waLinks();

  /* ================= LANGUAGE CHANGE ================= */
  if (window.I18N) I18N.on(() => {
    renderProducts(); marquee(); lightTxt(); waLinks(); splitH1(); syncFaqHeights(); syncCountdownCopy(); syncCallbackWa();
    if (countersDone) formatCounters();
    Object.keys(cRules).forEach(id => { const f = $('#' + id); if (f && f.closest('.fld').classList.contains('err')) checkContact(id); });
    setMenu(false);
  });

  /* shared with cart.js */
  window.YS = { P, IMG, fmt, fmtNum, old, burst, isPhoneNow, reduce, name, clr, T, WA, maskPhone, bindPhoneMask };
})();
