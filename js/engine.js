/* محرك الكتاب التفاعلي: صفحتان متقابلتان، قلب الصفحات، شروح بالنقر، أسئلة وأجوبة، اختبارات */
(function(){
  const BK = window.BOOK, G = BK.G, N = BK.N, PASS = BK.pass || 70;
  const $ = s => document.querySelector(s);
  const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const LET = ['أ','ب','ج','د','هـ'];
  const KEY = 'mughalatat:' + BK.id + ':v1';
  let S = { pos:0, page:0, quiz:{}, qa:{}, fs:1, night:false, sound:true, seen:false };
  try{ const raw = localStorage.getItem(KEY); if(raw) Object.assign(S, JSON.parse(raw)); }catch(e){}
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };

  const pages = BK.pages.slice();
  if(pages.length % 2) pages.push({t:'blank'});
  const NP = pages.length, SH2 = NP/2;

  /* ---------- mini markup ---------- */
  function mk(h){
    return h
      .replace(/\{\{([\w]+)(?:\|([^}]+))?\}\}/g, (m,k,t) => `<span class="k" data-k="${k}">${t || (G[k] ? G[k].t : k)}</span>`)
      .replace(/\[\[([\w]+)\|([^\]]+)\]\]/g, (m,k,t) => `<span class="s" data-n="${k}">${t}</span>`);
  }

  /* ---------- page bodies ---------- */
  function qaBody(p, i){
    return `<h1>${p.title}</h1><div class="orn"></div>` + (p.intro ? `<p class="sub">${mk(p.intro)}</p>` : '') +
      p.items.map((it, j) => { const k = i+'_'+j; return `<div class="qa ${S.qa[k]?'open':''}" data-qa="${k}"><button class="q">${mk(it[0])}</button><div class="a">${mk(it[1])}</div></div>`; }).join('');
  }
  function quizBody(p){
    const st = S.quiz[p.id] || {a:{}}; const total = p.qs.length;
    let done = 0, right = 0;
    const qs = p.qs.map((q, qi) => {
      const a = st.a[qi]; const answered = a !== undefined; if(answered){ done++; if(a === q.c) right++; }
      const opts = q.o.map((t, oi) => {
        let cls = ''; if(answered){ if(oi === q.c) cls = 'right'; else if(oi === a) cls = 'wrong'; }
        return `<button class="opt ${cls}" data-quiz="${p.id}" data-q="${qi}" data-o="${oi}" ${answered?'disabled':''}><b>${LET[oi]}</b>${mk(t)}</button>`;
      }).join('');
      return `<div class="qn"><div class="st">${ar(qi+1)}. ${mk(q.s)}</div>${opts}<div class="ex ${answered?'show':''}">${answered ? (a===q.c?'✔ ':'✘ ') + mk(q.e) : ''}</div></div>`;
    }).join('');
    let foot = '';
    if(done === total){
      const pct = Math.round(right/total*100);
      foot = `<div class="sum">نتيجتك: ${ar(right)} من ${ar(total)} (${ar(pct)}٪) ${pct>=PASS?'— أحسنت':'— راجع الشرح ثم أعد المحاولة'}</div><div style="text-align:center"><button class="btn" data-retry="${p.id}">إعادة الاختبار</button></div>`;
    }
    return `<h1>${p.title}</h1><div class="qz-h"><span>${p.exam?'الامتحان النهائي':'اختبار قصير'}</span><span>أجبتَ عن ${ar(done)} من ${ar(total)}</span></div><div class="orn"></div>${qs}${foot}`;
  }
  function quizStats(){
    const out = []; let fr = 0, ft = 0;
    pages.forEach((p, i) => { if(p.t === 'quiz'){
      const st = S.quiz[p.id] || {a:{}}; let d = 0, r = 0;
      p.qs.forEach((q, qi) => { if(st.a[qi] !== undefined){ d++; if(st.a[qi] === q.c) r++; } });
      out.push({p, i, d, r, n:p.qs.length});
      if(p.exam){ fr += r; ft += p.qs.length; }
    }});
    return {out, fr, ft};
  }
  function resultBody(){
    const {out, fr, ft} = quizStats();
    const bars = out.map(o => `<div>${o.p.short || o.p.title} <span class="link" data-go="${o.i}">(انتقل)</span> — ${ar(o.r)}/${ar(o.n)}<div class="bar"><i style="width:${o.n? o.r/o.n*100:0}%"></i></div></div>`).join('');
    const finDone = out.filter(o => o.p.exam).every(o => o.d === o.n);
    const pct = ft ? Math.round(fr/ft*100) : 0;
    let badge = `<span class="badge">أتمم الامتحان النهائي لتظهر نتيجتك</span>`;
    if(finDone) badge = pct >= PASS ? `<span class="badge ok">✦ اجتزتَ الفصل: ${ar(pct)}٪ ✦</span>` : `<span class="badge no">${ar(pct)}٪ — الحد الأدنى ${ar(PASS)}٪، أعد قراءة الفصل وحاول ثانية</span>`;
    const wrong = [];
    out.forEach(o => { const st = S.quiz[o.p.id] || {a:{}}; o.p.qs.forEach((q, qi) => { if(st.a[qi] !== undefined && st.a[qi] !== q.c) wrong.push({q, i:o.i}); }); });
    const wl = wrong.length ? `<h2>مواضع المراجعة</h2>` + wrong.slice(0,6).map(w => `<div class="box tan"><span class="lbl">راجع</span>${mk(w.q.s)} ← <b>${mk(w.q.o[w.q.c])}</b> <span class="link" data-go="${w.i}">(الاختبار)</span></div>`).join('') + (wrong.length>6 ? `<p class="sub">وعدد أخطائك ${ar(wrong.length)}؛ عُرضت ستة منها.</p>` : '') : '';
    return `<h1>نتيجة الفصل</h1><div class="orn"></div>${badge}${bars}${wl}`;
  }
  function tocBody(){
    const {out} = quizStats();
    const done = {}; out.forEach(o => { done[o.i] = o.d === o.n; });
    let last = '';
    const items = pages.map((p, i) => {
      if(!p.toc) return '';
      const mark = done[i] ? ' ✔' : '';
      return `<div class="step"><i><span>${ar(p.toc[0])}</span></i><div><span class="link" data-go="${i}">${p.toc[1]}</span>${mark} <small style="color:var(--ink2)">ص ${ar(i)}</small></div></div>`;
    }).join('');
    return `<h1>فهرس الفصل الأول</h1><div class="orn"></div>${items}`;
  }
  function body(p, i){
    switch(p.t){
      case 'qa': return qaBody(p, i);
      case 'quiz': return quizBody(p);
      case 'result': return resultBody();
      case 'toc': return tocBody();
      default: return mk(p.h || '');
    }
  }
  function pageHTML(i){
    const p = pages[i]; if(!p) return '';
    if(p.t === 'cover') return `<div class="cover">${BK.cover}</div>`;
    if(p.t === 'inside') return `<div class="inside">${BK.inside}</div>`;
    if(p.t === 'back') return `<div class="cover">${BK.back}</div>`;
    if(p.t === 'blank') return `<div class="page"><div class="frame"></div></div>`;
    return `<div class="page"><div class="frame"></div><i class="cn tl"></i><i class="cn tr"></i><i class="cn bl"></i><i class="cn br"></i>
      <div class="pg-head">${p.sec || ''}</div><div class="scroll ${p.t==='quiz'?'quiz':''}" data-p="${i}">${body(p, i)}</div><div class="pg-num">${ar(i)}</div></div>`;
  }
  function refreshDyn(){
    document.querySelectorAll('.scroll[data-p]').forEach(el => {
      const i = +el.dataset.p, p = pages[i];
      if(p.t === 'result' || p.t === 'toc' || p.t === 'quiz'){ const st = el.scrollTop; el.innerHTML = body(p, i); el.scrollTop = st; }
    });
    buildDrawer();
  }

  /* ---------- layout ---------- */
  let single = false, bookW = 0, bookH = 0, sheets = [], pos = 0;
  const book = $('#book');
  function measure(){
    const st = $('#stage'), W = st.clientWidth, H = st.clientHeight;
    single = !(W >= 820 && W/H >= 1.08);
    if(single){ const pw = Math.min(W-10, (H-14)*0.71); bookW = pw; bookH = pw/0.71; }
    else { bookW = Math.min(W-130, (H-14)*1.42); bookH = bookW/1.42; }
    book.style.width = bookW+'px'; book.style.height = bookH+'px';
    book.style.setProperty('--u', ((single?bookW:bookW/2)/100)+'px');
    document.body.classList.toggle('single', single);
  }
  function build(curPage){
    measure();
    book.querySelectorAll('.sheet').forEach(e => e.remove());
    sheets = [];
    const count = single ? NP : SH2;
    for(let j = 0; j < count; j++){
      const sh = document.createElement('div'); sh.className = 'sheet'; sh.style.width = single ? '100%' : '50%';
      const fi = single ? j : 2*j, bi = single ? -1 : 2*j+1;
      sh.innerHTML = `<div class="face front">${pageHTML(fi)}</div><div class="face back">${bi>=0?pageHTML(bi):''}</div>`;
      book.appendChild(sh); sheets.push(sh);
    }
    pos = single ? curPage : Math.ceil(curPage/2);
    apply(false);
    $('#slider').max = NP-1;
  }
  function curPageIndex(){ return single ? pos : Math.min(NP-1, Math.max(0, 2*pos - (pos>0?1:0))); }
  function apply(animate){
    const n = sheets.length;
    sheets.forEach((sh, i) => {
      const turned = i < pos, was = sh.classList.contains('turned');
      if(animate && turned !== was){ sh.style.zIndex = n+10; clearTimeout(sh._t); sh._t = setTimeout(() => { sh.style.zIndex = turned ? i : n-i; }, 1000); }
      else sh.style.zIndex = turned ? i : n-i;
      sh.classList.toggle('turned', turned);
      sh.classList.toggle('near', i >= pos-2 && i <= pos+1);
    });
    let tx = 0;
    if(!single){ if(pos === 0) tx = bookW*0.25; else if(pos === n) tx = -bookW*0.25; }
    book.style.transform = `translateX(${tx}px)`;
    const cur = curPageIndex();
    let label;
    if(single) label = pos === 0 ? 'الغلاف' : `صفحة ${ar(pos)} من ${ar(NP-1)}`;
    else if(pos === 0) label = 'الغلاف';
    else if(pos === n) label = 'الغلاف الخلفي';
    else label = `الصفحتان ${ar(2*pos-1)} – ${ar(2*pos)} من ${ar(NP-1)}`;
    $('#pgind').textContent = label;
    $('#slider').value = cur;
    $('#prog i').style.width = (cur/(NP-1)*100)+'%';
    $('#nextb').disabled = pos >= n - (single?1:0);
    $('#prevb').disabled = pos <= 0;
    S.page = cur; save();
  }
  function go(newPos, silent){
    const max = sheets.length - (single?1:0);
    newPos = Math.max(0, Math.min(max, newPos));
    if(newPos === pos) return;
    const far = Math.abs(newPos-pos);
    pos = newPos; hidePop();
    if(!silent) SFX.flip();
    apply(true);
  }
  function goPage(p){ go(single ? p : Math.ceil(p/2)); }
  const next = () => go(pos+1), prev = () => go(pos-1);

  /* ---------- popover ---------- */
  const pop = $('#pop');
  function hidePop(){ pop.style.display = 'none'; document.querySelectorAll('.k.on,.s.on').forEach(e => e.classList.remove('on')); }
  function showPop(el, d, title){
    hidePop(); el.classList.add('on');
    pop.innerHTML = `<button class="x" aria-label="إغلاق">×</button><h4>${title}</h4>` +
      (d.m ? `<div class="row"><b>المعنى</b>${mk(d.m)}</div>` : '') + (d.q ? `<div class="row"><b>المقصود</b>${mk(d.q)}</div>` : '') + (d.r ? `<div class="row"><b>المصدر</b>${d.r}</div>` : '');
    pop.style.display = 'block';
    const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = Math.min(innerWidth - pw - 8, Math.max(8, r.left + r.width/2 - pw/2));
    let top = r.bottom + 8; if(top + ph > innerHeight - 8) top = Math.max(60, r.top - ph - 8);
    pop.style.left = left+'px'; pop.style.top = top+'px';
    SFX.tap();
  }

  /* ---------- events ---------- */
  book.addEventListener('click', e => {
    const t = e.target;
    const k = t.closest('.k'), s = t.closest('.s');
    if(k){ const d = G[k.dataset.k]; if(d) showPop(k, d, d.t); return; }
    if(s){ const d = N[s.dataset.n]; if(d) showPop(s, d, d.t || 'شرح العبارة'); return; }
    const go1 = t.closest('[data-go]'); if(go1){ goPage(+go1.dataset.go); return; }
    const qq = t.closest('.qa .q'); if(qq){ const box = qq.parentElement; box.classList.toggle('open'); S.qa[box.dataset.qa] = box.classList.contains('open') ? 1 : 0; SFX.tap(); save(); return; }
    const opt = t.closest('.opt'); if(opt && !opt.disabled){
      const id = opt.dataset.quiz, qi = +opt.dataset.q, oi = +opt.dataset.o;
      const pg = pages.find(p => p.id === id); const st = S.quiz[id] || (S.quiz[id] = {a:{}});
      st.a[qi] = oi; const ok = oi === pg.qs[qi].c; ok ? SFX.ok() : SFX.bad(); save();
      const el = opt.closest('.scroll'), sc = el.scrollTop; el.innerHTML = body(pg, +el.dataset.p); el.scrollTop = sc;
      const done = pg.qs.every((q, j) => st.a[j] !== undefined);
      if(done){ const r = pg.qs.filter((q, j) => st.a[j] === q.c).length; if(r/pg.qs.length*100 >= PASS) setTimeout(() => SFX.pass(), 500); toast(r/pg.qs.length*100 >= PASS ? 'أحسنت، اجتزتَ هذا الاختبار' : 'راجع الشرح وأعد المحاولة'); }
      refreshDyn(); return;
    }
    const rt = t.closest('[data-retry]'); if(rt){
      const id = rt.dataset.retry; delete S.quiz[id]; save(); SFX.tap();
      const el = rt.closest('.scroll'); el.innerHTML = body(pages.find(p => p.id === id), +el.dataset.p); el.scrollTop = 0; refreshDyn(); return;
    }
  });
  document.addEventListener('click', e => {
    if(pop.style.display === 'block' && !e.target.closest('#pop') && !e.target.closest('.k,.s')) hidePop();
    if(e.target.closest('#pop .x')) hidePop();
    if($('#drawer').classList.contains('open') && !e.target.closest('#drawer') && !e.target.closest('#btn-toc')) $('#drawer').classList.remove('open');
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'ArrowLeft') next(); else if(e.key === 'ArrowRight') prev(); else if(e.key === 'Escape'){ hidePop(); $('#drawer').classList.remove('open'); }
  });
  let tx0 = null, ty0 = null;
  $('#stage').addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, {passive:true});
  $('#stage').addEventListener('touchend', e => {
    if(tx0 === null) return; const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0; tx0 = null;
    if(Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)*1.6){ dx > 0 ? next() : prev(); }
  }, {passive:true});
  $('#nextb').onclick = next; $('#prevb').onclick = prev;
  $('#slider').oninput = e => goPage(+e.target.value);

  function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2600); }
  function applyPrefs(){
    document.body.classList.toggle('night', S.night); document.documentElement.style.setProperty('--fs', S.fs);
    $('#btn-snd').classList.toggle('off', !S.sound); SFX.set(S.sound);
    $('#btn-snd').textContent = S.sound ? '🔊 الصوت' : '🔇 الصوت';
    $('#btn-night').textContent = S.night ? '☀ نهار' : '☾ ليل';
  }
  $('#btn-snd').onclick = () => { S.sound = !S.sound; applyPrefs(); save(); SFX.tap(); };
  $('#btn-night').onclick = () => { S.night = !S.night; applyPrefs(); save(); };
  $('#btn-fp').onclick = () => { S.fs = Math.min(1.4, +(S.fs+0.08).toFixed(2)); applyPrefs(); save(); };
  $('#btn-fm').onclick = () => { S.fs = Math.max(0.78, +(S.fs-0.08).toFixed(2)); applyPrefs(); save(); };
  $('#btn-full').onclick = () => { if(!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
  $('#btn-toc').onclick = () => $('#drawer').classList.toggle('open');
  function buildDrawer(){
    const {out} = quizStats(); const done = {}; out.forEach(o => { done[o.i] = o.d === o.n; });
    let h = `<h3>فهرس الكتاب</h3>`;
    pages.forEach((p, i) => { if(p.toc || p.t === 'quiz' || p.t === 'cover') h += `<a data-d="${i}">${p.t==='cover' ? 'الغلاف' : (p.toc ? p.toc[1] : '✎ ' + (p.short || p.title))}${done[i] ? ' ✔' : ''}<small>${ar(i)}</small></a>`; });
    $('#drawer').innerHTML = h;
  }
  $('#drawer').addEventListener('click', e => { const a = e.target.closest('[data-d]'); if(a){ goPage(+a.dataset.d); $('#drawer').classList.remove('open'); } });

  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const c = curPageIndex(); build(c); }, 200); });
  addEventListener('pointerdown', () => { try{ SFX.open && 0; }catch(e){} }, {once:true});

  $('#ttl').textContent = BK.title;
  applyPrefs(); buildDrawer();
  build(Math.min(S.page || 0, NP-1));
  if(!S.seen){ setTimeout(() => toast('اقلب الصفحات بالأسهم، وانقر على الكلمات المسطَّرة لتظهر معانيها'), 900); S.seen = true; save(); }
  window.__book = {goPage, get pos(){ return pos; }, pages, S};
})();
