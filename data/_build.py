# -*- coding: utf-8 -*-
"""Assemble out_015..out_023 from src + converter + vi cache + plains."""
import json, os, re
from _conv import yue_to_cmn
from _plains import PY

BASE = os.path.dirname(os.path.abspath(__file__))
CACHE = json.load(open(os.path.join(BASE,'_vi_cache.json'), encoding='utf-8'))

# ---------- enhanced plain_yue -> plain_cmn ----------
PLAIN_SUBS = [
    ("我哋", "我们"), ("你哋", "你们"), ("佢哋", "他们"),
    ("呢個", "这个"), ("呢啲", "这些"), ("嗰個", "那个"), ("嗰啲", "那些"),
    ("唔係", "不是"), ("唔好", "不要"), ("唔得", "不能"), ("唔會", "不会"),
    ("好似", "就像"), ("咁樣", "这样"), ("呢度", "这里"), ("嗰度", "那里"),
    ("埋一齊", "在一起"), ("一齊", "一起"), ("攞", "拿"), ("俾", "给"),
    ("嘅", "的"), ("喺", "在"), ("唔", "不"), ("佢", "他"), ("哋", "们"),
    ("呢", "这"), ("嗰", "那"), ("啲", "些"), ("冇", "没有"), ("畀", "给"),
    ("講", "说"), ("嘢", "东西"), ("咁", "这么"), ("噉", "地"), ("係", "是"),
    ("嚟", "来"), ("啫", ""), ("囉", ""), ("喎", ""), ("吓", ""),
    ("「", "\u201C"), ("」", "\u201D"),
    # Cantonese colloquial -> standard Mandarin words
    ("點名", "点名"), ("撐", "支持"), ("成隊人", "一整队人"), ("得闲", "有空"),
    ("傾偈", "聊天"), ("豎起耳仔", "竖起耳朵"), ("耳仔", "耳朵"), ("返頭", "回头"),
    ("睇", "看"), ("拎返", "拿回"), ("揀", "选"), ("話", "说"), ("the最", "最"),
    ("而家", "现在"), ("攞到", "拿到"), ("話你", "告诉你"), ("用嚟", "用来"),
    ("跟住", "接着"), ("晒", ""), ("同", "和"), ("好多", "很多"),
    ("幾", "几"), ("啱", "合适"), ("攞", "拿"), ("講咗", "说了"),
]

def plain_to_cmn(s):
    if not s or s == '—':
        return s
    # protect compounds containing 同 so 同->和 doesn't corrupt them
    protect = {"同行":"\uE100","一同":"\uE101","认同":"\uE102","共同":"\uE103","合同":"\uE104","同在":"\uE105"}
    unprotect = {v:k for k,v in protect.items()}
    for a,b in protect.items():
        s = s.replace(a,b)
    for a,b in PLAIN_SUBS:
        s = s.replace(a,b)
    for k,v in unprotect.items():
        s = s.replace(k,v)
    # opencc traditional -> simplified
    import opencc
    s = opencc.OpenCC('t2s').convert(s)
    # English words accidentally embedded in the Cantonese plain text -> clean Mandarin
    repl = [
        ('内心 deepest 嗰個', '内心最深处的那个'),
        ('deepest', '最深处'), ('Burner', '炉火'),
        ('inmersed', '沉浸'), ('immersion', '沉浸'), ('immersed', '沉浸'),
        ('immerse', '沉浸'), ('mopolitan', ''),
        ('repeatedly', '反复地'), ('nebaar', '乐于助人'),
        ('wholehearted', '全身心地'), ('wholehearted 投入', '全身心投入'),
        ('Calibrate', '校准'), ('champion', '冠军'), ('weaker', '较弱'),
        ('exponentially', '成倍地'), ('energía', '能量'),
        ('glorify', '赞美'), ('openess', '开放'), ('openness', '开放'),
        ('template', '模板'), ('request', '请求'), ('source', '源头'),
        ('Space', '空间'), ('space', '空间'), ('system', '体系'),
        ('project', '项目'), ('power', '力量'), ('energy', '能量'),
        ('attention', '注意力'), ('splitt', '分裂'), ('split', '分裂'),
        ('Band', '乐队'), ('band', '乐队'), ('data', ''),
        ('Magnify 它', '放大它'), ('Magnify', '放大'), ('magnify', '放大'),
        ('back', ''), ('open', ''),
        ('point名', '点名'), ('带返', '带回'), ('带住', '带着'),
        ('返头', '回头'), ('话你哋', '告诉你们'), ('得闲', '有空'),
        ('令你哋', '让你们'), ('你哋', '你们'),
    ]
    for a,b in repl:
        s = s.replace(a,b)
    s = s.replace('  ',' ')
    return s

# ---------- glossary normalization for Vietnamese ----------
# Enforce the four-language terminology table from TRANSLATION_RULES.md.
# Google Translate renders "I AM" as TÔI / TÔI LÀ / TA LÀ / Tôi Ở etc.
# Normalize these to the canonical "Tôi Là" while keeping divine "THY/He" as is.
def norm_vi(s):
    if not s: return s
    # I AM THAT I AM -> canonical
    for pat,rep in [
        (r'TA LÀ TA LÀ', 'Tôi Là Tôi Là'),
        (r'TÔI LÀ TÔI ĐANG', 'Tôi Là Tôi Là'),
        (r'TÔI LÀ TÔI LÀ', 'Tôi Là Tôi Là'),
        (r'Tôi Là Tôi Là', 'Tôi Là Tôi Là'),
        (r'TÔI Ở TRONG', 'Tôi Là trong'),
        (r'TÔI Ở', 'Tôi Là'),
        (r'TÔI LÀ', 'Tôi Là'),
        (r'\bTÔI\b', 'Tôi Là'),   # standalone TÔI = "I AM"
        (r'TA LÀ', 'Tôi Là'),
        (r'\bCái Tôi Hiện Diện', 'Sự Hiện Diện Tôi Là'),
        (r'Đấng Hiện diện Toàn năng', 'Sự Hiện Diện Tôi Là'),
        (r'Mighty I AM Presence', 'Sự Hiện Diện Tôi Là'),
    ]:
        s = re.sub(pat, rep, s)
    # canonical proper nouns
    vi_terms = [
        ('Bản thân Chúa Kitô', 'Chúa Kitô Nội Tại'),
        ('Bản Thân Chúa Kitô', 'Chúa Kitô Nội Tại'),
        ('Chúa Kitô Nội tại', 'Chúa Kitô Nội Tại'),
        ('Ngọn lửa Tam phân', 'Ngọn Lửa Tam Tầng'),
        ('ngọn lửa tam bội', 'Ngọn Lửa Tam Tầng'),
        ('Ngọn lửa tím', 'Ngọn Lửa Tím'),
        ('ngọn lửa tím', 'Ngọn Lửa Tím'),
        ('ống ánh sáng', 'Ống Ánh Sáng'),
        ('Hội Anh em Da trắng Vĩ đại', 'Hội Huynh Đệ Trắng Vĩ Đại'),
        ('Hội Huynh Đệ Trắng Vĩ Đại', 'Hội Huynh Đệ Trắng Vĩ Đại'),
        ('Mặt trời Trung Ương Vĩ đại', 'Mặt Trời Trung Ương Vĩ Đại'),
        ('Sự thăng thiên', 'Thăng Thiên'),
        ('sự thăng thiên', 'Thăng Thiên'),
        ('Ngọn Hải Đăng Đỉnh Núi', 'Ngọn Hải Đăng Đỉnh Núi'),
    ]
    for a,b in vi_terms:
        s = s.replace(a,b)
    return s

def build():
    files = ['015','016','017','018','019','020','021','022','023']
    results = {}
    for n in files:
        rows = json.load(open(os.path.join(BASE,'src_'+n+'.json'), encoding='utf-8'))
        out = []
        for r in rows:
            i = r['i']
            en = r['en']; yue = r['yue']
            cmn = yue_to_cmn(yue)
            vi = norm_vi(CACHE.get(en) or '')
            py = PY.get(i,'')
            pc = plain_to_cmn(py) if py else ''
            out.append({'i':i,'en':en,'yue':yue,'cmn':cmn,'vi':vi,
                        'plain_yue':py,'plain_cmn':pc})
        results[n] = out
        with open(os.path.join(BASE,'out_'+n+'.json'),'w',encoding='utf-8') as f:
            json.dump(out,f,ensure_ascii=False,indent=1)
        print('wrote out_'+n+'.json',len(out))
    return results

if __name__ == '__main__':
    build()
