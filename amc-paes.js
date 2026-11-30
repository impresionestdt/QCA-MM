/* Academia Mirza Cortés · Puntaje PAES estimado y registro de resultados en el campus.
   Detecta la pantalla de resultados del quiz, muestra el puntaje PAES junto al resultado
   y envía las buenas y el total al campus (campus.academiamirzacortes.cl), que lo guarda. */
(function () {
  'use strict';
  if (window.__amcPaes) { return; }
  window.__amcPaes = true;

  var CAMPUS = 'https://campus.academiamirzacortes.cl';
  // Tablas oficiales DEMRE, Admisión 2026 (PAES Regular): buenas → puntaje.
  var T = {
    ciencias: [100,116,140,163,183,202,220,235,249,263,278,293,307,318,327,335,345,356,368,381,393,402,410,415,420,427,435,446,458,471,481,489,495,499,503,507,513,522,532,545,557,567,574,580,584,588,593,599,608,619,632,644,654,662,668,673,679,688,698,711,724,736,747,756,765,776,789,804,819,834,849,866,884,905,927,1000],
    m1: [100,170,194,216,236,256,275,292,307,320,334,349,365,380,393,403,412,421,432,446,460,474,486,495,502,508,516,526,539,553,567,579,587,595,601,609,618,631,645,660,672,682,690,699,710,723,738,753,767,780,793,807,824,842,861,880,900,923,948,975,1000],
    m2: [100,196,223,248,271,292,312,330,349,366,382,396,409,423,438,453,467,479,489,499,511,524,538,552,564,574,583,592,603,617,631,645,657,667,677,688,701,716,731,746,759,772,786,803,821,838,857,876,897,1000]
  };
  var repo = (location.pathname.split('/')[1] || '').toUpperCase();
  var escala = /M1/.test(repo) && /MAT/.test(repo) ? 'm1' : (/M2/.test(repo) && /MAT/.test(repo) ? 'm2' : 'ciencias');
  var NOMBRE = { ciencias: 'Ciencias', m1: 'Competencia Matemática 1', m2: 'Competencia Matemática 2' };

  function puntaje(c, t) {
    var tab = T[escala], max = tab.length - 1;
    if (!t) { return 100; }
    var x = max * Math.max(0, Math.min(c, t)) / t, lo = Math.floor(x), hi = Math.min(max, lo + 1);
    return Math.round(tab[lo] + (tab[hi] - tab[lo]) * (x - lo));
  }

  // Formas en que cada familia de quiz muestra su resultado.
  var ADAPT = [
    { sel: '#score-summary', re: /(\d+)\s*de\s*(\d+)/, at: function (e) { return e.closest('.score') || e; }, inside: true },
    { sel: '#scoreFrac', re: /^\s*(\d+)\s*\/\s*(\d+)\s*$/, at: function (e) { return document.getElementById('scoreCircle') || e; } },
    { sel: '#dash-sub', re: /(\d+)\s*de\s*(\d+)/, at: function (e) { return e; } },
    { sel: '#rtit', re: /(\d+)\s*de\s*(\d+)/, at: function (e) { return e; } },
    { sel: '#rPje', re: /^\s*(\d+)\s*\/\s*(\d+)\s*$/, at: function (e) { return e.closest('.res-cab') || e; } },
    { sel: '.score small', re: /(\d+)\s*de\s*(\d+)\s*correctas/, at: function (e) { return e.closest('.score') || e; } },
    { sel: '.big', re: /^\s*(\d+)\s*\/\s*(\d+)\s*$/, at: function (e) { return e; } }
  ];

  function visible(e) {
    if (!e || !e.getClientRects().length) { return false; }
    var s = getComputedStyle(e);
    return s.visibility !== 'hidden' && s.display !== 'none';
  }

  function leer() {
    for (var i = 0; i < ADAPT.length; i++) {
      var els = document.querySelectorAll(ADAPT[i].sel);
      for (var k = 0; k < els.length; k++) {
        var e = els[k];
        if (!visible(e)) { continue; }
        var m = (e.textContent || '').match(ADAPT[i].re);
        if (!m) { continue; }
        var c = parseInt(m[1], 10), t = parseInt(m[2], 10);
        if (t > 0 && c <= t) { return { c: c, t: t, el: e, a: ADAPT[i] }; }
      }
    }
    return null;
  }

  var css = document.createElement('style');
  css.textContent =
    '.amc-paes{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;margin:10px auto;' +
    'padding:10px 18px;border-radius:16px;background:linear-gradient(135deg,#4B2E6F,#6A1B9A);color:#fff;' +
    'box-shadow:0 6px 16px rgba(75,46,111,.35);font-family:Inter,Arial,sans-serif;text-align:center;min-width:170px}' +
    '.amc-paes-wrap{display:flex;justify-content:center}' +
    '.amc-paes .k{font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;opacity:.9}' +
    '.amc-paes .v{font-size:2.3rem;font-weight:800;line-height:1.05}' +
    '.amc-paes .s{font-size:.72rem;opacity:.9}' +
    '.amc-paes .g{font-size:.72rem;margin-top:3px;padding:1px 8px;border-radius:10px;background:rgba(255,255,255,.18)}';
  document.head.appendChild(css);

  var box = null, ultimo = '', intento = 0, guardado = false, avisoTimer = null;

  function estado(txt) {
    if (box) { box.querySelector('.g').textContent = txt; }
  }

  function mostrar(r) {
    var p = puntaje(r.c, r.t);
    if (!box || !document.body.contains(box)) {
      var wrap = document.createElement('div');
      wrap.className = 'amc-paes-wrap';
      wrap.innerHTML = '<div class="amc-paes"><span class="k">Puntaje PAES estimado</span><span class="v"></span>' +
        '<span class="s"></span><span class="g"></span></div>';
      var at = r.a.at(r.el);
      if (r.a.inside) { at.appendChild(wrap); wrap.style.display = 'inline-flex'; } else { at.insertAdjacentElement('afterend', wrap); }
      box = wrap;
    }
    box.querySelector('.v').textContent = p;
    box.querySelector('.s').textContent = r.c + ' de ' + r.t + ' buenas · escala DEMRE ' + NOMBRE[escala];
    return p;
  }

  function enviar(r, p) {
    var destino = window.parent !== window ? window.parent : window.opener;
    guardado = false;
    if (!destino) { estado('Ábrelo desde el campus para guardar tu resultado'); return; }
    estado('Guardando resultado…');
    destino.postMessage({ type: 'amc-quiz-result', correct: r.c, total: r.t, paes: p, key: intento,
      url: location.href, title: document.title }, CAMPUS);
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () {
      if (!guardado) { estado('Ábrelo desde el campus para guardar tu resultado'); }
    }, 8000);
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== CAMPUS || !e.data || e.data.type !== 'amc-quiz-saved') { return; }
    guardado = !e.data.error;
    estado(guardado ? '✓ Resultado guardado en tu registro' : 'No se pudo guardar el resultado');
  });


  /* ---------- Revisión pregunta por pregunta (para los quizzes que no la traen) ---------- */
  function limpio(t) {
    var d = document.createElement('div'); d.innerHTML = String(t == null ? '' : t);
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function norm(t) { return limpio(t).toLowerCase(); }
  var BANCO_Q = null;
  try { if (typeof BANK !== 'undefined') { BANCO_Q = BANK; } } catch (e) {}
  try { if (!BANCO_Q && typeof BANCO !== 'undefined') { BANCO_Q = BANCO; } } catch (e) {}
  function esquema(it) {
    if ('pregunta' in it) { return { q: it.pregunta, o: it.opciones, c: it.correcta, x: it.explicacion }; }
    if ('text' in it && 'options' in it) { return { q: it.text, o: it.options, c: it.correct, x: it.explain }; }
    if ('enun' in it) { return { q: it.enun, o: it.o, c: 0, x: it.exp }; }
    if ('exp' in it) { return { q: it.e, o: it.o, c: 0, x: it.exp }; }
    if ('q' in it && 'o' in it) { return { q: it.q, o: it.o, c: typeof it.c === 'number' ? it.c : 0, x: it.e }; }
    return null;
  }
  var ITEMS = [];
  if (BANCO_Q && BANCO_Q.length) {
    for (var bi = 0; bi < BANCO_Q.length; bi++) {
      var es = BANCO_Q[bi] && esquema(BANCO_Q[bi]);
      if (!es || !es.o) { continue; }
      var on = [];
      for (var oi = 0; oi < es.o.length; oi++) { on.push(norm(es.o[oi])); }
      ITEMS.push({ q: limpio(es.q), qn: norm(es.q), o: es.o, on: on, c: es.c, x: limpio(es.x) });
    }
  }
  var TRAE_REVISION = /Revisi|className="rev"|Respuesta correcta:/.test(document.documentElement.innerHTML);
  var hechas = [], porItem = {}, cerrado = false;
  var BLOQ = /\b(disabled|locked|correct|incorrect|ok|bad|wrong|right|answered|show-correct|is-correct|is-wrong)\b/;

  function itemActual() {
    var vis = norm(document.body.innerText || ''), mejor = -1, largo = 0;
    for (var i = 0; i < ITEMS.length; i++) {
      var qn = ITEMS[i].qn;
      if (qn.length > largo && qn.length > 8 && vis.indexOf(qn.slice(0, 160)) >= 0) { mejor = i; largo = qn.length; }
    }
    return mejor;
  }
  if (ITEMS.length && !TRAE_REVISION) {
    document.addEventListener('click', function (ev) {
      var el = ev.target, opcion = -1, nodo = null;
      for (var up = 0; el && up < 5 && opcion < 0; up++, el = el.parentElement) {
        if (el === document.body) { break; }
        var t = norm(el.innerText || el.textContent || '').replace(/^[a-e]\s*[\).:\-]?\s+/, '');
        if (!t) { continue; }
        var k = itemActual(); if (k < 0) { return; }
        var on = ITEMS[k].on;
        for (var j = 0; j < on.length; j++) { if (on[j] && t === on[j]) { opcion = j; nodo = el; break; } }
        if (opcion >= 0) { var itemK = k; }
      }
      if (opcion < 0) { return; }
      for (var a = nodo, n = 0; a && n < 3; a = a.parentElement, n++) {
        if (a.disabled || a.getAttribute('aria-disabled') === 'true' || BLOQ.test(typeof a.className === 'string' ? a.className : '')) { return; }
      }
      if (cerrado) { hechas = []; porItem = {}; cerrado = false; }
      if (itemK in porItem) { return; }
      hechas.push(itemK);
      porItem[itemK] = opcion;
    }, true);
  }
  var css2 = document.createElement('style');
  css2.textContent =
    '.amc-rev{max-width:860px;margin:22px auto 10px;font-family:Inter,Arial,sans-serif;text-align:left;color:#2a2340}' +
    '.amc-rev h3{font-size:1.15rem;color:#4B2E6F;margin:0 0 4px}' +
    '.amc-rev .sub{font-size:.85rem;color:#6b6385;margin:0 0 12px}' +
    '.amc-rev .it{background:#fff;border:1px solid #e6e0f0;border-left:5px solid #2e8b57;border-radius:12px;padding:12px 14px;margin:0 0 10px}' +
    '.amc-rev .it.mal{border-left-color:#c0392b}' +
    '.amc-rev .q{font-weight:600;margin:0 0 6px;line-height:1.4}' +
    '.amc-rev .a{font-size:.92rem;margin:2px 0}' +
    '.amc-rev .a.w{color:#c0392b}.amc-rev .a.c{color:#1f7a45;font-weight:600}' +
    '.amc-rev .e{margin-top:8px;padding:9px 12px;border-radius:10px;background:#f6f1fb;font-size:.93rem;line-height:1.5}' +
    '.amc-rev .e b{color:#6A1B9A}';
  document.head.appendChild(css2);

  function revisar(r) {
    if (TRAE_REVISION || !hechas.length) { return; }
    cerrado = true;
    var viejo = document.querySelector('.amc-rev'); if (viejo) { viejo.parentNode.removeChild(viejo); }
    var L = 'ABCDE', h = '<h3>Revisión pregunta por pregunta</h3><p class="sub">Mira en qué acertaste y lee la explicación de cada pregunta.</p>';
    var lista = hechas.slice(-r.t);
    for (var i = 0; i < lista.length; i++) {
      var it = ITEMS[lista[i]], el = porItem[lista[i]], ok = el === it.c;
      h += '<div class="it' + (ok ? '' : ' mal') + '"><div class="q">' + (i + 1) + '. ' + esc(it.q) + '</div>' +
        (ok ? '<div class="a c">✓ Tu respuesta es correcta: ' + esc(limpio(it.o[it.c])) + '</div>' :
          '<div class="a w">✗ Tu respuesta: ' + esc(limpio(it.o[el])) + '</div><div class="a c">Respuesta correcta: ' + esc(limpio(it.o[it.c])) + '</div>') +
        (it.x ? '<div class="e"><b>¿Por qué?</b> ' + esc(it.x) + '</div>' : '') + '</div>';
    }
    var sec = document.createElement('div'); sec.className = 'amc-rev'; sec.innerHTML = h;
    var host = r.el, prev = r.el;
    while (host.parentElement && host.parentElement !== document.body && host.parentElement.id !== 'app' && host.offsetHeight < 260) { prev = host; host = host.parentElement; }
    host.appendChild(sec);
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  setInterval(function () {
    var r = leer();
    if (!r) {
      if (ultimo) { ultimo = ''; box = null; }
      return;
    }
    var clave = r.c + '/' + r.t;
    var p = mostrar(r);
    if (clave !== ultimo) {
      ultimo = clave;
      intento++;
      enviar(r, p);
      revisar(r);
    }
  }, 700);
})();
