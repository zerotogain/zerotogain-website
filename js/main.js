/* Zero To Gain Education — site interactions & animations */
(function () {
  var doc = document, root = doc.documentElement;
  /* Google Sheet reviews: paste the Apps Script Web app URL (ends with /exec) here.
     Empty = reviews are only emailed (FormSubmit) and the review wall stays hidden. */
  var REVIEWS_API = 'https://script.google.com/macros/s/AKfycbzbYChEe8ZJFAT1KHwKMDArpwuu3S7T5g5ZCSjCmFYlb7pmHpYBdoRi-nMfQimIn8W60w/exec';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header shadow + back-to-top */
  var header = doc.querySelector('.header'), topBtn = doc.querySelector('.fab .top');
  function onScroll() {
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('scrolled', y > 10);
    if (topBtn) topBtn.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (topBtn) topBtn.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* mobile menu */
  var burger = doc.querySelector('.burger'), shade = doc.querySelector('.menu-shade');
  function closeMenu() { root.classList.remove('menu-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  if (burger) burger.addEventListener('click', function () {
    var open = root.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  if (shade) shade.addEventListener('click', closeMenu);
  doc.querySelectorAll('.nav li.has-dd > a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (window.innerWidth <= 1024) { e.preventDefault(); a.parentNode.classList.toggle('open'); }
    });
  });
  doc.querySelectorAll('.nav .dropdown a').forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* ticker: speed proportional to length, tap to pause.
     Text comes from js/notice.js (one file for every page); the text in the HTML is the fallback. */
  var tick = doc.querySelector('.ticker__move');
  function tickSpeed() { var w = tick.scrollWidth / 2; tick.style.setProperty('--tick-dur', Math.max(18, w / 70) + 's'); }
  function applyNotice() {
    var N = window.ZTG_NOTICE; if (!N) return;
    var lang = root.getAttribute('lang') || 'bn';
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    var items = [];
    (N.special || []).forEach(function (x) {
      if (x && x[lang] && (!x.from || today >= x.from) && (!x.to || today <= x.to)) items.push(String(x[lang]));
    });
    var normal = ((N.normal || {})[lang] || []).map(String);
    items = items.filter(function (t) { return t.trim(); });
    normal = normal.filter(function (t) { return t.trim(); });
    var hot = items.slice(); /* special notices are highlighted */
    if (!items.length) items = normal;
    else if (N.keepNormal !== false && normal.length) {
      /* special notice repeats before every normal one */
      var sp0 = items, mix = [];
      for (var i = 0; i < Math.max(normal.length, sp0.length); i++) { mix.push(sp0[i % sp0.length]); if (normal[i]) mix.push(normal[i]); }
      items = mix;
    }
    if (!items.length) return;
    tick.textContent = '';
    items.concat(items).forEach(function (t) {
      var sp = doc.createElement('span'); sp.className = 'ticker__item';
      if (hot.indexOf(t) > -1) { var h = doc.createElement('span'); h.className = 'ticker__hot'; h.textContent = t; sp.appendChild(h); tick.appendChild(sp); return; }
      t.split(/(কাউন্সেলিং)/).forEach(function (part) {
        if (part === 'কাউন্সেলিং') { var b = doc.createElement('span'); b.className = 'bnx'; b.textContent = part; sp.appendChild(b); }
        else if (part) sp.appendChild(doc.createTextNode(part));
      });
      tick.appendChild(sp);
    });
    tickSpeed();
  }
  if (tick) {
    tickSpeed();
    var tk = doc.querySelector('.ticker'); tk.addEventListener('click', function () { tk.classList.toggle('paused'); });
    var me = doc.querySelector('script[src*="js/main.js"]');
    if (me) {
      var ns = doc.createElement('script');
      ns.src = me.getAttribute('src').replace(/main\.js.*$/, 'notice.js') + '?v=' + Math.floor(Date.now() / 600000);
      ns.onload = applyNotice; doc.head.appendChild(ns);
    }
  }

  /* reveal on scroll */
  var els = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el, i) {
      var d = el.getAttribute('data-d'); if (d) el.style.transitionDelay = d + 'ms';
      io.observe(el);
    });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  /* flip word cards on tap + soft "tun" chime + Japanese pronunciation */
  var actx = null;
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      var now = actx.currentTime;
      [[880, 0, .22], [1318.5, .07, .16]].forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, now + n[1]);
        g.gain.exponentialRampToValueAtTime(n[2], now + n[1] + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + 0.9);
        o.connect(g); g.connect(actx.destination); o.start(now + n[1]); o.stop(now + n[1] + 1);
      });
    } catch (e) {}
  }
  function say(text) {
    try {
      if (!('speechSynthesis' in window) || !text) return;
      var vs = speechSynthesis.getVoices(), v = null;
      for (var i = 0; i < vs.length; i++) if (/^ja/i.test(vs[i].lang)) { v = vs[i]; break; }
      if (!v && vs.length) return; /* no Japanese voice on this device: chime only */
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = 0.85; if (v) u.voice = v;
      setTimeout(function () { speechSynthesis.speak(u); }, 250);
    } catch (e) {}
  }
  function flip(w) {
    var on = w.classList.toggle('flip'); chime();
    if (on) { var jp = w.querySelector('.jp'); say(jp && jp.textContent); }
  }
  doc.querySelectorAll('.word').forEach(function (w) {
    w.addEventListener('click', function () { flip(w); });
    w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(w); } });
  });

  /* country tabs (Japan / China) on the study page */
  var tabs = doc.querySelectorAll('.ctab');
  function showTab(name, scroll) {
    var found = false;
    tabs.forEach(function (tb) { var on = tb.getAttribute('data-tab') === name; if (on) found = true; tb.classList.toggle('on', on); tb.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (!found) return false;
    doc.querySelectorAll('.tabpanel').forEach(function (p) {
      var on = p.getAttribute('data-panel') === name; p.classList.toggle('on', on);
      if (on) p.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    });
    var sel = doc.querySelector('#study-form select[name="Interested in"]');
    if (sel && !sel.value) { for (var i = 0; i < sel.options.length; i++) { if ((name === 'china' && /🇨🇳/.test(sel.options[i].text)) || (name === 'japan' && /🇯🇵/.test(sel.options[i].text)) || (name === 'job' && /💼/.test(sel.options[i].text))) { sel.selectedIndex = i; break; } } }
    if (scroll) { var w = doc.querySelector('.ctabs-wrap'); if (w) window.scrollTo({ top: w.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' }); }
    return true;
  }
  if (tabs.length) {
    tabs.forEach(function (tb) { tb.addEventListener('click', function (e) { e.preventDefault(); var n = tb.getAttribute('data-tab'); showTab(n); if (history.replaceState) history.replaceState(null, '', '#' + n); }); });
    function fromHash() {
      var first = tabs[0].getAttribute('data-tab');
      var h = (location.hash || '').slice(1); if (!h) { showTab(first); return; }
      if (showTab(h, true)) return;
      var el = doc.getElementById(h), p = el && el.closest && el.closest('.tabpanel');
      showTab(p ? p.getAttribute('data-panel') : first);
      if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth' }); }, 60);
    }
    fromHash(); window.addEventListener('hashchange', fromHash);
  }

  /* floating kana in hero / page heroes */
  var kana = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん日本語夢学友桜';
  doc.querySelectorAll('.kana-bg').forEach(function (box) {
    var n = window.innerWidth < 700 ? 10 : 22;
    for (var i = 0; i < n; i++) {
      var s = doc.createElement('span');
      s.textContent = kana.charAt(Math.floor(Math.random() * kana.length));
      s.style.left = (Math.random() * 100) + '%';
      s.style.top = (Math.random() * 100) + '%';
      s.style.fontSize = (22 + Math.random() * 46) + 'px';
      s.style.animationDuration = (10 + Math.random() * 14) + 's';
      s.style.animationDelay = (-Math.random() * 14) + 's';
      s.style.animationDirection = Math.random() > .5 ? 'alternate' : 'alternate-reverse';
      box.appendChild(s);
    }
  });

  /* WhatsApp tip bubble */
  var tip = doc.querySelector('.wa-tip');
  if (tip) {
    setTimeout(function () { tip.classList.add('show'); }, 6000);
    setTimeout(function () { tip.classList.remove('show'); }, 14000);
  }

  /* forms: friendly submit state + "send on WhatsApp" with the filled details */
  doc.querySelectorAll('form.admission').forEach(function (form) {
    form.addEventListener('submit', function () {
      var b = form.querySelector('button[type=submit]');
      if (b) { b.disabled = true; b.textContent = b.getAttribute('data-sending') || '...'; }
    });
    var ws = form.querySelector('.wa-send');
    if (ws) ws.addEventListener('click', function () {
      if (!form.reportValidity()) return;
      var lines = ['Zero To Gain Education — ' + (form.querySelector('h3') ? form.querySelector('h3').textContent.replace(/^[^A-Za-z0-9\u0980-\u09FF\u3040-\u9FFF]+/, '').trim() : '')], seen = {};
      form.querySelectorAll('input,select,textarea').forEach(function (el) {
        if (!el.name || el.name.charAt(0) === '_' || el.type === 'hidden' || seen[el.name + el.value] || ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) || !String(el.value).trim()) return;
        seen[el.name + el.value] = 1;
        var f = el.closest('.field'), lb = f && (f.querySelector('label[for]') || f.querySelector('.flabel'));
        lines.push('• ' + (lb ? lb.textContent.replace(/\*/g, '').trim() : el.name) + ': ' + String(el.value).trim());
      });
      window.open('https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  });

  /* alphabet page: tap a letter to hear it, practice mode hides the reading */
  var kcells = doc.querySelectorAll('.kcell[data-say]');
  if (kcells.length) {
    var synth = window.speechSynthesis, jaVoice = null;
    function pickVoice() { if (!synth) return; var vs = synth.getVoices(); for (var i = 0; i < vs.length; i++) { if (/^ja/i.test(vs[i].lang)) { jaVoice = vs[i]; break; } } }
    pickVoice(); if (synth && 'onvoiceschanged' in synth) synth.onvoiceschanged = pickVoice;
    kcells.forEach(function (c) {
      c.addEventListener('click', function () {
        c.classList.add('show', 'tap'); setTimeout(function () { c.classList.remove('tap'); }, 450);
        if (!synth || !window.SpeechSynthesisUtterance) return;
        synth.cancel();
        var ut = new SpeechSynthesisUtterance(c.getAttribute('data-say')); ut.lang = 'ja-JP'; ut.rate = 0.8; if (jaVoice) ut.voice = jaVoice;
        synth.speak(ut);
      });
    });
    var pr = doc.getElementById('kpractice');
    if (pr) pr.addEventListener('click', function () {
      var on = root.classList.toggle('kana-practice');
      pr.setAttribute('aria-pressed', on ? 'true' : 'false'); pr.textContent = pr.getAttribute(on ? 'data-on' : 'data-off');
      kcells.forEach(function (c) { c.classList.remove('show'); });
    });
  }

  /* kana quiz */
  var qb = doc.getElementById('quizbox');
  if (qb) {
    var Q = JSON.parse(qb.getAttribute('data-q')), TX = JSON.parse(qb.getAttribute('data-t'));
    var set = 'h', order = [], qi = 0, score = 0;
    var el = function (id) { return doc.getElementById(id); };
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function say(s) { try { var sy = window.speechSynthesis; if (!sy || !window.SpeechSynthesisUtterance) return; sy.cancel(); var u = new SpeechSynthesisUtterance(s); u.lang = 'ja-JP'; u.rate = 0.8; sy.speak(u); } catch (e) {} }
    function step(n) {
      qb.querySelectorAll('.qstep').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-step') === n); });
      qb.querySelectorAll('.qstudy').forEach(function (s) { s.style.display = s.getAttribute('data-set') === set ? '' : 'none'; });
      var r = qb.getBoundingClientRect(); if (Math.abs(r.top - 84) > 30) window.scrollTo({ top: r.top + window.scrollY - 84, behavior: 'instant' });
    }
    function ch(c) { return set === 'h' ? c.h : c.k; }
    function startPlay() { order = shuffle(Q.map(function (_, i) { return i; })); qi = 0; score = 0; step('play'); ask(); }
    function ask() {
      var c = Q[order[qi]], mode = Math.random() < 0.5 ? 'kana' : 'sound';
      el('qnum').textContent = TX.q + ' ' + (qi + 1) + ' / ' + Q.length;
      el('qscore').textContent = TX.score + ': ' + score;
      el('qprog').style.width = (qi / Q.length * 100) + '%';
      el('qask').textContent = mode === 'kana' ? TX.askKana : TX.askSound;
      var show = el('qshow'); show.className = 'qshow ' + (mode === 'kana' ? 'qshow--kana' : 'qshow--sound');
      show.textContent = mode === 'kana' ? ch(c) : c.l;
      var others = shuffle(Q.filter(function (x) { return x !== c; })).slice(0, 3);
      var opts = shuffle(others.concat([c]));
      var box = el('qopts'); box.innerHTML = ''; box.className = 'qopts ' + (mode === 'kana' ? 'qopts--sound' : 'qopts--kana');
      el('qfb').textContent = ''; el('qfb').className = 'qfb'; el('qnext').hidden = true;
      opts.forEach(function (o) {
        var b = doc.createElement('button'); b.type = 'button'; b.className = 'qopt';
        b.textContent = mode === 'kana' ? o.l : ch(o);
        b.addEventListener('click', function () {
          if (box.getAttribute('data-done')) return; box.setAttribute('data-done', '1');
          var ok = o === c; if (ok) score++;
          box.querySelectorAll('.qopt').forEach(function (x, k) { x.disabled = true; if (opts[k] === c) x.classList.add('ok'); });
          if (!ok) b.classList.add('bad');
          var fb = el('qfb'); fb.className = 'qfb ' + (ok ? 'qfb--ok' : 'qfb--bad');
          fb.textContent = ok ? TX.right : TX.wrong + ' ' + ch(c) + ' = ' + c.l;
          el('qscore').textContent = TX.score + ': ' + score;
          say(ch(c)); el('qnext').hidden = false; el('qnext').focus({ preventScroll: true });
        });
        box.appendChild(b);
      });
      box.removeAttribute('data-done');
    }
    el('qnext').addEventListener('click', function () {
      qi++;
      if (qi < Q.length) { ask(); return; }
      el('qprog').style.width = '100%';
      el('qres').textContent = score;
      var lv = score >= 8 ? 2 : score >= 5 ? 1 : 0;
      el('qmsg').textContent = TX.msgs[lv];
      el('qstars').textContent = ['⭐', '⭐⭐', '⭐⭐⭐'][lv];
      step('result');
      window.ztgQuizScore = score + ' / ' + Q.length;
      doc.dispatchEvent(new CustomEvent('ztg:score'));
    });
    qb.querySelectorAll('.qset').forEach(function (b) { b.addEventListener('click', function () { set = b.getAttribute('data-set'); step('study'); }); });
    qb.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-go');
        if (g === 'pick') step('pick'); else if (g === 'play' || g === 'again') startPlay(); else if (g === 'other') { set = set === 'h' ? 'k' : 'h'; step('study'); }
      });
    });
  }

  /* review form (website) + Facebook review */
  var rv = doc.getElementById('review-form');
  if (rv) {
    var chips = rv.querySelectorAll('.rchip'), own = doc.getElementById('rown'), prev = doc.getElementById('rprev'), rs = rv.querySelector('.rscore'), rsc = doc.getElementById('rscore'), msg = doc.getElementById('rmsg');
    function build() {
      var lines = [];
      chips.forEach(function (c) { if (c.getAttribute('aria-pressed') === 'true') lines.push(c.getAttribute('data-line')); });
      var o = own.value.trim(); if (o) lines.push(o);
      return lines.join('\n');
    }
    function full() { var s = build(); if (s && window.ztgQuizScore && rsc.checked) s += '\n' + rv.getAttribute('data-scorelab') + ': ' + window.ztgQuizScore; return s; }
    function upd() { var s = full(); prev.textContent = s || prev.getAttribute('data-empty'); prev.classList.toggle('empty', !s); }
    chips.forEach(function (c) { c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); upd(); }); });
    own.addEventListener('input', upd); rsc.addEventListener('change', upd);
    var rate = doc.getElementById('rrating'), stars = rv.querySelectorAll('.rstar');
    function paint(n) { stars.forEach(function (s, i) { s.classList.toggle('on', i < n); s.setAttribute('aria-checked', i === n - 1 ? 'true' : 'false'); }); }
    stars.forEach(function (s, i) { s.addEventListener('click', function () { rate.value = i + 1; paint(i + 1); }); });
    if (rate) paint(Number(rate.value) || 5);
    doc.addEventListener('ztg:score', function () { rs.hidden = false; doc.getElementById('rscore-v').textContent = window.ztgQuizScore; upd(); });
    upd();
    function say(el, txt, ok) { el.textContent = txt; el.className = 'rmsg on' + (ok === false ? ' bad' : ''); }
    rv.addEventListener('submit', function (e) {
      e.preventDefault();
      var txt = build();
      if (!txt) { say(msg, rv.getAttribute('data-need'), false); return; }
      if (!rv.reportValidity()) return;
      doc.getElementById('rtext').value = txt;
      doc.getElementById('rqs').value = (window.ztgQuizScore && rsc.checked) ? window.ztgQuizScore : '-';
      var btn = doc.getElementById('rsend'), old = btn.innerHTML; btn.disabled = true; btn.textContent = rv.getAttribute('data-sending');
      var data = {}; new FormData(rv).forEach(function (v, k) { data[k] = v; });
      data.Language = root.getAttribute('lang') || 'bn';
      if (!String(data.Phone || '').trim()) data.Phone = '-'; /* phone is optional */
      var req = REVIEWS_API
        ? fetch(REVIEWS_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (j) { if (!j.ok) throw new Error(j.error); return j; })
        : fetch(rv.getAttribute('data-ajax'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      req
        .then(function () { say(msg, rv.getAttribute('data-ok')); rv.classList.add('sent'); btn.innerHTML = old; })
        .catch(function () { say(msg, rv.getAttribute('data-err'), false); btn.disabled = false; btn.innerHTML = old; });
    });
    var fb = doc.querySelector('.fbrev');
    function copy(s) {
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).catch(function () { legacy(s); }); return; }
      legacy(s);
    }
    function legacy(s) { var ta = doc.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch (e) {} doc.body.removeChild(ta); }
    if (fb) doc.getElementById('rfb').addEventListener('click', function () {
      var s = full();
      if (s) { copy(s); say(doc.getElementById('rmsg2'), fb.getAttribute('data-copied')); }
      var u = fb.getAttribute('data-fb'); if (u) window.open(u, '_blank', 'noopener');
    });
  }

  /* review wall: approved reviews from the Google Sheet.
     Shows one compact summary; tapping it opens all reviews in a sheet (like comments). */
  var walls = doc.querySelectorAll('.rwall');
  if (walls.length && REVIEWS_API && window.fetch) {
    fetch(REVIEWS_API).then(function (r) { return r.json(); }).then(function (j) {
      var list = (j && j.reviews) || [];
      if (!list.length) return;
      var lang = root.getAttribute('lang') || 'bn', loc = lang === 'bn' ? 'bn-BD' : lang === 'ja' ? 'ja-JP' : 'en-GB';
      var T = {
        bn: { title: 'রিভিউ', count: function (n) { return n + 'টি রিভিউ'; }, all: 'সব রিভিউ দেখুন', close: 'বন্ধ করুন', write: '⭐ রিভিউ দিন' },
        en: { title: 'Reviews', count: function (n) { return n + (n === '1' ? ' review' : ' reviews'); }, all: 'See all reviews', close: 'Close', write: '⭐ Write a review' },
        ja: { title: 'レビュー', count: function (n) { return n + '件のレビュー'; }, all: 'すべてのレビューを見る', close: '閉じる', write: '⭐ レビューを書く' }
      }[lang] || null;
      if (!T) return;
      function num(n, d) { try { return Number(n).toLocaleString(loc, d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return d == null ? String(n) : Number(n).toFixed(d); } }
      function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
      function starTxt(n) { return new Array(n + 1).join('★') + new Array(6 - n).join('☆'); }
      function when(x) { if (!x.date) return ''; var d = new Date(x.date + 'T00:00:00'); return isNaN(d) ? x.date : d.toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric' }); }
      var sum = 0, dist = [0, 0, 0, 0, 0, 0];
      list.forEach(function (x) { sum += x.rating; dist[x.rating]++; });
      var avgN = sum / list.length, avgS = num(avgN, 1), cnt = T.count(num(list.length)), full = Math.round(avgN);

      /* the sheet (built once, shared by every wall on the page) */
      var sheet = el('div', 'rsheet'); sheet.hidden = true;
      sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'rsheet-title');
      var shade = el('div', 'rsheet__shade'), panel = el('div', 'rsheet__panel');
      var head = el('div', 'rsheet__head'), h = el('h3', null, T.title + ' (' + num(list.length) + ')'); h.id = 'rsheet-title';
      var x = el('button', 'rsheet__x', '×'); x.type = 'button'; x.setAttribute('aria-label', T.close);
      head.appendChild(h); head.appendChild(x);
      var ov = el('div', 'rsheet__ov'), big = el('div', 'rsheet__big');
      big.appendChild(el('b', null, avgS)); big.appendChild(el('span', 'rstars-s', starTxt(full))); big.appendChild(el('small', null, cnt));
      var bars = el('div', 'rsheet__bars');
      for (var k = 5; k >= 1; k--) {
        var row = el('div', 'rbar'), tr = el('span', 'rbar__t'), fill = el('span', 'rbar__f');
        fill.style.width = (dist[k] / list.length * 100) + '%'; tr.appendChild(fill);
        row.appendChild(el('span', 'rbar__k', num(k) + '★')); row.appendChild(tr); row.appendChild(el('span', 'rbar__n', num(dist[k])));
        bars.appendChild(row);
      }
      ov.appendChild(big); ov.appendChild(bars);
      var ul = el('ul', 'rsheet__list');
      list.forEach(function (r) {
        var li = el('li', 'rcmt'), av = el('span', 'rcmt__av', (r.name || '?').trim().charAt(0).toUpperCase());
        av.setAttribute('aria-hidden', 'true');
        var body = el('div', 'rcmt__body'), top = el('div', 'rcmt__top');
        top.appendChild(el('b', null, r.name)); top.appendChild(el('small', null, when(r)));
        var st = el('div', 'rstars-s', starTxt(r.rating)); st.setAttribute('aria-label', r.rating + '/5');
        body.appendChild(top); body.appendChild(st); body.appendChild(el('p', null, r.text));
        li.appendChild(av); li.appendChild(body); ul.appendChild(li);
      });
      var foot = el('div', 'rsheet__foot'), wr = el('a', 'btn btn--red', T.write);
      var wlink = doc.querySelector('.rwall__more a'); wr.href = wlink ? wlink.getAttribute('href') : '#review-form';
      foot.appendChild(wr);
      panel.appendChild(head); panel.appendChild(ov); panel.appendChild(ul); panel.appendChild(foot);
      sheet.appendChild(shade); sheet.appendChild(panel); doc.body.appendChild(sheet);
      var opener = null;
      function openSheet(btn) { opener = btn; sheet.hidden = false; root.classList.add('rsheet-open'); ul.scrollTop = 0; requestAnimationFrame(function () { sheet.classList.add('on'); }); x.focus(); }
      function closeSheet() { sheet.classList.remove('on'); root.classList.remove('rsheet-open'); setTimeout(function () { sheet.hidden = true; }, 250); if (opener) opener.focus(); }
      x.addEventListener('click', closeSheet); shade.addEventListener('click', closeSheet);
      wr.addEventListener('click', closeSheet);
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

      walls.forEach(function (w) {
        var grid = w.querySelector('.rwall__grid');
        var b = el('button', 'rsum'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog');
        var sc = el('span', 'rsum__score'); sc.appendChild(el('b', null, avgS)); sc.appendChild(el('span', 'rstars-s', starTxt(full)));
        var mid = el('span', 'rsum__mid'); mid.appendChild(el('span', 'rsum__count', cnt));
        var lt = list[0]; mid.appendChild(el('span', 'rsum__latest', '“' + lt.text.replace(/\s+/g, ' ') + '” — ' + lt.name));
        var go = el('span', 'rsum__go', T.all + ' ›');
        b.appendChild(sc); b.appendChild(mid); b.appendChild(go);
        b.addEventListener('click', function () { openSheet(b); });
        grid.className = 'rwall__sum'; grid.appendChild(b);
        w.hidden = false; var sec = w.closest('.rwall-sec'); if (sec) sec.hidden = false;
      });
    }).catch(function () {});
  }

  /* play videos only when visible (saves data on phones) */
  var vids = doc.querySelectorAll('video[data-autoplay]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  /* sakura petals */
  var cv = doc.getElementById('sakura');
  if (cv && !reduce && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), petals = [];
    var count = window.innerWidth < 700 ? 14 : 26;
    function size() { W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener('resize', size);
    function petal(init) {
      return { x: Math.random() * W, y: init ? Math.random() * H : -20, s: 7 + Math.random() * 8,
        vy: .45 + Math.random() * .8, vx: -.3 + Math.random() * .9, a: Math.random() * 6.28, va: (Math.random() - .5) * .03,
        sw: Math.random() * 6.28, o: .55 + Math.random() * .4, hue: Math.random() > .5 ? '#F7B9C8' : '#FAD1DB' };
    }
    for (var i = 0; i < count; i++) petals.push(petal(true));
    var running = true;
    doc.addEventListener('visibilitychange', function () { running = !doc.hidden; if (running) requestAnimationFrame(draw); });
    function drawPetal(p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, .62 + .38 * Math.sin(p.sw));
      ctx.globalAlpha = p.o; ctx.fillStyle = p.hue; ctx.beginPath();
      ctx.moveTo(0, -p.s); ctx.bezierCurveTo(p.s * .9, -p.s * .6, p.s * .7, p.s * .6, 0, p.s);
      ctx.bezierCurveTo(-p.s * .7, p.s * .6, -p.s * .9, -p.s * .6, 0, -p.s); ctx.fill();
      ctx.globalAlpha = p.o * .5; ctx.strokeStyle = '#E88FA6'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(0, -p.s * .6); ctx.lineTo(0, p.s * .6); ctx.stroke();
      ctx.restore();
    }
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i]; p.sw += .03; p.y += p.vy; p.x += p.vx + Math.sin(p.sw) * .6; p.a += p.va;
        if (p.y > H + 20 || p.x > W + 30 || p.x < -30) petals[i] = petal(false);
        drawPetal(p);
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
})();

/* v2: feature / certificate modals */
(function(){
  document.addEventListener('click',function(e){
    var o=e.target.closest('[data-modal]');
    if(o){var d=document.getElementById(o.getAttribute('data-modal'));
      if(d){e.preventDefault();if(d.showModal){d.showModal()}else{d.setAttribute('open','')}}return}
    var c=e.target.closest('[data-close]');
    if(c){var dd=c.closest('dialog');if(dd){dd.close?dd.close():dd.removeAttribute('open')}return}
    if(e.target.tagName==='DIALOG'&&e.target.classList.contains('zmodal')){e.target.close()}
  });
})();
