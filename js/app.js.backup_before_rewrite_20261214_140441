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

    const CONC = 6;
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
          if(res && (res.ok || res.type === 'opaque')) this.preload.ok++;
          else this.preload.fail++;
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
    this.applyStaticLang();
    this.render();
    // 切語言後自動預載該語言音頻（供熄屏背景播放）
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

  // ---------- 全書 ----------
  viewBook(){
    if(!this.bookFiltered.length){
      this.bookFiltered = this.data.filter(r=>r[this.lang]&&r[this.lang].trim());
      this.bookShown = this.PAGE_SIZE;
    }
    const shown = this.bookFiltered.slice(0,this.bookShown);
    const countLine = `${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${this.bookFiltered.length} ${({yue:'段',cmn:'段',en:'passages',vi:'đoạn'})[this.lang]}`;
    setTimeout(()=>{
      const c=document.getElementById('resultCount'); if(c) c.textContent=countLine;
      this._renderList();
      this.updateMore();
    },0);
    return `<div class="page">
      <div class="toolbar">
        <input class="search-input" id="bookSearch" placeholder="${({yue:'搜尋法令、關鍵詞、段落編號…',cmn:'搜索法令、关键词、段落编号…',en:'Search decrees, keywords, passage no.…',vi:'Tìm thánh lệnh, từ khóa, số đoạn…'})[this.lang]}" oninput="App.filterBook(this.value)">
        <select class="filter-select" id="rayFilter" onchange="App.filterBook(document.getElementById('bookSearch').value)">
          <option value="all">${({yue:'全部',cmn:'全部',en:'All',vi:'Tất cả'})[this.lang]}</option>
          <option value="plain">${({yue:'有白話解釋',cmn:'有白话解释',en:'With explanations',vi:'Có giải thích'})[this.lang]}</option>
        </select>
        <button class="filter-select" onclick="App.speakBook()" style="color:var(--gold)">♪ ${({yue:'連續朗讀',cmn:'连续朗读',en:'Play all',vi:'Đọc tất cả'})[this.lang]}</button>
      </div>
      <div class="result-count" id="resultCount"></div>
      <div id="verseList"></div>
      <div id="moreWrap"></div>
    </div>`;
  },

  // 🔴 2026-12-13 輝哥鐵則：本系統係「翻譯成中文（繁體粵語）」嘅法令集。
  //    每種語言介面 = 第一時間顯示【該語言嘅法令文字】＋播【該語言嘅男聲】。
  //    白話解釋係助力，收喺掣後，唔明先至撳。
  // 🔴 2026-12-14 輝哥：書嘅結構係「短標題 + 跟住一段正文」，
  //    之前逐段顯示令標題段睇落「得個名冇內容」。呢度喺渲染層合併（唔改數據／音頻）。
  _isCatalogLine(t){
    return /\t|第\s*\d+\s*頁|page\s*\d+|^\d+\.\d+|^\d+$|目錄|目次|contents/i.test(t||'');
  },
  _titleBodyMerge(v){
    // 只合併：短標題(按各語言) + 下一段長正文 + 非目錄 + 四語言都合適
    const i=v.i;
    const nxt=this.data.find(x=>x.i===i+1);
    if(!nxt) return null;
    const t=(v.yue||'').trim();
    if(!(t.length>=2 && t.length<15) || this._isCatalogLine(t)) return null;
    const ny=(nxt.yue||'').trim();
    if(ny.length<40) return null;
    // 排除已知 4 個四語言唔一致嘅段
    if([2842,2917,2937,2970].indexOf(i)>=0) return null;
    const langs=['yue','cmn','en','vi'];
    for(const lg of langs){
      const a=(v[lg]||'').trim(), b=(nxt[lg]||'').trim();
      if(!(a.length>0 && a.length<60 && b.length>=40)) return null;
    }
    return nxt;
  },

  verseHTML(v){
    const merged = this._titleBodyMerge(v);
    const body = merged || v;
    // 🔴 2026-12-13 輝哥鐵則：本系統係「翻譯成中文（繁體粵語）」嘅法令集。
    //    每種語言介面 = 第一時間顯示【該語言嘅法令文字】＋播【該語言嘅男聲】。
    //    白話解釋係助力，收喺掣後，唔明先至撳。
    const mainText = (body[this.lang] || body.yue || '').trim();
    const titleText = merged ? (v[this.lang] || v.yue || '').trim() : '';
    const plainKey = this.lang==='cmn'?'plain_cmn':'plain_yue';
    let plain = (body[plainKey]||'').trim();
    if(this.lang==='en'||this.lang==='vi') plain = (body.plain_yue||'').trim();
    if(!plain || plain==='—') plain = (v[plainKey]||'').trim();
    const hasPlain = plain && plain!=='—';
    const L = ({
      yue:'繁體粵語 · 法令正文',
      cmn:'普通話 · 法令正文',
      en:'Sacred Decree · Original Text',
      vi:'Thánh Lệnh · Bản gốc'
    })[this.lang];
    const plainBtn = ({yue:'睇白話解釋',cmn:'看白话解释',en:'Show plain explanation',vi:'Xem giải thích dễ hiểu'})[this.lang];
    const ref = merged ? body.i : v.i;
    return `<div class="verse" id="verse-${v.i}">
      <div class="verse-id"><span>#${v.i}${merged?'+'+body.i:''}</span><span>${L}</span></div>
      ${titleText ? `<div class="verse-title-gold">${this.esc(titleText)}</div>`:''}
      ${mainText ? `<div class="verse-original${merged?' merged':''}">${this.esc(mainText)}</div>`
                 : `<div class="verse-original missing">（此段暫無內容）</div>`}
      <div class="verse-actions">
        <button class="mini-btn" onclick="App.speak(${ref})">♪ ${({yue:'聽粵語',cmn:'听普通话',en:'Listen (EN)',vi:'Nghe (VI)'})[this.lang]}</button>
        <button class="mini-btn" onclick="App.copy(${ref})">⧉ ${({yue:'複製',cmn:'复制',en:'Copy',vi:'Chép'})[this.lang]}</button>
        ${hasPlain ? `<button class="mini-btn plain-toggle" id="pt-${v.i}" onclick="App.togglePlain(${v.i})">▸ ${plainBtn}</button>`:''}
      </div>
      ${hasPlain ? `<div class="verse-plain" id="plain-${v.i}" style="display:none"><div class="verse-plain-label">✦ ${({yue:'白話解釋（助力 · 唔明先睇）',cmn:'白话解释（助力 · 不明才看）',en:'Plain explanation (help, read only if needed)',vi:'Giải thích dễ hiểu (chỉ đọc khi cần)'})[this.lang]}</div><div class="verse-plain-text">${this.esc(plain)}</div></div>`:''}
    </div>`;
  },

  togglePlain(i){
    const box = document.getElementById('plain-'+i);
    const btn = document.getElementById('pt-'+i);
    if(!box) return;
    const open = box.style.display !== 'none';
    box.style.display = open ? 'none' : 'block';
    if(btn){
      const label = open
        ? ({yue:'睇白話解釋',cmn:'看白话解释',en:'Show plain explanation',vi:'Xem giải thích dễ hiểu'})[this.lang]
        : ({yue:'收起白話解釋',cmn:'收起白话解释',en:'Hide explanation',vi:'Ẩn giải thích'})[this.lang];
      btn.textContent = (open ? '▸ ' : '▾ ') + label;
      btn.classList.toggle('active', !open);
    }
  },

  filterBook(q){
    q=(q||'').trim().toLowerCase();
    const ray=document.getElementById('rayFilter')?.value||'all';
    this.bookFiltered = this.data.filter(r=>{
      if(ray==='plain' && (!r.plain_yue||r.plain_yue==='—')) return false;
      if(!q) return true;
      const hay = `${r.i} ${r.en} ${r.yue} ${r.cmn} ${r.vi} ${r.plain_yue} ${r.plain_cmn}`.toLowerCase();
      return hay.includes(q);
    });
    this.bookShown = this.PAGE_SIZE;
    this._renderList();
    document.getElementById('resultCount').textContent =
      `${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${this.bookFiltered.length} ${({yue:'段',cmn:'段',en:'passages',vi:'đoạn'})[this.lang]}`;
    this.updateMore();
  },

  updateMore(){
    const wrap=document.getElementById('moreWrap');
    if(!wrap) return;
    if(this.bookShown < this.bookFiltered.length){
      wrap.innerHTML=`<button class="load-more" onclick="App.loadMore()">${({yue:'載入更多',cmn:'加载更多',en:'Load more',vi:'Xem thêm'})[this.lang]} (${this.bookFiltered.length-this.bookShown})</button>`;
    } else wrap.innerHTML='';
  },

  // 統一渲染：跳過被「標題+正文」合併咗嘅正文段，避免重複
  _mergedBodyIds(){
    if(this._mergedCache) return this._mergedCache;
    const s=new Set();
    if(!this.data) return s;
    for(const v of this.data){
      const m=this._titleBodyMerge(v);
      if(m) s.add(m.i);
    }
    this._mergedCache=s;
    return s;
  },
  _renderList(){
    const box=document.getElementById('verseList');
    if(!box) return;
    const skip=this._mergedBodyIds();
    const list=(this.bookFiltered||[]).slice(0,this.bookShown||this.PAGE_SIZE)
      .filter(v=>!skip.has(v.i));
    box.innerHTML=list.map(v=>this.verseHTML(v)).join('');
  },
  loadMore(){
    this.bookShown += this.PAGE_SIZE;
    this._renderList();
    this.updateMore();
  },

  // ---------- 搜尋（獨立頁） ----------
  viewSearch(){
    return `<div class="page">
      <div class="toolbar">
        <input class="search-input" id="searchInput" placeholder="${({yue:'輸入關鍵詞，例如：紫火焰、高我、保護、連結…',cmn:'输入关键词，例如：紫火焰、高我、保护、连结…',en:'Enter a keyword: violet flame, higher self, protection…',vi:'Nhập từ khóa: Ngọn Lửa Tím, Bản Ngã Cao Hơn…'})[this.lang]}" oninput="App.doSearch(this.value)" autofocus>
      </div>
      <div class="result-count" id="searchCount"></div>
      <div id="searchList"><div class="empty"><div class="empty-icon">⌕</div>${({yue:'輸入關鍵詞開始搜尋全書',cmn:'输入关键词开始搜索全书',en:'Type a keyword to search the whole book',vi:'Gõ từ khóa để tìm trong toàn sách'})[this.lang]}</div></div>
    </div>`;
  },

  doSearch(q){
    q=(q||'').trim().toLowerCase();
    const list=document.getElementById('searchList');
    const cnt=document.getElementById('searchCount');
    if(!q){ list.innerHTML=''; cnt.textContent=''; return; }
    const res=this.data.filter(r=>`${r.i} ${r.en} ${r.yue} ${r.cmn} ${r.vi} ${r.plain_yue} ${r.plain_cmn}`.toLowerCase().includes(q)).slice(0,60);
    cnt.textContent = `${({yue:'找到',cmn:'找到',en:'Found',vi:'Tìm được'})[this.lang]} ${res.length} ${({yue:'段',cmn:'段',en:'passages',vi:'đoạn'})[this.lang]}`;
    list.innerHTML = res.length ? res.map(v=>this.verseHTML(v)).join('')
      : `<div class="empty"><div class="empty-icon">⌕</div>${({yue:'冇搵到，試下其他詞',cmn:'没找到，试试其他词',en:'No result — try another word',vi:'Không tìm thấy — thử từ khác'})[this.lang]}</div>`;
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
    this.audioEl.addEventListener('error', ()=>this._audioFallback());
    this.audioEl.addEventListener('timeupdate', ()=>this._syncPositionState());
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
        }catch(e){}
      }
    });
    // iOS：頁面被隱藏前亦要保持唔停
    window.addEventListener('pagehide', ()=>{ /* 唔做任何 pause */ });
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
    if(this.audioEl && this.audioEl.src && this.audioEl.paused){ this.audioEl.play().catch(()=>{}); }
    else if(this.bgMusic && this.bgMusic.paused && this.musicOn){ this.bgMusic.play().catch(()=>{}); }
  },
  _pauseAny(){
    if(this.audioEl && !this.audioEl.paused) this.audioEl.pause();
    // 🔴 2026-12-13 輝哥嚴令：神聖本源音樂係「長期播放」，
    //    任何情況都唔准因語音暫停而停音樂 —— 只可以降音量（ducking）。
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = 0.5;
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
  bgMusic: null,
  musicOn: false,
  toggleMusic(){
    if(!this.bgMusic){
      this.bgMusic = new Audio('audio/music_963.mp3?v=20261213-bgm6');  // 2026-12-13 換零重編碼原檔 5aa7390b，固定 0.5
      this.bgMusic.loop = true;
      this.bgMusic.preload = 'auto';
      this.bgMusic.setAttribute('playsinline','');
      this.bgMusic.volume = 0.5;   // 2026-12-13：換回零重編碼原檔（5aa7390b），固定 0.5
    }
    if(this.musicOn){
      this.bgMusic.pause();
      this.musicOn = false;
      this.updateMusicBtn();
      this.toast(({yue:'神聖本源 · 已停',cmn:'神圣本源 · 已停',en:'Divine Source · off',vi:'Nguồn Thiêng · đã tắt'})[this.lang]);
    } else {
      // 如果法语音频在播，音乐作为背景（调低）
      this.bgMusic.volume = 0.5;
      this.bgMusic.play().then(()=>{
        this.musicOn = true;
        this.updateMusicBtn();
        // 若当前没有法语音频播放，Media Session 绑定音乐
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
    return `audio/verses/${i}_${lg}.mp3` + (this.TOCFIX.indexOf(i) >= 0 ? '?v=tocfix1' : '');
  },
  verseAudioPath(i){ return this.verseUrl(i, this.lang); },
  lessonAudioPath(id){ return `audio/lessons/${id}_${this.lang}.mp3`; },

  // 嘗試播 MP3；失敗（404/解碼錯）→ fallback TTS
  playAudio(path, fallbackText, fallbackLang, ref){
    this.stopAudio();
    const a = this.audioEl || (this.audioEl = new Audio());
    a._fallbackText = fallbackText;
    a._fallbackLang = fallbackLang || this.lang;
    a._ref = ref;
    a._failed = false;
    // 🔴 熄屏續播：喺 play() 之前【同步】註冊／刷新 MediaSession（DAVID.md 鐵則）
    this._nowPlayingTitle = (ref!=null) ? `法令 #${ref}` : '聖火令 · 教導';
    this._ensureMediaSession();
    a.src = path;
    if(this._msSetMeta){
      this._msSetMeta(this._nowPlayingTitle, 'WIN 神');
    }
    // 若有背景音樂，降低音量（ducking）
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = 0.5;
    a.play().then(()=>{
      this.playing = true;
      this.showVoiceBar();
      this.updateVoiceBar();
      this._setPlaybackState('playing');
      if(ref!=null){
        document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
        const el=document.getElementById('verse-'+ref);
        if(el){ el.classList.add('speaking'); el.scrollIntoView({block:'center',behavior:'smooth'}); }
      }
    }).catch(()=>{ this._audioFallback(); });
  },

  _audioFallback(){
    const a = this.audioEl;
    if(!a || a._failed) return;
    a._failed = true;
    this.playing = false;
    // 🔴 2026-12-13 輝哥嚴令：絕對唔可以再出女聲。
    //    全部音頻都用預生成 DAVID MP3，任何情況都唔轉去瀏覽器 Web Speech
    //    （手機第一把聲往往係女聲，就係之前女聲嘅真兇）。
    this.toast(({yue:'此段語音載入失敗，請重新整理再試',cmn:'此段语音加载失败，请重新整理再试',en:'Audio failed to load — please refresh',vi:'Tải âm thanh thất bại — vui lòng tải lại'})[this.lang]);
    this.hideVoiceBar();
  },

  stopAudio(){
    if(this.audioEl){ try{ this.audioEl.pause(); this.audioEl.currentTime=0; }catch(e){} }
    this.playing = false;
    VoiceEngine.stop();
  },

  _nextAudio(){
    // 連續播放：如果有隊列就下一個
    if(this.audioQueue && this.audioQueue.length){
      const nx = this.audioQueue.shift();
      this.playAudio(nx.path, nx.text, nx.lang, nx.ref);
    } else {
      this.playing=false; this.speakIndex=-1; this.updateVoiceBar(); this.hideVoiceBar();
      // 🔴 2026-12-13 輝哥：語音播完，背景音樂回復正常音量（唔停、唔走）
      if(this.bgMusic && this.musicOn) this.bgMusic.volume = 0.5;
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
      if(this.audioEl && !this.audioEl.paused){ this.audioEl.pause(); this.playing='paused'; }
      else if(this.audioEl && this.audioEl.paused){ this.audioEl.play(); this.playing=true; }
      this.updateVoiceBar();
    } else {
      VoiceEngine.toggle();
      this.updateVoiceBar();
    }
  },
  stopVoice(){
    this.audioQueue=[];
    this.stopAudio();
    this.speakIndex=-1;
    this.hideVoiceBar();
    document.querySelectorAll('.verse.speaking').forEach(el=>el.classList.remove('speaking'));
    // 🔴 2026-12-13 輝哥：停語音之後，背景音樂回復正常音量（音樂唔准停）
    if(this.bgMusic && this.musicOn) this.bgMusic.volume = 0.5;
  },

  showVoiceBar(){
    if(document.getElementById('voiceBarBar')) { this.updateVoiceBar(); return; }
    const bar=document.createElement('div');
    bar.id='voiceBarBar'; bar.className='voicebar';
    bar.innerHTML=`
      <span class="vb-dot"></span>
      <span class="vb-label" id="vbLabel">♪ ${({yue:'正在朗讀',cmn:'正在朗读',en:'Playing',vi:'Đang đọc'})[this.lang]}</span>
      <button class="vb-btn" onclick="App.toggleVoice()" id="vbToggle">⏸</button>
      <button class="vb-btn" onclick="App.stopVoice()">✕</button>`;
    document.body.appendChild(bar);
    this.updateVoiceBar();
  },
  updateVoiceBar(){
    const bar=document.getElementById('voiceBarBar');
    if(!bar) return;
    const lbl=document.getElementById('vbLabel');
    const tgl=document.getElementById('vbToggle');
    const paused = this.playing==='paused' || VoiceEngine.paused;
    if(lbl){
      let prog='';
      if(this.audioEl && this.audioEl.duration){
        const cur=Math.floor(this.audioEl.currentTime), tot=Math.floor(this.audioEl.duration);
        prog=` ${Math.floor(cur/60)}:${String(cur%60).padStart(2,'0')} / ${Math.floor(tot/60)}:${String(tot%60).padStart(2,'0')}`;
      } else if(VoiceEngine.queueIndex>=0){ prog=` ${VoiceEngine.queueIndex+1}/${VoiceEngine.queue.length}`; }
      lbl.textContent=(paused?'⏸ ':'♪ ')+({yue:'朗讀中',cmn:'朗读中',en:'Reading',vi:'Đang đọc'})[this.lang]+prog;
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
