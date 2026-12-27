(() => {
  const KEY = 'sprout-v1';
  const $ = id => document.getElementById(id);
  const main = $('main');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const NEW_PER_LESSON = 5, MAX_REVIEW = 30;

  const fresh = () => ({ cards: {}, decks: [], xp: 0, days: {}, settings: { mode: 'type', goal: 30, audio: true } });
  let db = fresh();
  try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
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
    ...COURSE.units.map(u => ({ ...u, lang: COURSE.lang, cards: u.cards.map(([q, a]) => ({ id: u.id + ':' + q, q, a, lang: COURSE.lang })) })),
    ...db.decks.map(d => ({ ...d, icon: '📚', custom: true, cards: d.cards.map(([q, a]) => ({ id: d.id + ':' + q + ':' + a, q, a, lang: d.lang })) })),
  ];
  const state = c => db.cards[c.id] || SRS.newCard();
  const dueCards = () => units().flatMap(u => u.cards).filter(c => SRS.isDue(db.cards[c.id]))
    .sort((a, b) => state(a).due - state(b).due);

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => t.hidden = true, 3500);
  }
  function speak(c) {
    if (!db.settings.audio || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(c.a.split(/\s*[\/;|]\s*/)[0]);
    u.lang = c.lang; u.rate = 0.9; speechSynthesis.speak(u);
  }
  function header() {
    $('streak').textContent = '🔥 ' + streak();
    $('xp').textContent = '⚡ ' + db.xp;
    const today = db.days[dayKey(Date.now())] || 0;
    $('goal').textContent = '🎯 ' + Math.min(today, db.settings.goal) + '/' + db.settings.goal;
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
    let open = true;
    main.innerHTML = `<section class="review">
        <div><h2>${due ? due + ' card' + (due > 1 ? 's' : '') + ' to review' : 'No reviews due'}</h2>
        <p>${due ? 'Recall them before they fade.' : 'Learn something new below.'}</p></div>
        <button class="btn" id="review" ${due ? '' : 'disabled'}>Review</button></section>
      <ol class="path"></ol>`;
    $('review').onclick = () => start(dueCards().slice(0, MAX_REVIEW), false);
    const list = main.querySelector('ol');
    units().forEach(u => {
      const seen = u.cards.filter(c => db.cards[c.id]).length;
      const unlocked = u.custom || open;
      const left = u.cards.filter(c => !db.cards[c.id]);
      if (!u.custom) open = open && left.length === 0;
      const li = document.createElement('li');
      li.innerHTML = `<button class="node ${left.length ? '' : 'done'}" style="--p:${seen / u.cards.length * 360}deg" ${unlocked ? '' : 'disabled'}
        aria-label="${esc(u.title)}"><span>${unlocked ? u.icon : '🔒'}</span></button>
        <strong>${esc(u.title)}</strong><small>${seen}/${u.cards.length} words</small>`;
      li.querySelector('button').onclick = () => left.length
        ? start(left.slice(0, NEW_PER_LESSON), true)
        : start([...u.cards].sort((a, b) => state(a).due - state(b).due).slice(0, 10), false, true);
      list.append(li);
    });
  }

  // Session -------------------------------------------------------------------
  function start(cards, lesson, practice = false) {
    if (!cards.length) return show('learn');
    const queue = cards.map(c => ({ c, intro: lesson }));
    session = { queue, total: cards.length, done: 0, hearts: 5, lesson, practice, right: 0, answers: 0, xp: 0 };
    document.body.classList.add('in-session');
    next();
  }
  function next() {
    const s = session;
    if (!s.queue.length) return finish(true);
    if (s.lesson && s.hearts <= 0) return finish(false);
    const item = s.queue[0], { c } = item, st = state(c);
    const top = `<div class="top"><button class="x" id="quit" aria-label="Quit">✕</button>
      <progress max="${s.total}" value="${s.done}"></progress>${s.lesson ? `<b>❤️ ${s.hearts}</b>` : ''}</div>`;

    if (item.intro) {
      main.innerHTML = `${top}<div class="stage"><p class="tag">New word</p><h1>${esc(c.a)}</h1>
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
        ${typed ? `<form id="form"><input id="ans" lang="${esc(c.lang)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type your answer">
          <div class="keys">${c.lang.startsWith('es') ? [...'áéíóúñü¿¡'].map(k => `<button type="button">${k}</button>`).join('') : ''}</div></form>` : '<p class="sub">Say the answer to yourself first.</p>'}
        <div id="result" aria-live="polite"></div></div>
        <div class="bottom" id="bottom"><button class="btn wide" id="go">${typed ? 'Check' : 'Show answer'}</button></div>`;
      if (listen) { $('say').onclick = () => speak(c); speak(c); $('nosound').onclick = () => { db.settings.audio = false; save(); next(); }; }
      if (reverse) speak(c);
      let revealed = false;
      const reveal = () => {
        if (revealed) return;
        const result = typed ? SRS.check($('ans').value, c.a) : null;
        revealed = true;
        const answer = reverse ? c.q : c.a;
        const msg = { exact: 'Correct!', close: 'Almost: check the spelling', wrong: 'Not quite' }[result] || 'Answer';
        $('result').className = result || '';
        $('result').innerHTML = `<b>${msg}</b><p>${esc(answer)}</p>${listen ? `<small>${esc(c.q)}</small>` : ''}`;
        if (typed) { $('ans').readOnly = true; $('ans').blur(); }
        if (!reverse) speak(c);
        const suggested = result === 'wrong' ? 1 : result === 'close' ? 2 : 3;
        const now = Date.now();
        $('bottom').innerHTML = `<p class="hint">How well did you remember it?</p><div class="grades">${
          ['Again', 'Hard', 'Good', 'Easy'].map((g, i) =>
            `<button class="g${i + 1} ${suggested === i + 1 ? 'pick' : ''}" data-g="${i + 1}">${g}<small>${s.practice ? '' : SRS.preview(st, i + 1, now)}</small></button>`).join('')}</div>`;
        $('bottom').querySelectorAll('button').forEach(b => b.onclick = () => grade(+b.dataset.g));
        // Delay focus so the Enter key that checked the answer cannot also grade it.
        setTimeout(() => { const p = main.querySelector('.pick'); if (p) p.focus(); }, 250);
      };
      $('go').onclick = reveal;
      if (typed) {
        $('form').onsubmit = e => { e.preventDefault(); if (!e.repeat) reveal(); };
        main.querySelectorAll('.keys button').forEach(b => b.onclick = () => {
          const i = $('ans'); if (i.readOnly) return;
          i.setRangeText(b.textContent, i.selectionStart, i.selectionEnd, 'end'); i.focus();
        });
        $('ans').focus();
      } else $('go').focus();
    }
    $('quit').onclick = () => show('learn');
  }

  function grade(g) {
    const s = session; if (!s) return;
    const { c } = s.queue.shift();
    const before = state(c);
    // Extra practice never pushes a card further out, but forgetting still counts.
    const after = s.practice && g > 1 ? before : SRS.schedule(before, g);
    db.cards[c.id] = after;
    s.answers++;
    if (g > 1) { s.right++; s.xp += 2; db.xp += 2; const k = dayKey(Date.now()); db.days[k] = (db.days[k] || 0) + 2; }
    else if (s.lesson && before.state !== 'new') s.hearts--;
    const again = g === 1 || (!s.practice && (after.state === 'learning' || after.state === 'relearning'));
    if (again) s.queue.splice(Math.min(3, s.queue.length), 0, { c, intro: false });
    else s.done++;
    save(); header(); next();
  }

  function finish(passed) {
    const s = session; session = null;
    if (passed && s.lesson) { s.xp += 10; db.xp += 10; const k = dayKey(Date.now()); db.days[k] = (db.days[k] || 0) + 10; save(); }
    header();
    main.innerHTML = `<div class="stage end"><div class="big-icon">${passed ? '🌱' : '💔'}</div>
      <h1>${passed ? 'Session complete' : 'Out of hearts'}</h1>
      <p class="sub">${s.xp} XP · ${s.answers ? Math.round(s.right / s.answers * 100) : 0}% recalled · ${streak()} day streak</p>
      ${passed ? '' : '<p>The words you practised are saved. Review them, then try again.</p>'}</div>
      <div class="bottom"><button class="btn wide" id="go">Continue</button></div>`;
    $('go').onclick = () => show('learn');
  }

  // Decks ---------------------------------------------------------------------
  function parseDeck(text, swap) {
    const lines = text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#'));
    const plain = s => { // strip HTML that Anki exports may contain
      const d = new DOMParser().parseFromString(s.replace(/\[sound:[^\]]*\]/g, ''), 'text/html');
      return d.body.textContent.trim().replace(/^"|"$/g, '').replace(/""/g, '"').trim();
    };
    return lines.map(l => {
      const sep = ['\t', ';', ','].find(x => l.includes(x)); if (!sep) return null;
      const i = l.indexOf(sep);
      let rest = l.slice(i + 1); if (sep === '\t') rest = rest.split('\t')[0];
      const pair = [plain(l.slice(0, i)), plain(rest)];
      return swap ? pair.reverse() : pair;
    }).filter(p => p && p[0] && p[1]);
  }
  function decks() {
    main.innerHTML = `<h2>Add your own deck</h2>
      <p>One card per line: <code>prompt ; answer</code>. Tabs and commas work too. In Anki, export as “Notes in Plain Text”.</p>
      <form id="f" class="card"><label>Name<input id="name" required></label>
      <label>Answer language<select id="lang"><option value="es-ES">Spanish</option><option value="fr-FR">French</option><option value="de-DE">German</option><option value="it-IT">Italian</option><option value="nl-NL">Dutch</option><option value="ja-JP">Japanese</option><option value="en-US">English / other</option></select></label>
      <label>File (optional)<input type="file" id="file" accept=".txt,.csv,.tsv,text/*"></label>
      <label>Cards<textarea id="text" rows="6" placeholder="the dog ; el perro"></textarea></label>
      <label class="row"><input type="checkbox" id="swap"> Swap columns (my file is answer first)</label>
      <button class="btn wide">Add deck</button></form>
      <h2>Your decks</h2><ul class="list">${db.decks.map((d, i) => `<li><span>${esc(d.title)} <small>${d.cards.length} cards</small></span><button class="link" data-i="${i}">Delete</button></li>`).join('') || '<li>None yet.</li>'}</ul>`;
    $('file').onchange = async e => { const f = e.target.files[0]; if (f) { $('text').value = await f.text(); if (!$('name').value) $('name').value = f.name.replace(/\.\w+$/, ''); } };
    $('f').onsubmit = e => {
      e.preventDefault();
      const cards = parseDeck($('text').value, $('swap').checked);
      if (!cards.length) return toast('No cards found. Use: prompt ; answer');
      db.decks.push({ id: 'd' + Date.now(), title: $('name').value.trim(), lang: $('lang').value, cards });
      save(); toast(cards.length + ' cards added'); show('learn');
    };
    main.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const d = db.decks[b.dataset.i];
      if (!confirm(`Delete "${d.title}" and its progress?`)) return;
      Object.keys(db.cards).filter(k => k.startsWith(d.id + ':')).forEach(k => delete db.cards[k]);
      db.decks.splice(b.dataset.i, 1); save(); decks();
    });
  }

  function settings() {
    const st = db.settings;
    main.innerHTML = `<h2>Settings</h2><div class="card">
      <label>Answering<select id="mode"><option value="type">Type the answer</option><option value="flip">Flashcards (self-graded)</option></select></label>
      <label>Daily goal<select id="g"><option>20</option><option>30</option><option>50</option><option>100</option></select></label>
      <label class="row"><input type="checkbox" id="audio" ${st.audio ? 'checked' : ''}> Audio and listening exercises</label></div>
      <h2>Backup</h2><p>Progress is stored only on this device.</p>
      <div class="card"><button class="btn" id="exp">Export backup</button><label>Restore from backup<input type="file" id="imp" accept=".json"></label></div>`;
    $('mode').value = st.mode; $('g').value = st.goal;
    $('mode').onchange = e => { st.mode = e.target.value; save(); };
    $('g').onchange = e => { st.goal = +e.target.value; save(); header(); };
    $('audio').onchange = e => { st.audio = e.target.checked; save(); };
    $('exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
      a.download = 'sprout-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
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
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !session && tab === 'learn') show('learn'); });
  show('learn');
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
