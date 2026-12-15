/* 聖火令 · 教導中心 · 前端邏輯 */
const LANGS = [
  {k:'yue', label:'粵', name:'繁體粵語'},
  {k:'cmn', label:'普', name:'普通話'},
  {k:'en',  label:'EN', name:'English'},
  {k:'vi',  label:'VI', name:'Tiếng Việt'}
];

const App = {
  lang: 'yue',
  page: 'home',
  data: [],
  lessonId: null,
  bookFiltered: [],
  bookShown: 0,
  PAGE_SIZE: 30,
  speechOn: false,

  init(){
    this.lang = localStorage.getItem('decree_lang') || 'yue';
    this.renderLangSwitch();
    this.initVoice();
    VoiceEngine.init();
    // 🔴 熄屏續播守衛：hidden 時唔停任何音源
    this._initBackgroundPlayGuard();
    this.setupMediaSession();
    // 🔴 離線狀態提示（2026-12-14）
    this._initOfflineBadge();
    // 🔴 神聖本源：進入 App 自動播放（2026-12-14 輝哥）
    this.autoStartMusic();
    // 🔴 逐句綠色高亮（2026-12-15 輝哥）：朗讀時文字變綠，知道讀到邊
    this._initHighlight();
    fetch('data/decrees.json')
      .then(r => r.json())
      .then(d => {
        this.data = d;
        document.getElementById('loader').classList.add('hide');
        // 支援 ?page=lessons / ?page=lesson&lesson=L3 / ?page=book / ?page=search
        const params = new URLSearchParams(location.search);
        const pg = params.get('page');
        const lid = params.get('lesson');
        if(pg){ this.go(pg, lid?{lesson:lid}:{}); }
        else this.go('home');
        // 🔴 一登入即自動下載當前語言全部 MP3（令熄屏／離線都能背景播）
        this.startPreload();
      })
      .catch(e => {
        document.getElementById('loader').innerHTML =
          '<div class="loader-mark">✦</div><div class="loader-text">載入失敗，請重新整理</div>';
        console.error(e);
      });
  },

  // ===== 音頻自動預載（一登入即下載當前語言全部 MP3）=====
  preload: null,

  startPreload(){
    if(this.preload && this.preload.running) return;
    const lang = this.lang;
    const key = 'decree_preload_' + lang;
    if(localStorage.getItem(key) === 'done'){
      // 已完成過，只做後台靜默補漏
      this._preloadRun(lang, true);
      return;
    }
    this._preloadRun(lang, false);
  },

  _preloadRun(lang, silent){
    const list = (this.data || [])
      .filter(r => (r[lang]||'').trim().length >= 10)
      .map(r => ({i:r.i, url:this.verseUrl(r.i, lang)}));
    if(!list.length) return;
    this.preload = {running:true, lang, done:0, total:list.length, ok:0, fail:0, cancelled:false};
    if(!silent) this._showPreloadBar();

    const CONC = 4;
    let idx = 0;
    const next = () => {
      if(this.preload.cancelled) return;
      if(idx >= list.length){
        this.preload.running = false;
        const pct = this.preload.total ? this.preload.ok/this.preload.total : 0;
        if(pct >= 0.98){
          try{ localStorage.setItem('decree_preload_'+lang, 'done'); }catch(e){}
        }
        this._updatePreloadBar(true);
        setTimeout(()=>this._hidePreloadBar(), 1200);
        return;
      }
      const item = list[idx++];
      // 直接 fetch 就夠 —— sw.js 嘅 cache-first 會自動存入 Cache Storage
      fetch(item.url, {cache:'default'})
        .then(res => {
          if(res && (res.ok || res.type === 'opaque')){
            this.preload.ok++;
            // 讀完 body 確保 SW 真係完成 cache.put，唔好留半截 stream
            try{ return res.arrayBuffer ? res.arrayBuffer().catch(()=>{}) : null; }catch(e){}
          } else this.preload.fail++;
        })
        .catch(()=>{ this.preload.fail++; })
        .finally(()=>{
          this.preload.done++;
          if(this.preload.done % 10 === 0) this._updatePreloadBar(false);
          next();
        });
    };
    for(let k=0; k<CONC; k++) next();
  },

  cancelPreload(){
    if(this.preload) this.preload.cancelled = true;
    this._hidePreloadBar();
  },

  _showPreloadBar(){
    if(document.getElementById('preloadBar')) return;
    const bar = document.createElement('div');
    bar.id = 'preloadBar';
    bar.className = 'preload-bar';
    bar.innerHTML = `<div class="pb-head">
        <span class="pb-title">⬇ 下載中 · 供熄屏背景播放</span>
        <button class="pb-close" onclick="App.cancelPreload()">✕</button>
      </div>
      <div class="pb-track"><div class="pb-fill" id="pbFill"></div></div>
      <div class="pb-num" id="pbNum">0 / 0</div>`;
    document.body.appendChild(bar);
  },

  _updatePreloadBar(done){
    const p = this.preload; if(!p) return;
    const fill = document.getElementById('pbFill');
    const num = document.getElementById('pbNum');
    const pct = p.total ? Math.round(p.done/p.total*100) : 0;
    if(fill) fill.style.width = pct + '%';
    if(num){
      num.textContent = done
        ? `✓ 已完成 ${p.ok}/${p.total}（可熄屏背景播）`
        : `${p.done} / ${p.total} · ${pct}%`;
    }
    if(done){
      const bar = document.getElementById('preloadBar');
      if(bar) bar.classList.add('done');
    }
  },

  _hidePreloadBar(){
    const bar = document.getElementById('preloadBar');
    if(bar) bar.remove();
  },

  // 🔴 離線狀態：離線時顯示提示，Network 未被 SW 攔截（SW 只攔 fetch，在線/離線照常）
  _initOfflineBadge(){
    if(this._offlineBadgeReady) return;
    this._offlineBadgeReady=true;
    const upd=()=>{
      const b=document.getElementById('offlineBadge');
      if(!b) return;
      b.style.display = navigator.onLine ? 'none' : 'block';
      const v=b.getAttribute('data-'+this.lang);
      if(v) b.textContent=v;
    };
    window.addEventListener('online', upd);
    window.addEventListener('offline', upd);
    this._updateOfflineBadge=upd;
    upd();
  },

  // 🔴 逐句綠色高亮（2026-12-15 輝哥）：朗讀邊句，文字就邊句變綠
  _initHighlight(){
    if(this._hlReady)return;
    this._hlReady=true;
    this._hlRef=null;
    // 定時檢查 currentTime（0.12秒），更新高亮
    this._hlTimer=setInterval(()=>this._updateHighlight(),120);
  },
  _clearHighlight(){
    document.querySelectorAll('.hl-line.reading').forEach(el=>el.classList.remove('reading'));
    document.querySelectorAll('.hl-line.done').forEach(el=>el.classList.remove('done'));
  },
  _updateHighlight(){
    const a=this.audioEl;
    if(this._hlRef==null) return;
    const seg=document.querySelector(`.hl-seg[data-seg="${this._hlRef}"]`);
    // 🔴 2026-12-15：而家條文唔喺畫面（例如轉去書籤篩選）→ 清 guard，
    //    一返嚟再 render 就即刻補畫綠色，唔會再「冇咗高亮」
    if(!seg){ this._hlLastRef=null; this._hlLastIdx=null; this._hlLastSeg=null; return; }
    const lines=seg.querySelectorAll('.hl-line');
    if(!lines.length){ this._hlLastRef=null; this._hlLastIdx=null; this._hlLastSeg=null; return; }
    const T=(typeof window!=='undefined'&&window.VERSE_TIMING)||{};
    const spans=T[this._hlRef+'_'+((a&&a._fallbackLang)||this.lang)];
    if(!spans || !spans.length) return;
    const t=a?a.currentTime:0;
    let idx=-1;
    for(let k=0;k<spans.length;k++){
      if(t>=spans[k][0]-0.05 && t<=spans[k][1]+0.12){ idx=k;break; }
    }
    // 暫停／播完／重繪：沿用上次讀到嘅位置，唔好清走綠色
    if(idx<0 && a && a.paused && this._hlIdx>=0) idx=this._hlIdx;
    if(idx>=0) this._hlIdx=idx;
    // 🔴 區間數未必等於行數（TTS 自然斷句）：
    //    差1以內 → 直接對應；差好多 → 按比例映射，避免錯位
    let li;
    if(idx<0) li=(a&&a.paused&&this._hlIdx>=0)?Math.min(lines.length-1,this._hlIdx):-1;
    else if(Math.abs(spans.length-lines.length)<=1) li=Math.min(idx,lines.length-1);
    else li=Math.min(lines.length-1, Math.floor(idx/spans.length*lines.length));
    // 只喺 index／DOM 節點真係變咗先更新（重繪後 seg 係新節點，會強制重畫）
    if(this._hlLastRef===this._hlRef && this._hlLastIdx===li && this._hlLastSeg===seg) return;
    this._hlLastRef=this._hlRef;this._hlLastIdx=li;this._hlLastSeg=seg;
    lines.forEach((el,k)=>{
      el.classList.toggle('reading', k===li);
      el.classList.toggle('done', li>=0 && k<li);
    });
    // 自動捲動到正在讀嗰行（唔影響用戶手動捲動太多：只喺卡片可見時）
    if(li>=0 && lines[li]){
      const card=lines[li].closest('.verse');
      if(card && card.classList.contains('speaking')){
        lines[li].scrollIntoView({block:'nearest',behavior:'smooth'});
      }
    }
  },
  // 🔴 2026-12-15 輝哥：書籤／篩選／重繪之後，補返「而家聽緊嗰條」嘅所在卡片同綠色高亮
  _repaintHighlight(){
    this._hlLastRef=null; this._hlLastIdx=null; this._hlLastSeg=null;
    this._markSpeaking();
    this._updateHighlight();
    this._updateNowChip();
  },
  _markSpeaking(){
    document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
    if(this.playing!==true || this._nowEntryId==null) return;
    const el=document.getElementById('verse-'+this._nowEntryId);
    if(el) el.classList.add('speaking');
  },
  _allEntries(){
    if(this._allEntriesCache && this._allEntriesCache.lang===this.lang) return this._allEntriesCache.entries;
    const rows=(this.data||[]).filter(r=>r.i>=this.BODY_START && (r[this.lang]||r.yue||'').trim());
    const entries=this.buildEntries(rows);
    this._allEntriesCache={lang:this.lang, entries};
    return entries;
  },
  _entryIdOfRef(ref){
    if(ref==null) return null;
    const map=this._entryMap||{};
    for(const k in map){
      const e=map[k];
      if(e && (Number(e.id)===Number(ref) || (e.lines||[]).some(x=>x.i===ref))) return e.id;
    }
    try{
      const e=this._allEntries().find(en=>en.id===ref || (en.lines||[]).some(x=>x.i===ref));
      return e?e.id:ref;
    }catch(err){ return ref; }
  },
  _updateNowChip(){
    const chip=document.getElementById('nowChip');
    if(!chip) return;
    if(this._nowRef==null || this._nowEntryId==null){ chip.style.display='none'; return; }
    const title=this._nowTrackTitle(this._nowEntryId);
    const playing=this.audioEl && !this.audioEl.paused && this.playing===true;
    const L=({yue:{now:'正在聽',paused:'已暫停',last:'上次聽',back:'返去'},
              cmn:{now:'正在听',paused:'已暂停',last:'上次听',back:'返回'},
              en:{now:'Now playing',paused:'Paused',last:'Last played',back:'Back'},
              vi:{now:'Đang nghe',paused:'Tạm dừng',last:'Lần trước',back:'Quay lại'}})[this.lang];
    const st=playing?('♪ '+L.now):((this.audioEl && this.audioEl.paused && this.playing===true)?('⏸ '+L.paused):('↩ '+L.last));
    chip.style.display='flex';
    chip.classList.toggle('paused',!playing);
    chip.innerHTML=`<span class="now-chip-dot"></span>
      <span class="now-chip-label">${st} · ${this.esc(title.slice(0,34))}</span>
      <button class="now-chip-btn" onclick="App.returnToPlaying()">↩ ${L.back}</button>`;
  },
  // 🔴 2026-12-15 輝哥：播放器顯示「法令編號 + 名稱」（好似 MPV 播放清單嘅曲目名）
  //   標題行嘅編號可能排喺頭或尾（OCR 原文），統一排成「編號 名稱」
  _nowTrackTitle(id){
    if(id==null) id=(this._nowEntryId!=null)?this._nowEntryId:(this._nowRef!=null?this._entryIdOfRef(this._nowRef):null);
    if(id==null) return '';
    let e=(this._entryMap&&this._entryMap[id])||null;
    if(!e){ try{ e=this._allEntries().find(x=>x.id===id)||null; }catch(err){} }
    const raw=e?this._clean(e.title||''):'';
    if(!raw) return '#'+id;
    const m=raw.match(/\d+\.\d+[A-Za-z]?/);
    if(m){
      const code=m[0];
      const name=this._clean(raw.replace(code,' '));
      return name?`${code} ${name}`:code;
    }
    return raw;
  },
  // 由任何地方（書籤頁／其他頁）一撳返去而家聽緊嗰條法令，綠色高亮照舊
  returnToPlaying(){
    if(this._nowRef==null && this._nowEntryId==null) return;
    const id=this._nowEntryId!=null?this._nowEntryId:this._entryIdOfRef(this._nowRef);
    if(this.page!=='book') this.go('book');
    const hasInFiltered=(this.bookFiltered||[]).some(r=>r.i===id);
    if(!hasInFiltered){
      const sel=document.getElementById('rayFilter'); if(sel) sel.value='all';
      const s=document.getElementById('bookSearch'); if(s) s.value='';
      this.bookFiltered=null;
      this._ray='all';
    }
    this.bookRows();
    const entries=this.buildEntries(this.bookFiltered);
    const idx=entries.findIndex(e=>e.id===id);
    this.bookShown=Math.max(this.PAGE_SIZE, idx>=0?idx+1:(this.bookShown||this.PAGE_SIZE));
    this.renderBook();
    const c=document.getElementById('resultCount');
    if(c) c.textContent=`${{yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'}[this.lang]} ${this.bookFiltered.length} ${{yue:'段',cmn:'段',en:'passages',vi:'đoạn'}[this.lang]}`;
    this.updateMore();
    setTimeout(()=>{
      const el=document.getElementById('verse-'+id);
      if(el){
        this._repaintHighlight();
        el.scrollIntoView({behavior:'smooth',block:'center'});
        el.classList.add('jump-flash');
        setTimeout(()=>el.classList.remove('jump-flash'),2200);
      }
    },90);
  },

  // ===== 書籤（2026-12-14 輝哥：尋日聽過覺得好，要返去再練）=====
  _bmKey(){ return 'shenghuo_bookmarks'; },
  getBookmarks(){
    try{ const a=JSON.parse(localStorage.getItem(this._bmKey())||'[]'); return Array.isArray(a)?a:[]; }
    catch(e){ return []; }
  },
  isBookmark(i){ return this.getBookmarks().indexOf(Number(i))>=0; },
  toggleBookmark(i){
    i=Number(i);
    const list=this.getBookmarks();
    const pos=list.indexOf(i);
    if(pos>=0) list.splice(pos,1); else list.push(i);
    try{ localStorage.setItem(this._bmKey(), JSON.stringify(list)); }catch(e){}
    this.toast(pos>=0
      ? ({yue:'已移除書籤',cmn:'已移除书签',en:'Bookmark removed',vi:'Đã xóa dấu'})[this.lang]
      : ({yue:'已加書籤 · 可喺「書籤」返去再練',cmn:'已加书签 · 可在「书签」返回再练',en:'Bookmarked — find it in Bookmarks',vi:'Đã lưu — xem trong Dấu'})[this.lang]);
    // 更新所有畫面上嘅書籤掣（唔使重新 render 成頁）
    document.querySelectorAll('.bm-btn').forEach(b=>{
      if(Number(b.dataset.bm)===i) this._paintBmBtn(b,i);
    });
    // 若而家正篩選書籤，重新 render 反映增刪
    const sel=document.getElementById('rayFilter');
    if(sel && sel.value==='bookmark') this.filterBook(document.getElementById('bookSearch')?.value||'');
  },
  _paintBmBtn(btn,i){
    const on=this.isBookmark(i);
    btn.classList.toggle('on',on);
    btn.textContent=on?'★':'☆';
    btn.title=on?({yue:'移除書籤',cmn:'移除书签',en:'Remove bookmark',vi:'Xóa dấu'})[this.lang]
                :({yue:'加書籤（返去再練）',cmn:'加书签（返回再练）',en:'Bookmark (re-practice)',vi:'Lưu (luyện lại)'})[this.lang];
  },

  t(key){
    const el = document.querySelector(`[data-${key}]`);
    return el ? el.getAttribute('data-'+this.lang) : '';
  },

  applyStaticLang(){
    document.querySelectorAll('[data-yue]').forEach(el=>{
      const v = el.getAttribute('data-'+this.lang);
      if(v) el.textContent = v;
    });
    this.renderLangSwitch();
  },

  renderLangSwitch(){
    const html = LANGS.map(l=>
      `<button class="lang-btn ${l.k===this.lang?'active':''}" onclick="App.setLang('${l.k}')" title="${l.name}">${l.label}</button>`
    ).join('');
    // 同時渲染兩個位置：頂欄（細）+ 主頁（大、明顯）
    ['langSwitch','homeLangs'].forEach(id=>{
      const box = document.getElementById(id);
      if(box) box.innerHTML = html;
    });
  },

  setLang(k){
    this.lang = k;
    localStorage.setItem('decree_lang', k);
    this.bookFiltered = [];
    this.bookShown = this.PAGE_SIZE;
    this._mergedCache = null;
    this._allEntriesCache = null;
    this._ray = 'all';
    this.applyStaticLang();
    if(this._updateOfflineBadge) this._updateOfflineBadge();
    this.render();
    // 切語言後自動預載該語言音頻（供熄屏背景播放 + 離線）
    this.startPreload();
  },

  go(page, opt){
    this.page = page;
    if(opt && opt.lesson) this.lessonId = opt.lesson;
    document.querySelectorAll('.navitem').forEach(n=>
      n.classList.toggle('active', n.dataset.nav===page));
    window.scrollTo({top:0,behavior:'instant'});
    this.render();
  },

  render(){
    const m = document.getElementById('main');
    try{
      if(this.page==='home') m.innerHTML = this.viewHome();
      else if(this.page==='lessons') m.innerHTML = this.viewLessons();
      else if(this.page==='lesson') m.innerHTML = this.viewLesson();
      else if(this.page==='book') m.innerHTML = this.viewBook();
      else if(this.page==='search') m.innerHTML = this.viewSearch();
      this.applyStaticLang();
      this.renderLangSwitch();
    }catch(e){
      m.innerHTML='<div style="padding:30px;color:#d8b25c;font-family:monospace;font-size:12px;line-height:1.7">⚠ RENDER ERR: '+e.message+'<br><pre style="white-space:pre-wrap;font-size:10px">'+(e.stack||'').split('\n').slice(0,5).join('\n')+'</pre></div>';
      console.error(e);
    }
  },

  // ---------- 首頁 ----------
  viewHome(){
    const L = (o)=>o?.[this.lang]||o?.yue||'';
    const quotes = {
      yue:'每一刻，每個人或女人都創造緊自己嘅未來。人嘅思想同感受本身就係法令。',
      cmn:'每一刻，每个人都创造着自己的未来。人的思想和感受本身就是法令。',
      en:'Every moment each man or woman creates his own future. Human thoughts and feelings are decrees in themselves.',
      vi:'Mỗi khoảnh khắc, mỗi người đều tạo ra tương lai của mình. Ý nghĩ và cảm xúc của con chính là Thánh Lệnh.'
    };
    return `<div class="page">
      <div class="hero">
        <div class="hero-logo-wrap">
          <img class="hero-logo" src="assets/logo-512.png" alt="聖火令">
        </div>
        <div class="hero-title t3d">${({yue:'聖火令',cmn:'圣火令',en:'Sacred Fire Decree',vi:'Thánh Hỏa Lệnh'})[this.lang]}</div>
        <div class="hero-sub">${({yue:'連結高我',cmn:'连结高我',en:'Connect to Higher Self',vi:'Kết Nối Bản Ngã Cao Hơn'})[this.lang]}</div>
        <div class="home-langs" id="homeLangs"></div>
        <div class="hero-quote">${quotes[this.lang]}</div>
        <div class="stats">
          <div class="stat"><span class="stat-num">${LESSONS.length}</span><span class="stat-label">${({yue:'核心課程',cmn:'核心课程',en:'Core Lessons',vi:'Bài Học Cốt Lõi'})[this.lang]}</span></div>
          <div class="stat"><span class="stat-num">${this.data.filter(r=>r[this.lang]&&r[this.lang].trim()).length}</span><span class="stat-label">${({yue:'書中段落',cmn:'书中段落',en:'Passages',vi:'Đoạn'})[this.lang]}</span></div>
          <div class="stat"><span class="stat-num">4</span><span class="stat-label">${({yue:'語言',cmn:'语言',en:'Languages',vi:'Ngôn Ngữ'})[this.lang]}</span></div>
        </div>
      </div>

      <div class="section-title">${({yue:'從呢度開始',cmn:'从这里开始',en:'Begin Here',vi:'Bắt Đầu Tại Đây'})[this.lang]}</div>
      <div class="grid">
        ${this.data.length?this.cardHTML(LESSONS[2]):''}
        ${this.cardHTML(LESSONS[0])}
        ${this.cardHTML(LESSONS[1])}
      </div>

      <div class="section-title">${({yue:'繼續深入',cmn:'继续深入',en:'Go Deeper',vi:'Tiếp Tục Sâu Hơn'})[this.lang]}</div>
      <div class="grid">
        ${this.cardHTML(LESSONS[3])}
        ${this.cardHTML(LESSONS[4])}
        <div class="card" onclick="App.go('book')">
          <div class="card-icon">▤</div>
          <div class="card-title">${({yue:'全書法令 · 白話對照',cmn:'全书法令 · 白话对照',en:'The Full Book · Plain Language',vi:'Toàn Bộ Thánh Lệnh · Giải Thích Dễ Hiểu'})[this.lang]}</div>
          <div class="card-desc">${({yue:'3223 段，四語言原文加白話解釋，一睇就明。',cmn:'3223 段，四语言原文加白话解释，一看就懂。',en:'3,223 passages, four languages with plain explanations.',vi:'3.223 đoạn, bốn ngôn ngữ với lời giải thích dễ hiểu.'})[this.lang]}</div>
        </div>
      </div>

      <div class="disclaimer">
        ${({yue:'© 2026 WIN 神 · 聖火令 · 四語言',cmn:'© 2026 WIN 神 · 圣火令 · 四语言',en:'© 2026 WIN Shen · Sacred Fire Decree · Four Languages',vi:'© 2026 WIN Shen · Thánh Hỏa Lệnh · Bốn Ngôn Ngữ'})[this.lang]}
      </div>
    </div>`;
  },

  cardHTML(lesson){
    const L=(o)=>o?.[this.lang]||o?.yue||'';
    return `<div class="card" onclick="App.go('lesson',{lesson:'${lesson.id}'})">
      <div class="card-icon">${lesson.icon}</div>
      <span class="card-tag">${L(lesson.level)}</span>
      <div class="card-title">${L(lesson.title)}</div>
      <div class="card-desc">${L(lesson.intro).slice(0,64)}…</div>
    </div>`;
  },

  // ---------- 課程列表 ----------
  viewLessons(){
    const L=(o)=>o?.[this.lang]||o?.yue||'';
    return `<div class="page">
      <div class="lesson-head">
        <div class="hero-title" style="font-size:22px;text-align:left">${({yue:'核心課程',cmn:'核心课程',en:'Core Lessons',vi:'Bài Học Cốt Lõi'})[this.lang]}</div>
        <div style="color:var(--ink-dim);font-size:13px;margin-top:6px">${({yue:'由認識真我，到每日連結高我 — 一步一步跟住做。',cmn:'从认识真我，到每日连结高我 — 一步一步跟着做。',en:'From knowing the Real Self to daily connection — step by step.',vi:'Từ nhận biết Chân Ngã đến kết nối hằng ngày — từng bước một.'})[this.lang]}</div>
      </div>
      <div class="grid">${LESSONS.map(l=>this.cardHTML(l)).join('')}</div>
    </div>`;
  },

  viewLesson(){
    const L=(o)=>o?.[this.lang]||o?.yue||'';
    const les = LESSONS.find(l=>l.id===this.lessonId)||LESSONS[0];
    return `<div class="page">
      <div class="lesson-head">
        <div class="back-btn" onclick="App.go('lessons')">‹ ${({yue:'返回課程',cmn:'返回课程',en:'All Lessons',vi:'Tất Cả Bài Học'})[this.lang]}</div>
        <div class="lesson-hero">
          <div class="lesson-hero-top">
            <div class="lesson-icon">${les.icon}</div>
            <div><span class="card-tag">${L(les.level)}</span><div class="lesson-title">${L(les.title)}</div></div>
          </div>
          <div class="lesson-intro">${L(les.intro)}</div>
        </div>
        ${les.steps.map(s=>`<div class="step">
          <div class="step-title">${L(s.title)}</div>
          <div class="step-body">${L(s.body)}</div>
        </div>`).join('')}
        <div class="lesson-closing">
          <b>${({yue:'導師的話',cmn:'导师的话',en:"Teacher's Word",vi:'Lời Thầy'})[this.lang]}</b>
          ${L(les.closing)}
        </div>
        <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
          <button class="load-more" style="flex:1" onclick="App.speakLesson()">♪ ${({yue:'聽我講呢課',cmn:'听我讲这课',en:'Listen to this lesson',vi:'Nghe bài học này'})[this.lang]}</button>
          <button class="load-more" style="flex:0 0 auto;width:auto;padding:14px 18px" onclick="App.showVoicePanel()">⚙ ${({yue:'聲音設定',cmn:'声音设置',en:'Voice',vi:'Giọng'})[this.lang]}</button>
        </div>
      </div>
    </div>`;
  },

  // ---------- 全書（2026-12-14 第二次重做：按書嘅真實結構） ----------
  // 查過全書 3223 段，真相係：
  //   · i<559 = 封面／目錄索引（「編號＋名稱（第X頁）」，本身冇內文）
  //   · i>=559 = 正文：每條法令 = 「編號標題」+ 緊接住嘅多行正文（詩歌／禱文）
  // 舊 code 只合併「標題 + 一段 40 字以上長文」，但正文多數係幾十行短句，
  // 所以被拆散成一行一卡 → 見到「得個名冇內容」。呢度改為「標題 + 全部所屬行」一次過合併。
  PAGE_SIZE: 30,
  BODY_START: 559,

  _clean(s){ return String(s||'').replace(/[\t　]+/g,' ').replace(/\s+/g,' ').trim(); },

  // 判断一行係咪「法令標題」：含編號 x.yy，短，且编号喺段首或段尾，排除引用/註释行
  _isDecreeTitle(t){
    const s=this._clean(t);
    if(s.length<2 || s.length>=48) return false;
    const m=s.match(/\d+\.\d+[A-Za-z]?/);
    if(!m) return false;
    if(/採用|頒一次|頌一次|註[：:]|代入|交替|之前|之後|喺呢度|以上|下述|如下|所載|使用/.test(s)) return false;
    const atStart = s.indexOf(m[0])===0;
    const atEnd = (s.length-(s.lastIndexOf(m[0])+m[0].length))<8;
    return atStart || atEnd;
  },

  // 目錄索引行（i<559）：本身冇內文，唔當法令顯示
  // 但引言/導論（i 420-558）有真內文，要保留 → 只過濾「編號索引 + 極短行」
  _isCatalogRow(r){
    if(r.i>=this.BODY_START) return false;
    const y=this._clean(r.yue||'');
    // 帶「第X頁」或「編號.編號 名稱（第X頁）」= 目錄索引
    if(/第\s*\d+\s*[頁页]/.test(y)) return true;
    // 封面/纯标题极短行（<4字）跳过
    if(y.length<4) return true;
    return false;
  },

  // 輸入：段落陣列 → 輸出：[{ id, title, lines:[{i,row}], bodyId }]
  // lines 全部係正文行，渲染時逐行顯示（每種語言各取自己嗰行）
  buildEntries(list){
    const rows=(Array.isArray(list)?list:[]).slice().sort((a,b)=>a.i-b.i);
    const out=[];
    let cur=null;
    for(const r of rows){
      if(this._isCatalogRow(r)) continue;
      // 用 yue 做結構錨點（每段 i 四語言對齊），標題判斷唔受當前語言影響
      const yAnchor=this._clean(r.yue||'');
      if(!this._clean(r[this.lang]||r.yue||'') && !yAnchor) continue;

      if(r.i<this.BODY_START){
        // 前言/引言區：唔係編號法令 → 每行獨立成卡，唔好串埋一齊
        const title=this._clean(r[this.lang]||r.yue||'');
        out.push({ id:r.i, titleId:r.i, title:'', titleAnchor:'', lines:[{i:r.i,row:r}] });
        cur=null;
        continue;
      }

      if(this._isDecreeTitle(yAnchor)){
        // 空殼重複頁眉：上一個 entry 無正文、且標題相同 → 用新嘅取代空殼
        const prev=out[out.length-1];
        if(prev && !prev.lines.length && prev.titleAnchor===yAnchor){ out.pop(); }
        const title=this._clean(r[this.lang]||r.yue||'');
        cur={ id:r.i, titleId:r.i, title:title, titleAnchor:yAnchor, lines:[] };
        out.push(cur);
      } else {
        if(!cur){ cur={ id:r.i, titleId:r.i, title:'', titleAnchor:'', lines:[] }; out.push(cur); }
        cur.lines.push({ i:r.i, row:r });
      }
    }
    // 丟棄完全冇內容嘅空殼（例如重複頁眉留低嘅孤立標題）
    return out.filter(e=>e.lines.length>0);
  },

  bookRows(){
    if(!this.bookFiltered || !this.bookFiltered.length){
      // 全書.default 由正文第一條法令開始（i>=BODY_START），
      // 前面封面/目錄索引/引言碎片唔好佔住首屏。
      this.bookFiltered = (this.data||[]).filter(r=>
        r.i>=this.BODY_START && (r[this.lang]||'').trim().length>0);
      this.bookShown = this.PAGE_SIZE;
    }
    return this.bookFiltered;
  },

  renderBook(){
    const box=document.getElementById('verseList');
    if(!box) return;
    this.bookRows();
    const entries=this.buildEntries(this.bookFiltered);
    this._entryMap={};
    entries.forEach(e=>{ this._entryMap[e.id]=e; });
    const shown=entries.slice(0,this.bookShown||this.PAGE_SIZE);
    box.innerHTML=shown.map(e=>this.entryHTML(e)).join('');
    // 🔴 重繪後即刻補返「正在聽」嘅綠色高亮同標記
    this._repaintHighlight();
  },

  entryHTML(e){
    const lang=this.lang;
    // 🔴 重複誦讀（2026-12-14 輝哥）：書標「（N次）」嘅咒語，文字照書重複N行，
    //    MP3 亦讀N次（背景播一次讀夠）。用 rep_<lang> 展開版，冇就用原文。
    const lines=[];
    const segBlocks=[]; // 🔴 逐句綠色高亮：按段分組，每段逐行 span
    let repN=0, repRef=null;
    for(const x of e.lines){
      const row=x.row;
      const repKey='rep_'+lang;
      let segText='';
      if(row[repKey] && row.rep_n){
        segText=this._clean(row[repKey]);
        repN=Math.max(repN, row.rep_n);
        if(repRef===null) repRef=x.i;
      }else{
        segText=this._clean(row[lang]||'').trim();
      }
      if(segText) lines.push(segText);
      if(segText){
        const segLines=segText.split('\n').map(s=>this._clean(s)).filter(Boolean);
        segBlocks.push({i:x.i, lines:segLines});
      }
    }
    const text=lines.join('\n');
    // 渲染逐行 span（配合 VERSE_TIMING 做綠色高亮）
    let bodyHTML='';
    segBlocks.forEach(sg=>{
      bodyHTML+=`<span class="hl-seg" data-seg="${sg.i}">`;
      sg.lines.forEach((ln,k)=>{ bodyHTML+=`<span class="hl-line" data-n="${k}">${this.esc(ln)}</span>`; });
      bodyHTML+=`</span>`;
    });
    // 白話解釋：攞標題行/第一行所屬段嘅 plain 欄
    const refRow=e.lines.length?e.lines[0].row:null;
    const pk=lang==='cmn'?'plain_cmn':'plain_yue';
    let plain=refRow?(this._clean(refRow[pk]||'')):'';
    if(lang==='en'||lang==='vi') plain=refRow?(this._clean(refRow.plain_yue||'')):'';
    const hasPlain=plain && plain!=='—';
    const label=({yue:'繁體粵語 · 法令正文',cmn:'普通话 · 法令正文',en:'Sacred Decree · Text',vi:'Thánh Lệnh · Bản gốc'})[lang];
    const key=e.id;
    const speakId=e.lines.length?e.lines[0].i:e.titleId;
    const repBadge=repN?`<span class="rep-badge">${({yue:'按書誦',cmn:'按书诵',en:'Recite',vi:'Tụng'})[lang]} ${repN} ${({yue:'次',cmn:'次',en:'×',vi:'lần'})[lang]}</span>`:'';
    return `<div class="verse${repN?' repeated':''}" id="verse-${e.id}">
      <div class="verse-id"><span>#${e.id}${e.lines.length>1?' · '+e.lines.length+'行':''}</span><span>${repBadge}${label}</span></div>
      ${e.title?`<div class="verse-title-gold">${this.esc(e.title)}</div>`:''}
      ${text?`<div class="verse-original${e.title?' with-title':''}">${bodyHTML}</div>`:`<div class="verse-original missing">（此段暫無內容）</div>`}
      <div class="verse-actions">
        <button class="mini-btn" onclick="App.speakEntry(${key})">♪ ${({yue:'聽全條',cmn:'听全条',en:'Play all',vi:'Nghe hết'})[lang]}</button>
        <button class="mini-btn" onclick="App.speakFrom(${speakId})" title="${({yue:'由呢段一路讀到全書尾',cmn:'从这段一直读到全书尾',en:'Read from here to the end',vi:'Đọc từ đây đến hết'})[lang]}">⇢ ${({yue:'讀到尾',cmn:'读到尾',en:'To end',vi:'Đến cuối'})[lang]}</button>
        <button class="mini-btn bm-btn${this.isBookmark(key)?' on':''}" data-bm="${key}" onclick="App.toggleBookmark(${key})">${this.isBookmark(key)?'★':'☆'}</button>
        <button class="mini-btn" onclick="App.copy(${speakId})">⧉ ${({yue:'複製',cmn:'复制',en:'Copy',vi:'Chép'})[lang]}</button>
        ${hasPlain?`<button class="mini-btn plain-toggle" id="pt-${key}" onclick="App.togglePlain(${key})">▸ ${({yue:'睇白話解釋',cmn:'看白话解释',en:'Show plain explanation',vi:'Xem giải thích'})[lang]}</button>`:''}
      </div>
      ${hasPlain?`<div class="verse-plain" id="plain-${key}" style="display:none"><div class="verse-plain-label">✦ ${({yue:'白話解釋（助力 · 唔明先睇）',cmn:'白话解释（助力 · 不明才看）',en:'Plain explanation (read only if needed)',vi:'Giải thích (chỉ đọc khi cần)'})[lang]}</div><div class="verse-plain-text">${this.esc(plain)}</div></div>`:''}
    </div>`;
  },

  togglePlain(i){
    const box=document.getElementById('plain-'+i);
    const btn=document.getElementById('pt-'+i);
    if(!box) return;
    const open=box.style.display!=='none';
    box.style.display=open?'none':'block';
    if(btn){
      btn.textContent=(open?'▸ ':'▾ ')+({yue:'睇白話解釋',cmn:'看白话解释',en:'Show plain explanation',vi:'Xem giải thích'})[this.lang];
      btn.classList.toggle('active',!open);
    }
  },

  // ===== 法令目錄（2026-12-14 輝哥：要知每條法令做乜、針對乜，撳一下飛去）=====
  // 組名/簡介由讀完整本書後按主題定義，唔係估。
  CATALOG_GROUPS:{
    '0': {yue:'紫火 · 光之管 · 基礎',cmn:'紫火 · 光之管 · 基础',en:'Violet Fire · Tube of Light',vi:'Lửa Tím · Ống Ánh Sáng',
          desc:{yue:'淨化、保護、建立靈性能量基礎',cmn:'净化、保护、建立灵性能量基础',en:'Purification, protection, spiritual foundation',vi:'Thanh lọc, bảo vệ, nền tảng tâm linh'}},
    '1': {yue:'心頭手 · 守衛',cmn:'心头手 · 守卫',en:'Heart · Head · Hands · Guardian',vi:'Tim · Đầu · Tay · Người Canh Giữ',
          desc:{yue:'連結心輪、守護自身',cmn:'连结心轮、守护自身',en:'Heart connection and self-guardianship',vi:'Kết nối tim, tự bảo vệ'}},
    '4': {yue:'世界兒女',cmn:'世界儿女',en:'Children of the World',vi:'Con Cái Thế Giới',
          desc:{yue:'為世界兒童頒布',cmn:'为世界儿童颁布',en:'Decrees for the world’s children',vi:'Cho trẻ em thế giới'}},
    '5': {yue:'宇宙之光 · 自由',cmn:'宇宙之光 · 自由',en:'Cosmic Light · Freedom',vi:'Ánh Sáng Vũ Trụ · Tự Do',
          desc:{yue:'呼請宇宙光、 liberation 自由',cmn:'呼请宇宙光、自由',en:'Invoking cosmic light and freedom',vi:'Mời ánh sáng vũ trụ, tự do'}},
    '6': {yue:'保護 · 披風',cmn:'保护 · 披风',en:'Protection · Cloak',vi:'Bảo Vệ · Áo Choàng',
          desc:{yue:'全天候保護、出行保護',cmn:'全天候保护、出行保护',en:'Around-the-clock and travel protection',vi:'Bảo vệ mọi lúc, khi đi lại'}},
    '7': {yue:'自由 · 和平 · 慈悲',cmn:'自由 · 和平 · 慈悲',en:'Freedom · Peace · Compassion',vi:'Tự Do · Hòa Bình · Từ Bi',
          desc:{yue:'釋放、世界和平、慈悲、元素精靈',cmn:'释放、世界和平、慈悲、元素精灵',en:'Release, world peace, compassion, elementals',vi:'Giải thoát, hòa bình, từ bi, nguyên tố'}},
    '8': {yue:'勿忘我',cmn:'勿忘我',en:'Forget-Me-Not',vi:'Lãng Quên Ta',
          desc:{yue:'記念與忠信',cmn:'记念与忠信',en:'Remembrance and faithfulness',vi:'Ghi nhớ và trung thành'}},
    '10':{yue:'邁克爾 · 藍火焰保護',cmn:'迈克爾 · 蓝火焰保护',en:'Michael · Blue Flame Protection',vi:'Michael · Lửa Xanh Bảo Vệ',
          desc:{yue:'大天使邁克爾、藍火焰、保護',cmn:'大天使迈克爾、蓝火焰、保护',en:'Archangel Michael, blue flame, protection',vi:'Tổng thiên thần Michael, lửa xanh, bảo vệ'}},
    '15':{yue:'世界之母',cmn:'世界之母',en:'Mother of the World',vi:'Mẹ Thế Giới',
          desc:{yue:'神聖女性面向',cmn:'神圣女性面向',en:'The divine feminine aspect',vi:'Khía cạnh nữ tính thần thánh'}},
    '20':{yue:'開悟 · 金色火焰',cmn:'开悟 · 金色火焰',en:'Illumination · Golden Flame',vi:'Giác Ngộ · Lửa Vàng',
          desc:{yue:'開悟、金色火焰、平衡三重火焰',cmn:'开悟、金色火焰、平衡三重火焰',en:'Illumination, golden flame, balancing the threefold flame',vi:'Giác ngộ, lửa vàng, cân bằng ngọn lửa ba'}},
    '22':{yue:'誓言錄',cmn:'誓言录',en:'Affirmations',vi:'Lời Khẳng Định',desc:{yue:'取自口述誓言',cmn:'取自口述誓言',en:'From dictated affirmations',vi:'Từ lời khẳng định'}},
    '30':{yue:'熾燃 · 奉獻',cmn:'炽燃 · 奉献',en:'Keeping the Flame · Devotion',vi:'Giữ Lửa · Tận Hiến',
          desc:{yue:'保持火焰熾燃、奉獻、崇拜',cmn:'保持火焰炽燃、奉献、崇拜',en:'Keeping the flame burning, devotion, adoration',vi:'Giữ lửa cháy, tận hiến, tôn thờ'}},
    '32':{yue:'誓言錄',cmn:'誓言录',en:'Affirmations',vi:'Lời Khẳng Định',desc:{yue:'取自口述誓言',cmn:'取自口述誓言',en:'From dictated affirmations',vi:'Từ lời khẳng định'}},
    '40':{yue:'純淨 · 揚升火焰',cmn:'纯净 · 扬升火焰',en:'Purity · Ascension Flame',vi:'Trong Sạch · Lửa Thăng Thiên',
          desc:{yue:'純淨、揚升火焰、光之女王',cmn:'纯净、扬升火焰、光之女王',en:'Purity, ascension flame, Queen of Light',vi:'Trong sạch, lửa thăng thiên, Nữ Hoàng Ánh Sáng'}},
    '42':{yue:'加百列誓言',cmn:'加百列誓言',en:'Gabriel Affirmations',vi:'Lời Gabriel',desc:{yue:'大天使加百列',cmn:'大天使加百列',en:'Archangel Gabriel',vi:'Tổng thiên thần Gabriel'}},
    '50':{yue:'医治 · 丰盛',cmn:'医治 · 丰盛',en:'Healing · Abundance',vi:'Chữa Lành · Phước Lành',
          desc:{yue:'医治火焰、丰盛',cmn:'医治火焰、丰盛',en:'Healing flame, abundance',vi:'Lửa chữa lành, phước lành'}},
    '55':{yue:'丰盛',cmn:'丰盛',en:'Abundance',vi:'Phước Lành',desc:{yue:'各样美善完美之丰盛',cmn:'各样美善完美之丰盛',en:'Abundance of all good',vi:'Đầy dẫy mọi điều tốt lành'}},
    '60':{yue:'复活 · 变容',cmn:'复活 · 变容',en:'Resurrection · Transfiguration',vi:'Phục Sinh · Biến Hóa',
          desc:{yue:'复活火焰、变容誓言、圣方济',cmn:'复活火焰、变容誓言、圣方济',en:'Resurrection flame, transfiguration, St. Francis',vi:'Lửa phục sinh, biến hóa, Thánh Francis'}},
    '62':{yue:'誓言錄',cmn:'誓言录',en:'Affirmations',vi:'Lời Khẳng Định',desc:{yue:'取自口述誓言',cmn:'取自口述誓言',en:'From dictated affirmations',vi:'Từ lời khẳng định'}},
    '63':{yue:'烏列爾 · 電子臨在',cmn:'乌列尔 · 电子临在',en:'Uriel · Electronic Presence',vi:'Uriel · Hiện Diện Điện Tử',desc:{yue:'大天使乌列尔',cmn:'大天使乌列尔',en:'Archangel Uriel',vi:'Tổng thiên thần Uriel'}},
    '70':{yue:'紫火焰 · 转化宽恕',cmn:'紫火焰 · 转化宽恕',en:'Violet Flame · Transmutation & Forgiveness',vi:'Lửa Tím · Chuyển Hóa & Tha Thứ',
          desc:{yue:'紫火焰轉化、寬恕、不朽',cmn:'紫火焰转化、宽恕、不朽',en:'Violet flame transmutation, forgiveness, immortality',vi:'Lửa tím chuyển hóa, tha thứ, bất tử'}},
    '73':{yue:'紫火焰溢滿世界',cmn:'紫火焰溢满世界',en:'Violet Flame Fill the Earth',vi:'Lửa Tím Đầy Thế Giới',desc:{yue:'紫火焰淹沒世界',cmn:'紫火焰淹没世界',en:'Violet flame flooding the world',vi:'Lửa tím tràn ngập thế giới'}}
  },

  // 由目前書籤/全文 entry 建立目錄：{group:{name,desc,items:[{id,code,title,brief}]}}
  // 目錄 = ①所有法令 entry + ②全部正文段逐段索引（輝哥要「兩樣都要」）
  buildCatalog(){
    const lang=this.lang;
    const bodyRows=(this.data||[]).filter(r=>r.i>=this.BODY_START && (r[lang]||r.yue||'').trim());
    const byId={}; (this.data||[]).forEach(r=>{byId[r.i]=r;});
    const all=this.buildEntries(bodyRows);
    // entry → 所屬組（由標題編號，冇就由第一個含編號嘅行）
    const grpOf=(e)=>{
      const src=e.title||'';
      let m=src.match(/\d+\.\d+[A-Za-z]?/)||src.match(/\b(\d+)\./);
      if(!m){ for(const x of e.lines){ const mm=this._clean(x.row[lang]||'').match(/\d+\.\d+[A-Za-z]?/); if(mm){m=mm;break;} } }
      return m?(m[0].split('.')[0]):'?';
    };
    // ① 法令：優先用官方98條目錄(window.DECREE_CATALOG，由完整英文原書對齊)，
    //    精確項(x=1)提供跳轉；保守項(x=0)只顯示、用真實段號但不夸大精確度。
    const decrees=[];
    const official=(typeof window!=='undefined'&&window.DECREE_CATALOG)||[];
    if(official.length){
      const gnotify=(r)=>{ // 由段反查所屬entry id（用於跳轉）
        const e=all.find(en=>en.lines.some(x=>x.i===r));
        return e?e.id:r;
      };
      official.forEach(o=>{
        const row=byId[o.i]||null;
        let brief='',plainText='';
        if(row){
          const rep=row['rep_'+lang]||row[lang]||'';
          const ls=rep.split('\n').map(s=>this._clean(s)).filter(s=>s.length>=4&&!/\d+\.\d+/.test(s));
          brief=ls[0]||'';
          plainText=this._clean(row[lang==='cmn'?'plain_cmn':'plain_yue']||'');
        }
        if(brief.length>40)brief=brief.slice(0,40)+'…';
        if(plainText.length>48)plainText=plainText.slice(0,48)+'…';
        const g=(o.c||'0').split('.')[0];
        decrees.push({id:gnotify(o.i),group:g,code:o.c,title:o.n,brief:brief,plain:plainText,
                      exact:!!o.x,start_i:o.i});
      });
    }else{
      // fallback：舊 buildEntries
      all.forEach(e=>{
        const g=grpOf(e);
        const cleanTitle=(e.title||'').replace(/\d+\.\d+[A-Za-z]?/g,'').trim();
        let brief='';
        for(const x of e.lines){
          for(const ln of (x.row[lang]||'').split('\n')){
            const s=this._clean(ln).trim();
            if(s.length<6) continue;
            if(cleanTitle && s.indexOf(cleanTitle)>=0 && s.length<cleanTitle.length+12) continue;
            brief=s;break;
          }
          if(brief)break;
        }
        if(brief.length>42)brief=brief.slice(0,42)+'…';
        const cm=(e.title||'').match(/\d+\.\d+[A-Za-z]?/);
        decrees.push({id:e.id,group:g,code:cm?cm[0]:'',title:e.title||'(?)',brief:brief,lines:e.lines.length,exact:true});
      });
    }
    // ② 全部正文段（逐段）—— 每段獨立：標題＋正文＋白話三樣齊，唔合併
    // 標題 = 段中短標題行 / 首句；正文 = 全部行；白話 = plain 欄
    const segOwner={}; // i -> 所屬法令標題
    all.forEach(e=>{ const own=e.title||''; e.lines.forEach(x=>{ segOwner[x.i]=own; }); });
    const pk=lang==='cmn'?'plain_cmn':'plain_yue';
    const segments=bodyRows.map(r=>{
      // 正文用展開版（去「（N次）」標記），避免目錄顯示誦讀指令當標題
      const repRaw=(r['rep_'+lang]||'').split('\n').map(s=>this._clean(s)).filter(Boolean);
      const raw=repRaw.length?repRaw:(r[lang]||'').split('\n').map(s=>this._clean(s)).filter(Boolean);
      let title='';
      // 搵短標題行（2-20字、喺首3行、去掉重複標記）
      for(const ln of raw.slice(0,3)){
        const cl=ln.replace(/[（(]\s*\d+\s*(次|x|lần)\s*[)）]/gi,'').trim();
        if(cl.length>=2 && cl.length<=20){ title=cl; break; }
      }
      if(!title) title=(raw[0]||'').replace(/[（(]\s*\d+\s*(次|x|lần)\s*[)）]/gi,'').trim();
      const bodyText=raw.join(' ');
      // 白話：本段搵唔到，向下搵最近有白話嘅段（最多3段，PDF 有時白話落咗一段）
      let plain=this._clean(r[pk]||'');
      if(lang==='en'||lang==='vi') plain=this._clean(r.plain_yue||'');
      if(!plain || plain==='—'){
        for(let d=1;d<=3;d++){
          const nx=this.data.find(x=>x.i===r.i+d);
          if(!nx) break;
          let p=this._clean(nx[pk]||'');
          if(lang==='en'||lang==='vi') p=this._clean(nx.plain_yue||'');
          if(p && p!=='—'){ plain=p; break; }
        }
      }
      if(plain==='—') plain='';
      return {i:r.i, title:title.length>26?title.slice(0,26)+'…':title,
              text:bodyText.length>60?bodyText.slice(0,60)+'…':bodyText,
              plain:plain.length>50?plain.slice(0,50)+'…':plain,
              owner:segOwner[r.i]||''};
    });
    return {decrees:decrees, segments:segments};
  },

  showCatalog(){
    const lang=this.lang;
    this._catalogData=this.buildCatalog();
    this._catalogTab=this._catalogTab||'decrees';
    const L=(k,v)=>({yue:{t:'目錄',s:'搜尋法令／關鍵詞／段號…',d:'法令',p:'全部段落',h:'撳一下飛去'},cmn:{t:'目录',s:'搜索法令／关键词／段号…',d:'法令',p:'全部段落',h:'点一下跳到'},en:{t:'Contents',s:'Search decree / keyword / no.…',d:'Decrees',p:'All passages',h:'Tap to jump'},vi:{t:'Mục lục',s:'Tìm thánh lệnh / từ / số…',d:'Thánh lệnh',p:'Tất cả đoạn',h:'Chạm để đến'}})[k][v];
    const ov=document.createElement('div');
    ov.className='modal-overlay catalog-overlay';ov.id='catalogModal';
    ov.onclick=(ev)=>{if(ev.target===ov)ov.remove();};
    ov.innerHTML=`<div class="modal catalog-modal">
      <div class="modal-head">▤ ${L(lang,'t')} <button class="cat-close" onclick="document.getElementById('catalogModal').remove()">✕</button></div>
      <div class="cat-tabs">
        <button class="cat-tab" id="catTabDecrees" onclick="App.setCatalogTab('decrees')">${L(lang,'d')} (${this._catalogData.decrees.length})</button>
        <button class="cat-tab" id="catTabSegments" onclick="App.setCatalogTab('segments')">${L(lang,'p')} (${this._catalogData.segments.length})</button>
      </div>
      <div class="cat-search"><input id="catSearch" placeholder="${L(lang,'s')}" oninput="App.renderCatalogList()"></div>
      <div class="catalog-scroll" id="catalogList"></div>
    </div>`;
    document.body.appendChild(ov);
    this.renderCatalogTabs();
    this.renderCatalogList();
  },

  setCatalogTab(t){ this._catalogTab=t; this.renderCatalogTabs(); this.renderCatalogList(); },
  renderCatalogTabs(){
    const a=document.getElementById('catTabDecrees'), b=document.getElementById('catTabSegments');
    if(a)a.classList.toggle('active',this._catalogTab==='decrees');
    if(b)b.classList.toggle('active',this._catalogTab==='segments');
  },
  renderCatalogList(){
    const box=document.getElementById('catalogList'); if(!box||!this._catalogData) return;
    const lang=this.lang;
    const q=(document.getElementById('catSearch')?.value||'').trim().toLowerCase();
    let html='';
    if(this._catalogTab==='segments'){
      // 逐段索引：依段號／內容篩；無 key 時 show 晒（2597 條，用 lazy 上限 400 加速）
      const all=this._catalogData.segments;
      let list=all;
      if(q){ list=all.filter(s=>String(s.i).indexOf(q)>=0 || s.text.toLowerCase().indexOf(q)>=0 || s.title.toLowerCase().indexOf(q)>=0 || (s.plain||'').toLowerCase().indexOf(q)>=0 || (s.owner||'').toLowerCase().indexOf(q)>=0); }
      const cap=300;
      const shown=list.slice(0,cap);
      const cnt=({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm'})[lang];
      const lb={yue:{o:'屬於',b:'白話'},cmn:{o:'属于',b:'白话'},en:{o:'In',b:'Plain'},vi:{o:'Trong',b:'Giải'}}[lang];
      html=`<div class="cat-count">${cnt} ${list.length}</div>`;
      shown.forEach(s=>{
        html+=`<button class="cat-item seg" onclick="App.jumpToSegment(${s.i})">
          <span class="cat-code">#${s.i}${s.owner?' · '+lb.o+' '+this.esc(s.owner.slice(0,18)):''}</span>
          <span class="cat-title">${this.esc(s.title)}</span>
          <span class="cat-brief">${this.esc(s.text)}</span>
          ${s.plain?`<span class="cat-plain">${lb.b}: ${this.esc(s.plain)}</span>`:''}
        </button>`;
      });
      if(list.length>cap) html+=`<div class="cat-more">${({yue:'太多結果，輸入段號或關鍵詞收窄',cmn:'结果太多，输入段号或关键词收窄',en:'Too many — type a no. or keyword',vi:'Quá nhiều — gõ số hoặc từ'})[lang]}（${list.length-cap}）</div>`;
    } else {
      // 法令 entry：按群組，搜尋時跨群組
      const all=this._catalogData.decrees;
      let list=all;
      if(q){ list=all.filter(x=>String(x.id).indexOf(q)>=0 || (x.code||'').toLowerCase().indexOf(q)>=0 || x.title.toLowerCase().indexOf(q)>=0 || (x.brief||'').toLowerCase().indexOf(q)>=0); }
      const groups={};
      list.forEach(x=>{ (groups[x.group]=groups[x.group]||[]).push(x); });
      const keys=Object.keys(groups).sort((a,b)=>a==='?'?1:b==='?'?-1:Number(a)-Number(b));
      keys.forEach(g=>{
        const gi=this.CATALOG_GROUPS[g]||this.CATALOG_GROUPS['0'];
        const gname=gi?(gi[lang]||gi.yue):'';
        const gdesc=gi&&gi.desc?(gi.desc[lang]||''):'';
        html+=`<div class="cat-group"><div class="cat-group-head"><span class="cat-num">${g==='?'?'·':g}</span><span class="cat-gname">${this.esc(gname||'其他')}</span></div>`;
        if(gdesc) html+=`<div class="cat-gdesc">${this.esc(gdesc)}</div>`;
        html+=`<div class="cat-items">`;
        groups[g].forEach(it=>{
          const mark=it.exact?'':' ⚑';
          html+=`<button class="cat-item${it.exact?'':' approx'}" onclick="App.jumpToEntry(${it.id})">
            <span class="cat-code">${this.esc(it.code||('#'+it.id))}${mark}</span>
            <span class="cat-title">${this.esc(it.title)}</span>
            ${it.brief?`<span class="cat-brief">${this.esc(it.brief)}</span>`:''}
            ${it.plain?`<span class="cat-plain">${this.esc(it.plain)}</span>`:''}
          </button>`;
        });
        html+=`</div></div>`;
      });
      if(!list.length) html=`<div class="cat-more">${({yue:'冇搵到',cmn:'没找到',en:'No result',vi:'Không tìm thấy'})[lang]}</div>`;
    }
    box.innerHTML=html;
  },

  jumpToEntry(id){
    const ov=document.getElementById('catalogModal'); if(ov) ov.remove();
    // 确保呢個 entry 喺目前清單：若被搜尋/書籤篩走，重置返全部
    const inList=(this.bookFiltered||[]).some(r=>r.i===id)||(this._entryMap&&this._entryMap[id]);
    if(!inList){
      const sel=document.getElementById('rayFilter'); if(sel) sel.value='all';
      const s=document.getElementById('bookSearch'); if(s) s.value='';
      this.bookFiltered=null; this.bookShown=100000;
      this._ray='all';
    }
    // 若 entry 未 render（超出 bookShown），加大到全部再 render
    const rendered=document.getElementById('verse-'+id);
    if(!rendered){ this.bookShown=100000; this.renderBook(); }
    setTimeout(()=>{
      const el=document.getElementById('verse-'+id);
      if(el){
        el.scrollIntoView({behavior:'smooth',block:'center'});
        el.classList.add('jump-flash');
        setTimeout(()=>el.classList.remove('jump-flash'),2200);
      }
    },60);
  },

  // 飛去某一「段」（逐段索引用）：段所屬 entry → render → 定位該行
  jumpToSegment(i){
    const ov=document.getElementById('catalogModal'); if(ov) ov.remove();
    // 重置篩選，確保全書都在清單
    const sel=document.getElementById('rayFilter'); if(sel) sel.value='all';
    const s=document.getElementById('bookSearch'); if(s) s.value='';
    this.bookFiltered=null;
    this._ray='all';
    this.bookShown=100000;
    // 搵段所屬 entry
    const entries=this.buildEntries(this.data.filter(r=>r.i>=this.BODY_START&&(r[this.lang]||r.yue||'').trim()));
    const owner=entries.find(e=>e.lines.some(x=>x.i===i))||entries.find(e=>e.id===i);
    const targetId=owner?owner.id:i;
    this.renderBook();
    setTimeout(()=>{
      const card=document.getElementById('verse-'+targetId);
      if(card){
        card.scrollIntoView({behavior:'smooth',block:'center'});
        card.classList.add('jump-flash');
        // 高亮具体嗰行（用 data-line 或文字比對）
        const lineEls=card.querySelectorAll('.verse-original');
        if(lineEls.length){
          const src=(this.data.find(r=>r.i===i)||{})[this.lang]||'';
          const first=this._clean(src.split('\n')[0]).slice(0,12);
          for(const le of lineEls){
            if(first && le.textContent.indexOf(first)>=0){
              le.style.background='rgba(216,178,92,.22)';
              le.style.borderRadius='4px';
              setTimeout(()=>{le.style.background='';},2600);
              break;
            }
          }
        }
        setTimeout(()=>card.classList.remove('jump-flash'),2600);
      }
    },80);
  },

  viewBook(){
    this.bookRows();
    const ray=this._ray||'all';
    const total=this.bookFiltered.length;
    const countLine=`${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${total} ${({yue:'段',cmn:'段',en:'passages',vi:'đoạn'})[this.lang]}`;
    setTimeout(()=>{
      const c=document.getElementById('resultCount'); if(c) c.textContent=countLine;
      this.renderBook();
      this.updateMore();
      this._maybeFocusNow(true);
    },0);
    return `<div class="page">
      <div class="toolbar">
        <input class="search-input" id="bookSearch" placeholder="${({yue:'搜尋法令、關鍵詞、段落編號…',cmn:'搜索法令、关键词、段落编号…',en:'Search decrees…',vi:'Tìm thánh lệnh…'})[this.lang]}" oninput="App.filterBook(this.value)">
        <select class="filter-select" id="rayFilter" onchange="App.filterBook(document.getElementById('bookSearch').value,true)">
          <option value="all"${ray==='all'?' selected':''}>${({yue:'全部',cmn:'全部',en:'All',vi:'Tất cả'})[this.lang]}</option>
          <option value="bookmark"${ray==='bookmark'?' selected':''}>★ ${({yue:'我嘅書籤',cmn:'我的书签',en:'My Bookmarks',vi:'Dấu của tôi'})[this.lang]}</option>
          <option value="plain"${ray==='plain'?' selected':''}>${({yue:'有白話解釋',cmn:'有白话解释',en:'With explanations',vi:'Có giải thích'})[this.lang]}</option>
        </select>
        <button class="filter-select" onclick="App.showCatalog()" style="color:var(--gold)">▤ ${({yue:'目錄',cmn:'目录',en:'Contents',vi:'Mục lục'})[this.lang]}</button>
        <button class="filter-select" onclick="App.speakBook()" style="color:var(--gold)">♪ ${({yue:'連續朗讀',cmn:'连续朗读',en:'Play all',vi:'Đọc tất cả'})[this.lang]}</button>
      </div>
      <div class="now-chip" id="nowChip" style="display:none"></div>
      <div class="result-count" id="resultCount"></div>
      <div id="verseList"></div>
      <div id="moreWrap"></div>
    </div>`;
  },

  filterBook(q, focusNow){
    q=(q||'').trim().toLowerCase();
    const ray=document.getElementById('rayFilter')?.value||'all';
    this._ray=ray;
    // 書籤模式：先算出書籤 entry 覆蓋嘅所有 row id
    let bmIds=null;
    if(ray==='bookmark'){
      const bms=this.getBookmarks();
      const allEntries=this.buildEntries((this.data||[]).filter(r=>r.i>=this.BODY_START && (r[this.lang]||r.yue||'').trim()));
      bmIds=new Set();
      allEntries.forEach(e=>{ if(bms.indexOf(e.id)>=0){ bmIds.add(e.id); e.lines.forEach(x=>bmIds.add(x.i)); } });
    }
    this.bookFiltered=(this.data||[]).filter(r=>{
      // 全書頁只顯示正文（同 bookRows 預設一致）；封面／目錄索引／前言唔好混入嚟
      if(r.i<this.BODY_START) return false;
      if(ray==='plain' && (!r.plain_yue||r.plain_yue==='—')) return false;
      if(ray==='bookmark' && !bmIds.has(r.i)) return false;
      if(!q) return (r[this.lang]||'').trim().length>0;
      const hay=`${r.i} ${r.en} ${r.yue} ${r.cmn} ${r.vi} ${r.plain_yue} ${r.plain_cmn}`.toLowerCase();
      return hay.includes(q);
    });
    this.bookShown=this.PAGE_SIZE;
    const total=this.bookFiltered.length;
    this.renderBook();
    const c=document.getElementById('resultCount');
    if(c) c.textContent=`${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${total} ${({yue:'段',cmn:'段',en:'passages',vi:'đoạn'})[this.lang]}`;
    this.updateMore();
    // 🔴 2026-12-15 輝哥：轉去書籤／其他篩選時，若「而家聽緊嗰條」喺清單入面，
    //    確保佢有 render（唔好被 30 條上限切走）＋自動帶返去，綠色高亮照舊
    this._maybeFocusNow(!!focusNow);
  },

  _maybeFocusNow(scroll){
    if(this._nowRef==null && this._nowEntryId==null) return;
    const id=this._nowEntryId!=null?this._nowEntryId:this._entryIdOfRef(this._nowRef);
    const entries=this.buildEntries(this.bookFiltered||[]);
    const idx=entries.findIndex(e=>e.id===id);
    if(idx<0) return; // 唔喺而家清單（例如聽緊嗰條未加書籤）：頂部「正在聽」條提供一撳返去
    if(idx+1>(this.bookShown||this.PAGE_SIZE)){
      this.bookShown=idx+1;
      this.renderBook();
      this.updateMore();
    }
    this._repaintHighlight();
    if(scroll){
      setTimeout(()=>{
        const el=document.getElementById('verse-'+id);
        if(el){
          el.scrollIntoView({behavior:'smooth',block:'center'});
          el.classList.add('jump-flash');
          setTimeout(()=>el.classList.remove('jump-flash'),2000);
        }
      },80);
    }
  },

  updateMore(){
    const wrap=document.getElementById('moreWrap');
    if(!wrap) return;
    const totalEntries=this.buildEntries(this.bookFiltered||[]).length;
    const shown=Math.min(this.bookShown||this.PAGE_SIZE,totalEntries);
    if(shown<totalEntries){
      wrap.innerHTML=`<button class="load-more" onclick="App.loadMore()">${({yue:'載入更多',cmn:'加载更多',en:'Load more',vi:'Xem thêm'})[this.lang]} (${totalEntries-shown})</button>`;
    } else wrap.innerHTML='';
  },

  loadMore(){
    this.bookShown=(this.bookShown||this.PAGE_SIZE)+this.PAGE_SIZE;
    this.renderBook();
    this.updateMore();
  },

  // ---------- 搜尋（獨立頁 · 用同一個 entry 渲染器） ----------
  viewSearch(){
    return `<div class="page">
      <div class="toolbar">
        <input class="search-input" id="searchInput" placeholder="${({yue:'輸入關鍵詞，例如：紫火焰、高我、保護、連結…',cmn:'输入关键词…',en:'Enter a keyword…',vi:'Nhập từ khóa…'})[this.lang]}" oninput="App.doSearch(this.value)" autofocus>
      </div>
      <div class="result-count" id="searchCount"></div>
      <div id="searchList"><div class="empty"><div class="empty-icon">⌕</div>${({yue:'輸入關鍵詞開始搜尋全書',cmn:'输入关键词开始搜索全书',en:'Type a keyword to search',vi:'Gõ từ khóa để tìm'})[this.lang]}</div></div>
    </div>`;
  },

  doSearch(q){
    q=(q||'').trim().toLowerCase();
    const list=document.getElementById('searchList');
    const cnt=document.getElementById('searchCount');
    if(!q){ list.innerHTML=''; cnt.textContent=''; return; }
    const res=(this.data||[]).filter(r=>`${r.i} ${r.en} ${r.yue} ${r.cmn} ${r.vi} ${r.plain_yue} ${r.plain_cmn}`.toLowerCase().includes(q)).slice(0,40);
    cnt.textContent=`${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${res.length}`;
    const entries=this.buildEntries(res);
    this._entryMap={};
    entries.forEach(e=>{ this._entryMap[e.id]=e; });
    list.innerHTML=entries.length ? entries.map(e=>this.entryHTML(e)).join('')
      : `<div class="empty"><div class="empty-icon">⌕</div>${({yue:'冇搵到，試下其他詞',cmn:'没找到，试试其他词',en:'No result',vi:'Không tìm thấy'})[this.lang]}</div>`;
  },

  // ---------- 語音（MP3 男聲優先 · fallback 瀏覽器 TTS） ----------
  voiceBar: null,
  speakIndex: -1,
  audioEl: null,
  playing: false,

  initVoice(){
    VoiceEngine.onItem = (idx, item)=>{
      this.speakIndex = idx;
      this.updateVoiceBar();
      document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
      if(item && item.ref!=null){
        const el = document.getElementById('verse-'+item.ref);
        if(el){ el.classList.add('speaking'); el.scrollIntoView({block:'center',behavior:'smooth'}); }
      }
    };
    VoiceEngine.onIndex = (idx)=>{ this.speakIndex = idx; this.updateVoiceBar(); };
    VoiceEngine.onEnd = ()=>{ this.speakIndex=-1; this.updateVoiceBar();
      document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking')); };
    VoiceEngine.onReady = ()=>{ this.refreshVoiceControls(); };
    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.setAttribute('playsinline','');
    this.audioEl.addEventListener('ended', ()=>this._nextAudio());
    this.audioEl.addEventListener('error', ()=>this._audioFallback('error'));
    this.audioEl.addEventListener('timeupdate', ()=>{ this._syncPositionState(); this.updateVoiceBar(); });
    this.audioEl.addEventListener('play', ()=>this._setPlaybackState('playing'));
    this.audioEl.addEventListener('pause', ()=>this._setPlaybackState('paused'));
    this.setupMediaSession();
  },

  // ===== 背景播放核心：Media Session API（鎖屏控制）=====
  setupMediaSession(){
    if(!('mediaSession' in navigator)) return;
    this._ms = navigator.mediaSession;
    const setMeta = (title, artist)=>{
      try{
        this._ms.metadata = new MediaMetadata({
          title: title || '聖火令',
          artist: artist || 'WIN 神',
          album: '聖火令',
          artwork: [
            { src:'assets/icon-192.png', sizes:'192x192', type:'image/png' },
            { src:'assets/logo-512.png', sizes:'512x512', type:'image/png' }
          ]
        });
      }catch(e){}
    };
    this._msSetMeta = setMeta;
    setMeta('聖火令 · 教導', 'WIN 神');

    const handlers = {
      play: ()=>{ this._resumeAny(); },
      pause: ()=>{ this._pauseAny(); },
      stop: ()=>{ this.stopAudio(); this.stopVoice(); this._setPlaybackState('none'); },
      previoustrack: ()=>{ this.speakPrev ? this.speakPrev() : this._seek(-15); },
      nexttrack: ()=>{ this.speakNext ? this.speakNext() : this._seek(15); },
      seekbackward: (d)=>{ this._seek(-(d.seekOffset||15)); },
      seekforward: (d)=>{ this._seek(d.seekOffset||15); },
      seekto: (d)=>{ this._seekTo(d.seekTime||0); }
    };
    Object.keys(handlers).forEach(k=>{
      try{ this._ms.setActionHandler(k, handlers[k]); }catch(e){}
    });
    this._msReady = true;
  },

  // 🔴 熄屏續播關鍵（DAVID.md 2026-11-07 修法）：
  //   1) 喺用戶手勢內【同步】註冊，唔可以放喺 play().then() 入面
  //   2) hidden 時【絕對唔可以 pause】，並加固 playbackState='playing'
  _ensureMediaSession(){
    if(!('mediaSession' in navigator)){
      return;
    }
    if(!this._msReady || !this._ms) this.setupMediaSession();
    // 每次手勢內都刷新一次 metadata，Android 先當佢係「可後台存活」嘅媒體會話
    try{ if(this._msSetMeta) this._msSetMeta(this._nowPlayingTitle || '聖火令 · 教導', 'WIN 神'); }catch(e){}
  },

  _initBackgroundPlayGuard(){
    if(this._bgGuardReady) return;
    this._bgGuardReady = true;
    document.addEventListener('visibilitychange', ()=>{
      this._pLog(document.hidden?'hidden':'visible', {ref:this._nowRef, playing:this.playing});
      if(document.hidden){
        // 熄屏／切走：唔暫停任何音源，並加固媒體會話狀態
        try{
          if(this.audioEl && !this.audioEl.paused){
            navigator.mediaSession.playbackState = 'playing';
          }
          if(this.bgMusic && this.musicOn && this.bgMusic.paused){
            this.bgMusic.play().catch(()=>{});
          }
        }catch(e){}
      }else{
        try{
          if(this.audioEl && !this.audioEl.paused){
            navigator.mediaSession.playbackState = 'playing';
          }
          // 返嚟時如果系統曾經打斷而停咗（我哋本來想播緊）→ 試恢復
          if(this.playing===true && this.audioEl && this.audioEl.paused && !this.audioEl.ended){
            this.audioEl.play().catch(()=>{});
          }
        }catch(e){}
      }
    });
    // iOS：頁面被隱藏前亦要保持唔停；記錄落 log 方便日後查真相
    window.addEventListener('pagehide', ()=>{ this._pLog('pagehide', {ref:this._nowRef, playing:this.playing}); });
    window.addEventListener('pageshow', ()=>{ this._pLog('pageshow', {ref:this._nowRef, hidden:document.hidden}); });
  },

  _setPlaybackState(state){
    if(!this._ms) return;
    try{ this._ms.playbackState = state; }catch(e){}
  },

  _syncPositionState(){
    if(!this._ms || !this.audioEl || !isFinite(this.audioEl.duration) || this.audioEl.duration<=0) return;
    try{
      this._ms.setPositionState({
        duration: this.audioEl.duration,
        playbackRate: this.audioEl.playbackRate || 1,
        position: Math.min(this.audioEl.currentTime, this.audioEl.duration)
      });
    }catch(e){}
  },

  _resumeAny(){
    if(this.audioEl && this.audioEl.src && this.audioEl.paused){
      this.playing = true;
      this._armAudioWatch(this._playToken);
      this.audioEl.play().catch(()=>{});
      this.updateVoiceBar(); this._updateNowChip();
    }
    else if(this.bgMusic && this.bgMusic.paused && this.musicOn){ this.bgMusic.play().catch(()=>{}); }
  },
  _pauseAny(){
    if(this.audioEl && !this.audioEl.paused){
      this.playing = 'paused';
      this._clearAudioWatch();
      this.audioEl.pause();
      this.updateVoiceBar(); this._updateNowChip();
    }
    // 🔴 2026-12-13 輝哥嚴令：神聖本源音樂係「長期播放」，
    //    任何情況都唔准因語音暫停而停音樂 —— 只可以降音量（ducking）。
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = this.MUSIC_VOL;
  },
  _seek(sec){
    if(this.audioEl && isFinite(this.audioEl.duration)){
      this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, this.audioEl.currentTime + sec));
      this._syncPositionState();
    }
  },
  _seekTo(t){
    if(this.audioEl && isFinite(this.audioEl.duration)){
      this.audioEl.currentTime = Math.max(0, Math.min(this.audioEl.duration, t));
      this._syncPositionState();
    }
  },

  // ===== 神聖本源背景音樂（原檔 963Hz，非純正弦）=====
  // 🔴 2026-12-14 輝哥：進入 App 自動播放 + 再加大兩度（0.5 → 0.65）
  //    鐵則：長期播放、固定音量、唔 ducking、唔因語音暫停／降低，只有用戶主動關掣先停。
  MUSIC_VOL: 0.65,
  bgMusic: null,
  musicOn: false,
  _ensureBgMusic(){
    if(!this.bgMusic){
      this.bgMusic = new Audio('audio/music_963.mp3?v=20261213-bgm6');
      this.bgMusic.loop = true;
      this.bgMusic.preload = 'auto';
      this.bgMusic.setAttribute('playsinline','');
    }
    this.bgMusic.volume = this.MUSIC_VOL;   // 永遠固定，任何語音動作都唔改
    return this.bgMusic;
  },
  // 進入 App 自動播；瀏覽器拦截就喺第一次用戶手勢補播
  autoStartMusic(){
    if(localStorage.getItem('shenghuo_music_off')==='1') return; // 用戶之前主動關咗 → 唔自動開
    if(this.musicOn) return;
    const a=this._ensureBgMusic();
    const tryPlay=()=>{
      a.volume=this.MUSIC_VOL;
      a.play().then(()=>{
        this.musicOn=true; this.updateMusicBtn();
        if(!this.audioEl || this.audioEl.paused){
          if(this._msSetMeta) this._msSetMeta('神聖本源','WIN 神');
          this._setPlaybackState('playing');
        }
        this._removeAutoGesture();
      }).catch(()=>{ this._installAutoGesture(); });
    };
    this._autoTryPlay=tryPlay;
    tryPlay();
  },
  _installAutoGesture(){
    if(this._autoGestureInstalled) return;
    this._autoGestureInstalled=true;
    const evs=['touchstart','pointerdown','click','keydown'];
    const go=()=>{ if(this._autoTryPlay) this._autoTryPlay(); };
    evs.forEach(e=>document.addEventListener(e,go,{once:true,passive:true}));
    this._removeAutoGesture=()=>{
      evs.forEach(e=>document.removeEventListener(e,go,{once:true,passive:true}));
      this._autoGestureInstalled=false;
    };
  },
  _removeAutoGesture(){},

  toggleMusic(){
    const a=this._ensureBgMusic();
    if(this.musicOn){
      a.pause();
      this.musicOn = false;
      try{ localStorage.setItem('shenghuo_music_off','1'); }catch(e){}
      this.updateMusicBtn();
      this.toast(({yue:'神聖本源 · 已停',cmn:'神圣本源 · 已停',en:'Divine Source · off',vi:'Nguồn Thiêng · đã tắt'})[this.lang]);
    } else {
      try{ localStorage.removeItem('shenghuo_music_off'); }catch(e){}
      a.volume = this.MUSIC_VOL;
      a.play().then(()=>{
        this.musicOn = true;
        this.updateMusicBtn();
        if(!this.audioEl || this.audioEl.paused){
          if(this._msSetMeta) this._msSetMeta('神聖本源','WIN 神');
          this._setPlaybackState('playing');
        }
        this.toast(({yue:'♪ 神聖本源 · 播放中',cmn:'♪ 神圣本源 · 播放中',en:'♪ Divine Source · playing',vi:'♪ Nguồn Thiêng · đang phát'})[this.lang]);
      }).catch(()=>{
        this.toast(({yue:'音樂載入失敗',cmn:'音乐载入失败',en:'Music failed to load',vi:'Không tải được nhạc'})[this.lang]);
      });
    }
  },
  updateMusicBtn(){
    const b=document.getElementById('musicFab');
    if(b) b.classList.toggle('on', this.musicOn);
  },

  refreshVoiceControls(){
    const fab=document.getElementById('voiceFab');
    if(fab){
      const v=VoiceEngine.supported ? VoiceEngine.voiceFor(this.lang) : null;
      fab.classList.toggle('ready', !!v || true);
      fab.title = '♪';
    }
  },

  // MP3 路徑
  // 2026-12-13 目錄修復：呢批段號文字改過，音檔要重新下載（避 SW 舊 cache）
  TOCFIX: [40,43,46,49,52,55,58,61,64,67,70,73,76,79,82,85,88,91,94,97,100,103,106,109,112,115,118,121,124,127,130,135,138,141,144,147,150,153,156,159,162,165,168,171,174,177,180,183,186,189,195,198,201,204,208,211,214,217,220,223,226,229,232,235,238,241,244,250,253,256,259,262,265,268,271,274,277,280,283,286,289,292,298,301,304,307,310,313,316,319,322,325,367,370,373,376,379,382,385,388,391,394,398,402,574,634,637,899,945,951,954,1069,1089,1092,1145,1148,1396,1399,1411,1421,1691,1694,1757,1760,1768,2267,2279,2295,2605,2608,2719,2738,2787,2845,2879,2890,2893,2976,3100,3140,3143],
  verseUrl(i, lg){
    let q='';
    if(this.TOCFIX.indexOf(i) >= 0) q='?v=tocfix1';
    // 🔴 重複誦讀段：MP3 內容改咗（讀N次），加版本 query 迫 SW 抓新版
    const r=(this.data||[]).find(x=>x.i===i);
    if(r && r.rep_n){ q = q ? q+'&v2=rep2' : '?v=rep2'; }
    return `audio/verses/${i}_${lg}.mp3` + q;
  },
  verseAudioPath(i){ return this.verseUrl(i, this.lang); },
  lessonAudioPath(id){ return `audio/lessons/${id}_${this.lang}.mp3`; },

  // ===== 2026-12-15 背景播放穩定性（輝哥：背景播 10-20 分鐘自動退出 APP）=====
  // 內部播放日誌（只存 localStorage 環形 60 條，唔改介面；有問題時可查真相）
  _pLog(type, data){
    try{
      const k='sheng_play_log';
      let arr=[]; try{ arr=JSON.parse(localStorage.getItem(k)||'[]'); }catch(e){}
      if(!Array.isArray(arr)) arr=[];
      arr.push(Object.assign({t:Date.now(), ty:type}, data||{}));
      if(arr.length>60) arr=arr.slice(-60);
      localStorage.setItem(k, JSON.stringify(arr));
    }catch(e){}
  },
  _clearAudioWatch(){
    if(this._audioWatchTimer){ clearInterval(this._audioWatchTimer); this._audioWatchTimer=null; }
  },
  // 緊盯「而家應該播緊」嗰段：系統打斷暫停 → 自動恢復；載入卡死 18 秒 → 當失敗跳下一段
  _armAudioWatch(token){
    this._clearAudioWatch();
    const started=Date.now();
    this._unexpectedPause=0;
    this._audioWatchTimer=setInterval(()=>{
      if(token!==this._playToken){ this._clearAudioWatch(); return; }
      const a=this.audioEl;
      if(!a){ this._clearAudioWatch(); return; }
      if(this.playing!==true) return; // 用戶自己暫停／已停止：唔搞
      // 1) 我哋想播但系統／來電／耳機事件令佢暫停咗 → 試恢復（最多3次）
      if(a.paused && !a.ended){
        if(this._unexpectedPause<3){
          this._unexpectedPause++;
          this._pLog('auto-resume', {ref:a._ref, n:this._unexpectedPause});
          try{ a.play().catch(()=>{}); }catch(e){}
        }
        return;
      }
      // 2) 載入卡死（背景斷網／檔案有問題）→ 自動跳下一段，唔好靜靜死咗
      const stuck = a.readyState<2 && a.currentTime===0 && !a.ended;
      if(stuck && (Date.now()-started)>18000){
        this._clearAudioWatch();
        this._pLog('stall', {ref:a._ref});
        this._audioFallback('stall');
      }
    }, 3000);
  },
  // 預先抓定後面幾段（令下一段唔使等網絡；背景／熄屏時特別重要）
  _warmUpcoming(){
    if(!navigator.onLine) return;
    try{
      (this.audioQueue||[]).slice(0,4).forEach(it=>{
        if(it && it.path) fetch(it.path, {cache:'default'}).then(r=>{ try{ if(r && r.body && r.body.cancel) r.body.cancel(); }catch(e){} }).catch(()=>{});
      });
    }catch(e){}
  },
  // 嘗試播 MP3（全部用預生成 DAVID MP3，唔轉瀏覽器 Web Speech）
  playAudio(path, fallbackText, fallbackLang, ref, entryId){
    this.stopAudio();
    const a = this.audioEl || (this.audioEl = new Audio());
    const token = (this._playToken = (this._playToken||0) + 1);
    a._playToken = token;
    a._fallbackText = fallbackText;
    a._fallbackLang = fallbackLang || this.lang;
    a._ref = ref;
    a._failed = false;
    // 🔴 逐句高亮：設定當前段，清舊高亮
    this._hlRef = ref; this._hlLastRef=null; this._hlLastIdx=null; this._hlLastSeg=null; this._hlIdx=-1;
    // 🔴 2026-12-15：記住「而家聽緊邊條法令」，轉去書籤／重繪後可以一撳返去
    this._nowRef = (ref!=null) ? ref : null;
    this._nowEntryId = (ref!=null) ? (entryId!=null ? entryId : this._entryIdOfRef(ref)) : null;
    this._clearHighlight();
    // 🔴 熄屏續播：喺 play() 之前【同步】註冊／刷新 MediaSession（DAVID.md 鐵則）
    this._nowPlayingTitle = (ref!=null) ? ('聖火令 · '+this._nowTrackTitle(this._nowEntryId)) : '聖火令 · 教導';
    this._ensureMediaSession();
    a.src = path;
    if(this._msSetMeta){
      this._msSetMeta(this._nowPlayingTitle, 'WIN 神');
    }
    // 若有背景音樂，降低音量（ducking）
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = this.MUSIC_VOL;
    this._pLog('play', {ref:ref, q:(this.audioQueue||[]).length, hidden:document.hidden});
    this._warmUpcoming();
    a.play().then(()=>{
      if(token!==this._playToken) return; // 已被新一次播放取代
      this.playing = true;
      this._failStreak = 0;
      this.showVoiceBar();
      this.updateVoiceBar();
      this._setPlaybackState('playing');
      this._armAudioWatch(token);
      if(ref!=null){
        document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
        const targetId=(this._nowEntryId!=null)?this._nowEntryId:ref;
        const el=document.getElementById('verse-'+targetId)||document.getElementById('verse-'+ref);
        if(el){ el.classList.add('speaking'); el.scrollIntoView({block:'center',behavior:'smooth'}); }
      }
      this._updateNowChip();
    }).catch((err)=>{
      if(token!==this._playToken) return; // 舊播放被取代造成嘅 reject，唔好影響新播放
      if(err && (err.name==='AbortError')) return; // 被 pause()／新 load 打斷：唔算失敗
      this._audioFallback((err&&err.name)||'play-reject');
    });
  },

  _audioFallback(reason){
    const a = this.audioEl;
    if(!a) return;
    // 同一次播放（同一個 token）可能同時嚟 'error' 事件 + play() reject → 只處理一次，
    // 否則會排兩次「跳下一段」，第二次會將新播緊嗰段誤停
    if(this._audioFallbackToken===a._playToken) return;
    this._audioFallbackToken=a._playToken;
    this._clearAudioWatch();
    this._failStreak = (this._failStreak||0) + 1;
    this._pLog('fail', {ref:a._ref, r:reason||'error', n:this._failStreak, hidden:document.hidden, online:navigator.onLine});
    // 🔴 2026-12-15：連續播放中有一段失敗（壞檔／背景斷網／missing mp3），
    //    自動跳下一段繼續，唔好成個播放靜靜停咗（之後就會被 OS 殺 APP）
    if(this.audioQueue && this.audioQueue.length && this._failStreak < 10){
      this.playing = true;
      this._setPlaybackState('playing');
      setTimeout(()=>{ this._nextAudio(); }, 350);
      return;
    }
    a._failed = true;
    this.playing = false;
    this._setPlaybackState('paused');
    // 🔴 2026-12-13 輝哥嚴令：絕對唔可以再出女聲。
    //    全部音頻都用預生成 DAVID MP3，任何情況都唔轉去瀏覽器 Web Speech
    //    （手機第一把聲往往係女聲，就係之前女聲嘅真兇）。
    this.toast(({yue:'此段語音載入失敗，請重新整理再試',cmn:'此段语音加载失败，请重新整理再试',en:'Audio failed to load — please refresh',vi:'Tải âm thanh thất bại — vui lòng tải lại'})[this.lang]);
    this.hideVoiceBar();
    this._updateNowChip();
  },

  stopAudio(){
    this._playToken = (this._playToken||0) + 1;
    this._clearAudioWatch();
    if(this.audioEl){ try{ this.audioEl.pause(); this.audioEl.currentTime=0; }catch(e){} }
    this.playing = false;
    this._hlRef=null; this._hlLastRef=null; this._hlLastIdx=null; this._hlLastSeg=null; this._hlIdx=-1;
    this._clearHighlight();
    VoiceEngine.stop();
  },

  _nextAudio(){
    this._clearAudioWatch();
    // 連續播放：如果有隊列就下一個
    if(this.audioQueue && this.audioQueue.length){
      const nx = this.audioQueue.shift();
      this.playAudio(nx.path, nx.text, nx.lang, nx.ref, nx.entryId);
    } else {
      this.playing=false; this.speakIndex=-1; this.updateVoiceBar(); this.hideVoiceBar();
      this._setPlaybackState('paused');
      this._updateNowChip();
      // 🔴 2026-12-13 輝哥：語音播完，背景音樂回復正常音量（唔停、唔走）
      if(this.bgMusic && this.musicOn) this.bgMusic.volume = this.MUSIC_VOL;
    }
  },

  voiceSupported(){ return true; },

  voiceSoon(){ this.showVoicePanel(); },

  // 播放某一段（單段）：先 MP3，後 TTS
  speak(i){
    const r=this.data.find(x=>x.i===i); if(!r) return;
    const text=(r[this.lang]||r.yue);
    const plainKey=this.lang==='cmn'?'plain_cmn':'plain_yue';
    let plain=r[plainKey]||'';
    if(this.lang==='en'||this.lang==='vi') plain=r.plain_yue||'';
    const full = plain && plain!=='—' ? text+'。'+plain : text;
    this.audioQueue = [];
    this.playAudio(this.verseAudioPath(i), full, this.lang, i);
  },

  // 🔴 2026-12-14 輝哥：點一條法令 → 連續讀晒佢全部段（含重複N次），唔好讀一段就停
  speakEntry(id){
    const e=(this._entryMap||{})[id] || this._allEntries().find(x=>x.id===id);
    if(!e){ this.speak(id); return; }
    const ids=e.lines.map(x=>x.i);
    if(!ids.length){ this.speak(e.titleId); return; }
    this.audioQueue=[];
    const make=(i)=>{
      const r=this.data.find(x=>x.i===i);
      return {path:this.verseAudioPath(i), text:(r?(r[this.lang]||r.yue):''), lang:this.lang, ref:i, entryId:e.id};
    };
    const first=make(ids[0]);
    ids.slice(1).forEach(i=>this.audioQueue.push(make(i)));
    this.playAudio(first.path, first.text, first.lang, first.ref, e.id);
    this.toast(({yue:'♪ 連續朗讀呢條法令（'+ids.length+'段）',cmn:'♪ 连续朗读这条法令（'+ids.length+'段）',en:'♪ Playing full decree ('+ids.length+')',vi:'♪ Đọc toàn bộ ('+ids.length+')'})[this.lang]);
  },

  // 🔴 2026-12-14 輝哥：任何一段 → 由呢段一路讀到全書尾（唔使由頭聽）
  speakFrom(i){
    const all=(this.data||[]).filter(r=>r.i>=this.BODY_START && (r[this.lang]||r.yue||'').trim());
    const start=all.findIndex(r=>r.i===i);
    const list=start>=0 ? all.slice(start) : all;
    if(!list.length){ this.toast(({yue:'冇可朗讀嘅內容',cmn:'没有可朗读的内容',en:'Nothing to read',vi:'Không có nội dung'})[this.lang]); return; }
    this.audioQueue=[];
    const make=(r)=>({path:this.verseAudioPath(r.i), text:(r[this.lang]||r.yue||''), lang:this.lang, ref:r.i});
    const first=make(list[0]);
    list.slice(1).forEach(r=>this.audioQueue.push(make(r)));
    this.playAudio(first.path, first.text, first.lang, first.ref);
    this.toast(({yue:'♪ 由 #'+i+' 讀到尾（'+list.length+'段）',cmn:'♪ 从 #'+i+' 读到尾（'+list.length+'段）',en:'♪ From #'+i+' to end ('+list.length+')',vi:'♪ Từ #'+i+' đến hết ('+list.length+')'})[this.lang]);
  },

  speakLesson(){
    const les=LESSONS.find(l=>l.id===this.lessonId)||LESSONS[0];
    const L=(o)=>o?.[this.lang]||o?.yue||'';
    const parts=[L(les.title), L(les.intro)];
    les.steps.forEach(s=>{parts.push(L(s.title)); parts.push(L(s.body));});
    parts.push(L(les.closing));
    this.audioQueue = [];
    this.playAudio(this.lessonAudioPath(les.id), parts.join('。'), this.lang, null);
  },

  // 全書連續朗讀（MP3 逐段串流）
  speakBook(){
    const list=this.bookFiltered.length?this.bookFiltered:this.data;
    this.audioQueue = [];
    let first=null;
    list.forEach(r=>{
      const t=r[this.lang]||r.yue;
      if(!t||!t.trim()) return;
      const item={path:this.verseAudioPath(r.i), text:t, lang:this.lang, ref:r.i};
      if(!first) first=item; else this.audioQueue.push(item);
    });
    if(first) this.playAudio(first.path, first.text, first.lang, first.ref);
    else this.toast(({yue:'冇可朗讀嘅內容',cmn:'没有可朗读的内容',en:'Nothing to read',vi:'Không có nội dung'})[this.lang]);
    this.toast(({yue:'♪ 開始連續朗讀',cmn:'♪ 开始连续朗读',en:'♪ Continuous playback',vi:'♪ Đọc liên tục'})[this.lang]);
  },

  toggleVoice(){
    if(this.playing){
      if(this.audioEl && !this.audioEl.paused){ this.audioEl.pause(); this.playing='paused'; this._clearAudioWatch(); this._pLog('pause',{ref:this.audioEl._ref}); }
      else if(this.audioEl && this.audioEl.paused){ this.playing=true; this._armAudioWatch(this._playToken); this.audioEl.play().catch(()=>{}); this._pLog('resume',{ref:this.audioEl._ref}); }
      this.updateVoiceBar();
      this._updateNowChip();
    } else {
      VoiceEngine.toggle();
      this.updateVoiceBar();
    }
  },
  stopVoice(){
    this.audioQueue=[];
    this.stopAudio();
    this._nowRef=null; this._nowEntryId=null;
    this.speakIndex=-1;
    this.hideVoiceBar();
    document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
    this._updateNowChip();
    // 🔴 2026-12-13 輝哥：停語音之後，背景音樂回復正常音量（音樂唔准停）
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = this.MUSIC_VOL;
  },

  showVoiceBar(){
    if(document.getElementById('voiceBarBar')) { this.updateVoiceBar(); return; }
    const bar=document.createElement('div');
    bar.id='voiceBarBar'; bar.className='voicebar';
    bar.innerHTML=`
      <span class="vb-dot"></span>
      <div class="vb-info">
        <div class="vb-title" id="vbTitle"></div>
        <div class="vb-label" id="vbLabel">♪ ${({yue:'正在朗讀',cmn:'正在朗读',en:'Playing',vi:'Đang đọc'})[this.lang]}</div>
      </div>
      <button class="vb-btn" id="vbBack" onclick="App.returnToPlaying()" title="${({yue:'返去而家聽緊嗰條法令',cmn:'返回现在听的那条法令',en:'Back to the decree now playing',vi:'Quay lại thánh lệnh đang nghe'})[this.lang]}">↩</button>
      <button class="vb-btn" onclick="App.toggleVoice()" id="vbToggle">⏸</button>
      <button class="vb-btn" onclick="App.stopVoice()">✕</button>`;
    document.body.appendChild(bar);
    this.updateVoiceBar();
  },
  updateVoiceBar(){
    const bar=document.getElementById('voiceBarBar');
    if(!bar) return;
    const lbl=document.getElementById('vbLabel');
    const ttl=document.getElementById('vbTitle');
    const tgl=document.getElementById('vbToggle');
    const paused = this.playing==='paused' || VoiceEngine.paused;
    if(ttl){
      // 🔴 2026-12-15 輝哥：播放器顯示法令編號＋名稱（好似 MPV 咁）
      const name=this._nowTrackTitle();
      if(ttl.textContent!==name) ttl.textContent=name;
      ttl.title=name;
    }
    if(lbl){
      let prog='';
      if(this.audioEl && this.audioEl.duration){
        const cur=Math.floor(this.audioEl.currentTime), tot=Math.floor(this.audioEl.duration);
        prog=` ${Math.floor(cur/60)}:${String(cur%60).padStart(2,'0')} / ${Math.floor(tot/60)}:${String(tot%60).padStart(2,'0')}`;
      } else if(VoiceEngine.queueIndex>=0){ prog=` ${VoiceEngine.queueIndex+1}/${VoiceEngine.queue.length}`; }
      const txt=(paused?'⏸ ':'♪ ')+({yue:'朗讀中',cmn:'朗读中',en:'Reading',vi:'Đang đọc'})[this.lang]+prog;
      if(lbl.textContent!==txt) lbl.textContent=txt;
    }
    if(tgl) tgl.textContent=paused?'▶':'⏸';
    bar.classList.toggle('paused', paused);
  },
  hideVoiceBar(){ const b=document.getElementById('voiceBarBar'); if(b) b.remove(); },

  // 語音設定面板（聲音選擇 + 語速）
  showVoicePanel(){
    // 注意：真正播放用預生成 MP3（DAVID 男聲），唔靠瀏覽器 Web Speech，
    // 所以即使裝置冇語音引擎，面板一樣可以開，唔會死循環。
    const code=VoiceEngine.langCodes[this.lang];
    const list=VoiceEngine.voicesFor(this.lang);
    const cur=VoiceEngine.voiceFor(this.lang);
    const L=(o)=>o?.[this.lang]||o?.yue||'';
    const overlay=document.createElement('div');
    overlay.className='modal-overlay'; overlay.id='voiceModal';
    overlay.onclick=(e)=>{ if(e.target===overlay) overlay.remove(); };
    overlay.innerHTML=`<div class="modal">
      <div class="modal-head">♪ ${({yue:'語音設定',cmn:'语音设置',en:'Voice Settings',vi:'Cài Đặt Giọng Đọc'})[this.lang]}</div>
      <div class="modal-sub">${({yue:'語言',cmn:'语言',en:'Language',vi:'Ngôn ngữ'})[this.lang]}：${code}</div>
      <div class="modal-section">${({yue:'朗讀聲線',cmn:'朗读声线',en:'Reading voice',vi:'Giọng đọc'})[this.lang]}</div>
      <div class="voice-fixed">
        <div class="vf-badge">DAVID</div>
        <div class="vf-info">
          <div class="vf-name">${({yue:'DAVID · 粵語男聲（沉穩）',cmn:'DAVID · 粤语男声（沉稳）',en:'DAVID · Cantonese male (deep)',vi:'DAVID · Nam tiếng Quảng Đông (trầm)'})[this.lang]}</div>
          <div class="vf-desc">${({yue:'系統預先錄製，唔使用瀏覽器內建聲音',cmn:'系统预先录制，不使用浏览器内置声音',en:'Pre-recorded, not browser built-in voices',vi:'Đã thu sẵn, không dùng giọng trình duyệt'})[this.lang]}</div>
        </div>
        <div class="vf-check">✓</div>
      </div>
      <div class="modal-actions">
        <button class="modal-btn primary" onclick="document.getElementById('voiceModal').remove()">${({yue:'完成',cmn:'完成',en:'Done',vi:'Xong'})[this.lang]}</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);
  },
  chooseVoice(name){
    VoiceEngine.setVoice(this.lang, name);
    document.querySelectorAll('.voice-item').forEach(b=>b.classList.remove('active'));
    const btn=[...document.querySelectorAll('.voice-item')].find(b=>b.querySelector('.vi-name')?.textContent===name);
    if(btn) btn.classList.add('active');
    this.toast(({yue:'已揀選聲音',cmn:'已选择声音',en:'Voice selected',vi:'Đã chọn giọng'})[this.lang]);
  },
  setRate(v){
    VoiceEngine.setRate(parseFloat(v));
    const el=document.getElementById('rateVal'); if(el) el.textContent=parseFloat(v).toFixed(2)+'×';
  },
  testVoice(){
    const sample={
      yue:'我是臨在。我以完全信心，有意識地接受此顯化。',
      cmn:'我是临在。我以完全信心，有意识地接受此显化。',
      en:'I AM Presence. In full faith I consciously accept this manifestation.',
      vi:'Sự Hiện Diện Tôi Là. Với đức tin trọn vẹn, con ý thức đón nhận.'
    };
    VoiceEngine.speak(sample[this.lang], this.lang);
  },

  copy(i){
    const r=this.data.find(x=>x.i===i); if(!r) return;
    const text=`${r[this.lang]||r.yue}\n\n${this.esc(r.plain_yue||'')}`;
    if(navigator.clipboard) navigator.clipboard.writeText(text).then(()=>this.toast(({yue:'已複製',cmn:'已复制',en:'Copied',vi:'Đã chép'})[this.lang]));
  },
  toast(msg){
    let t=document.getElementById('toast');
    if(!t){ t=document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); }
    t.textContent=msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt=setTimeout(()=>t.classList.remove('show'),2200);
  },
  esc(s){ return String(s||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])); }
};

document.addEventListener('DOMContentLoaded',()=>App.init());
