// 核心教學課程 · 神聖法令集 · 代表神聖傳承嘅教學聲音
// 每課四語言：yue(繁體粵語) / cmn(普通話簡體) / en / vi
// steps: 教學步驟，每步都有四語言 title + body

const LESSONS = [
  {
    id: "L1",
    icon: "◈",
    level: "入門",
    title: { yue:"你是誰 — 認識真我", cmn:"你是谁 — 认识真我", en:"Who You Are — Knowing the Real Self", vi:"Bạn Là Ai — Nhận Biết Chân Ngã" },
    intro: {
      yue:"孩子，你以為自己只係呢個身體、呢份工作、呢堆煩惱。但我話你知：喺所有呢啲之下，有一個從未受傷、從未失敗、永遠完整嘅你。呢個就係『我是臨在』。尋找佢，就係一切嘅開始。",
      cmn:"孩子，你以为自己只是这个身体、这份工作、这堆烦恼。但我告诉你：在所有这一切之下，有一个从未受伤、从未失败、永远完整的你。这就是『我是临在』。找到它，就是一切的开始。",
      en:"Child, you think you are only this body, this job, these troubles. But I tell you: beneath it all there is a you that was never wounded, never failed, always whole. This is the I AM Presence. Finding it is the beginning of everything.",
      vi:"Con cái ơi, con nghĩ mình chỉ là thân thể này, công việc này, những phiền não này. Nhưng Ta nói với con: bên dưới tất cả ấy, có một con chưa từng bị tổn thương, chưa từng thất bại, luôn luôn trọn vẹn. Đó là Sự Hiện Diện Tôi Là. Tìm thấy Ngài là khởi đầu của mọi sự."
    },
    steps: [
      { title:{yue:"① 停一停",cmn:"① 停一停",en:"① Pause",vi:"① Dừng lại"}, body:{
        yue:"每日搵三分鐘，坐低，閉上眼。將手上嘅事、腦入面嘅計劃，全部放低。好似將一杯混濁嘅水放喺枱上，等佢自己沉澱。",
        cmn:"每天找三分钟，坐下，闭上眼。把手上的事、脑中的计划，全部放下。就像把一杯浑浊的水放在桌上，让它自己沉淀。",
        en:"Each day take three minutes. Sit, close your eyes. Put down every task and plan, like setting a glass of muddy water on a table to settle.",
        vi:"Mỗi ngày dành ba phút. Ngồi xuống, nhắm mắt. Đặt xuống mọi việc và ý nghĩ, như đặt ly nước đục trên bàn để lắng lại."
      }},
      { title:{yue:"② 知道的感覺",cmn:"② 知道的感觉",en:"② The Sense of Knowing",vi:"② Cảm Giác Biết"}, body:{
        yue:"吸一口氣，輕輕唸：『我是。』唔係背誦，係感受。你會發覺，喺念頭與念頭之間，有一片安靜——呢個就係你同真我相接嘅地方。",
        cmn:"吸一口气，轻轻念：『我是。』不是背诵，是感受。你会发现，在念头与念头之间，有一片安静——这就是你与真我相接之处。",
        en:"Breathe in and softly say: 'I AM.' Not reciting — feeling. Between one thought and the next you will find a stillness. That is where you touch the Real Self.",
        vi:"Hít vào và nhẹ nhàng đọc: 'Tôi Là.' Không phải đọc máy móc, mà là cảm nhận. Giữa hai ý nghĩ, con sẽ thấy một sự tĩnh lặng — đó là nơi con chạm vào Chân Ngã."
      }},
      { title:{yue:"③ 承認佢",cmn:"③ 承认它",en:"③ Acknowledge It",vi:"③ Thừa Nhận Ngài"}, body:{
        yue:"對自己講：『喺我入面，有一位比我更清醒、更有力量。』唔使急，唔使見到光或者異象。只要信，覺得『呢個係真嘅』，就夠喇。",
        cmn:"对自己说：『在我里面，有一位比我更清醒、更有力量。』不用急，不用看见光或异象。只要相信，觉得『这是真的』，就够了。",
        en:"Say to yourself: 'Within me is One wiser and stronger than I.' Do not rush. You need no vision or light. Simply believe — feel that it is true. That is enough.",
        vi:"Nói với mình: 'Bên trong con có một Đấng khôn ngoan và mạnh mẽ hơn con.' Đừng vội. Con chẳng cần thấy ánh sáng hay thị kiến. Chỉ cần tin — cảm thấy điều đó là thật. Thế là đủ rồi."
      }}
    ],
    closing: {
      yue:"記住：你唔係要『變成』真我，你好似已經係，只係一時忘記咗。呢本書所有嘅法令，都係幫你記返起。",
      cmn:"记住：你不是要『变成』真我，你好像已经是，只是一时忘记了。这本书所有的法令，都是帮你重新记起。",
      en:"Remember: you do not need to 'become' the Real Self. You already are — you have simply forgotten. Every decree in this book helps you remember again.",
      vi:"Hãy nhớ: con không cần 'trở thành' Chân Ngã. Con đã là Ngài rồi — chỉ là tạm quên. Mọi thánh lệnh trong sách này đều giúp con nhớ lại."
    }
  },
  {
    id: "L2",
    icon: "✦",
    level: "入門",
    title: { yue:"三句說話就夠 — 誓言、咒語、法令", cmn:"三句话就够 — 誓言、咒语、法令", en:"Three Forms — Affirmation, Mantra, Decree", vi:"Ba Hình Thức — Khẳng Định, Chú Ngữ, Thánh Lệnh" },
    intro: {
      yue:"我嘅孩子，你唔需要複雜。呢本書全部方法，其實只係三種講嘢嘅方式。你分清佢哋，就識用成本書。",
      cmn:"我的孩子，你不需要复杂。这本书所有方法，其实只是三种说话的方式。你分清它们，就会用整本书了。",
      en:"My child, you need no complexity. All the methods in this book are just three ways of speaking. Distinguish them and you can use the whole book.",
      vi:"Con ơi, con chẳng cần phức tạp. Mọi phương pháp trong sách này chỉ là ba cách nói. Phân biệt được chúng, con dùng được cả cuốn sách."
    },
    steps: [
      { title:{yue:"① 誓言 — 我係",cmn:"① 誓言 — 我是",en:"① Affirmation — I AM",vi:"① Khẳng Định — Tôi Là"}, body:{
        yue:"一句正面嘅說話，例如『我是光』。好似每日對住鏡同自己打氣。目的係改掉你腦入面舊嘅、負面嘅念頭。",
        cmn:"一句正面的话，例如『我是光』。就像每天对着镜子给自己打气。目的是改掉你脑中旧的、负面的念头。",
        en:"A positive statement, such as 'I AM the Light.' Like cheering yourself in the mirror each day. It replaces old, negative thoughts.",
        vi:"Một lời khẳng định tích cực, như 'Tôi là Ánh Sáng.' Như tự cổ vũ trước gương mỗi ngày. Nó thay thế những ý nghĩ tiêu cực cũ."
      }},
      { title:{yue:"② 咒語 — 重複到入心",cmn:"② 咒语 — 重复到入心",en:"② Mantra — Repetition",vi:"② Chú Ngữ — Lặp Đến Thấm"}, body:{
        yue:"將一句短句重複讀，例如『邁克爾，助我！助我！助我！』。好似危急時大聲叫救命——重點係專注，等心入面嗰股力量出嚟。",
        cmn:"把一句短句重复念，例如『迈克尔，助我！助我！助我！』。就像危急时大声呼救——重点是专注，让心中那股力量出来。",
        en:"Repeat a short phrase, like 'Michael, help me! help me! help me!' Like calling for help in an emergency — the point is focus, until the inner force comes forth.",
        vi:"Lặp lại một câu ngắn, như 'Michael, giúp con! giúp con! giúp con!' Như kêu cứu lúc nguy cấp — trọng tâm là tập trung, để sức mạnh nội tâm trỗi dậy."
      }},
      { title:{yue:"③ 法令 — 寫信畀上帝",cmn:"③ 法令 — 写信给上帝",en:"③ Decree — A Letter to God",vi:"③ Thánh Lệnh — Bức Thư Gửi Thượng Đế"}, body:{
        yue:"最完整嘅一種。好似寫信：先稱呼（序文），再講正事（正文），最後簽名（結語）。企起身、大聲、有節奏咁讀。",
        cmn:"最完整的一种。就像写信：先称呼（序文），再讲正事（正文），最后签名（结语）。站起来、大声、有节奏地念。",
        en:"The fullest form. Like writing a letter: greeting (preamble), the message (body), signature (seal). Stand, speak aloud, with rhythm.",
        vi:"Hình thức đầy đủ nhất. Như viết thư: lời chào (mở đầu), nội dung (thân thư), chữ ký (kết). Đứng dậy, đọc to, theo nhịp điệu."
      }}
    ],
    closing: {
      yue:"三種都可以，冇分高下。初學由誓言開始，熟悉咗就讀法令。重要的是你投入嘅愛，唔係讀咗幾多次。",
      cmn:"三种都可以，没有高下。初学从誓言开始，熟悉了就念法令。重要的是你投入的爱，不是念了多少次。",
      en:"All three are valid; none is higher. Begin with affirmations, then grow into decrees. What matters is the love you put in — not how many times you repeat.",
      vi:"Cả ba đều được, không hơn kém nhau. Mới bắt đầu thì khẳng định, rồi dần đến thánh lệnh. Điều quan trọng là tình yêu con đặt vào — không phải số lần con lặp."
    }
  },
  {
    id: "L3",
    icon: "◇",
    level: "核心",
    title: { yue:"連結高我 — 插上電源", cmn:"连结高我 — 插上电源", en:"Connecting to the Higher Self — Plugging In", vi:"Kết Nối Bản Ngã Cao Hơn — Cắm Điện" },
    intro: {
      yue:"呢個係全書最重要嘅一課。你上面講嘅所有方法，目的只有一個：將你同嗰個更清醒、更有智慧嘅自己接駁起嚟。書入面叫佢做『高我』或者『基督自我』。",
      cmn:"这是全书最重要的一课。你上面讲的所有方法，目的只有一个：把你和那个更清醒、更有智慧的自己连接起来。书里叫它『高我』或『基督自我』。",
      en:"This is the most important lesson in the book. Every method you have learned serves one purpose: to connect you with that wiser, clearer self — called the Higher Self or Christ Self.",
      vi:"Đây là bài quan trọng nhất trong sách. Mọi phương pháp trên chỉ nhằm một mục đích: nối con với chính con người sáng suốt và khôn ngoan hơn — gọi là Bản Ngã Cao Hơn hay Chúa Kitô Nội Tại."
    },
    steps: [
      { title:{yue:"① 光之管 — 先清場",cmn:"① 光之管 — 先清场",en:"① Tube of Light — Clear the Space",vi:"① Ống Ánh Sáng — Dọn Sân"}, body:{
        yue:"正式開始前，先企起身，觀想自己企喺一條白色光柱入面，由頭頂落到底下。好似先拉起一道防護罩，將雜念同干擾隔開。呢個就係書入面嘅『光之管』（法令 0.01）。",
        cmn:"正式开始前，先站起来，观想自己站在一根白色光柱里，从头顶落下到底下。就像先拉起一道防护罩，把杂念和干扰隔开。这就是书里的『光之管』（法令 0.01）。",
        en:"Before beginning, stand and imagine yourself inside a column of white light descending from above. Like raising a shield to shut out distraction. This is the 'Tube of Light' (Decree 0.01).",
        vi:"Trước khi bắt đầu, hãy đứng dậy và tưởng tượng mình đứng trong một cột ánh sáng trắng từ đỉnh đầu xuống. Như dựng lên một lá chắn để隔绝 xao nhãng. Đó là 'Ống Ánh Sáng' (Thánh Lệnh 0.01)."
      }},
      { title:{yue:"② 呼請 — 叫佢嘅名",cmn:"② 呼请 — 叫它的名",en:"② Invocation — Call Its Name",vi:"② Cầu Khẩn — Gọi Tên Ngài"}, body:{
        yue:"用心叫：『親愛嘅我是臨在，親愛嘅神聖基督自我。』好似你打電話搵人，要先叫名，對方先會應。書入面每一條法令嘅開頭都係呢個動作。",
        cmn:"用心叫：『亲爱的我是临在，亲爱的神圣基督自我。』就像你打电话找人，要先叫名字，对方才会回应。书里每一条法令的开头都是这个动作。",
        en:"Call sincerely: 'Dear I AM Presence, dear Christ Self.' Like phoning someone — you say the name before they answer. Every decree in the book begins with this.",
        vi:"Gọi thành tâm: 'Sự Hiện Diện Tôi Là thân mến, Chúa Kitô Nội Tại thân mến.' Như gọi điện cho ai — con phải gọi tên thì Ngài mới đáp. Mọi thánh lệnh trong sách đều bắt đầu thế."
      }},
      { title:{yue:"③ 下令 — 講清楚你要乜",cmn:"③ 下令 — 讲清楚你要什么",en:"③ Decree — State What You Want",vi:"③ Thánh Lệnh — Nói Rõ Điều Con Muốn"}, body:{
        yue:"用肯定句講出你想要的結果，例如我是我完善健康嘅復生。唔好講『但願我好』，要講『我係』。好似落訂單咁，清楚、肯定、正面。",
        cmn:"用肯定句说出你想要的结果，例如『我是我完美健康的复生。』不要说『但愿我好』，要说『我是』。就像下订单一样，清楚、肯定、正面。",
        en:"State the result you want as a certainty: 'I AM the resurrection and life of my perfect health.' Not 'I hope' — but 'I AM.' Like placing an order: clear, certain, positive.",
        vi:"Nói kết quả con muốn như một điều chắc chắn: 'Tôi là sự phục sinh và sự sống của sức khỏe hoàn hảo.' Không phải 'mong là' — mà là 'Tôi Là.' Như đặt hàng: rõ ràng, chắc chắn, tích cực."
      }},
      { title:{yue:"④ 封印 — 接收同感恩",cmn:"④ 封印 — 接收与感恩",en:"④ Seal — Receive and Give Thanks",vi:"④ Ấn Chứng — Nhận Lãnh Và Tạ Ơn"}, body:{
        yue:"最後講：『我以完全信心，有意識地接受此顯化。』然後靜靜停低，當佢已經成咗。好像網購落咗單，唔使逐分鐘去睇物流——你知佢會到。",
        cmn:"最后说：『我以完全信心，有意识地接受此显化。』然后静静停下，当它已经成了。好像网购下了单，不用每分钟去看物流——你知道它会到。",
        en:"Finally say: 'In full faith I consciously accept this manifestation.' Then rest in silence, as though it were already done. Like placing an online order — you don't watch the tracking every minute; you know it comes.",
        vi:"Cuối cùng nói: 'Với đức tin trọn vẹn, con ý thức đón nhận sự biểu hiện này.' Rồi nghỉ lặng, như nó đã hoàn tất. Như đặt hàng online — con không cần xem tracking mỗi phút; con biết nó sẽ đến."
      }}
    ],
    closing: {
      yue:"步驟好簡單：清場、呼名、下令、接收。你日日做，就會發覺嗰條線越接越穩。呢個就係『連接到高我』。",
      cmn:"步骤很简单：清场、呼名、下令、接收。你天天做，就会发觉那条线越来越稳。这就是『连结高我』。",
      en:"The steps are simple: clear the space, call the name, state the decree, receive. Day by day the connection grows steady. That is connecting to the Higher Self.",
      vi:"Các bước rất đơn giản: dọn sân, gọi tên, đọc lệnh, đón nhận. Ngày ngày làm, sợi dây sẽ vững chắc hơn. Đó là kết nối với Bản Ngã Cao Hơn."
    }
  },
  {
    id: "L4",
    icon: "✧",
    level: "核心",
    title: { yue:"紫火焰 — 洗走過去", cmn:"紫火焰 — 洗去过去", en:"The Violet Flame — Cleansing the Past", vi:"Ngọn Lửa Tím — Gột Sạch Quá Khứ" },
    intro: {
      yue:"你有冇試過，明知唔應該，但係舊事好似黐住你，內疚、後悔、唔開心，甩唔掉？書入面將呢啲叫『業力重擔』。而紫火焰，就係幫你洗走佢嘅方法。",
      cmn:"你有没有试过，明知不该，但旧事像粘着你——内疚、后悔、不开心，甩不掉？书里把这些叫作『业力重担』。而紫火焰，就是帮你洗掉它的方法。",
      en:"Have you ever known something should be released, yet old guilt and regret still cling? The book calls this 'karmic weight.' The Violet Flame is the way to wash it away.",
      vi:"Con có thấy những điều cũ cứ dính lấy mình — hối hận, đau buồn, không gỡ được? Sách gọi đó là 'gánh nặng nghiệp.' Ngọn Lửa Tím là cách để gột sạch nó."
    },
    steps: [
      { title:{yue:"① 認出佢",cmn:"① 认出它",en:"① Recognize It",vi:"① Nhận Diện"}, body:{
        yue:"諗起一件你一直放唔低嘅事——可能係一句講錯嘅話，一次傷害，一個後悔。唔使壓抑，大膽認出佢。",
        cmn:"想起一件你一直放不下的事——可能是一句说错的话、一次伤害、一个后悔。不用压抑，大胆认出它。",
        en:"Bring to mind one thing you cannot put down — a word spoken in error, a hurt, a regret. Do not suppress it. Acknowledge it boldly.",
        vi:"Nghĩ đến một điều con chưa buông được — một lời nói lầm, một tổn thương, một hối tiếc. Đừng kìm nén. Hãy nhận diện nó mạnh dạn."
      }},
      { title:{yue:"② 觀想火焰",cmn:"② 观想火焰",en:"② Visualize the Flame",vi:"② Quán Tưởng Ngọn Lửa"}, body:{
        yue:"觀想一團紫羅蘭色嘅火焰，由你腳底升起，輕輕包住你。唔使見到好清楚，想像就得。好似將件污糟衫放入洗衣機。",
        cmn:"观想一团紫罗兰色的火焰，从你脚底升起，轻轻包住你。不用看得很清楚，想象就好。就像把脏衣服放进洗衣机。",
        en:"Imagine a violet flame rising from the soles of your feet, gently wrapping you. It need not be vivid — imagining is enough. Like putting dirty laundry in a washing machine.",
        vi:"Tưởng tượng một ngọn lửa tím từ lòng bàn chân dậy, nhẹ nhàng bao bọc con. Chẳng cần rõ nét — chỉ cần tưởng tượng. Như bỏ quần áo bẩn vào máy giặt."
      }},
      { title:{yue:"③ 交託同嗌停",cmn:"③ 交托与喊停",en:"③ Surrender and Call 'Halt'",vi:"③ Phó Thác Và Hô 'Dừng Lại'"}, body:{
        yue:"對佢講：『我將你交畀紫火焰，轉化、轉化、轉化。』好似同舊事講：『夠喇，你再冇權住喺我度。』",
        cmn:"对它说：『我把你交给紫火焰，转化、转化、转化。』就像对旧事说：『够了，你再没有权住在我这里。』",
        en:"Say to it: 'I give you to the violet flame — transmute, transmute, transmute.' Like telling the old pain: 'Enough. You no longer have a place in me.'",
        vi:"Nói với nó: 'Con giao người cho Ngọn Lửa Tím — chuyển hóa, chuyển hóa, chuyển hóa.' Như bảo nỗi đau cũ: 'Đủ rồi. Ngươi không còn chỗ trong con.'"
      }},
      { title:{yue:"④ 覺得輕咗",cmn:"④ 感觉轻了",en:"④ Feel the Lightness",vi:"④ Cảm Thấy Nhẹ Tênh"}, body:{
        yue:"記得嗰股感覺——好似放下咗一個重袋。呢個就係轉化发生咗。唔使急，慢慢嚟，書入面嘅法令 70.01 就係做呢件事。",
        cmn:"记得那股感觉——好像放下一个重袋。这就是转化发生了。不用急，慢慢来，书里的法令 70.01 就是做这件事。",
        en:"Remember that feeling — like setting down a heavy bag. That is transmutation taking place. Do not rush; decree 70.01 in the book does exactly this.",
        vi:"Nhớ cảm giác ấy — như đặt xuống một túi đồ nặng. Đó là sự chuyển hóa đang xảy ra. Đừng vội, từ từ; thánh lệnh 70.01 trong sách làm đúng việc này."
      }}
    ],
    closing: {
      yue:"紫火焰唔係逃避，係清理。你清理咗，先有空間裝入新嘅、好嘅嘢。",
      cmn:"紫火焰不是逃避，是清理。你清理了，才有空间装进新的、好的东西。",
      en:"The violet flame is not escape — it is cleansing. Only when you have cleared the old is there room for the new and good.",
      vi:"Ngọn Lửa Tím không phải trốn tránh — mà là gột rửa. Chỉ khi con dọn sạch cái cũ, mới có chỗ cho cái mới và tốt lành."
    }
  },
  {
    id: "L5",
    icon: "◆",
    level: "核心",
    title: { yue:"每日點樣用 — 建立你嘅儀軌", cmn:"每天怎样用 — 建立你的仪轨", en:"Daily Practice — Building Your Ritual", vi:"Thực Hành Hàng Ngày — Xây Dựng Nghi Thức" },
    intro: {
      yue:"知道咗方法，下一步係養成習慣。書入面話：短至幾分鐘，長隨你意願。重要嘅唔係耐，係每日都做。",
      cmn:"知道了方法，下一步是养成习惯。书里说：短至几分钟，长随你意愿。重要的不是久，是每天都做。",
      en:"Now build the habit. The book says a session can be as short as a few minutes, or as long as you wish. What matters is not length — but doing it daily.",
      vi:"Giờ là tạo thói quen. Sách nói buổi lễ có thể ngắn vài phút, hoặc dài tùy con. Điều quan trọng không phải lâu — mà là làm mỗi ngày."
    },
    steps: [
      { title:{yue:"① 揀時間同地方",cmn:"① 选时间和地方",en:"① Choose a Time and Place",vi:"① Chọn Thời Gian Và Chỗ"}, body:{
        yue:"每日固定在一個時間、一個安靜角落。好似刷牙咁，唔使諗就做。環境靜，心思就容易集中。",
        cmn:"每天固定一个时间、一个安静角落。就像刷牙一样，不用想就做。环境静，心思就容易集中。",
        en:"Fix a time and a quiet corner each day. Like brushing your teeth — no deliberation. A quiet place makes focus easy.",
        vi:"Ấn định một giờ và một góc yên tĩnh mỗi ngày. Như đánh răng — không cần suy nghĩ. Chỗ yên giúp tâm dễ tập trung."
      }},
      { title:{yue:"② 簡單三步",cmn:"② 简单三步",en:"② Three Simple Steps",vi:"② Ba Bước Đơn Giản"}, body:{
        yue:"推薦初學者：先『光之管』（0.01）保護自己 → 再『我是守衛』（1.31）穩住 → 最後『紫火焰』（70.01）清理。三條就夠。",
        cmn:"推荐初学者：先『光之管』（0.01）保护自己 → 再『我是守卫』（1.31）稳住 → 最后『紫火焰』（70.01）清理。三条就够。",
        en:"For beginners: 'Tube of Light' (0.01) to protect → 'I AM the Guard' (1.31) to steady → 'Violet Flame' (70.01) to cleanse. Three are enough.",
        vi:"Cho người mới: 'Ống Ánh Sáng' (0.01) để bảo vệ → 'Tôi Là Người Canh Gác' (1.31) để vững vàng → 'Ngọn Lửa Tím' (70.01) để gột rửa. Ba lệnh là đủ."
      }},
      { title:{yue:"③ 加你自己嘅禱文",cmn:"③ 加上你自己的祷文",en:"③ Add Your Own Prayer",vi:"③ Thêm Lời Cầu Của Riêng Con"}, body:{
        yue:"書入面留咗位置（3205 段）寫你自己嘅禱文。將你關心嘅人、事，用自己嘅話講出嚟。呢個令法令變成你嘅，唔係背書。",
        cmn:"书里留了位置（3205 段）写你自己的祷文。把你关心的人、事，用自己的话说出来。这让法令变成你的，不是背书。",
        en:"The book leaves space (paragraph 3205) for your own prayer. Speak of the people and things you care about in your own words. That makes the decree yours — not memorized text.",
        vi:"Sách có chỗ trống (đoạn 3205) cho lời cầu riêng của con. Hãy nói về người và việc con quan tâm bằng lời của con. Nhờ vậy thánh lệnh trở thành của con — không phải học thuộc."
      }},
      { title:{yue:"④ 結束時感恩",cmn:"④ 结束时感恩",en:"④ Close with Gratitude",vi:"④ Kết Thúc Với Lòng Biết Ơn"}, body:{
        yue:"每次完結，講一句多謝。好似收工同師傅鞠躬。帶住感恩嘅心，效果唔同。",
        cmn:"每次结束，说一句谢谢。就像收工向师傅鞠躬。带着感恩的心，效果不同。",
        en:"Each time, close with a thank you. Like bowing to a master at day's end. Gratitude changes the result.",
        vi:"Mỗi lần, kết bằng một lời cảm ơn. Như cúi đầu với thầy lúc tan ca. Lòng biết ơn làm khác đi kết quả."
      }}
    ],
    closing: {
      yue:"一日十分鐘，好過一星期一次兩粒鐘。持續，先係力量。",
      cmn:"一天十分钟，胜过一星期一次两小时。持续，才是力量。",
      en:"Ten minutes a day beats two hours once a week. Consistency is the power.",
      vi:"Mười phút mỗi ngày hơn là hai giờ một tuần. Kiên trì mới là sức mạnh."
    }
  }
];

if (typeof module !== 'undefined') module.exports = { LESSONS };
