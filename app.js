{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const shuffle = a => { const b = a.slice(); for(let i = b.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const LV = window.LEVELS || [];
const QMAP = {};
LV.forEach(l => l.lessons.forEach((les, li) => les.qs.forEach((q, qi) => { QMAP[`${l.id}-${li}-${qi}`] = {q, lv:l, li}; })));
const ALLQ = Object.keys(QMAP);

let done = store.get('yk2-done', {});
let wrong = store.get('yk2-wrong', []);
const saveDone = () => store.set('yk2-done', done);
const saveWrong = () => store.set('yk2-wrong', wrong);
const lkey = (lv, li) => `${lv}-${li}`;
const lvDone = l => l.lessons.filter((_, i) => done[lkey(l.id, i)]).length;

$('#stamp').textContent = '2026年度改定対応・' + (window.YAKKA_UPDATED || '') + '時点';

/* ---------- question widget ---------- */
const qHTML = qid => {
  const q = QMAP[qid].q;
  const order = shuffle(q[1].map((_, i) => i));
  return `<div class="q" data-qid="${qid}"><div class="qt">${esc(q[0])}</div><div class="opts">${order.map(i => `<button type="button" data-o="${i}">${esc(q[1][i])}</button>`).join('')}</div><div class="ex" hidden></div></div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-o]'); if(!b) return;
  const box = b.closest('.q'); if(!box || box.dataset.ans) return;
  const qid = box.dataset.qid, q = QMAP[qid].q, pick = +b.dataset.o, ok = pick === q[2];
  box.dataset.ans = ok ? 'o' : 'x';
  box.querySelectorAll('[data-o]').forEach(x => { const k = +x.dataset.o; if(k === q[2]) x.classList.add('ok'); else if(k === pick) x.classList.add('ng'); x.setAttribute('aria-disabled', 'true'); });
  const ex = box.querySelector('.ex'); ex.hidden = false;
  ex.innerHTML = `<b class="${ok ? 'o' : 'x'}">${ok ? '正解' : '不正解'}</b>　${esc(q[3])}`;
  if(ok) wrong = wrong.filter(w => w !== qid); else if(!wrong.includes(qid)) wrong.push(qid);
  saveWrong();
  box.dispatchEvent(new CustomEvent('answered', {bubbles:true, detail:{qid, ok}}));
});

/* ---------- home ---------- */
const nextLesson = () => { for(const l of LV) for(let i = 0; i < l.lessons.length; i++) if(!done[lkey(l.id, i)]) return {l, i}; return null; };
const renderHome = () => {
  const total = LV.reduce((s, l) => s + l.lessons.length, 0), fin = Object.keys(done).length;
  const n = nextLesson();
  $('#resume').innerHTML = (n
    ? `<div><small>次のレッスン（${esc(n.l.name)} ${n.i + 1}）</small><b>${esc(n.l.lessons[n.i].t)}</b><small class="num">全体 ${fin} / ${total} 完了</small></div><a href="#${n.l.id}-${n.i + 1}"><button type="button" class="pri" tabindex="-1">続きから</button></a>`
    : `<div><b>全レッスン完了</b><small>まとめテストやスキマ1問で定着させましょう</small></div><a href="#quick"><button type="button" class="pri" tabindex="-1">スキマ1問</button></a>`)
    + (wrong.length ? `<div style="flex-basis:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line);padding-top:10px"><small>間違えた問題 <b class="num" style="display:inline">${wrong.length}</b> 問</small><a href="#review"><button type="button" tabindex="-1">復習する</button></a></div>` : '');
  $('#levels').innerHTML = LV.map(l => {
    const d = lvDone(l), t = l.lessons.length, mins = l.lessons.reduce((s, x) => s + x.min, 0);
    return `<a class="lv" data-lv="${l.id}" href="#${l.id}"><span class="blk">${esc(l.name)}</span><span class="bd"><span class="nm">${esc(l.sub)}</span><span class="gl" style="display:block">${esc(l.goal)}</span><span class="bar" style="display:block"><i style="width:${d / t * 100}%"></i></span><span class="meta num" style="display:block">${d} / ${t} レッスン・全部で約${mins}分</span></span></a>`;
  }).join('');
};

/* ---------- level ---------- */
const renderLevel = l => {
  $('#v-level').dataset.lv = l.id;
  $('#v-level').innerHTML = `<div class="lvhead"><div class="wrap"><a class="back" href="#home">← ホーム</a><h2>${esc(l.name)}：${esc(l.sub)}</h2><p>ゴール：${esc(l.goal)}</p></div></div>
  <div class="wrap"><ul class="blister">${l.lessons.map((les, i) => `<li><a href="#${l.id}-${i + 1}"><span class="pill ${done[lkey(l.id, i)] ? 'done' : ''}">${done[lkey(l.id, i)] ? '✓' : i + 1}</span><span class="tt">${esc(les.t)}</span><span class="mn">${les.min}分</span></a></li>`).join('')}</ul>
  <div class="next"><a href="#test-${l.id}"><button type="button" class="pri" tabindex="-1">${esc(l.name)}のまとめテスト（${l.lessons.length * 2}問）</button></a></div></div>`;
};

/* ---------- lesson ---------- */
const renderLesson = (l, i) => {
  const les = l.lessons[i], last = i === l.lessons.length - 1;
  const nxt = last ? (LV[LV.indexOf(l) + 1] ? `#${LV[LV.indexOf(l) + 1].id}-1` : '#home') : `#${l.id}-${i + 2}`;
  const nxtLabel = last ? (LV[LV.indexOf(l) + 1] ? `${LV[LV.indexOf(l) + 1].name}へ進む` : 'ホームへ') : '次のレッスン';
  $('#v-lesson').dataset.lv = l.id;
  $('#lesson').innerHTML = `<div class="crumb"><a href="#${l.id}">← ${esc(l.name)}の一覧</a><span class="num" style="align-self:center;color:var(--mute)">${i + 1} / ${l.lessons.length}・約${les.min}分</span></div>
  <article class="read"><span class="lvtag">${esc(l.name)}・${esc(l.sub)}</span><h2>${esc(les.t)}</h2>
   ${les.body ? `<h3 class="ph">解説</h3><div class="body">${les.body.map(x => `<p>${x}</p>`).join('')}</div>` : `<h3 class="ph">ポイント</h3><ul class="pts">${les.pts.map(x => `<li>${x}</li>`).join('')}</ul>`}
   ${les.more ? `<p class="more"><span>補足</span>${les.more}</p>` : ''}
  </article>
  <div class="talk"><span>一言で言うと</span><q>${esc(les.talk)}</q></div>
  <div class="chk" id="chk"><h3>確認問題</h3>${les.qs.map((_, qi) => qHTML(`${l.id}-${i}-${qi}`)).join('')}</div>
  <div class="next">${i ? `<a href="#${l.id}-${i}"><button type="button" tabindex="-1">前へ</button></a>` : '<span></span>'}<a href="${nxt}"><button type="button" class="pri" id="nx" tabindex="-1">${nxtLabel}</button></a></div>`;
  $('#chk').addEventListener('answered', () => {
    if($('#chk').querySelectorAll('.q[data-ans]').length === les.qs.length){ done[lkey(l.id, i)] = true; saveDone(); }
  });
  store.set('yk2-last', `${l.id}-${i + 1}`);
};

/* ---------- sequential quiz (test / review) ---------- */
const runSeq = (box, ids, title, backHref) => {
  let k = 0, score = 0;
  const step = () => {
    if(k >= ids.length){
      box.innerHTML = `<div class="crumb"><a href="${backHref}">← 戻る</a></div><h2>${esc(title)}</h2><div class="score num">${score} / ${ids.length}</div><p>${score === ids.length ? 'パーフェクト。人に説明できるレベルです。' : score >= ids.length * .7 ? 'いい感じ。間違えた所はホームの「復習する」から。' : 'レッスンをもう一度読んでから再挑戦してみましょう。'}</p><div class="next"><a href="${backHref}"><button type="button" tabindex="-1">戻る</button></a><a href="#home"><button type="button" class="pri" tabindex="-1">ホーム</button></a></div>`;
      return;
    }
    box.innerHTML = `<div class="crumb"><a href="${backHref}">← やめる</a><span class="num" style="align-self:center;color:var(--mute)">${k + 1} / ${ids.length}</span></div><h2>${esc(title)}</h2><div class="bar" style="margin:8px 0 16px"><i style="width:${k / ids.length * 100}%"></i></div><div id="sq">${qHTML(ids[k])}</div><div class="next" id="sqn" hidden><span></span><button type="button" class="pri" id="sqb">${k + 1 < ids.length ? '次へ' : '結果を見る'}</button></div>`;
    $('#sq').addEventListener('answered', e => { if(e.detail.ok) score++; $('#sqn').hidden = false; $('#sqb').focus(); });
    $('#sqb').addEventListener('click', () => { k++; step(); });
  };
  if(!ids.length){ box.innerHTML = `<h2>${esc(title)}</h2><p class="empty">対象の問題はありません。</p><a href="#home"><button type="button" class="pri" tabindex="-1">ホームへ</button></a>`; return; }
  step();
};

/* ---------- quick ---------- */
const renderQuick = () => {
  const pool = ALLQ.filter(id => done[lkey(QMAP[id].lv.id, QMAP[id].li)]);
  const from = pool.length >= 4 ? pool : ALLQ;
  const id = from[Math.floor(Math.random() * from.length)], m = QMAP[id];
  $('#v-quick').dataset.lv = m.lv.id;
  $('#quick').innerHTML = `<p class="meta">${esc(m.lv.name)}・${esc(m.lv.lessons[m.li].t)}</p>${qHTML(id)}<div class="next" id="qkn" hidden><a href="#${m.lv.id}-${m.li + 1}"><button type="button" tabindex="-1">レッスンを読む</button></a><button type="button" class="pri" id="qkb">もう1問</button></div>`;
  $('#quick').querySelector('.q').addEventListener('answered', () => { $('#qkn').hidden = false; });
  $('#qkb').addEventListener('click', renderQuick);
};

/* ---------- terms ---------- */
const renderTerms = () => {
  const q = $('#t-q').value.trim().toLowerCase();
  const hit = (window.TERMS || []).filter(t => !q || t.join(' ').toLowerCase().includes(q));
  $('#t-list').innerHTML = hit.length ? hit.map(([w, y, d]) => `<div class="term"><b>${esc(w)}</b><span class="y">${esc(y)}</span><p>${esc(d)}</p></div>`).join('') : '<p class="empty">見つかりません。別の言葉で探してみてください。</p>';
};
$('#t-q').addEventListener('input', renderTerms);
renderTerms();

/* ---------- hero ---------- */
const hero = $('#hero');
const drawHero = () => {
  const W = hero.clientWidth, H = hero.clientHeight; if(!W || !H) return;
  const narrow = W < 480, L = 8, R = 10, T = 16, B = 24, yrs = 17;
  const x = t => L + (W - L - R) * t / yrs, y = p => T + (H - T - B) * (1 - p / 105);
  const orig = [[0,100],[8,100],[8,78],[9,75],[10,72],[11,69],[12,66],[13,63],[13,56],[14,56],[15,50],[16,46],[17,46]];
  const gen = [[8,39],[9,35],[10,32],[11,30],[12,28.5],[13,27.5],[14,27],[15,26.5],[16,26],[17,26]];
  const step = a => a.map((p, i) => (i ? 'H' + x(p[0]).toFixed(1) + 'V' + y(p[1]).toFixed(1) : 'M' + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1))).join('');
  const area = a => step(a) + 'V' + y(0) + 'H' + x(a[0][0]) + 'Z';
  const lab = (tx, ty, t, anc, col) => `<text x="${tx}" y="${ty}" text-anchor="${anc || 'start'}" fill="${col || 'var(--ink)'}">${t}</text>`;
  const vl = (t, c) => `<line x1="${x(t)}" x2="${x(t)}" y1="${T - 4}" y2="${y(0)}" stroke="${c}" stroke-dasharray="3 4"/>`;
  hero.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
   <path d="${area(orig)}" fill="var(--c-of)"/><path d="${area(gen)}" fill="var(--c-gf)"/>
   ${vl(8, 'var(--c-ax)')}${vl(13, 'var(--c-ax)')}
   <path d="${step(orig)}" fill="none" stroke="var(--c-o)" stroke-width="3.5" stroke-linejoin="round"/><path d="${step(gen)}" fill="none" stroke="var(--c-g)" stroke-width="3" stroke-linejoin="round"/>
   <line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--c-ax)"/>
   ${lab(x(0) + 2, y(100) - 7, narrow ? '新薬：維持' : '新薬：薬価維持制度で横ばい')}
   ${lab(x(8) + 5, T + 8, narrow ? '後発参入' : '後発品参入・累積額控除', 'start', 'var(--c-g)')}
   ${lab(x(13) + 5, y(63) - 9, narrow ? 'G1' : '5年後からG1')}
   ${lab(x(8) + 5, y(39) + 17, narrow ? '後発品' : '後発品（先発×0.5）', 'start', 'var(--c-g)')}
   ${lab(x(0), H - 5, '発売', 'start', 'var(--mute)')}${lab(x(8), H - 5, '後発品', 'middle', 'var(--mute)')}${lab(x(13), H - 5, '+5年', 'middle', 'var(--mute)')}
  </svg>`;
};
const heroRO = new ResizeObserver(drawHero);
heroRO.observe(hero);

/* ---------- theme ---------- */
const themeBtn = $('#theme-btn');
const curTheme = () => document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const syncTheme = () => { themeBtn.textContent = curTheme() === 'dark' ? 'ライト' : 'ダーク'; };
themeBtn.addEventListener('click', () => {
  const next = curTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('yk2-theme', next); }catch(e){}
  syncTheme(); drawHero();
});
syncTheme();
const themeMO = new MutationObserver(syncTheme);
themeMO.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});

/* ---------- router ---------- */
const show = (v, tab) => {
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  document.querySelectorAll('nav.tab a').forEach(a => { if(a.dataset.v === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
};
const route = () => {
  const h = location.hash.slice(1) || 'home';
  const lvById = id => LV.find(l => l.id === id);
  let m;
  if(h === 'quick'){ renderQuick(); show('quick', 'quick'); }
  else if(h === 'terms'){ show('terms', 'terms'); }
  else if(h === 'review'){ delete $('#v-test').dataset.lv; runSeq($('#test'), shuffle(wrong.filter(id => QMAP[id])), '間違えた問題の復習', '#home'); show('test', 'home'); }
  else if((m = h.match(/^test-(\w+)$/)) && lvById(m[1])){ const l = lvById(m[1]); $('#v-test').dataset.lv = l.id; runSeq($('#test'), shuffle(ALLQ.filter(id => QMAP[id].lv === l)), `${l.name}のまとめテスト`, '#' + l.id); show('test', 'home'); }
  else if((m = h.match(/^(\w+)-(\d+)$/)) && lvById(m[1]) && lvById(m[1]).lessons[+m[2] - 1]){ renderLesson(lvById(m[1]), +m[2] - 1); show('lesson', 'home'); }
  else if(lvById(h)){ renderLevel(lvById(h)); show('level', 'home'); }
  else { renderHome(); show('home', 'home'); }
};
window.addEventListener('hashchange', route);
route();
}
