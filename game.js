// Game mode: pick an answer, build it from tiles, match pairs. Tiles can be tapped or dragged.
const Game = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const options = a => a.split(/\s*[\/;|]\s*/).map(s => s.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
  const bare = s => s.replace(/[?!.,;:"“”«»—–]/g, ' ').replace(/\s+/g, ' ').trim();

  // Pointer events work for both mouse and touch (HTML drag and drop does not on phones).
  function draggable(el, onTap, onDrop) {
    let start = null, moved = false;
    el.onpointerdown = e => { if (e.button) return; start = [e.clientX, e.clientY]; moved = false; el.setPointerCapture(e.pointerId); };
    el.onpointermove = e => {
      if (!start) return;
      const dx = e.clientX - start[0], dy = e.clientY - start[1];
      if (!moved && Math.hypot(dx, dy) < 8) return;
      moved = true; el.classList.add('dragging'); el.style.transform = `translate(${dx}px,${dy}px)`;
    };
    const reset = () => { start = null; el.classList.remove('dragging'); el.style.transform = ''; };
    el.onpointerup = e => {
      if (!start) return;
      el.style.pointerEvents = 'none';
      const under = document.elementFromPoint(e.clientX, e.clientY);
      el.style.pointerEvents = '';
      reset();
      if (moved) onDrop(under, e.clientX, e.clientY); else onTap();
    };
    el.onpointercancel = reset;
    el.onclick = e => { if (e.detail === 0) onTap(); }; // keyboard
  }

  // Shows the verdict, then hands over to the app for the Again/Hard/Good/Easy rating.
  function verdict(box, correct, c, hint, done) {
    box.className = correct ? 'exact' : 'wrong';
    box.innerHTML = `<b>${correct ? 'Correct!' : 'Not quite'}</b><p lang="ru">${esc(c.a)}</p><small>${esc(c.q)}</small>${hint}`;
    done(correct);
  }

  // Active recall: the choices and tiles stay hidden until you have tried to remember the answer.
  function recall(area, bottom, label, show) {
    area.hidden = true;
    bottom.innerHTML = `<p class="hint">Say the answer to yourself first.</p><button class="btn wide" id="ready">${label}</button>`;
    const b = bottom.querySelector('#ready');
    b.onclick = () => { area.hidden = false; show(); };
    b.focus();
  }

  function choose({ c, pool, stage, bottom, toRussian, listen, speak, hint, done }) {
    const side = toRussian ? 'a' : 'q';
    const taken = new Set([c[side]]), others = [];
    for (const o of shuffle(pool)) {
      if (others.length === 3) break;
      if (taken.has(o[side]) || o.q === c.q || o.a === c.a) continue;
      taken.add(o[side]); others.push(o);
    }
    stage.innerHTML = `<p class="tag">${listen ? 'What did you hear?' : toRussian ? 'Pick the Russian' : 'Pick the meaning'}</p>
      ${listen ? '<button class="say big" id="say">🔊 Play again</button>' : `<h1>${esc(toRussian ? c.q : c.a)}</h1>`}
      <div class="choices">${shuffle([c, ...others]).map(o => `<button class="choice" data-right="${o === c ? 1 : ''}">${esc(o[side])}</button>`).join('')}</div>
      <div id="result" aria-live="polite"></div>`;
    recall(stage.querySelector('.choices'), bottom, 'Show choices', () => { bottom.innerHTML = '<button class="btn wide" disabled>Choose an answer</button>'; });
    if (listen) { stage.querySelector('#say').onclick = () => speak(c); speak(c); }
    else if (!toRussian) speak(c);
    stage.querySelectorAll('.choice').forEach(b => b.onclick = () => {
      stage.querySelectorAll('.choice').forEach(x => { x.disabled = true; if (x.dataset.right) x.classList.add('right'); });
      if (!b.dataset.right) b.classList.add('miss');
      if (toRussian) speak(c);
      verdict(stage.querySelector('#result'), !!b.dataset.right, c, hint, done);
    });
  }

  function build({ c, pool, stage, bottom, speak, check, hint, done }) {
    const target = bare(options(c.a)[0]);
    const words = target.split(' ').length > 1;
    const split = s => words ? bare(s).split(' ') : [...bare(s).replace(/ /g, '')];
    const parts = split(target);
    const extra = shuffle(pool.flatMap(o => o === c ? [] : split(options(o.a)[0])).filter(p => !parts.includes(p)));
    const tiles = shuffle([...parts, ...[...new Set(extra)].slice(0, 3)]);
    stage.innerHTML = `<p class="tag">${words ? 'Build the sentence' : 'Spell the word'}</p><h1>${esc(c.q)}</h1>
      <div class="work"><div class="line" aria-label="Your answer"></div>
      <div class="bank">${tiles.map(t => `<button class="tile" lang="ru">${esc(t)}</button>`).join('')}</div></div>
      <div id="result" aria-live="polite"></div>`;
    const line = stage.querySelector('.line'), bank = stage.querySelector('.bank');
    let go = null, locked = false;
    const update = () => { go.disabled = !line.children.length; };
    stage.querySelectorAll('.tile').forEach(t => draggable(t,
      () => { if (locked) return; (t.parentNode === bank ? line : bank).append(t); update(); },
      (under, x, y) => {
        if (locked || !under) return;
        const dest = under.closest('.line, .bank');
        if (!dest) return;
        // Insert before the first tile that comes after the drop point.
        const next = [...dest.children].find(o => {
          if (o === t) return false;
          const r = o.getBoundingClientRect();
          return y < r.top || (y <= r.bottom && x < r.left + r.width / 2);
        });
        dest.insertBefore(t, next || null); update();
      }));
    const check_ = () => {
      locked = true;
      const got = [...line.children].map(t => t.textContent).join(words ? ' ' : '');
      // Letter tiles have no spaces, so compare without them.
      const correct = check(got, c.a) === 'exact' || (!words && check(got, target.replace(/ /g, '')) === 'exact');
      speak(c);
      verdict(stage.querySelector('#result'), correct, c, hint, done);
    };
    recall(stage.querySelector('.work'), bottom, 'Show tiles', () => {
      bottom.innerHTML = '<button class="btn wide" id="go" disabled>Check</button>';
      go = bottom.querySelector('#go'); go.onclick = check_;
    });
  }

  function match({ cards, stage, bottom, speak, done }) {
    const tile = (c, i, side) => `<button class="tile pair" data-i="${i}" data-side="${side}">${esc(side === 'a' ? options(c.a)[0] : c.q)}</button>`;
    const indexed = cards.map((c, i) => [c, i]);
    stage.innerHTML = `<p class="tag">Match the pairs</p><p class="sub">Tap two, or drag one onto the other.</p>
      <div class="match"><div>${shuffle(indexed).map(([c, i]) => tile(c, i, 'q')).join('')}</div>
      <div>${shuffle(indexed).map(([c, i]) => tile(c, i, 'a')).join('')}</div></div>`;
    bottom.innerHTML = '<button class="btn wide" id="go" disabled>Continue</button>';
    let picked = null, left = cards.length;
    const select = t => { stage.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); picked = t; if (t) t.classList.add('sel'); };
    function pair(x, y) {
      if (x.dataset.i === y.dataset.i) {
        [x, y].forEach(t => { t.disabled = true; t.classList.add('right'); });
        speak(cards[x.dataset.i]); select(null);
        if (!--left) { const go = bottom.querySelector('#go'); go.disabled = false; go.onclick = done; go.focus(); }
      } else {
        select(null);
        [x, y].forEach(t => { t.classList.add('miss'); setTimeout(() => t.classList.remove('miss'), 600); });
      }
    }
    stage.querySelectorAll('.pair').forEach(t => draggable(t,
      () => {
        if (t.disabled) return;
        if (picked && picked.dataset.side !== t.dataset.side) pair(picked, t); else select(picked === t ? null : t);
      },
      under => {
        const o = under && under.closest('.pair');
        if (!t.disabled && o && !o.disabled && o.dataset.side !== t.dataset.side) pair(t, o);
      }));
  }

  // Up to five cards whose two sides are all different, so every pair is unambiguous.
  function matchSet(cards) {
    const q = new Set(), a = new Set();
    return shuffle(cards).filter(c => !q.has(c.q) && !a.has(c.a) && q.add(c.q) && a.add(c.a)).slice(0, 5);
  }

  return { choose, build, match, matchSet };
})();
