/* 神聖法令集 · 語音引擎（Web Speech API）
   特點：男聲優先 · 四語言自動對應 · 連續朗讀 · 播放控制 · 聲音偏好記憶 */
const VoiceEngine = {
  supported: false,
  voices: [],
  ready: false,
  speaking: false,
  paused: false,
  queue: [],
  queueIndex: -1,
  current: null,
  rate: 0.92,
  pitch: 0.95,
  prefs: { yue:'', cmn:'', en:'', vi:'' },
  onIndex: null,
  onEnd: null,
  langCodes: { yue:'zh-HK', cmn:'zh-CN', en:'en-US', vi:'vi-VN' },
  // 男聲關鍵字（跨平台：Windows/Microsoft、Apple、Google、Chrome）
  maleHints: /male|nam|david|daniel|mark|guy|man|yunxi|yunyang|wanlung|kangkang|liang|microsoft (david|mark|guy|yunxi|wanlung)|google.*(male|man)/i,
  femaleHints: /female|woman|girl|zira|huihui|yaoyao|xiaoxiao|hiugaai|tracy|samantha|karen|moira|an$/i,

  init(){
    if(!('speechSynthesis' in window)){ this.supported=false; return; }
    this.supported = true;
    const load = ()=>{
      this.voices = window.speechSynthesis.getVoices() || [];
      if(this.voices.length){
        this.ready = true;
        this.loadPrefs();
        if(typeof this.onReady === 'function') this.onReady();
      }
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    // 部分浏览器需延遲再取
    setTimeout(load, 300);
    setTimeout(load, 1200);
  },

  // 該語言可用聲音（先語言完全匹配，後前綴匹配）
  voicesFor(lang){
    const code = this.langCodes[lang] || 'zh-HK';
    const lc = code.toLowerCase();
    let exact = this.voices.filter(v => (v.lang||'').toLowerCase() === lc);
    if(!exact.length) exact = this.voices.filter(v => (v.lang||'').toLowerCase().replace('_','-') === lc);
    if(!exact.length){
      // 粵語退而求其次：zh-HK > zh-TW > zh
      const pref = lang==='yue' ? ['zh-hk','zh-tw','zh_cn','zh-cn','zh'] :
                   lang==='cmn' ? ['zh-cn','zh_cn','zh-tw','zh-hk','zh'] :
                   lang==='vi'  ? ['vi-vn','vi'] : ['en-us','en-gb','en'];
      for(const p of pref){
        const f = this.voices.filter(v => (v.lang||'').toLowerCase().replace('_','-').startsWith(p));
        if(f.length){ exact = f; break; }
      }
    }
    return exact;
  },

  // 從清單揀男聲
  pickMale(list){
    if(!list.length) return null;
    // 🔴 DAVID 鐵則：只准男聲。舊版最後有 `|| list[0]`，手機會揀到女聲 —— 已移除。
    return list.find(v=>this.maleHints.test(v.name) && !this.femaleHints.test(v.name))
        || list.find(v=>this.maleHints.test(v.name))
        || null;
  },

  // 為語言選聲音（用戶手選 > 男聲 > 第一個）
  voiceFor(lang){
    const list = this.voicesFor(lang);
    if(!list.length) return null;
    const saved = this.prefs[lang];
    if(saved){
      const m = list.find(v=>v.name===saved);
      if(m) return m;
    }
    return this.pickMale(list);
  },

  setVoice(lang, voiceName){
    this.prefs[lang] = voiceName;
    this.savePrefs();
  },

  savePrefs(){
    try{ localStorage.setItem('decree_voice_prefs', JSON.stringify(this.prefs)); }catch(e){}
  },
  loadPrefs(){
    try{
      const s = localStorage.getItem('decree_voice_prefs');
      if(s) this.prefs = Object.assign(this.prefs, JSON.parse(s));
      const r = localStorage.getItem('decree_voice_rate');
      if(r) this.rate = parseFloat(r) || 0.92;
    }catch(e){}
  },
  setRate(r){
    this.rate = r;
    try{ localStorage.setItem('decree_voice_rate', String(r)); }catch(e){}
  },

  // 單段朗讀
  speak(text, lang, cb){
    if(!this.supported) return false;
    this.stop();
    this.queue = [{ text, lang }];
    this.queueIndex = 0;
    this._playCurrent(cb);
    return true;
  },

  // 連續朗讀（items: [{text, lang}]）
  speakList(items, lang, onIndex, onEnd){
    if(!this.supported) return false;
    this.stop();
    this.queue = items.map(it=>({ text: it.text, lang: it.lang || lang, ref: it.ref }));
    this.queueIndex = 0;
    this.onIndex = onIndex;
    this.onEnd = onEnd;
    this._playCurrent();
    return true;
  },

  _playCurrent(cb){
    if(this.queueIndex >= this.queue.length){
      this.speaking = false; this.paused = false;
      if(this.onIndex) this.onIndex(-1);
      if(this.onEnd) this.onEnd();
      if(cb) cb();
      return;
    }
    const item = this.queue[this.queueIndex];
    const u = new SpeechSynthesisUtterance(item.text);
    const code = this.langCodes[item.lang] || 'zh-HK';
    u.lang = code;
    u.rate = this.rate;
    u.pitch = this.pitch;
    const v = this.voiceFor(item.lang);
    if(v) u.voice = v;
    u.onstart = ()=>{
      this.speaking = true; this.paused = false;
      if(this.onIndex) this.onIndex(this.queueIndex, item);
      if(typeof this.onItem === 'function') this.onItem(this.queueIndex, item);
    };
    u.onend = ()=>{
      this.queueIndex++;
      this._playCurrent(cb);
    };
    u.onerror = (e)=>{
      if(e.error === 'canceled' || e.error === 'interrupted') return;
      this.queueIndex++;
      this._playCurrent(cb);
    };
    this.current = u;
    window.speechSynthesis.speak(u);
  },

  pause(){
    if(this.speaking && !this.paused){
      window.speechSynthesis.pause();
      this.paused = true;
    }
  },
  resume(){
    if(this.paused){
      window.speechSynthesis.resume();
      this.paused = false;
    }
  },
  stop(){
    try{ window.speechSynthesis.cancel(); }catch(e){}
    this.speaking = false; this.paused = false;
    this.queue = []; this.queueIndex = -1;
    if(this.onIndex) this.onIndex(-1);
  },
  toggle(){
    if(this.speaking && !this.paused){ this.pause(); return 'paused'; }
    if(this.paused){ this.resume(); return 'resumed'; }
    return 'idle';
  },

  // 診斷：四語言可用聲音摘要
  diagnose(){
    const out = {};
    ['yue','cmn','en','vi'].forEach(l=>{
      const list = this.voicesFor(l);
      const male = this.pickMale(list);
      out[l] = {
        code: this.langCodes[l],
        count: list.length,
        male: male ? male.name : null,
        voices: list.map(v=>v.name)
      };
    });
    return { supported:this.supported, total:this.voices.length, per:out };
  }
};

if (typeof module !== 'undefined') module.exports = { VoiceEngine };
