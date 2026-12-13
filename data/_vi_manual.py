# -*- coding: utf-8 -*-
"""Hand-translate the last remaining strings using the glossary."""
import json, os
BASE=os.path.dirname(os.path.abspath(__file__))
CACHE=os.path.join(BASE,'_vi_cache.json')
cache=json.load(open(CACHE,encoding='utf-8'))

MANUAL={
"O Violet Flame, come, Violet Flame, Now blaze and blaze and blaze!": "Ô Ngọn Lửa Tím, hãy đến, Ngọn Lửa Tím, giờ hãy bùng cháy, bùng cháy, bùng cháy!",
"I AM, I AM the sacred fire,": "Tôi Là, Tôi Là ngọn lửa thần thánh,",
"Invocation to Saint Germain and Portia": "Lời Cầu Khẩn đến Thánh Germain và Portia",
"Beloved mighty victorious Presence of God, I AM in me, thou immortal unfed flame of Christ-love within my heart, Holy Christ Selves of all mankind, beloved Ascended Master Saint Germain, beloved Mother Mary and beloved Jesus the Christ, the beloved Maha Chohan, Archangel Zadkiel, Prince Oromasis, all great beings, powers, and activities of Light serving the violet transmuting flame, beloved Guru Ma and Lanello, the entire Spirit of the Great White Brotherhood and the World Mother, elemental life-fire, air, water, and earth!": "Hỡi Sự Hiện Diện của Chúa đầy quyền năng và chiến thắng yêu dấu, Tôi Là trong con, ngọn lửa bất tử không bao giờ tắt của tình yêu Chúa Kitô trong tim con, Chúa Kitô Nội Tại của toàn nhân loại, Thánh Germain đáng yêu, Mẹ Maria và Chúa Kitô Giêsu đáng yêu, Maha Chohan đáng yêu, Tổng thiên thần Zadkiel, Hoàng tử Oromasis, tất cả các đấng, quyền năng và hoạt động của Ánh Sáng phục vụ ngọn lửa tím chuyển hóa, Guru Ma và Lanello đáng yêu, toàn bộ Tinh Thần của Hội Huynh Đệ Trắng Vĩ Đại và Mẹ Thế Giới, sự sống nguyên tố—lửa, không khí, nước và đất!",
"I know that through me and me alone-because I AM alone in the One, and the One is all one with all who are of that One一 through that ‘I’, through that ‘Me’ and me alone, God can change the world! God can turn things around and bring in the New Day with a minimum of destruction and loss of life.": "Con biết rằng qua con và chỉ riêng con—vì Tôi Là cô đơn trong Đấng Một, và Đấng Một là một với tất cả những ai thuộc về Ngài—qua cái “Tôi” ấy, qua “Tôi Là” ấy và chỉ riêng con, Chúa có thể thay đổi thế giới! Chúa có thể xoay chuyển tình thế và đem lại Ngày Mới với sự tàn phá và mất mát ít nhất.",
"By consecrated wafer Christ-essence flows through me, Thy Body and thy Blood Transforms me; I AM free!": "Qua bánh thánh hiến, tinh chất Chúa Kitô chảy qua con, Thân Thể và Máu Chúa biến đổi con; Tôi Là tự do!",
"I AM accountable.": "Tôi Là chịu trách nhiệm.",
"My burdens I relinquish, Surrender all my fears!": "Con buông bỏ mọi gánh nặng, nộp tất cả sợ hãi!",
"See here, my hands, my heart一": "Hãy nhìn đây, tay con, trái tim con—",
"Come, strengthen right desire. With Mercy's flame enfold me, All guilt and blame retire.": "Hãy đến, củng cố mong muốn đúng đắn. Với ngọn lửa Lòng Thương Xót, hãy ôm lấy con, mọi tội lỗi và trách móc đều lui đi.",
"Blaze into action through all to stay! (3x)": "Hãy bùng cháy thành hành động qua tất cả để ở lại! (3 lần)",
"Let my soul begin to put on the permanent atom of being. Let my Deathless Solar Body be woven. Let the strands be woven tightly until that Deathless Solar Body becomes an armour of Light invincible!": "Xin cho linh hồn con bắt đầu khoác lên nguyên tử bất diệt của hiện thể. Xin cho Thân Thể Mặt Trời Bất Tử được dệt nên. Xin cho các sợi được dệt chặt直到 Thân Thể Mặt Trời Bất Tử ấy trở thành áo giáp Ánh Sáng không thể đánh bại!",
"I AM understanding wherever there are ears to hear and hearts to embrace": "Tôi Là sự thấu hiểu ở bất cứ nơi nào có tai để nghe và tâm để đón nhận",
"LET THE FIAT OF THE LORD MORYA EL": "XIN CHO SẮC LỆNH CỦA CHÚA MORYA EL ĐƯỢC Ở VỚI CON",
"Violet Flame from the heart of God, (3x) Expand thy Mercy through me today! (3x)": "Ngọn Lửa Tím từ trái tim Chúa, (3 lần) Hôm nay hãy mở rộng Lòng Thương Xót của Ngài qua con! (3 lần)",
"Make us become a crystal chalice for the violet flame,\nfor your consciousness, for your awareness.": "Xin cho chúng con trở thành chén pha lê cho ngọn lửa tím,\ncho ý thức của các bạn, cho sự nhận biết của các bạn.",
"Christ hither and thither,": "Chúa Kitô ở đây và ở đó,",
"Blaze through me now! Blaze through me now!": "Hãy bùng cháy qua con ngay! Hãy bùng cháy qua con ngay!",
"Descend into my form! Thy consecrated purity, Bringing cosmic ecstasy Making me to be like thee一 Adorn my being now!": "Hãy giáng xuống vào hình hài con! Sự tinh khiết được thánh hiến của Ngài, mang lại sự ngây ngất vũ trụ, làm con nên giống Ngài—giờ hãy điểm trang hiện thể con!",
"Where immortality is, there is eternal Life!": "Nơi nào có sự bất tử, nơi đó có Sự Sống Vĩnh Cửu!",
"I AM the One!": "Tôi Là Đấng Một!",
"Archangel Zadkiel and Archeia Holy Amethyst\nElohim Arcturus and Victoria": "Tổng thiên thần Zadkiel và Tổng thiên thần Holy Amethyst\nElohim Arcturus và Victoria",
"Note: You may use the preamble for 70.11 for any violet-flame decree. Throughout the violet-flame section the word “purple\" may be inserted in place of the word “violet.\" The action of the violet flame (orchid pink) has a greater quality of mercy and forgiveness; the purple flame (the color of the flower that goes by the name of “violet\") has a greater electronic cleansing action that, when used alternately with the healing green decrees, will effectively purify and heal the four lower bodies. The body of this decree may also be sung to the tune of “Santa Lucia\" by repeating the final two I AM affirmations.": "Lưu ý: Bạn có thể dùng lời mở đầu của 70.11 cho bất kỳ thánh lệnh ngọn lửa tím nào. Trong toàn bộ phần ngọn lửa tím, từ “purple” có thể thay cho từ “violet.” Ngọn lửa tím (hồng lan) mang chất lượng thương xót và tha thứ lớn hơn; ngọn lửa purple (màu của loài hoa mang tên “violet”) có tác động làm sạch điện tử mạnh hơn, khi dùng luân phiên với các thánh lệnh xanh chữa lành, sẽ thanh luyện và chữa lành bốn thân dưới rất hiệu quả. Thân của thánh lệnh này cũng có thể hát theo giai điệu “Santa Lucia” bằng cách lặp lại hai lời khẳng định Tôi Là cuối cùng.",
"The children and their teachers (3x)": "Trẻ em và các giáo viên của các em (3 lần)",
"(Use the preamble given in 70.11)": "(Dùng lời mở đầu được đưa ra trong 70.11)",
"Penetrate through!": "Hãy xuyên qua!",
}

added=0
still=[]
uniq=set()
for n in ['015','016','017','018','019','020','021','022','023']:
    for r in json.load(open(os.path.join(BASE,'src_'+n+'.json'),encoding='utf-8')):
        uniq.add(r['en'])
for e in uniq:
    if (e not in cache or not cache[e]) and e in MANUAL and MANUAL[e]:
        cache[e]=MANUAL[e]; added+=1
json.dump(cache,open(CACHE,'w',encoding='utf-8'),ensure_ascii=False)
missing=[e for e in uniq if e not in cache or not cache[e]]
print('added',added,'remaining missing',len(missing))
for e in missing: print('MISSING:',repr(e[:80]))
