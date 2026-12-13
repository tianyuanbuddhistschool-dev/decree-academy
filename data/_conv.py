# -*- coding: utf-8 -*-
"""Deterministic Cantonese(yue) -> Mandarin Simplified(cmn) converter."""
import opencc
T2S = opencc.OpenCC('t2s')

# Protect words containing 同/係/唔/同 that must NOT be substituted.
PROTECT = {
    "如同": "\uE000", "共同": "\uE001", "一同": "\uE002", "连同": "\uE003",
    "会同": "\uE004", "协同": "\uE005", "认同": "\uE006", "同意": "\uE007",
    "同时": "\uE008", "同样": "\uE009", "合同": "\uE00A", "会同": "\uE00B",
    "陪同": "\uE00C", "随同": "\uE00D", "陪同": "\uE00E", "等同": "\uE00F",
    "非同": "\uE010", "不同": "\uE011", "相同": "\uE012", "连同": "\uE013",
    "一连同": "\uE014", "结同": "\uE015", "同在": "\uE016", "同工": "\uE017",
    "同上": "\uE018", "同日": "\uE019", "同情": "\uE01A", "同时": "\uE008",
}
UNPROTECT = {v: k for k, v in PROTECT.items()}

SUBS = [
    ("我哋", "我们"), ("你哋", "你们"), ("佢哋", "他们"),
    ("唔係", "不是"), ("唔好", "不要"), ("唔会", "不会"), ("唔會", "不会"),
    ("唔得", "不能"), ("唔再", "不再"), ("唔使", "不用"), ("唔係", "不是"),
    ("呢度", "这里"), ("呢個", "这个"), ("呢啲", "这些"), ("呢一", "这一"),
    ("嗰個", "那个"), ("嗰啲", "那些"), ("嗰道", "那道"), ("嗰陣", "那时"),
    ("帶嚟", "带来"), ("帶同", "带着"), ("講述", "讲述"),
    ("夠喇", "够了"), ("夠咗", "够了"), ("點解", "为什么"), ("何謂", "什么是"),
    ("而家", "现在"), ("依家", "现在"),
    ("埋一齊", "在一起"), ("埋喺", "在"), ("定係", "还是"), ("定是", "还是"),
    ("嘅", "的"), ("喺", "在"), ("唔", "不"), ("佢", "它"),
    ("哋", "们"), ("呢", "这"), ("嗰", "那"), ("啲", "些"),
    ("冇", "没有"), ("畀", "给"), ("講", "说"), ("嘢", "东西"),
    ("咁", "这么"), ("噉", "地"), ("係", "是"),
    ("緊", "着"), ("同", "与"),
    ("嚟", "来"), ("啫", ""), ("囉", ""), ("喎", ""), ("吓", ""),
    ("「", "\u201C"), ("」", "\u201D"),
]

def yue_to_cmn(y):
    if not y or y.strip() == "—":
        return y
    s = y
    for k, v in PROTECT.items():
        s = s.replace(k, v)
    for a, b in SUBS:
        s = s.replace(a, b)
    for k, v in UNPROTECT.items():
        s = s.replace(k, v)
    s = T2S.convert(s)
    return s

if __name__ == "__main__":
    import json
    same = tot = 0
    samples = []
    for n in ['000','001','002','003','004','005']:
        for r in json.load(open(f'out_{n}.json', encoding='utf-8')):
            y, cm = r['yue'], r['cmn']
            if not y or cm == '—':
                continue
            g = yue_to_cmn(y)
            tot += 1
            if g == cm:
                same += 1
            elif len(samples) < 12:
                samples.append((y, cm, g))
    print(f'EXACT MATCH {same}/{tot} = {same/tot:.1%}')
    for y, cm, g in samples:
        print('Y:', y[:100]); print('G:', cm[:100]); print('O:', g[:100]); print()
