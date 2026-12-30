(() => {
  const KEY = 'sprout-ru-v1';
  const $ = id => document.getElementById(id);
  const main = $('main');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const NEW_PER_LESSON = 5, MAX_REVIEW = 30;
  const SERVER = typeof PUSH_URL === 'string' ? PUSH_URL.trim().replace(/(\/(key|sub|test))?\/*$/, '') : '';
  const KEY_ROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё'];

  const fresh = () => ({ cards: {}, decks: [], xp: 0, days: {}, settings: { mode: 'type', goal: 30, audio: true, keyboard: true, translit: true, reminders: false, words: 'course' } });
  let db = fresh();
  try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  db.settings = { ...fresh().settings, ...db.settings };
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { toast('Could not save. Export a backup from Settings.'); }
  }

  const dayKey = t => new Date(SRS.dayStart(t)).toLocaleDateString('sv');
  function streak() {
    let n = 0; const d = new Date(SRS.dayStart(Date.now()));
    if (!db.days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1); // today still open
    while (db.days[dayKey(d.getTime())]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  const units = () => [
    ...COURSE.units.map(u => ({ ...u, lang: COURSE.lang, cards: u.cards.map(([q, a, hint]) => ({ id: u.id + ':' + q, q, a, hint, lang: COURSE.lang })) })),
    ...commonUnits(),
    ...db.decks.map(d => ({ ...d, icon: '📚', custom: true, cards: d.cards.map(([q, a, hint]) => ({ id: d.id + ':' + q + ':' + a, q, a, hint, lang: COURSE.lang })) })),
  ];
  const state = c => db.cards[c.id] || SRS.newCard();
  // Latin-letter hints for the built-in word list.
  const LATIN = { а:'a', б:'b', в:'v', г:'g', д:'d', ё:'yo', ж:'zh', з:'z', и:'i', й:'y', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f', х:'kh', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:"'", э:'e', ю:'yu', я:'ya' };
  const translit = word => [...word.toLowerCase()].map((ch, i, all) =>
    ch === 'е' ? (i === 0 || ' аеёиоуыэюяъь'.includes(all[i - 1]) ? 'ye' : 'e') : LATIN[ch] ?? ch).join('');
  // The built-in 500 words: one tile per lesson of 10.
  const commonUnits = () => COMMON.map((words, n) => ({ id: 'common' + n, title: `Words ${n * 10 + 1}–${n * 10 + words.length}`, common: true, size: 10,
    cards: words.map(([a, q]) => ({ id: 'common:' + a, q, a, hint: translit(a), lang: COURSE.lang })) }));

  // Sets are your own courses: every word list in a set is one tile on its path.
  const setNames = () => [...new Set(db.decks.map(d => d.set).filter(Boolean))];
  // What is being studied: the starter course, one of your sets, or a flat word list.
  function view() {
    const v = db.settings.words;
    return v.startsWith('set:') && !setNames().includes(v.slice(4)) ? 'course' : v;
  }
  function studyUnits() {
    const v = view();
    if (v === 'all') return units();
    if (v === 'mine') return units().filter(u => u.custom);
    if (v === 'common') return units().filter(u => u.common);
    return units().filter(u => !u.common && (u.set || '') === (v === 'course' ? '' : v.slice(4)));
  }
  const viewOptions = () => [['course', 'Starter course'], ['common', '500 common words'], ...setNames().map(n => ['set:' + n, 'Set: ' + n]),
    ['all', 'Whole word list (everything)'], ['mine', 'Only my imported words']]
    .map(([v, label]) => `<option value="${esc(v)}" ${v === view() ? 'selected' : ''}>${esc(label)}</option>`).join('');
  const picker = () => `<label class="picker">Words to study<select id="words">${viewOptions()}</select></label>`;
  const onPick = () => { $('words').onchange = e => { db.settings.words = e.target.value; save(); if (tab === 'learn') show('learn'); }; };
  const dueCards = () => studyUnits().flatMap(u => u.cards).filter(c => SRS.isDue(db.cards[c.id]))
    .sort((a, b) => state(a).due - state(b).due);

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.hidden = true, 3500);
  }
  function speak(c) {
    if (!db.settings.audio || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(c.a.split(/\s*[\/;|]\s*/)[0].replace(/\([^)]*\)/g, ''));
    u.lang = c.lang; u.rate = 0.9; speechSynthesis.speak(u);
  }
  function header() {
    $('streak').textContent = '🔥 ' + streak();
    $('xp').textContent = '⚡ ' + db.xp;
    const today = db.days[dayKey(Date.now())] || 0;
    $('goal').textContent = '🎯 ' + Math.min(today, db.settings.goal) + '/' + db.settings.goal;
  }

  const hintHtml = c => db.settings.translit && c.hint ? `<p class="translit">${esc(c.hint)}</p>` : '';
  const keyboard = () => `<div class="keys">${KEY_ROWS.map(r =>
    `<div>${[...r].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}
    <div><button type="button" data-k="-">-</button><button type="button" data-k=" " class="space">пробел</button><button type="button" data-k="back" aria-label="Delete letter">⌫</button></div></div>`;

  // The answer box. The settings decide between Russian letters on screen and your own keyboard.
  const answerForm = c => `<form id="form"><input id="ans" lang="${esc(c.lang)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Type in Russian" ${db.settings.keyboard ? 'inputmode="none"' : ''}>
    ${db.settings.keyboard ? keyboard() : ''}</form>`;
  function wireAnswer(submit) {
    $('form').onsubmit = e => { e.preventDefault(); if (!e.repeat) submit(); };
    main.querySelectorAll('.keys button').forEach(b => {
      b.onpointerdown = e => e.preventDefault(); // keep the cursor in the answer box
      b.onclick = () => {
        const i = $('ans'); if (i.readOnly) return;
        let from = i.selectionStart; const to = i.selectionEnd, k = b.dataset.k;
        if (k === 'back') { if (from === to) from = Math.max(0, from - 1); i.setRangeText('', from, to, 'end'); }
        else i.setRangeText(k, from, to, 'end');
        i.focus();
      };
    });
    $('ans').focus();
  }
  // Locks the box, shows the answer and returns the suggested rating.
  function showResult(result, answer, extra) {
    const msg = { exact: 'Correct!', close: 'Almost: check the spelling', wrong: 'Not quite' }[result] || 'Answer';
    $('result').className = result || '';
    $('result').innerHTML = `<b>${msg}</b><p>${esc(answer)}</p>${extra}`;
    if ($('ans')) { $('ans').readOnly = true; $('ans').blur(); const k = main.querySelector('.keys'); if (k) k.hidden = true; }
    return result === 'wrong' ? 1 : result === 'close' ? 2 : 3;
  }

  // Reminders -----------------------------------------------------------------
  const canPush = () => SERVER && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  async function report(subscription, method = 'POST') {
    const res = await fetch(SERVER + '/sub', { method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: subscription.endpoint, zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
    if (!res.ok) throw new Error('Server said ' + res.status);
  }
  // Tells the server the app is in use, which restarts the 3-day countdown.
  let lastReport = 0;
  async function markActive() {
    if (!canPush() || !db.settings.reminders || Date.now() - lastReport < 600000) return;
    lastReport = Date.now();
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) await report(sub);
    } catch (e) { lastReport = 0; } // offline: try again next time
  }
  async function sendTest() {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) throw new Error('Turn reminders off and on again first');
    const res = await fetch(SERVER + '/test', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }) });
    const answer = await res.text();
    if (answer === 'Not found') throw new Error('Update the Worker code in Cloudflare first');
    if (!res.ok) throw new Error(answer);
  }
  async function setReminders(on) {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (on) {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked');
      if (!sub) {
        const key = await (await fetch(SERVER + '/key')).text();
        const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
      }
      await report(sub);
    } else if (sub) {
      await report(sub, 'DELETE').catch(() => {});
      await sub.unsubscribe();
    }
    db.settings.reminders = on; save();
  }

  // Screens -------------------------------------------------------------------
  let session = null, tab = 'learn';
  function show(name) {
    tab = name; session = null; document.body.classList.remove('in-session');
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    header(); ({ learn: path, decks, settings })[name](); window.scrollTo(0, 0);
  }

  function path() {
    const due = dueCards().length;
    if (view() === 'all' || view() === 'mine') return wordList(due);
    let open = true;
    main.innerHTML = `${picker()}<section class="review">
        <div><h2>${due ? due + ' card' + (due > 1 ? 's' : '') + ' to review' : 'No reviews due'}</h2>
        <p>${due ? 'Recall them before they fade.' : 'Learn something new below.'}</p></div>
        <button class="btn" id="review" ${due ? '' : 'disabled'}>Review</button></section>
      <ol class="path"></ol>`;
    $('review').onclick = () => start(dueCards().slice(0, MAX_REVIEW), false);
    const list = main.querySelector('ol');
    onPick();
    const inSet = view() !== 'course';
    studyUnits().forEach((u, n) => {
      const seen = u.cards.filter(c => db.cards[c.id]).length;
      const loose = u.custom && !inSet; // imported lists outside a set are never locked
      const unlocked = loose || open;
      const left = u.cards.filter(c => !db.cards[c.id]);
      if (!loose) open = open && left.length === 0;
      const li = document.createElement('li');
      li.innerHTML = `<button class="node ${left.length ? '' : 'done'}" style="--p:${seen / u.cards.length * 360}deg" ${unlocked ? '' : 'disabled'}
        aria-label="${esc(u.title)}"><span>${unlocked ? (inSet ? n + 1 : u.icon) : '🔒'}</span></button>
        <strong>${esc(u.title)}</strong><small>${seen}/${u.cards.length} words</small>`;
      li.querySelector('button').onclick = () => left.length
        ? start(left.slice(0, u.size || NEW_PER_LESSON), true)
        : start([...u.cards].sort((a, b) => state(a).due - state(b).due).slice(0, 10), false, true);
      list.append(li);
    });
  }

  // Whole list: no path and nothing locked. Shows every word, with a download.
  function wordList(due) {
    const cards = studyUnits().flatMap(u => u.cards);
    const left = cards.filter(c => !db.cards[c.id]);
    main.innerHTML = `${picker()}<section class="review">
        <div><h2>${due ? due + ' card' + (due > 1 ? 's' : '') + ' to review' : 'No reviews due'}</h2>
        <p>${cards.length - left.length}/${cards.length} words started</p></div>
        <button class="btn" id="review" ${due ? '' : 'disabled'}>Review</button></section>
      <p><button class="btn wide" id="new" ${left.length ? '' : 'disabled'}>Learn new words</button></p>
      <p><button class="btn wide" id="all" ${cards.length ? '' : 'disabled'}>Practise 10 words</button></p>
      ${cards.length ? '' : '<p>You have no imported words yet. Add them in the Decks tab.</p>'}
      <h2>Word list</h2><input id="search" type="search" placeholder="Search" aria-label="Search words">
      <ul class="list words">${cards.map(c => `<li><span lang="ru">${esc(c.a)}${hintHtml(c)}</span><span>${esc(c.q)}</span></li>`).join('')}</ul>
      <button class="link" id="download">Download list (JSON)</button>`;
    onPick();
    $('review').onclick = () => start(dueCards().slice(0, MAX_REVIEW), false);
    $('new').onclick = () => start(left.slice(0, NEW_PER_LESSON), true);
    // Words already started come first, weakest first; extra practice never lengthens intervals.
    $('all').onclick = () => {
      const seen = cards.filter(c => db.cards[c.id]).sort((a, b) => state(a).due - state(b).due);
      start([...seen, ...left].slice(0, 10), false, true);
    };
    $('search').oninput = e => {
      const q = e.target.value.trim().toLowerCase();
      main.querySelectorAll('.words li').forEach(li => li.hidden = !li.textContent.toLowerCase().includes(q));
    };
    $('download').onclick = () => download(cards.map(c => ({ ru: c.a, en: c.q, ...(c.hint && { translit: c.hint }) })), 'russian-words.json');
  }
  function download(data, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Session -------------------------------------------------------------------
  function start(cards, lesson, practice = false) {
    if (!cards.length) return show('learn');
    const queue = cards.map(c => ({ c, intro: lesson }));
    // Game mode adds a matching round: after the new words in a lesson, first thing in a review.
    if (db.settings.mode === 'game') {
      const set = Game.matchSet(cards);
      if (set.length >= 3) queue.splice(lesson ? queue.length : 0, 0, { match: set });
    }
    session = { queue, total: cards.length, done: 0, lesson, practice, right: 0, answers: 0, xp: 0 };
    document.body.classList.add('in-session');
    next();
  }
  function next() {
    const s = session;
    if (!s.queue.length) return finish();
    const item = s.queue[0], { c } = item, st = c && state(c);
    const top = `<div class="top"><button class="x" id="quit" aria-label="Quit">✕</button>
      <progress max="${s.total}" value="${s.done}"></progress>${s.lesson ? '<b aria-label="Unlimited hearts">❤️ ∞</b>' : ''}</div>`;

    if (item.match) playMatch(item.match, top);
    else if (!item.intro && db.settings.mode === 'game') playGame(c, st, top);
    else if (item.intro) {
      main.innerHTML = `${top}<div class="stage"><p class="tag">New word</p><h1 lang="ru">${esc(c.a)}</h1>${hintHtml(c)}
        <p class="sub">${esc(c.q)}</p><button class="say" id="say">🔊 Listen</button></div>
        <div class="bottom"><button class="btn wide" id="go">Got it</button></div>`;
      $('say').onclick = () => speak(c); speak(c);
      $('go').onclick = () => { s.queue.shift(); s.queue.push({ c, intro: false }); next(); };
      $('go').focus();
    } else {
      // First recall: target -> meaning. Later: produce the target language yourself.
      const reverse = st.state === 'new';
      const listen = !reverse && st.state === 'review' && db.settings.audio && window.speechSynthesis && st.reps % 3 === 2;
      const typed = !reverse && db.settings.mode === 'type';
      const prompt = reverse ? c.a : c.q;
      main.innerHTML = `${top}<div class="stage">
        <p class="tag">${listen ? 'Type what you hear' : reverse ? 'What does this mean?' : 'How do you say this?'}</p>
        ${listen ? '<button class="say big" id="say">🔊 Play again</button><button class="link" id="nosound">I can’t listen now</button>' : `<h1>${esc(prompt)}</h1>`}
        ${typed ? answerForm(c) : '<p class="sub">Say the answer to yourself first.</p>'}
        <div id="result" aria-live="polite"></div></div>
        <div class="bottom" id="bottom"><button class="btn wide" id="go">${typed ? 'Check' : 'Show answer'}</button></div>`;
      if (listen) { $('say').onclick = () => speak(c); speak(c); $('nosound').onclick = () => { db.settings.audio = false; save(); next(); }; }
      if (reverse) speak(c);
      let revealed = false;
      const reveal = () => {
        if (revealed) return;
        const result = typed ? SRS.check($('ans').value, c.a) : null;
        revealed = true;
        if (!reverse) speak(c);
        const suggested = showResult(result, reverse ? c.q : c.a, hintHtml(c) + (listen ? `<small>${esc(c.q)}</small>` : ''));
        showGrades($('bottom'), st, suggested);
      };
      $('go').onclick = reveal;
      if (typed) wireAnswer(reveal); else $('go').focus();
    }
    $('quit').onclick = () => show('learn');
  }

  function stageFor(top) {
    main.innerHTML = `${top}<div class="stage"></div><div class="bottom"></div>`;
    return { stage: main.querySelector('.stage'), bottom: main.querySelector('.bottom'), speak };
  }
  // New words are recognised first, then built from tiles; reviews mix the exercise types.
  function playGame(c, st, top) {
    const pool = units().flatMap(u => u.cards);
    const listen = st.state === 'review' && db.settings.audio && !!window.speechSynthesis && Math.random() < 0.25;
    const kind = st.state === 'new' ? 'choose' : st.state !== 'review' || Math.random() < 0.6 ? 'build' : 'choose';
    const screen = stageFor(top);
    const args = { ...screen, c, pool, check: SRS.check, hint: hintHtml(c), done: ok => showGrades(screen.bottom, st, ok ? 3 : 1) };
    if (listen) {
      Game.choose({ ...args, toRussian: true, listen: true });
      args.stage.insertAdjacentHTML('beforeend', '<button class="link" id="nosound">I can’t listen now</button>');
      $('nosound').onclick = () => { db.settings.audio = false; save(); next(); };
    } else if (kind === 'build') {
      if (Game.isPhrase(c)) Game.build(args); else playTyped(c, st, screen);
    }
    else Game.choose({ ...args, toRussian: st.state !== 'new' });
  }
  // Single words are typed; only sentences are built from tiles.
  function playTyped(c, st, { stage, bottom }) {
    stage.innerHTML = `<p class="tag">Type it in Russian</p><h1>${esc(c.q)}</h1>${answerForm(c)}<div id="result" aria-live="polite"></div>`;
    bottom.innerHTML = '<button class="btn wide" id="go">Check</button>';
    let done = false;
    const submit = () => {
      if (done) return; done = true;
      const result = SRS.check($('ans').value, c.a);
      speak(c);
      showGrades(bottom, st, showResult(result, c.a, hintHtml(c)));
    };
    $('go').onclick = submit;
    wireAnswer(submit);
  }
  function playMatch(cards, top) {
    Game.match({ ...stageFor(top), cards, done: () => {
      const s = session; s.queue.shift();
      s.xp += 5; db.xp += 5; const k = dayKey(Date.now()); db.days[k] = (db.days[k] || 0) + 5;
      save(); markActive(); next();
    } });
  }

  // Every mode ends a card the same way: rate how well you remembered it.
  function showGrades(bottom, st, suggested) {
    const now = Date.now();
    bottom.innerHTML = `<p class="hint">How well did you remember it?</p><div class="grades">${
      ['Again', 'Hard', 'Good', 'Easy'].map((g, i) =>
        `<button class="g${i + 1} ${suggested === i + 1 ? 'pick' : ''}" data-g="${i + 1}">${g}<small>${session.practice ? '' : SRS.preview(st, i + 1, now)}</small></button>`).join('')}</div>`;
    bottom.querySelectorAll('button').forEach(b => b.onclick = () => grade(+b.dataset.g));
    // Delay focus so the Enter key that answered cannot also grade it.
    setTimeout(() => { const p = main.querySelector('.pick'); if (p) p.focus(); }, 250);
  }

  function grade(g) {
    const s = session; if (!s) return;
    const { c } = s.queue.shift();
    const before = state(c);
    // Extra practice never pushes a card further out, but forgetting still counts.
    const after = s.practice && g > 1 ? before : SRS.schedule(before, g);
    db.cards[c.id] = after;
    s.answers++;
    markActive();
    if (g > 1) { s.right++; s.xp += 2; db.xp += 2; const k = dayKey(Date.now()); db.days[k] = (db.days[k] || 0) + 2; }
    const again = g === 1 || (!s.practice && (after.state === 'learning' || after.state === 'relearning'));
    if (again) s.queue.splice(Math.min(3, s.queue.length), 0, { c, intro: false });
    else s.done++;
    save(); header(); next();
  }

  function finish() {
    const s = session; session = null;
    if (s.lesson) { s.xp += 10; db.xp += 10; const k = dayKey(Date.now()); db.days[k] = (db.days[k] || 0) + 10; save(); }
    header();
    main.innerHTML = `<div class="stage end"><div class="big-icon">🌱</div>
      <h1>Session complete</h1>
      <p class="sub">${s.xp} XP · ${s.answers ? Math.round(s.right / s.answers * 100) : 0}% recalled · ${streak()} day streak</p></div>
      <div class="bottom"><button class="btn wide" id="go">Continue</button></div>`;
    $('go').onclick = () => show('learn');
  }

  // Decks ---------------------------------------------------------------------
  function parseDeck(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
    const plain = s => { // strip HTML that Anki exports may contain
      const d = new DOMParser().parseFromString(s.replace(/\[sound:[^\]]*\]/g, ''), 'text/html');
      return d.body.textContent.trim().replace(/^"|"$/g, '').replace(/""/g, '"').trim();
    };
    return lines.map(l => {
      const sep = ['\t', ';', ','].find(x => l.includes(x)); if (!sep) return ['', ''];
      const i = l.indexOf(sep);
      let rest = l.slice(i + 1); if (sep === '\t') rest = rest.split('\t')[0];
      return [plain(l.slice(0, i)), plain(rest)];
    });
  }
  // Returns { name, cards, skipped } for JSON or line-based text.
  function readWords(source) {
    const t = source.replace(/^\uFEFF/, '').trim();
    if (/^(\{|\[(?!sound:))/.test(t)) return SRS.parseJSON(t);
    return { name: '', ...SRS.tidy(parseDeck(t)) };
  }
  // One source can hold a single list, or {name, lists: [...]} describing a whole set.
  function readLists(source, fallback) {
    const t = source.replace(/^\uFEFF/, '').trim();
    if (t.startsWith('{')) {
      const data = JSON.parse(t);
      if (Array.isArray(data.lists)) return data.lists.map((l, i) => {
        const found = SRS.parseJSON(JSON.stringify(l));
        return { ...found, name: found.name || `List ${i + 1}`, set: String(data.name || fallback || 'My set') };
      });
    }
    const found = readWords(t);
    return [{ ...found, name: found.name || fallback }];
  }
  // Adds one deck per list, cutting long lists into tiles of `size` words.
  function addLists(lists, set, title, size) {
    let words = 0, tiles = 0;
    const stamp = Date.now();
    lists.forEach(list => {
      const name = (lists.length === 1 && title) || list.name || 'My words';
      const step = size || list.cards.length;
      for (let from = 0; from < list.cards.length; from += step) {
        const cards = list.cards.slice(from, from + step);
        const range = list.cards.length > step ? ` ${from + 1}–${from + cards.length}` : '';
        db.decks.push({ id: `d${stamp}-${tiles++}`, title: name + range, set: set || list.set || '', cards });
        words += cards.length;
      }
    });
    return { words, tiles };
  }
  function decks() {
    const groups = ['', ...setNames()];
    const row = d => `<li><span>${esc(d.title)} <small>${d.cards.length} words</small></span>
      <span class="actions"><button class="link" data-move="${esc(d.id)}">Set…</button><button class="link" data-del="${esc(d.id)}">Delete</button></span></li>`;
    main.innerHTML = `<h2>Import words</h2>
      <p>Choose one or more files, or paste a list. In a set, each list becomes its own tile.</p>
      <pre>[
  { "ru": "собака", "en": "dog", "translit": "sobaka" },
  { "ru": "кошка", "en": "cat" }
]</pre>
      <p>Plain text also works, one card per line: <code>dog ; собака</code></p>
      <form id="f" class="card">
      <label>Add to set (optional)<input id="set" list="sets" placeholder="Type a new or existing set name">
        <datalist id="sets">${setNames().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <label>List name (optional)<input id="name" placeholder="My words"></label>
      <label>Files<input type="file" id="file" multiple accept=".json,.txt,.csv,.tsv,application/json,text/*"></label>
      <label>Or paste words<textarea id="text" rows="6" placeholder='{ "dog": "собака", "cat": "кошка" }'></textarea></label>
      <label>Words per tile<select id="size"><option value="25">25</option><option value="50">50</option><option value="100" selected>100</option><option value="0">Don’t split lists</option></select></label>
      <button class="btn wide">Add words</button></form>
      ${db.decks.length ? groups.map(g => {
        const list = db.decks.filter(d => (d.set || '') === g);
        return list.length ? `<h2>${g ? 'Set: ' + esc(g) : 'Your lists (no set)'}</h2><ul class="list">${list.map(row).join('')}</ul>` : '';
      }).join('') : '<h2>Your lists</h2><p>None yet.</p>'}`;
    $('f').onsubmit = async e => {
      e.preventDefault();
      // Numeric order, so "list 2" comes before "list 10".
      const files = [...$('file').files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const set = $('set').value.trim();
      let lists = [], current = '';
      try {
        if (files.length) for (const file of files) {
          current = file.name;
          lists.push(...readLists(await file.text(), file.name.replace(/\.\w+$/, '')));
        } else lists = readLists($('text').value, '');
      } catch (err) { return toast(`${current || 'That JSON'} could not be read. Check commas, quotes and brackets.`); }
      const skipped = lists.reduce((n, l) => n + l.skipped, 0);
      lists = lists.filter(l => l.cards.length);
      if (!lists.length) return toast('No words found. Each one needs Russian and English.');
      const added = addLists(lists, set, $('name').value.trim(), +$('size').value);
      const target = set || lists[0].set;
      if (target) db.settings.words = 'set:' + target;
      save(); show('learn');
      toast(`${added.words} ${added.words === 1 ? 'word' : 'words'} added in ${added.tiles} ${added.tiles === 1 ? 'tile' : 'tiles'}`
        + (skipped ? `, ${skipped} skipped` : ''));
    };
    main.querySelectorAll('[data-move]').forEach(b => b.onclick = () => {
      const d = db.decks.find(x => x.id === b.dataset.move);
      const name = prompt('Set name (leave empty to remove it from its set):', d.set || '');
      if (name === null) return;
      d.set = name.trim(); save(); decks();
    });
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      const d = db.decks.find(x => x.id === b.dataset.del);
      if (!confirm(`Delete "${d.title}" and its progress?`)) return;
      Object.keys(db.cards).filter(k => k.startsWith(d.id + ':')).forEach(k => delete db.cards[k]);
      db.decks = db.decks.filter(x => x !== d); save(); decks();
    });
  }

  function settings() {
    const st = db.settings;
    main.innerHTML = `<h2>Settings</h2><div class="card">
      <label>Words to study<select id="words">${viewOptions()}</select></label>
      <label>Game mode<select id="mode"><option value="game">Play: choose, match and drag</option><option value="type">Type the answer</option><option value="flip">Flashcards (self-graded)</option></select></label>
      <label>Daily goal<select id="g"><option>20</option><option>30</option><option>50</option><option>100</option></select></label>
      <label class="row"><input type="checkbox" id="audio" ${st.audio ? 'checked' : ''}> Audio and listening exercises</label>
      <label class="row"><input type="checkbox" id="keyboard" ${st.keyboard ? 'checked' : ''}> Russian letters on screen (turn off to use your phone’s keyboard)</label>
      <label class="row"><input type="checkbox" id="translit" ${st.translit ? 'checked' : ''}> Show transliteration (Latin letters)</label></div>
      <h2>Reminders</h2><div class="card">
      <label class="row"><input type="checkbox" id="reminders" ${st.reminders && canPush() ? 'checked' : ''} ${canPush() ? '' : 'disabled'}> Study reminders</label>
      <small>${canPush() ? 'A nudge after 3 days away, then every 3 to 5 days. Stops after 2 weeks.'
        : SERVER ? 'This browser cannot receive notifications. On iPhone, add the app to your Home Screen first.'
        : 'Not set up yet: see reminders/README.md.'}</small>
      <button class="btn" id="test" ${st.reminders && canPush() ? '' : 'hidden'}>Send test notification</button></div>
      <h2>Backup</h2><p>Progress is stored only on this device.</p>
      <div class="card"><button class="btn" id="exp">Export backup</button><label>Restore from backup<input type="file" id="imp" accept=".json"></label></div>`;
    onPick();
    $('mode').value = st.mode; $('g').value = st.goal;
    $('mode').onchange = e => { st.mode = e.target.value; save(); };
    $('g').onchange = e => { st.goal = +e.target.value; save(); header(); };
    ['audio', 'keyboard', 'translit'].forEach(k => $(k).onchange = e => { st[k] = e.target.checked; save(); });
    $('reminders').onchange = async e => {
      const box = e.target; box.disabled = true;
      try { await setReminders(box.checked); }
      catch (err) { box.checked = !box.checked; toast('Could not change reminders: ' + err.message); }
      box.disabled = false;
      $('test').hidden = !box.checked;
    };
    $('test').onclick = async e => {
      const b = e.target; b.disabled = true;
      try { await sendTest(); toast('Test sent. It should arrive in a few seconds.'); }
      catch (err) { toast('Test failed: ' + err.message); }
      b.disabled = false;
    };
    $('exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
      a.download = 'sprout-russian-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('imp').onchange = async e => {
      try {
        const data = JSON.parse(await e.target.files[0].text());
        if (!data.cards || !Array.isArray(data.decks) || !data.days) throw 0;
        if (!confirm('Replace all current progress with this backup?')) return;
        db = { ...fresh(), ...data }; save(); show('learn'); toast('Backup restored');
      } catch (err) { toast('That is not a Sprout backup file.'); }
    };
  }

  document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.tab));
  document.addEventListener('keydown', e => {
    if (session && !e.repeat && '1234'.includes(e.key) && main.querySelector('.grades')) { e.preventDefault(); grade(+e.key); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    markActive();
    if (!session && tab === 'learn') show('learn');
  });
  show('learn');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').then(markActive).catch(() => {});
})();
