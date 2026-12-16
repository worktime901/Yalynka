/* Yalynky Shop — cart: gift-wrap animation, drawer, checkout (bank transfer).
   Uses window.YS (products & helpers) exposed by main.js. */
(function () {
  'use strict';
  const YS = window.YS; if (!YS) return;
  const { P, IMG, fmt, old, burst, isPhoneNow, reduce, name, clr, T, WA, bindPhoneMask } = YS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  const cartBtn = $('#cartBtn'), cartN = $('#cartN'), toast = $('#toast');
  const drawer = $('#drawer'), ov = $('#cartOv');

  /* ================= STATE ================= */
  const LS = 'yalynky-cart-v1';
  const idxByCode = code => P.findIndex(p => p.f === code);
  let items = [];
  try {
    const raw = JSON.parse(localStorage.getItem(LS)) || [];
    if (Array.isArray(raw)) {
      items = raw.map(it => {
        if (!it || typeof it !== 'object') return null;
        const idx = typeof it.code === 'string' ? idxByCode(it.code) : (Number.isInteger(it.i) && P[it.i] ? it.i : -1);
        if (idx < 0 || !P[idx] || !hasOwn(P[idx].s, it.size) || !(it.qty > 0)) return null;
        const code = P[idx].f;
        return { id: code + '|' + it.size, code, i: idx, size: String(it.size), qty: Math.min(99, it.qty | 0) };
      }).filter(Boolean);
    }
  } catch (e) { items = []; }

  const save = () => {
    try { localStorage.setItem(LS, JSON.stringify(items.map(({ code, size, qty }) => ({ code, size, qty })))); } catch (e) { }
  };
  const unit = it => P[it.i].s[it.size];
  const count = () => items.reduce((a, b) => a + b.qty, 0);
  const total = () => items.reduce((a, b) => a + unit(b) * b.qty, 0);
  const saved = () => items.reduce((a, b) => a + (old(unit(b), P[b.i].d) - unit(b)) * b.qty, 0);
  const hasGift = () => items.some(it => parseFloat(it.size) >= 2.1);

  function badge(pop) {
    const n = count();
    cartN.textContent = n > 99 ? '99+' : n;
    cartN.classList.toggle('zero', !n);
    if (pop) { cartN.classList.remove('pop'); void cartN.offsetWidth; cartN.classList.add('pop'); }
  }
  function add(i, size) {
    const code = P[i].f, id = code + '|' + size, f = items.find(x => x.id === id);
    if (f) f.qty = Math.min(99, f.qty + 1); else items.push({ id, code, i, size, qty: 1 });
    save(); render();
  }

  /* ================= GIFT-WRAP EFFECT ================= */
  let bowSeq = 0;
  function makeBow() {
    const gid = 'bow-g-' + (++bowSeq);
    return `<svg class="bow" viewBox="0 0 120 84" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6273"/><stop offset=".55" stop-color="#d42a3e"/><stop offset="1" stop-color="#8e0f24"/></linearGradient></defs>
<path d="M57 44 L42 80 L51 74 L56 83 L62 46Z" fill="#a3172c"/><path d="M63 44 L78 80 L69 74 L64 83 L58 46Z" fill="#b81b31"/>
<path d="M60 40 C40 6 4 10 12 34 C18 52 46 48 60 40Z" fill="url(#${gid})"/><path d="M60 40 C80 6 116 10 108 34 C102 52 74 48 60 40Z" fill="url(#${gid})"/>
<path d="M22 26 C30 16 44 20 52 34" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M98 26 C90 16 76 20 68 34" stroke="rgba(255,255,255,.3)" stroke-width="3" fill="none" stroke-linecap="round"/>
<rect x="51" y="31" width="18" height="18" rx="6" fill="#c41e3a" stroke="#8e0f24" stroke-width="2"/></svg>`;
  }
  function wrap(card, done) {
    const box = $('.p-img', card);
    const prev = $('.wrapfx', box); if (prev) prev.remove();
    if (reduce) return done();
    const w = document.createElement('div'); w.className = 'wrapfx';
    w.innerHTML = `<i class="rb-v"></i><i class="rb-h"></i>${makeBow()}<span class="wr-txt">${esc(T('wrap_txt'))}</span>`;
    box.append(w); card.classList.add('wrapping');
    setTimeout(() => {
      const bow = $('.bow', w);
      if (bow) { const r = bow.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, isPhoneNow() ? 28 : 46, true); }
    }, 560);
    setTimeout(done, 420);
    setTimeout(() => w.classList.add('out'), 1700);
    setTimeout(() => { w.remove(); if (!$('.wrapfx', box)) card.classList.remove('wrapping'); }, 2200);
  }

  function catchFx() {
    const cr = cartBtn.getBoundingClientRect();
    if (!reduce && cartBtn.animate) {
      cartBtn.animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.34) rotate(-12deg)', offset: .22 },
        { transform: 'scale(.88) rotate(7deg)', offset: .48 }, { transform: 'scale(1.08) rotate(-3deg)', offset: .74 }, { transform: 'scale(1)' }
      ], { duration: 700, easing: 'ease-out' });
      const rp = document.createElement('span'); rp.className = 'ripple'; cartBtn.append(rp);
      rp.addEventListener('animationend', () => rp.remove());
      const p1 = document.createElement('span'); p1.className = 'plus1'; p1.textContent = '+1';
      p1.style.left = (cr.left + cr.width / 2) + 'px'; p1.style.top = cr.bottom + 'px';
      document.body.append(p1); p1.addEventListener('animationend', () => p1.remove());
    }
    burst(cr.left + cr.width / 2, cr.top + cr.height / 2, isPhoneNow() ? 22 : 36, true);
  }

  function showToast(txt) {
    toast.innerHTML = `<span>🎄 ${esc(txt)} — ${esc(T('toast_in'))}</span><button type="button" id="toastOpen">${esc(T('toast_open'))}</button>`;
    toast.classList.add('show'); clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 3200);
  }
  toast.addEventListener('click', e => { if (e.target.closest('#toastOpen')) { toast.classList.remove('show'); open(); } });

  // called from the product grid (main.js)
  YS.buy = function (card, e) {
    const i = +card.dataset.i, p = P[i], btn = e.target.closest('.buy');
    const size = $('.sizes .on', card).dataset.s;
    btn.classList.add('added'); btn.textContent = T('added');
    clearTimeout(btn._t); btn._t = setTimeout(() => { btn.classList.remove('added'); btn.textContent = T('buy'); }, 1600);
    // Add immediately so opening the cart right away always shows the item
    add(i, size); badge(true);
    burst(e.clientX, e.clientY, isPhoneNow() ? 14 : 24, true);
    wrap(card, () => { catchFx(); showToast(`${name(p)} ${size} ${T('m')}`); });
  };

  /* ================= DRAWER ================= */
  let view = 'cart', lastFocus = null, lastOrder = null;
  const views = { cart: $('#vCart'), check: $('#vCheck'), done: $('#vDone') };
  const focusables = () => $$('button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', drawer).filter(el => el.offsetParent !== null);

  function lock(on) {
    const sb = innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.toggle('lock', on);
    document.body.style.paddingRight = on && sb > 0 ? sb + 'px' : '';
  }
  function open() {
    if (drawer.classList.contains('open')) return;
    lastFocus = document.activeElement;
    setView('cart');
    drawer.classList.add('open'); ov.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false'); lock(true);
    setTimeout(() => $('#drClose').focus({ preventScroll: true }), 50);
  }
  function close() {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open'); ov.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true'); drawer.style.transform = '';
    const offer = $('#offerModal');
    if (!offer || !offer.classList.contains('open')) lock(false);
    clearErrors();
    if (view === 'done') setView('cart');
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  YS.openCart = open;
  cartBtn.addEventListener('click', open);
  ov.addEventListener('click', close);
  $('#drClose').addEventListener('click', close);
  addEventListener('keydown', e => {
    if (!drawer.classList.contains('open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const list = focusables(); if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function setView(v) {
    view = v;
    Object.entries(views).forEach(([k, el]) => el.classList.toggle('on', k === v));
    $('#drTitle').textContent = T(v === 'check' ? 'check_title' : v === 'done' ? 'done_title' : 'cart_title');
    $('#drBody').scrollTop = 0;
    render();
  }

  const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v7M14 10v7"/></svg>';
  function render() { renderList(); renderFoot(); }
  function renderList() {
    const list = $('#items');
    list.innerHTML = items.map(it => {
      const p = P[it.i];
      return `<div class="it" data-id="${esc(it.id)}">
  <img src="${IMG(p.f)}" alt="" loading="lazy">
  <div class="it-info"><b>${esc(name(p))}</b><span>${esc(clr(p))} · ${esc(it.size)} ${esc(T('m'))} · ${esc(fmt(unit(it)))}</span>
   <div class="it-row"><div class="qty"><button type="button" data-a="dec" aria-label="${esc(T('less'))}">−</button><output>${it.qty}</output><button type="button" data-a="inc" aria-label="${esc(T('more_q'))}">+</button></div><strong>${esc(fmt(unit(it) * it.qty))}</strong></div></div>
  <button type="button" class="it-del" data-a="del" aria-label="${esc(T('del'))}">${TRASH}</button></div>`;
    }).join('');
    $('#empty').hidden = !!items.length;
    const g = $('#gift');
    g.hidden = !items.length;
    g.className = 'gift' + (hasGift() ? ' ok' : '');
    g.innerHTML = '🎁 <span>' + T(hasGift() ? 'gift_ok' : 'gift_hint') + '</span>';
  }
  function renderFoot() {
    badge(false);
    const n = count();
    $('#drCount').textContent = n ? `${n} ${I18N.plural(n, 'items_forms')}` : '';
    const foot = $('#drFoot');
    if (view === 'done') { foot.innerHTML = `<button type="button" class="btn btn-red wide" data-go="shop">${esc(T('btn_continue'))}</button>`; return; }
    if (!items.length) { foot.innerHTML = `<button type="button" class="btn btn-red wide" data-go="shop">${esc(T('btn_catalog'))}</button>`; if (view === 'check') setView('cart'); return; }
    foot.innerHTML = `
      <div class="sum-row"><span>${esc(T('s_items'))} (${n})</span><span>${esc(fmt(total() + saved()))}</span></div>
      <div class="sum-row save"><span>${esc(T('s_disc'))}</span><span>−${esc(fmt(saved()))}</span></div>
      <div class="sum-row"><span>${esc(T('s_deliv'))}</span><span>${esc(T('s_deliv_v'))}</span></div>
      <div class="sum-row tot"><span>${esc(T('s_total'))}</span><b>${esc(fmt(total()))}</b></div>
      ${view === 'cart'
        ? `<button type="button" class="btn btn-red wide" data-go="check">${esc(T('btn_checkout'))}</button>`
        : `<button type="submit" form="orderForm" class="btn btn-red wide" id="orderBtn">${esc(T('btn_confirm'))}</button><button type="button" class="back" data-go="cart">${esc(T('btn_back'))}</button>`}`;
  }

  // list actions
  $('#items').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const row = b.closest('.it');
    if (!row || row.dataset.removing) return;
    const it = items.find(x => x.id === row.dataset.id); if (!it) return;
    const a = b.dataset.a;
    if (a === 'inc') { it.qty = Math.min(99, it.qty + 1); }
    else if (a === 'dec' && it.qty > 1) { it.qty--; }
    else if (a === 'dec' || a === 'del') {
      row.dataset.removing = '1';
      row.style.height = row.offsetHeight + 'px'; row.classList.add('out');
      requestAnimationFrame(() => { row.style.height = '0px'; });
      setTimeout(() => { items = items.filter(x => x !== it); save(); render(); }, 380);
      return;
    }
    save();
    const o = $('output', row); o.textContent = it.qty; o.classList.remove('bump'); void o.offsetWidth; o.classList.add('bump');
    $('strong', row).textContent = fmt(unit(it) * it.qty);
    renderFoot();
  });

  // footer / misc navigation
  drawer.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (!g) return;
    const to = g.dataset.go;
    if (to === 'shop') { close(); setTimeout(() => $('#shop').scrollIntoView({ behavior: 'smooth' }), 250); }
    else setView(to);
  });

  /* ================= CHECKOUT ================= */
  const form = $('#orderForm'), phone = $('#oPhone');
  bindPhoneMask(phone);

  const rules = {
    oName: v => v.trim().length >= 2 || T('err_name'),
    oPhone: v => v.replace(/\D/g, '').length === 12 || T('err_phone'),
    oCity: v => v.trim().length >= 2 || T('err_city'),
    oBranch: v => v.trim().length >= 1 || T('err_branch')
  };
  function check(id) {
    const f = $('#' + id), res = rules[id](f.value), wrap = f.closest('.fld');
    wrap.classList.toggle('err', res !== true);
    $('.msg', wrap).textContent = res === true ? '' : res;
    return res === true;
  }
  function clearErrors() {
    $$('.fld.err', form).forEach(w => { w.classList.remove('err'); const m = $('.msg', w); if (m) m.textContent = ''; });
  }
  Object.keys(rules).forEach(id => $('#' + id).addEventListener('input', () => { if ($('#' + id).closest('.fld').classList.contains('err')) check(id); }));

  function buildWaOrderUrl(o) {
    const lines = [
      `🎄 ${T('wa_order_title')} ${o.id}`,
      ...o.items.map(it => `• ${it.name} — ${it.size} ${T('m')} × ${it.qty} = ${fmt(it.price * it.qty)}`),
      o.gift ? `🎁 ${T('wa_order_gift')}: ${T('wa_order_gift_v')}` : '',
      `${T('wa_order_total')}: ${fmt(o.total)}`,
      '',
      `${T('wa_order_name')}: ${o.name}`,
      `${T('wa_order_phone')}: ${o.phone}`,
      `${T('wa_order_deliv')}: ${o.city}, ${o.branch}`,
      `${T('wa_order_pay')}: ${T('pay1')}`,
      o.comment ? `${T('wa_order_comment')}: ${o.comment}` : ''
    ].filter(Boolean);
    return `https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`;
  }
  function syncDoneUI() {
    if (!lastOrder) return;
    $('#doneName').textContent = lastOrder.name.split(' ')[0];
    $('#doneId').textContent = lastOrder.id;
    $('#doneTotal').textContent = fmt(lastOrder.total);
    const dp = $('#donePay'); if (dp) dp.textContent = T('pay1');
    const wa = $('#doneWa'); if (wa) wa.href = buildWaOrderUrl(lastOrder);
  }

  // Copy order id button
  const doneCopy = $('#doneCopy');
  if (doneCopy) {
    doneCopy.addEventListener('click', () => {
      if (!lastOrder) return;
      const done = () => {
        doneCopy.textContent = T('done_copied');
        clearTimeout(doneCopy._t);
        doneCopy._t = setTimeout(() => { doneCopy.textContent = T('done_copy'); }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastOrder.id).then(done).catch(() => {
          const ta = document.createElement('textarea'); ta.value = lastOrder.id; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done();
        });
      } else {
        const ta = document.createElement('textarea'); ta.value = lastOrder.id; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.append(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); done();
      }
    });
  }

  // Hook for real order delivery (set window.YS_ORDER_ENDPOINT to a POST API / Worker URL). Always saves locally too.
  function sendOrder(order) {
    const saveLocal = () => {
      try {
        const all = JSON.parse(localStorage.getItem('yalynky-orders') || '[]');
        all.push(order);
        localStorage.setItem('yalynky-orders', JSON.stringify(all));
      } catch (e) { }
    };
    const ep = window.YS_ORDER_ENDPOINT;
    if (ep) {
      return fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      }).catch(() => null).then(() => { saveLocal(); return order; });
    }
    return new Promise(res => setTimeout(() => { saveLocal(); res(order); }, 650));
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);
    if (!ok) {
      const first = $('.fld.err input', form); first && first.focus();
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      return;
    }
    const btn = $('#orderBtn'); if (btn) { btn.disabled = true; btn.innerHTML = '<i class="spin"></i> ' + esc(T('sending')); }
    const order = {
      id: 'YS-' + Date.now().toString().slice(-6),
      date: new Date().toISOString(),
      name: $('#oName').value.trim(),
      phone: phone.value,
      city: $('#oCity').value.trim(),
      branch: $('#oBranch').value.trim(),
      payMethod: 'bank_transfer',
      pay: T('pay1'),
      comment: $('#oComment').value.trim(),
      lang: I18N.lang,
      items: items.map(it => ({ code: it.code, name: name(P[it.i]) + ' (' + clr(P[it.i]) + ')', size: it.size, qty: it.qty, price: unit(it) })),
      total: total(),
      gift: hasGift()
    };
    sendOrder(order).then(o => {
      lastOrder = o;
      items = []; save(); form.reset(); clearErrors();
      syncDoneUI();
      setView('done');
      const r = drawer.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height * .3, isPhoneNow() ? 60 : 110);
    });
  });

  /* ================= SWIPE DOWN TO CLOSE (phones) ================= */
  (function () {
    let y0 = null, dy = 0;
    const grab = $('#drGrab');
    grab.addEventListener('pointerdown', e => { if (innerWidth > 640 || e.target.closest('button')) return; y0 = e.clientY; dy = 0; drawer.classList.add('drag'); grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); drawer.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 === null) return; drawer.classList.remove('drag'); y0 = null; if (dy > 110) close(); else drawer.style.transform = ''; };
    grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  })();

  if (window.I18N) I18N.on(() => {
    setView(view);
    syncDoneUI();
    if (doneCopy) doneCopy.textContent = T('done_copy');
    toast.classList.remove('show'); toast.innerHTML = '';
    Object.keys(rules).forEach(id => { if ($('#' + id).closest('.fld').classList.contains('err')) check(id); });
    $$('.buy.added').forEach(b => { b.textContent = T('added'); });
  });

  render();
})();
