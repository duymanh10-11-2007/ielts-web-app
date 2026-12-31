/* Japanese Path — nội dung nền tảng cho người mới bắt đầu (định hướng JLPT N5).
 * Dữ liệu học được tách riêng khỏi giao diện để dễ mở rộng và bảo trì. */
(function (global) {
  'use strict';

  const hiraganaRows = [
    ['Nguyên âm', [['あ','a'],['い','i'],['う','u'],['え','e'],['お','o']]],
    ['K', [['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko']]],
    ['S', [['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so']]],
    ['T', [['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to']]],
    ['N', [['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no']]],
    ['H', [['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho']]],
    ['M', [['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo']]],
    ['Y', [['や','ya'],['ゆ','yu'],['よ','yo']]],
    ['R', [['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro']]],
    ['W & N', [['わ','wa'],['を','wo'],['ん','n']]]
  ];
  const katakanaRows = [
    ['Nguyên âm', [['ア','a'],['イ','i'],['ウ','u'],['エ','e'],['オ','o']]],
    ['K', [['カ','ka'],['キ','ki'],['ク','ku'],['ケ','ke'],['コ','ko']]],
    ['S', [['サ','sa'],['シ','shi'],['ス','su'],['セ','se'],['ソ','so']]],
    ['T', [['タ','ta'],['チ','chi'],['ツ','tsu'],['テ','te'],['ト','to']]],
    ['N', [['ナ','na'],['ニ','ni'],['ヌ','nu'],['ネ','ne'],['ノ','no']]],
    ['H', [['ハ','ha'],['ヒ','hi'],['フ','fu'],['ヘ','he'],['ホ','ho']]],
    ['M', [['マ','ma'],['ミ','mi'],['ム','mu'],['メ','me'],['モ','mo']]],
    ['Y', [['ヤ','ya'],['ユ','yu'],['ヨ','yo']]],
    ['R', [['ラ','ra'],['リ','ri'],['ル','ru'],['レ','re'],['ロ','ro']]],
    ['W & N', [['ワ','wa'],['ヲ','wo'],['ン','n']]]
  ];
  const flattenKana = (rows, type) => rows.flatMap(([group, items]) => items.map(([char, romaji]) => ({ char, romaji, group, type })));

  // Âm đục, âm bán đục và âm ghép thường gặp sau khi đã thuộc 46 kana cơ bản.
  const hiraganaExtendedRows = [
    ['Âm đục · G', [['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go']]],
    ['Âm đục · Z', [['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo']]],
    ['Âm đục · D', [['だ','da'],['ぢ','ji'],['づ','zu'],['で','de'],['ど','do']]],
    ['Âm đục · B', [['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo']]],
    ['Âm bán đục · P', [['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po']]],
    ['Âm ghép · K', [['きゃ','kya'],['きゅ','kyu'],['きょ','kyo']]],
    ['Âm ghép · S/J', [['しゃ','sha'],['しゅ','shu'],['しょ','sho'],['じゃ','ja'],['じゅ','ju'],['じょ','jo']]],
    ['Âm ghép · T/CH', [['ちゃ','cha'],['ちゅ','chu'],['ちょ','cho']]],
    ['Âm ghép · N', [['にゃ','nya'],['にゅ','nyu'],['にょ','nyo']]],
    ['Âm ghép · H/B/P', [['ひゃ','hya'],['ひゅ','hyu'],['ひょ','hyo'],['びゃ','bya'],['びゅ','byu'],['びょ','byo'],['ぴゃ','pya'],['ぴゅ','pyu'],['ぴょ','pyo']]],
    ['Âm ghép · M/R', [['みゃ','mya'],['みゅ','myu'],['みょ','myo'],['りゃ','rya'],['りゅ','ryu'],['りょ','ryo']]],
    ['Âm đặc biệt', [['っ','âm ngắt nhỏ'],['ゃ','ya nhỏ'],['ゅ','yu nhỏ'],['ょ','yo nhỏ']]]
  ];
  const katakanaExtendedRows = [
    ['Âm đục · G', [['ガ','ga'],['ギ','gi'],['グ','gu'],['ゲ','ge'],['ゴ','go']]],
    ['Âm đục · Z', [['ザ','za'],['ジ','ji'],['ズ','zu'],['ゼ','ze'],['ゾ','zo']]],
    ['Âm đục · D', [['ダ','da'],['ヂ','ji'],['ヅ','zu'],['デ','de'],['ド','do']]],
    ['Âm đục · B', [['バ','ba'],['ビ','bi'],['ブ','bu'],['ベ','be'],['ボ','bo']]],
    ['Âm bán đục · P', [['パ','pa'],['ピ','pi'],['プ','pu'],['ペ','pe'],['ポ','po']]],
    ['Âm ghép · K', [['キャ','kya'],['キュ','kyu'],['キョ','kyo']]],
    ['Âm ghép · S/J', [['シャ','sha'],['シュ','shu'],['ショ','sho'],['ジャ','ja'],['ジュ','ju'],['ジョ','jo']]],
    ['Âm ghép · T/CH', [['チャ','cha'],['チュ','chu'],['チョ','cho']]],
    ['Âm ghép · N', [['ニャ','nya'],['ニュ','nyu'],['ニョ','nyo']]],
    ['Âm ghép · H/B/P', [['ヒャ','hya'],['ヒュ','hyu'],['ヒョ','hyo'],['ビャ','bya'],['ビュ','byu'],['ビョ','byo'],['ピャ','pya'],['ピュ','pyu'],['ピョ','pyo']]],
    ['Âm ghép · M/R', [['ミャ','mya'],['ミュ','myu'],['ミョ','myo'],['リャ','rya'],['リュ','ryu'],['リョ','ryo']]],
    ['Âm đặc biệt', [['ッ','âm ngắt nhỏ'],['ャ','ya nhỏ'],['ュ','yu nhỏ'],['ョ','yo nhỏ'],['ー','kéo dài âm']]]
  ];

  const lessons = [
    {
      id: 'jp_l1', stage: 'Bắt đầu', title: 'Làm quen với tiếng Nhật', duration: '15 phút',
      summary: 'Hiểu ba hệ chữ viết, cách đọc Romaji và cách học từng bước.',
      points: ['Tiếng Nhật sử dụng Hiragana, Katakana và Kanji.', 'Hiragana thường dùng cho từ thuần Nhật và phần ngữ pháp.', 'Katakana thường dùng cho từ mượn và tên nước ngoài.', 'Romaji chỉ là cách ghi âm bằng chữ Latin để hỗ trợ lúc mới học.'],
      examples: [{ jp: 'こんにちは。', reading: 'Konnichiwa.', vi: 'Xin chào.' }, { jp: 'わたしは学生です。', reading: 'Watashi wa gakusei desu.', vi: 'Tôi là sinh viên.' }],
      quiz: { q: 'Hệ chữ nào thường dùng để viết từ mượn nước ngoài?', options: ['Hiragana', 'Katakana', 'Chỉ Kanji'], answer: 1, explain: 'Katakana thường được dùng cho từ mượn, tên nước ngoài và một số thuật ngữ.' }
    },
    {
      id: 'jp_l2', stage: 'Chữ viết', title: 'Hiragana: hàng nguyên âm đến hàng K', duration: '20 phút',
      summary: 'Nhận diện あいうえお và かきくけこ, đọc thành tiếng từng ký tự.',
      points: ['あ a · い i · う u · え e · お o.', 'か ka · き ki · く ku · け ke · こ ko.', 'Đọc đều từng âm, không thêm âm cuối như tiếng Việt.', 'Viết mỗi ký tự nhiều lần để nhớ thứ tự nét.'],
      examples: [{ jp: 'あお', reading: 'ao', vi: 'màu xanh' }, { jp: 'いけ', reading: 'ike', vi: 'cái ao' }],
      quiz: { q: 'Ký tự き được đọc là gì?', options: ['ka', 'ki', 'ku'], answer: 1, explain: 'き được đọc là ki.' }
    },
    {
      id: 'jp_l3', stage: 'Chữ viết', title: 'Hiragana: các hàng S, T, N', duration: '20 phút',
      summary: 'Học các âm し, ち, つ và phân biệt cách đọc đặc biệt.',
      points: ['Hàng S: さ sa · し shi · す su · せ se · そ so.', 'Hàng T: た ta · ち chi · つ tsu · て te · と to.', 'Hàng N: な na · に ni · ぬ nu · ね ne · の no.', 'Lưu ý し đọc là shi, ち đọc là chi, つ đọc là tsu.'],
      examples: [{ jp: 'すし', reading: 'sushi', vi: 'sushi' }, { jp: 'つき', reading: 'tsuki', vi: 'mặt trăng' }],
      quiz: { q: 'し được đọc như thế nào?', options: ['si', 'shi', 'chi'], answer: 1, explain: 'Cách đọc phổ biến theo Hepburn là shi.' }
    },
    {
      id: 'jp_l4', stage: 'Chữ viết', title: 'Hoàn thành Hiragana', duration: '20 phút',
      summary: 'Học các hàng H, M, Y, R, W và âm ん.',
      points: ['Hàng H có ふ đọc là fu.', 'Hàng Y chỉ có や ya, ゆ yu, よ yo.', 'Hàng R gồm ら ra, り ri, る ru, れ re, ろ ro.', 'わ đọc là wa, を thường dùng làm trợ từ tân ngữ và đọc gần như o, ん là âm n.'],
      examples: [{ jp: 'ねこ', reading: 'neko', vi: 'con mèo' }, { jp: 'ほん', reading: 'hon', vi: 'quyển sách' }],
      quiz: { q: 'Âm ん thường được phiên âm là gì?', options: ['m', 'n', 'ng'], answer: 1, explain: 'ん là âm mũi n; cách phát âm thực tế thay đổi nhẹ theo âm đứng sau.' }
    },
    {
      id: 'jp_l5', stage: 'Chữ viết', title: 'Katakana cơ bản', duration: '20 phút',
      summary: 'Nhận diện bảng Katakana và dùng với từ mượn quen thuộc.',
      points: ['Katakana có cách đọc tương ứng với Hiragana.', 'ア a · イ i · ウ u · エ e · オ o.', 'コーヒー (koohii) nghĩa là cà phê; dấu ー kéo dài nguyên âm.', 'ホテル (hoteru) nghĩa là khách sạn.'],
      examples: [{ jp: 'コーヒー', reading: 'koohii', vi: 'cà phê' }, { jp: 'テレビ', reading: 'terebi', vi: 'ti vi' }],
      quiz: { q: 'Từ コーヒー có nghĩa là gì?', options: ['Nước', 'Cà phê', 'Trà'], answer: 1, explain: 'コーヒー (koohii) là cà phê.' }
    },
    {
      id: 'jp_l6', stage: 'Giao tiếp', title: 'Chào hỏi và giới thiệu bản thân', duration: '20 phút',
      summary: 'Dùng các lời chào cơ bản và mẫu câu giới thiệu tên.',
      points: ['おはようございます: chào buổi sáng (lịch sự).', 'こんにちは: xin chào / chào buổi chiều.', 'こんばんは: chào buổi tối.', 'はじめまして: rất vui được gặp lần đầu.', 'わたしは…です: Tôi là…; よろしくお願いします: mong được giúp đỡ.'],
      examples: [{ jp: 'はじめまして。わたしは学生です。', reading: 'Hajimemashite. Watashi wa gakusei desu.', vi: 'Rất vui được gặp bạn. Tôi là sinh viên.' }, { jp: 'よろしくお願いします。', reading: 'Yoroshiku onegaishimasu.', vi: 'Mong được bạn giúp đỡ / rất mong được làm quen.' }],
      quiz: { q: 'Câu nào thường dùng khi lần đầu gặp một người?', options: ['はじめまして', 'おやすみなさい', 'いただきます'], answer: 0, explain: 'はじめまして dùng khi lần đầu gặp mặt.' }
    },
    {
      id: 'jp_l7', stage: 'Ngữ pháp', title: 'Câu danh từ với は và です', duration: '20 phút',
      summary: 'Giới thiệu bản thân, quốc tịch, nghề nghiệp và đặt câu hỏi.',
      points: ['Mẫu cơ bản: A は B です — A là B.', 'は là trợ từ chủ đề, viết は nhưng trong vai trò trợ từ đọc là wa.', 'です làm câu lịch sự ở dạng khẳng định.', 'Thêm か ở cuối câu để tạo câu hỏi Yes/No.'],
      examples: [{ jp: 'わたしは学生です。', reading: 'Watashi wa gakusei desu.', vi: 'Tôi là sinh viên.' }, { jp: 'あなたは先生ですか。', reading: 'Anata wa sensei desu ka.', vi: 'Bạn là giáo viên phải không?' }],
      quiz: { q: 'Trong câu 「わたしは学生です」, は là trợ từ gì?', options: ['Trợ từ chủ đề', 'Trợ từ chỉ nơi chốn', 'Trợ từ tân ngữ'], answer: 0, explain: 'は đánh dấu chủ đề của câu và được đọc là wa trong trường hợp này.' }
    },
    {
      id: 'jp_l8', stage: 'Ngữ pháp', title: 'Trợ từ の, を, に và で', duration: '25 phút',
      summary: 'Diễn đạt sở hữu, tân ngữ, thời gian và địa điểm diễn ra hành động.',
      points: ['N の N: quan hệ sở hữu hoặc bổ nghĩa.', 'N を V: を đánh dấu tân ngữ trực tiếp.', 'Thời điểm cụ thể + に + hành động.', 'Địa điểm diễn ra hành động + で + động từ.'],
      examples: [{ jp: 'これはわたしの本です。', reading: 'Kore wa watashi no hon desu.', vi: 'Đây là sách của tôi.' }, { jp: '図書館で本を読みます。', reading: 'Toshokan de hon o yomimasu.', vi: 'Tôi đọc sách ở thư viện.' }],
      quiz: { q: 'Chọn trợ từ phù hợp: 「本___読みます」 (đọc sách).', options: ['は', 'を', 'で'], answer: 1, explain: 'を đánh dấu đối tượng trực tiếp của hành động 読みます.' }
    },
    {
      id: 'jp_l9', stage: 'Giao tiếp', title: 'Thời gian, lịch sinh hoạt và động từ', duration: '25 phút',
      summary: 'Nói về ngày, giờ và hoạt động thường ngày ở mức cơ bản.',
      points: ['きょう: hôm nay; あした: ngày mai; きのう: hôm qua.', 'いきます: đi; きます: đến; たべます: ăn; のみます: uống.', 'ます là dạng lịch sự hiện tại/tương lai.', 'ません là phủ định lịch sự; ました là quá khứ lịch sự.'],
      examples: [{ jp: 'まいにち学校へ行きます。', reading: 'Mainichi gakkou e ikimasu.', vi: 'Tôi đi học mỗi ngày.' }, { jp: 'きのう水を飲みました。', reading: 'Kinou mizu o nomimashita.', vi: 'Hôm qua tôi đã uống nước.' }],
      quiz: { q: '「食べません」 có nghĩa là gì?', options: ['Đã ăn', 'Sẽ/đang ăn', 'Không ăn'], answer: 2, explain: 'ません là dạng phủ định lịch sự của động từ dạng ます.' }
    },
    {
      id: 'jp_l10', stage: 'Ôn tập', title: 'Tổng ôn nền tảng JLPT N5', duration: '30 phút',
      summary: 'Kết hợp chữ viết, từ vựng, trợ từ và đọc hiểu câu ngắn.',
      points: ['Đọc được Hiragana và Katakana cơ bản.', 'Nhận biết những từ vựng thiết yếu về người, gia đình, trường học và sinh hoạt.', 'Dùng được câu danh từ với は・です・か.', 'Nhận biết cách dùng cơ bản của の・を・に・で・へ.', 'Đọc chậm một đoạn ngắn có chủ đề quen thuộc.'],
      examples: [{ jp: 'わたしは毎朝七時に起きます。', reading: 'Watashi wa maiasa shichi-ji ni okimasu.', vi: 'Tôi thức dậy lúc 7 giờ mỗi sáng.' }, { jp: '日曜日に友達と公園へ行きます。', reading: 'Nichiyoubi ni tomodachi to kouen e ikimasu.', vi: 'Chủ nhật tôi đi công viên với bạn.' }],
      quiz: { q: 'Chọn câu đúng với nghĩa “Tôi đọc sách ở thư viện”.', options: ['図書館を本で読みます。', '図書館で本を読みます。', '図書館に本が読みます。'], answer: 1, explain: 'で đánh dấu nơi diễn ra hành động; を đánh dấu tân ngữ 本.' }
    }
  ];

  const vocabulary = [
    ['わたし','watashi','tôi','わたしは学生です。','Tôi là sinh viên.','Đại từ'],
    ['あなた','anata','bạn (thường gọi tên + さん tự nhiên hơn)','あなたは学生ですか。','Bạn là sinh viên phải không?','Đại từ'],
    ['人','ひと · hito','người','あの人は先生です。','Người kia là giáo viên.','Con người'],
    ['友達','ともだち · tomodachi','bạn bè','友達と学校へ行きます。','Tôi đi đến trường với bạn.','Con người'],
    ['先生','せんせい · sensei','giáo viên','田中さんは先生です。','Anh/chị Tanaka là giáo viên.','Trường học'],
    ['学生','がくせい · gakusei','học sinh, sinh viên','わたしは大学生です。','Tôi là sinh viên đại học.','Trường học'],
    ['学校','がっこう · gakkou','trường học','学校は八時に始まります。','Trường bắt đầu lúc 8 giờ.','Trường học'],
    ['大学','だいがく · daigaku','đại học','大学で日本語を勉強します。','Tôi học tiếng Nhật ở đại học.','Trường học'],
    ['日本','にほん · nihon','Nhật Bản','日本へ行きたいです。','Tôi muốn đi Nhật Bản.','Địa điểm'],
    ['日本語','にほんご · nihongo','tiếng Nhật','日本語を勉強しています。','Tôi đang học tiếng Nhật.','Ngôn ngữ'],
    ['英語','えいご · eigo','tiếng Anh','英語も少し話します。','Tôi cũng nói được một chút tiếng Anh.','Ngôn ngữ'],
    ['本','ほん · hon','sách','本を読みます。','Tôi đọc sách.','Đồ vật'],
    ['辞書','じしょ · jisho','từ điển','これは日本語の辞書です。','Đây là từ điển tiếng Nhật.','Đồ vật'],
    ['机','つくえ · tsukue','bàn','机の上に本があります。','Có quyển sách ở trên bàn.','Đồ vật'],
    ['いす','isu','ghế','いすに座ります。','Tôi ngồi lên ghế.','Đồ vật'],
    ['家','いえ · ie','nhà','家に帰ります。','Tôi về nhà.','Địa điểm'],
    ['部屋','へや · heya','căn phòng','部屋はきれいです。','Căn phòng sạch đẹp.','Địa điểm'],
    ['駅','えき · eki','nhà ga','駅で友達を待ちます。','Tôi chờ bạn ở nhà ga.','Địa điểm'],
    ['水','みず · mizu','nước','水をください。','Cho tôi xin nước.','Đồ ăn'],
    ['お茶','おちゃ · ocha','trà','お茶を飲みます。','Tôi uống trà.','Đồ ăn'],
    ['ご飯','ごはん · gohan','cơm, bữa ăn','ご飯を食べます。','Tôi ăn cơm.','Đồ ăn'],
    ['パン','pan','bánh mì','朝パンを食べます。','Buổi sáng tôi ăn bánh mì.','Đồ ăn'],
    ['りんご','ringo','quả táo','りんごを一つください。','Cho tôi một quả táo.','Đồ ăn'],
    ['肉','にく · niku','thịt','肉が好きです。','Tôi thích thịt.','Đồ ăn'],
    ['魚','さかな · sakana','cá','魚を食べます。','Tôi ăn cá.','Đồ ăn'],
    ['食べます','たべます · tabemasu','ăn','毎朝パンを食べます。','Mỗi sáng tôi ăn bánh mì.','Động từ'],
    ['飲みます','のみます · nomimasu','uống','水を飲みます。','Tôi uống nước.','Động từ'],
    ['行きます','いきます · ikimasu','đi','学校へ行きます。','Tôi đi đến trường.','Động từ'],
    ['来ます','きます · kimasu','đến','友達が家に来ます。','Bạn đến nhà tôi.','Động từ'],
    ['帰ります','かえります · kaerimasu','trở về','六時に家へ帰ります。','Tôi về nhà lúc 6 giờ.','Động từ'],
    ['見ます','みます · mimasu','xem, nhìn','テレビを見ます。','Tôi xem ti vi.','Động từ'],
    ['聞きます','ききます · kikimasu','nghe, hỏi','音楽を聞きます。','Tôi nghe nhạc.','Động từ'],
    ['読みます','よみます · yomimasu','đọc','新聞を読みます。','Tôi đọc báo.','Động từ'],
    ['書きます','かきます · kakimasu','viết','名前を書きます。','Tôi viết tên.','Động từ'],
    ['話します','はなします · hanashimasu','nói','日本語を話します。','Tôi nói tiếng Nhật.','Động từ'],
    ['買います','かいます · kaimasu','mua','店で本を買います。','Tôi mua sách ở cửa hàng.','Động từ'],
    ['好き','すき · suki','thích','日本語が好きです。','Tôi thích tiếng Nhật.','Tính từ'],
    ['大きい','おおきい · ookii','to, lớn','大きい家ですね。','Ngôi nhà lớn nhỉ.','Tính từ'],
    ['小さい','ちいさい · chiisai','nhỏ','小さい犬がいます。','Có một chú chó nhỏ.','Tính từ'],
    ['新しい','あたらしい · atarashii','mới','新しい本を買いました。','Tôi đã mua sách mới.','Tính từ'],
    ['高い','たかい · takai','cao; đắt','このかばんは高いです。','Chiếc cặp này đắt.','Tính từ'],
    ['今日','きょう · kyou','hôm nay','今日は月曜日です。','Hôm nay là thứ Hai.','Thời gian'],
    ['明日','あした · ashita','ngày mai','明日テストがあります。','Ngày mai có bài kiểm tra.','Thời gian'],
    ['昨日','きのう · kinou','hôm qua','昨日は雨でした。','Hôm qua trời đã mưa.','Thời gian'],
    ['今','いま · ima','bây giờ','今、勉強しています。','Bây giờ tôi đang học.','Thời gian'],
    ['朝','あさ · asa','buổi sáng','朝六時に起きます。','Tôi thức dậy lúc 6 giờ sáng.','Thời gian'],
    ['夜','よる · yoru','buổi tối, ban đêm','夜、日本語を勉強します。','Buổi tối tôi học tiếng Nhật.','Thời gian'],
    ['月曜日','げつようび · getsuyoubi','thứ Hai','月曜日に学校へ行きます。','Thứ Hai tôi đi học.','Thời gian'],
    ['何','なに · nani','cái gì','これは何ですか。','Đây là cái gì?','Từ hỏi'],
    ['誰','だれ · dare','ai','あの人は誰ですか。','Người kia là ai?','Từ hỏi'],
    ['どこ','doko','ở đâu','トイレはどこですか。','Nhà vệ sinh ở đâu?','Từ hỏi'],
    ['いつ','itsu','khi nào','テストはいつですか。','Kỳ thi khi nào?','Từ hỏi'],
    ['これ','kore','cái này','これは本です。','Đây là quyển sách.','Chỉ định'],
    ['それ','sore','cái đó (gần người nghe)','それは何ですか。','Cái đó là gì?','Chỉ định'],
    ['あれ','are','cái kia (xa cả hai)','あれは学校です。','Kia là trường học.','Chỉ định'],
    ['ありがとう','arigatou','cảm ơn','ありがとうございます。','Xin cảm ơn.','Giao tiếp'],
    ['すみません','sumimasen','xin lỗi; xin phép','すみません、駅はどこですか。','Xin lỗi, nhà ga ở đâu?','Giao tiếp'],
    ['お願いします','おねがいします · onegaishimasu','làm ơn, nhờ bạn','水をお願いします。','Làm ơn cho tôi nước.','Giao tiếp'],
    ['おはようございます','ohayou gozaimasu','chào buổi sáng','おはようございます。','Chào buổi sáng.','Giao tiếp'],
    ['こんにちは','konnichiwa','xin chào','こんにちは、田中さん。','Xin chào anh/chị Tanaka.','Giao tiếp']
  ].map((row, index) => ({
    id: `jp_v${index + 1}`,
    word: row[0], reading: row[1], meaning: row[2], example: row[3], exampleVi: row[4], category: row[5]
  }));

  const grammar = [
    { id: 'g1', title: 'A は B です', tag: 'Câu khẳng định', meaning: 'Dùng để giới thiệu hoặc xác định A là B. は là trợ từ chủ đề và được đọc là wa.', pattern: 'N1 は N2 です。', example: 'わたしは学生です。', reading: 'Watashi wa gakusei desu.', vi: 'Tôi là sinh viên.', quiz: { q: 'わたし___ベトナム人です。', options: ['は', 'を', 'で'], answer: 0, explain: 'は đánh dấu chủ đề “わたし”.' } },
    { id: 'g2', title: 'A は B じゃありません', tag: 'Phủ định danh từ', meaning: 'じゃありません là dạng phủ định lịch sự thường dùng trong giao tiếp. Trang trọng hơn có thể gặp ではありません.', pattern: 'N1 は N2 じゃありません。', example: 'わたしは先生じゃありません。', reading: 'Watashi wa sensei ja arimasen.', vi: 'Tôi không phải là giáo viên.', quiz: { q: 'じゃありません biểu thị ý nghĩa nào?', options: ['Khẳng định', 'Phủ định', 'Quá khứ'], answer: 1, explain: 'じゃありません phủ định danh từ hoặc tính từ な trong mẫu câu này.' } },
    { id: 'g3', title: 'Câu hỏi với か', tag: 'Câu nghi vấn', meaning: 'Thêm か ở cuối câu lịch sự để tạo câu hỏi Yes/No; không cần đảo vị trí chủ ngữ và vị ngữ.', pattern: 'Câu lịch sự + か。', example: '学生ですか。', reading: 'Gakusei desu ka.', vi: 'Bạn là sinh viên phải không?', quiz: { q: 'Đặt か ở vị trí nào?', options: ['Đầu câu', 'Sau danh từ', 'Cuối câu'], answer: 2, explain: 'か thường đứng cuối câu hỏi lịch sự.' } },
    { id: 'g4', title: 'Sở hữu với の', tag: 'Sở hữu / bổ nghĩa', meaning: 'の nối hai danh từ; danh từ đứng trước の có thể chỉ chủ sở hữu hoặc dùng để bổ nghĩa cho danh từ sau.', pattern: 'N1 の N2', example: 'これはわたしの本です。', reading: 'Kore wa watashi no hon desu.', vi: 'Đây là sách của tôi.', quiz: { q: 'わたし___本 (sách của tôi).', options: ['が', 'の', 'へ'], answer: 1, explain: 'の nối “わたし” với “本” để chỉ sở hữu.' } },
    { id: 'g5', title: 'これ・それ・あれ', tag: 'Từ chỉ định', meaning: 'これ: vật gần người nói; それ: vật gần người nghe; あれ: vật xa cả hai người.', pattern: 'これ / それ / あれ は N です。', example: 'これは日本語の本です。', reading: 'Kore wa nihongo no hon desu.', vi: 'Đây là sách tiếng Nhật.', quiz: { q: 'Vật ở xa cả người nói và người nghe là?', options: ['これ', 'それ', 'あれ'], answer: 2, explain: 'あれ chỉ vật ở xa cả hai phía.' } },
    { id: 'g6', title: 'この・その・あの + danh từ', tag: 'Bổ nghĩa danh từ', meaning: 'この・その・あの phải đứng trước một danh từ; không đứng độc lập như これ・それ・あれ.', pattern: 'この N / その N / あの N', example: 'この本はおもしろいです。', reading: 'Kono hon wa omoshiroi desu.', vi: 'Quyển sách này thú vị.', quiz: { q: 'Chọn cách nói “quyển sách đó (gần người nghe)”.', options: ['それ本', 'その本', 'あの本'], answer: 1, explain: 'その đứng trước danh từ và chỉ vật gần người nghe.' } },
    { id: 'g7', title: 'Nơi chốn với ここ・そこ・あそこ', tag: 'Địa điểm', meaning: 'ここ là chỗ người nói; そこ là chỗ người nghe; あそこ là nơi xa cả hai. どこ dùng để hỏi ở đâu.', pattern: '場所 は ここ / そこ / あそこ です。', example: 'トイレはあそこです。', reading: 'Toire wa asoko desu.', vi: 'Nhà vệ sinh ở đằng kia.', quiz: { q: 'どこ dùng để hỏi điều gì?', options: ['Ai', 'Ở đâu', 'Khi nào'], answer: 1, explain: 'どこ có nghĩa là ở đâu.' } },
    { id: 'g8', title: 'あります・います', tag: 'Tồn tại', meaning: 'あります dùng cho đồ vật/cây cối; います dùng cho người và động vật.', pattern: '場所 に N が あります / います。', example: '部屋に猫がいます。', reading: 'Heya ni neko ga imasu.', vi: 'Có một con mèo trong phòng.', quiz: { q: 'Dùng động từ nào cho “một người đang ở đây”?', options: ['あります', 'います', 'ですか'], answer: 1, explain: 'います dùng cho người và động vật.' } },
    { id: 'g9', title: 'Tân ngữ với を', tag: 'Trợ từ', meaning: 'を đánh dấu tân ngữ trực tiếp của hành động; trong phát âm hiện đại, trợ từ này đọc là o.', pattern: 'N を Vます。', example: '本を読みます。', reading: 'Hon o yomimasu.', vi: 'Tôi đọc sách.', quiz: { q: 'Trong câu “水を飲みます”, を đánh dấu?', options: ['Chủ đề', 'Tân ngữ', 'Thời gian'], answer: 1, explain: '水 là thứ được uống nên là tân ngữ.' } },
    { id: 'g10', title: 'Địa điểm hành động với で', tag: 'Trợ từ', meaning: 'で đánh dấu địa điểm nơi một hành động diễn ra; không nhầm với に trong câu chỉ sự tồn tại.', pattern: '場所 で Vます。', example: '図書館で勉強します。', reading: 'Toshokan de benkyou shimasu.', vi: 'Tôi học ở thư viện.', quiz: { q: '“Học ở trường” dùng trợ từ nào sau 学校?', options: ['で', 'を', 'の'], answer: 0, explain: 'で đánh dấu nơi hành động học diễn ra.' } },
    { id: 'g11', title: 'Thời điểm với に', tag: 'Thời gian', meaning: 'に thường đứng sau mốc thời gian cụ thể để chỉ thời điểm hành động diễn ra. Một số từ thời gian như 今日, 明日 thường không cần に.', pattern: 'Thời điểm + に + Vます。', example: '七時に起きます。', reading: 'Shichi-ji ni okimasu.', vi: 'Tôi thức dậy lúc 7 giờ.', quiz: { q: '七時___起きます。', options: ['に', 'を', 'で'], answer: 0, explain: 'に đánh dấu thời điểm cụ thể “七時”.' } },
    { id: 'g12', title: 'Đi đến đâu với へ・に', tag: 'Hướng di chuyển', meaning: 'へ nhấn mạnh hướng đi; に thường nhấn mạnh đích đến. Cả hai có thể dùng với 行きます trong nhiều trường hợp cơ bản.', pattern: 'Địa điểm へ / に 行きます。', example: '学校へ行きます。', reading: 'Gakkou e ikimasu.', vi: 'Tôi đi đến trường.', quiz: { q: 'Chọn trợ từ phù hợp: 日本___行きます。', options: ['を', 'へ', 'で'], answer: 1, explain: 'へ đánh dấu hướng/đích đến của hành động di chuyển.' } },
    { id: 'g13', title: 'Động từ lịch sự: ます・ません・ました', tag: 'Chia động từ', meaning: 'ます: khẳng định hiện tại/tương lai; ません: phủ định; ました: quá khứ khẳng định; ませんでした: quá khứ phủ định.', pattern: 'Vます / Vません / Vました / Vませんでした', example: '昨日、学校へ行きました。', reading: 'Kinou, gakkou e ikimashita.', vi: 'Hôm qua tôi đã đi đến trường.', quiz: { q: '行きません có nghĩa là gì?', options: ['Đã đi', 'Không đi', 'Đi rồi'], answer: 1, explain: 'ません là dạng phủ định lịch sự.' } },
    { id: 'g14', title: 'Nói sở thích với が好きです', tag: 'Sở thích', meaning: 'Mẫu N が好きです diễn đạt thích điều gì. Trong mẫu cơ bản này, đối tượng được yêu thích đi với が.', pattern: 'N が 好きです。', example: '日本語が好きです。', reading: 'Nihongo ga suki desu.', vi: 'Tôi thích tiếng Nhật.', quiz: { q: '“Tôi thích âm nhạc” — 音楽___好きです。', options: ['を', 'が', 'で'], answer: 1, explain: 'Trong mẫu 好きです cơ bản, đối tượng được yêu thích thường đi với が.' } }
  ];

  const listening = [
    { jp: 'おはようございます。', reading: 'Ohayou gozaimasu.', question: 'Người nói đang nói gì?', options: ['Chào buổi sáng', 'Chúc ngủ ngon', 'Tạm biệt'], answer: 0, vi: 'Chào buổi sáng.' },
    { jp: 'わたしは大学生です。', reading: 'Watashi wa daigakusei desu.', question: 'Người nói là ai?', options: ['Giáo viên', 'Sinh viên đại học', 'Bác sĩ'], answer: 1, vi: 'Tôi là sinh viên đại học.' },
    { jp: '水をください。', reading: 'Mizu o kudasai.', question: 'Người nói muốn gì?', options: ['Cà phê', 'Sách', 'Nước'], answer: 2, vi: 'Làm ơn cho tôi nước.' },
    { jp: '駅はどこですか。', reading: 'Eki wa doko desu ka.', question: 'Người nói đang hỏi gì?', options: ['Nhà ga ở đâu?', 'Bây giờ là mấy giờ?', 'Đây là ai?'], answer: 0, vi: 'Nhà ga ở đâu?' },
    { jp: '毎朝七時に起きます。', reading: 'Maiasa shichi-ji ni okimasu.', question: 'Người nói thức dậy lúc mấy giờ?', options: ['6 giờ', '7 giờ', '8 giờ'], answer: 1, vi: 'Tôi thức dậy lúc 7 giờ mỗi sáng.' }
  ];

  const reading = {
    title: 'わたしの一日 — Một ngày của tôi',
    jp: 'わたしは学生です。毎朝七時に起きます。朝ご飯を食べて、八時に学校へ行きます。学校で日本語を勉強します。午後五時に家へ帰ります。夜、本を読みます。',
    reading: 'Watashi wa gakusei desu. Maiasa shichi-ji ni okimasu. Asa-gohan o tabete, hachi-ji ni gakkou e ikimasu. Gakkou de nihongo o benkyou shimasu. Gogo go-ji ni ie e kaerimasu. Yoru, hon o yomimasu.',
    vi: 'Tôi là sinh viên. Mỗi sáng tôi thức dậy lúc 7 giờ. Tôi ăn sáng rồi đi đến trường lúc 8 giờ. Tôi học tiếng Nhật ở trường. Tôi về nhà lúc 5 giờ chiều. Buổi tối, tôi đọc sách.',
    questions: [
      { q: 'Nhân vật thức dậy lúc mấy giờ?', options: ['6 giờ', '7 giờ', '8 giờ'], answer: 1, explain: '毎朝七時に起きます — mỗi sáng thức dậy lúc 7 giờ.' },
      { q: 'Nhân vật học tiếng Nhật ở đâu?', options: ['Ở nhà', 'Ở thư viện', 'Ở trường'], answer: 2, explain: '学校で日本語を勉強します — học tiếng Nhật ở trường.' },
      { q: 'Buổi tối nhân vật làm gì?', options: ['Đọc sách', 'Xem phim', 'Đi mua sắm'], answer: 0, explain: '夜、本を読みます — buổi tối đọc sách.' }
    ]
  };

  global.JP_DATA = {
    kana: {
      hiragana: flattenKana(hiraganaRows, 'hiragana'),
      katakana: flattenKana(katakanaRows, 'katakana'),
      extended: {
        hiragana: flattenKana(hiraganaExtendedRows, 'hiragana'),
        katakana: flattenKana(katakanaExtendedRows, 'katakana')
      },
      rows: { hiragana: hiraganaRows.map((r) => r[0]), katakana: katakanaRows.map((r) => r[0]) }
    },
    lessons,
    vocabulary,
    grammar,
    listening,
    reading
  };
})(window);
