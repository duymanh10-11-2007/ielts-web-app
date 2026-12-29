(function (global) {
  'use strict';

  const ZH_STAGES = [
    { id: 1, label: 'HSK 1', title: 'Nền tảng phát âm & giao tiếp đầu tiên', desc: '150 từ cốt lõi, Pinyin, chào hỏi, số đếm và câu ngắn S-V-O.' },
    { id: 2, label: 'HSK 2', title: 'Giao tiếp sinh hoạt hằng ngày', desc: 'Mở rộng thời gian, địa điểm, mua sắm, hỏi đường (bạn có thể tự thêm từ).' },
    { id: 3, label: 'HSK 3', title: 'Câu ghép & biểu đạt ý kiến', desc: 'Kết nối câu dài hơn, mô tả công việc và kế hoạch.' },
    { id: 4, label: 'HSK 4', title: 'Trung cấp & đọc hiểu tự tin', desc: 'Thành ngữ phổ biến, từ vựng học thuật và hội thoại tự nhiên.' }
  ];

  const ZH_LESSONS = [
    {
      id: 'zh_l1',
      stage: 1,
      duration: '10 phút',
      tag: 'Giao tiếp cơ bản',
      title: 'Chào hỏi, cảm ơn & tạm biệt',
      summary: 'Làm quen 5 mẫu câu cửa miệng dùng ngay ngày đầu tiên học tiếng Trung.',
      keyPoints: [
        '你好 (nǐ hǎo): dùng cho mọi lúc trong ngày. Gặp người lớn tuổi hoặc sếp nói 您好 (nín hǎo).',
        'Hai thanh 3 đi liền nhau (nǐ + hǎo) thì chữ đầu đọc thành thanh 2: nghe như ní hǎo.',
        '不 (bù) đứng trước thanh 4 sẽ đổi thành thanh 2 (bú): 不客气 (bú kèqi).'
      ],
      examples: [
        { zh: '你好！', py: 'Nǐ hǎo!', vi: 'Xin chào! (HV: Nhĩ hảo)' },
        { zh: '谢谢你！', py: 'Xièxie nǐ!', vi: 'Cảm ơn bạn! (HV: Tạ tạ nhĩ)' },
        { zh: '不客气。', py: 'Bú kèqi.', vi: 'Đừng khách sáo. (HV: Bất khách khí)' },
        { zh: '再见！', py: 'Zàijiàn!', vi: 'Tạm biệt! (HV: Tái kiến)' }
      ],
      quiz: [
        {
          q: 'Khi có người nói "谢谢" với bạn, đáp lại tự nhiên nhất là gì?',
          options: ['对不起', '不客气', '再见'],
          answer: 1,
          explain: '不客气 (bú kèqi) nghĩa là "Không có gì / Đừng khách sáo".'
        },
        {
          q: 'Khi nói "你好" (nǐ hǎo), âm tiết "nǐ" đọc thực tế giống thanh mấy?',
          options: ['Thanh 1 (ngang cao)', 'Thanh 2 (đi lên: ní)', 'Thanh 4 (rơi mạnh)'],
          answer: 1,
          explain: 'Hai thanh 3 đi liền nhau, âm đầu biến điệu thành thanh 2.'
        }
      ]
    },
    {
      id: 'zh_l2',
      stage: 1,
      duration: '12 phút',
      tag: 'Ngữ pháp',
      title: 'Đại từ & câu giới thiệu với 是 (shì)',
      summary: 'Cấu trúc "A 是 B" (A là B) giúp bạn tự giới thiệu tên, quốc tịch và nghề nghiệp.',
      keyPoints: [
        'Khác tiếng Anh (am/is/are), tiếng Trung chỉ dùng một chữ 是 (shì) cho mọi ngôi 我 / 你 / 他 / 她.',
        'Phủ định: thêm 不 trước 是 → 不是 (bú shì — không phải là).',
        'Chú ý: KHÔNG dùng 是 trước tính từ (vd: nói 我很好, không nói 我是好).'
      ],
      examples: [
        { zh: '我是越南人。', py: 'Wǒ shì Yuènán rén.', vi: 'Tôi là người Việt Nam.' },
        { zh: '她是老师。', py: 'Tā shì lǎoshī.', vi: 'Cô ấy là giáo viên.' },
        { zh: '我不是医生。', py: 'Wǒ bú shì yīshēng.', vi: 'Tôi không phải bác sĩ.' },
        { zh: '你叫什么名字？', py: 'Nǐ jiào shénme míngzi?', vi: 'Bạn tên là gì?' }
      ],
      quiz: [
        {
          q: 'Câu nào dịch đúng "Tôi là sinh viên"?',
          options: ['我是学生。', '我学生是。', '我不是学生。'],
          answer: 0,
          explain: 'Mẫu câu chuẩn là Chủ ngữ + 是 + Danh từ.'
        },
        {
          q: 'Phủ định của 是 là gì?',
          options: ['没是', '不是 (bú shì)', '不叫'],
          answer: 1,
          explain: 'Dùng 不 trước 是 và đọc biến điệu thành bú shì.'
        }
      ]
    },
    {
      id: 'zh_l3',
      stage: 1,
      duration: '10 phút',
      tag: 'Số đếm',
      title: 'Số đếm 1 → 10 trong giao tiếp',
      summary: 'Nắm nhanh 10 số cơ bản và lưu ý biến điệu của 一 (yī).',
      keyPoints: [
        '1 一 (yī) · 2 二 (èr) · 3 三 (sān) · 4 四 (sì) · 5 五 (wǔ)',
        '6 六 (liù) · 7 七 (qī) · 8 八 (bā) · 9 九 (jiǔ) · 10 十 (shí)',
        'Khi đứng riêng hoặc đọc số điện thoại, 一 đọc là yī; trước thanh 4 đọc yí (一个 yí gè).'
      ],
      examples: [
        { zh: '一、二、三、四、五。', py: 'Yī, èr, sān, sì, wǔ.', vi: 'Một, hai, ba, bốn, năm.' },
        { zh: '六、七、八、九、十。', py: 'Liù, qī, bā, jiǔ, shí.', vi: 'Sáu, bảy, tám, chín, mười.' },
        { zh: '今天星期三。', py: 'Jīntiān xīngqīsān.', vi: 'Hôm nay là thứ Tư (Thứ = 星期 + số 1..6).' }
      ],
      quiz: [
        {
          q: 'Số nào ứng với chữ "七"?',
          options: ['5', '7', '9'],
          answer: 1,
          explain: '五 là 5, 七 (qī) là 7, 九 (jiǔ) là 9.'
        },
        {
          q: 'Người Trung nói "星期三" nghĩa là thứ mấy?',
          options: ['Thứ Ba', 'Thứ Tư', 'Thứ Năm'],
          answer: 1,
          explain: '星期一 là thứ Hai, nên 星期三 là thứ Tư.'
        }
      ]
    },
    {
      id: 'zh_l4',
      stage: 1,
      duration: '10 phút',
      tag: 'Gia đình',
      title: 'Trợ từ sở hữu 的 (de) & gia đình',
      summary: 'Dùng chữ 的 để nói "của tôi, của bạn" và gọi tên các thành viên trong nhà.',
      keyPoints: [
        'Cấu trúc: Người sở hữu + 的 + Sự vật (我的书 = sách của tôi).',
        'Khi nói về người thân ruột thịt, thường có thể bỏ bớt 的: 我爸爸 (bố tôi), 我家 (nhà tôi).',
        'Đọc thanh nhẹ: chữ 的 phát âm nhẹ, ngắn "de".'
      ],
      examples: [
        { zh: '这是我的书。', py: 'Zhè shì wǒ de shū.', vi: 'Đây là sách của tôi.' },
        { zh: '我家有四口人。', py: 'Wǒ jiā yǒu sì kǒu rén.', vi: 'Nhà tôi có 4 người.' },
        { zh: '他是我的朋友。', py: 'Tā shì wǒ de péngyou.', vi: 'Anh ấy là bạn của tôi.' }
      ],
      quiz: [
        {
          q: 'Cụm "giáo viên của tôi" viết thế nào?',
          options: ['老师我的', '我的老师', '我是老师'],
          answer: 1,
          explain: 'Chủ sở hữu luôn đứng trước 的, danh từ chính đứng sau.'
        }
      ]
    },
    {
      id: 'zh_l5',
      stage: 1,
      duration: '12 phút',
      tag: 'Câu hỏi',
      title: 'Ăn uống & đặt câu hỏi với 吗 / 什么',
      summary: 'Chuyển bất kỳ câu trần thuật nào thành câu hỏi Có/Không chỉ bằng một chữ 吗.',
      keyPoints: [
        'Câu hỏi Có/Không: giữ nguyên câu khẳng định + thêm 吗 (ma) ở cuối câu.',
        'Câu hỏi "cái gì": đặt 什么 (shénme) đúng vị trí thông tin cần hỏi (không đảo lên đầu câu như tiếng Anh).',
        'Động từ hay dùng: 吃 (chī - ăn), 喝 (hē - uống), 喜欢 (xǐhuan - thích).'
      ],
      examples: [
        { zh: '你吃米饭吗？', py: 'Nǐ chī mǐfàn ma?', vi: 'Bạn ăn cơm không?' },
        { zh: '你喜欢喝什么？', py: 'Nǐ xǐhuan hē shénme?', vi: 'Bạn thích uống gì?' },
        { zh: '我想喝水。', py: 'Wǒ xiǎng hē shuǐ.', vi: 'Tôi muốn uống nước.' }
      ],
      quiz: [
        {
          q: 'Muốn hỏi "Bạn là học sinh phải không?", viết thế nào?',
          options: ['你是学生吗？', '吗你是学生？', '你什么学生？'],
          answer: 0,
          explain: 'Chỉ cần thêm 吗 ở cuối câu khẳng định.'
        }
      ]
    }
  ];

  const ZH_FLASHCARDS = [
    { id: 'zh_fc_01', stage: 1, word: '你好', ipa: 'nǐ hǎo', meaning: 'xin chào (HV: nhĩ hảo)', example: '你好，很高兴认识你！', exampleVi: 'Xin chào, rất vui được làm quen với bạn!' },
    { id: 'zh_fc_02', stage: 1, word: '谢谢', ipa: 'xièxie', meaning: 'cảm ơn (HV: tạ tạ)', example: '谢谢你的帮助！', exampleVi: 'Cảm ơn sự giúp đỡ của bạn!' },
    { id: 'zh_fc_03', stage: 1, word: '不客气', ipa: 'bú kèqi', meaning: 'đừng khách sáo (HV: bất khách khí)', example: 'A: 谢谢！ B: 不客气。', exampleVi: 'A: Cảm ơn! B: Không có gì.' },
    { id: 'zh_fc_04', stage: 1, word: '再见', ipa: 'zàijiàn', meaning: 'tạm biệt (HV: tái kiến)', example: '明天见，再见！', exampleVi: 'Ngày mai gặp lại, tạm biệt!' },
    { id: 'zh_fc_05', stage: 1, word: '对不起', ipa: 'duìbuqǐ', meaning: 'xin lỗi (HV: đối bất khởi)', example: '对不起，我来晚了。', exampleVi: 'Xin lỗi, tôi đến muộn.' },
    { id: 'zh_fc_06', stage: 1, word: '没关系', ipa: 'méi guānxi', meaning: 'không sao đâu', example: '没关系，别客气。', exampleVi: 'Không sao đâu, đừng ngại.' },
    { id: 'zh_fc_07', stage: 1, word: '我', ipa: 'wǒ', meaning: 'tôi, mình (HV: ngã)', example: '我是学生。', exampleVi: 'Tôi là sinh viên.' },
    { id: 'zh_fc_08', stage: 1, word: '你', ipa: 'nǐ', meaning: 'bạn, cậu (HV: nhĩ)', example: '你好吗？', exampleVi: 'Bạn khỏe không?' },
    { id: 'zh_fc_09', stage: 1, word: '他', ipa: 'tā', meaning: 'anh ấy, ông ấy', example: '他是我的朋友。', exampleVi: 'Anh ấy là bạn của tôi.' },
    { id: 'zh_fc_10', stage: 1, word: '她', ipa: 'tā', meaning: 'cô ấy, chị ấy', example: '她是老师。', exampleVi: 'Cô ấy là giáo viên.' },
    { id: 'zh_fc_11', stage: 1, word: '是', ipa: 'shì', meaning: 'là (HV: thị)', example: '我是越南人。', exampleVi: 'Tôi là người Việt Nam.' },
    { id: 'zh_fc_12', stage: 1, word: '不是', ipa: 'bú shì', meaning: 'không phải là', example: '我不是老师。', exampleVi: 'Tôi không phải giáo viên.' },
    { id: 'zh_fc_13', stage: 1, word: '叫', ipa: 'jiào', meaning: 'tên là, gọi', example: '我叫小明。', exampleVi: 'Tôi tên là Tiểu Minh.' },
    { id: 'zh_fc_14', stage: 1, word: '什么', ipa: 'shénme', meaning: 'cái gì', example: '你喜欢吃什么？', exampleVi: 'Bạn thích ăn gì?' },
    { id: 'zh_fc_15', stage: 1, word: '名字', ipa: 'míngzi', meaning: 'tên (HV: danh tự)', example: '你叫什么名字？', exampleVi: 'Bạn tên là gì?' },
    { id: 'zh_fc_16', stage: 1, word: '人', ipa: 'rén', meaning: 'người (HV: nhân)', example: '我家有四口人。', exampleVi: 'Nhà tôi có 4 người.' },
    { id: 'zh_fc_17', stage: 1, word: '越南', ipa: 'Yuènán', meaning: 'Việt Nam', example: '我来自越南。', exampleVi: 'Tôi đến từ Việt Nam.' },
    { id: 'zh_fc_18', stage: 1, word: '中国', ipa: 'Zhōngguó', meaning: 'Trung Quốc', example: '我想去中国旅游。', exampleVi: 'Tôi muốn đi du lịch Trung Quốc.' },
    { id: 'zh_fc_19', stage: 1, word: '学生', ipa: 'xuésheng', meaning: 'học sinh, sinh viên', example: '她是大学学生。', exampleVi: 'Cô ấy là sinh viên đại học.' },
    { id: 'zh_fc_20', stage: 1, word: '老师', ipa: 'lǎoshī', meaning: 'giáo viên (HV: lão sư)', example: '老师好！', exampleVi: 'Chào thầy/cô!' },
    { id: 'zh_fc_21', stage: 1, word: '家', ipa: 'jiā', meaning: 'nhà, gia đình (HV: gia)', example: '现在我回家。', exampleVi: 'Bây giờ tôi về nhà.' },
    { id: 'zh_fc_22', stage: 1, word: '喜欢', ipa: 'xǐhuan', meaning: 'thích (HV: hỷ hoan)', example: '我喜欢学中文。', exampleVi: 'Tôi thích học tiếng Trung.' },
    { id: 'zh_fc_23', stage: 1, word: '吃', ipa: 'chī', meaning: 'ăn', example: '你吃了吗？', exampleVi: 'Bạn ăn chưa?' },
    { id: 'zh_fc_24', stage: 1, word: '喝', ipa: 'hē', meaning: 'uống', example: '他喜欢喝茶。', exampleVi: 'Anh ấy thích uống trà.' },
    { id: 'zh_fc_25', stage: 1, word: '水', ipa: 'shuǐ', meaning: 'nước (HV: thủy)', example: '请给我一杯水。', exampleVi: 'Cho tôi xin một cốc nước.' },
    { id: 'zh_fc_26', stage: 1, word: '米饭', ipa: 'mǐfàn', meaning: 'cơm (HV: mễ phạn)', example: '今天我吃米饭。', exampleVi: 'Hôm nay tôi ăn cơm.' },
    { id: 'zh_fc_27', stage: 1, word: '好', ipa: 'hǎo', meaning: 'tốt, khỏe, được (HV: hảo)', example: '今天天气很好。', exampleVi: 'Thời tiết hôm nay rất đẹp.' },
    { id: 'zh_fc_28', stage: 1, word: '吗', ipa: 'ma', meaning: 'trợ từ hỏi (có... không?)', example: '你忙吗？', exampleVi: 'Bạn bận không?' },
    { id: 'zh_fc_29', stage: 1, word: '今天', ipa: 'jīntiān', meaning: 'hôm nay (HV: kim thiên)', example: '今天星期一。', exampleVi: 'Hôm nay là thứ Hai.' },
    { id: 'zh_fc_30', stage: 1, word: '明天', ipa: 'míngtiān', meaning: 'ngày mai (HV: minh thiên)', example: '明天见！', exampleVi: 'Ngày mai gặp lại!' }
  ];

  const ZH_SHADOWING = [
    // --- HSK 1 (20 câu: giữ nguyên zh_sh_01..10 + bổ sung zh_sh_11..20) ---
    { id: 'zh_sh_01', stage: 1, cat: 'Chào hỏi', zh: '你好，很高兴认识你！', py: 'Nǐ hǎo, hěn gāoxìng rènshi nǐ!', vi: 'Xin chào, rất vui được làm quen với bạn!' },
    { id: 'zh_sh_02', stage: 1, cat: 'Giới thiệu', zh: '请问，你叫什么名字？', py: 'Qǐngwèn, nǐ jiào shénme míngzi?', vi: 'Xin hỏi, bạn tên là gì?' },
    { id: 'zh_sh_03', stage: 1, cat: 'Giới thiệu', zh: '我是越南人，我在学习中文。', py: 'Wǒ shì Yuènán rén, wǒ zài xuéxí Zhōngwén.', vi: 'Tôi là người Việt Nam, tôi đang học tiếng Trung.' },
    { id: 'zh_sh_04', stage: 1, cat: 'Lịch sự', zh: '谢谢你，不客气！', py: 'Xièxie nǐ, bú kèqi!', vi: 'Cảm ơn bạn, đừng khách sáo!' },
    { id: 'zh_sh_05', stage: 1, cat: 'Thời tiết', zh: '今天天气很好。', py: 'Jīntiān tiānqì hěn hǎo.', vi: 'Thời tiết hôm nay rất đẹp.' },
    { id: 'zh_sh_06', stage: 1, cat: 'Ăn uống', zh: '我喜欢喝茶和吃米饭。', py: 'Wǒ xǐhuan hē chá hé chī mǐfàn.', vi: 'Tôi thích uống trà và ăn cơm.' },
    { id: 'zh_sh_07', stage: 1, cat: 'Giao tiếp', zh: '对不起，我听不懂。', py: 'Duìbuqǐ, wǒ tīng bù dǒng.', vi: 'Xin lỗi, tôi nghe không hiểu.' },
    { id: 'zh_sh_08', stage: 1, cat: 'Giao tiếp', zh: '请你说慢一点儿。', py: 'Qǐng nǐ shuō màn yìdiǎnr.', vi: 'Làm ơn nói chậm một chút.' },
    { id: 'zh_sh_09', stage: 1, cat: 'Gia đình', zh: '你家有几口人？', py: 'Nǐ jiā yǒu jǐ kǒu rén?', vi: 'Nhà bạn có mấy người?' },
    { id: 'zh_sh_10', stage: 1, cat: 'Tạm biệt', zh: '明天见，再见！', py: 'Míngtiān jiàn, zàijiàn!', vi: 'Ngày mai gặp lại, tạm biệt!' },
    { id: 'zh_sh_11', stage: 1, cat: 'Lịch sự', zh: '没关系，不要客气。', py: 'Méi guānxi, bú yào kèqi.', vi: 'Không sao đâu, đừng khách sáo.' },
    { id: 'zh_sh_12', stage: 1, cat: 'Mua sắm', zh: '请问，这个苹果多少钱？', py: 'Qǐngwèn, zhège píngguǒ duōshao qián?', vi: 'Xin hỏi, quả táo này bao nhiêu tiền?' },
    { id: 'zh_sh_13', stage: 1, cat: 'Thời gian', zh: '现在几点了？下午三点。', py: 'Xiànzài jǐ diǎn le? Xiàwǔ sān diǎn.', vi: 'Bây giờ mấy giờ rồi? Ba giờ chiều.' },
    { id: 'zh_sh_14', stage: 1, cat: 'Ngày tháng', zh: '今天星期几？今天星期五。', py: 'Jīntiān xīngqījǐ? Jīntiān xīngqīwǔ.', vi: 'Hôm nay thứ mấy? Hôm nay thứ Sáu.' },
    { id: 'zh_sh_15', stage: 1, cat: 'Ăn uống', zh: '我想喝一杯水，谢谢。', py: 'Wǒ xiǎng hē yì bēi shuǐ, xièxie.', vi: 'Tôi muốn uống một cốc nước, cảm ơn.' },
    { id: 'zh_sh_16', stage: 1, cat: 'Giới thiệu', zh: '他是我的好朋友，他是学生。', py: 'Tā shì wǒ de hǎo péngyou, tā shì xuésheng.', vi: 'Anh ấy là bạn thân của tôi, anh ấy là sinh viên.' },
    { id: 'zh_sh_17', stage: 1, cat: 'Nơi chốn', zh: '你爸爸妈妈在家里吗？', py: 'Nǐ bàba māma zài jiā lǐ ma?', vi: 'Bố mẹ bạn có ở nhà không?' },
    { id: 'zh_sh_18', stage: 1, cat: 'Học tập', zh: '你会说汉语吗？我会一点儿。', py: 'Nǐ huì shuō Hànyǔ ma? Wǒ huì yìdiǎnr.', vi: 'Bạn biết nói tiếng Trung không? Tôi biết một chút.' },
    { id: 'zh_sh_19', stage: 1, cat: 'Đi lại', zh: '我明天和朋友去学校。', py: 'Wǒ míngtiān hé péngyou qù xuéxiào.', vi: 'Ngày mai tôi đi trường cùng bạn.' },
    { id: 'zh_sh_20', stage: 1, cat: 'Sinh hoạt', zh: '我喜欢在家里看书和看电视。', py: 'Wǒ xǐhuan zài jiā lǐ kànshū hé kàn diànshì.', vi: 'Tôi thích đọc sách và xem tivi ở nhà.' },

    // --- HSK 2 (20 câu: zh_sh_21..40) ---
    { id: 'zh_sh_21', stage: 2, cat: 'Sinh hoạt', zh: '我每天早上六点起床。', py: 'Wǒ měitiān zǎoshang liù diǎn qǐchuáng.', vi: 'Mỗi sáng tôi thức dậy lúc 6 giờ.' },
    { id: 'zh_sh_22', stage: 2, cat: 'Địa điểm', zh: '他昨天晚上在家做饭。', py: 'Tā zuótiān wǎnshang zài jiā zuòfàn.', vi: 'Tối hôm qua anh ấy nấu cơm ở nhà.' },
    { id: 'zh_sh_23', stage: 2, cat: 'Hỏi đường', zh: '请问，去火车站怎么走？', py: 'Qǐngwèn, qù huǒchēzhàn zěnme zǒu?', vi: 'Xin hỏi, đi ra ga tàu hỏa đi đường nào?' },
    { id: 'zh_sh_24', stage: 2, cat: 'Chỉ đường', zh: '往前走，然后往右拐。', py: 'Wǎng qián zǒu, ránhòu wǎng yòu guǎi.', vi: 'Đi thẳng về phía trước, sau đó rẽ phải.' },
    { id: 'zh_sh_25', stage: 2, cat: 'So sánh (比)', zh: '今天的天气比昨天冷一点儿。', py: 'Jīntiān de tiānqì bǐ zuótiān lěng yìdiǎnr.', vi: 'Thời tiết hôm nay lạnh hơn hôm qua một chút.' },
    { id: 'zh_sh_26', stage: 2, cat: 'Trải nghiệm (过)', zh: '你去过北京吗？我觉得很漂亮。', py: 'Nǐ qùguo Běijīng ma? Wǒ juéde hěn piàoliang.', vi: 'Bạn đã từng đi Bắc Kinh chưa? Tôi thấy rất đẹp.' },
    { id: 'zh_sh_27', stage: 2, cat: 'Đang làm (正在)', zh: '爸爸正在房间里看报纸呢。', py: 'Bàba zhèngzài fángjiān lǐ kàn bàozhǐ ne.', vi: 'Bố đang đọc báo trong phòng đấy.' },
    { id: 'zh_sh_28', stage: 2, cat: 'Lựa chọn (还是)', zh: '你喝咖啡还是喝茶？', py: 'Nǐ hē kāfēi háishi hē chá?', vi: 'Bạn uống cà phê hay uống trà?' },
    { id: 'zh_sh_29', stage: 2, cat: 'Mua sắm', zh: '这件衣服太贵了，便宜一点儿吧。', py: 'Zhè jiàn yīfu tài guì le, piányi yìdiǎnr ba.', vi: 'Bộ quần áo này đắt quá, rẻ một chút đi.' },
    { id: 'zh_sh_30', stage: 2, cat: 'Sức khỏe', zh: '我今天有点儿累，想早点儿休息。', py: 'Wǒ jīntiān yǒudiǎnr lèi, xiǎng zǎodiǎnr xiūxi.', vi: 'Hôm nay tôi hơi mệt, muốn nghỉ ngơi sớm một chút.' },
    { id: 'zh_sh_31', stage: 2, cat: 'Thời gian', zh: '从我家到公司要半个小时。', py: 'Cóng wǒ jiā dào gōngsī yào bàn gè xiǎoshí.', vi: 'Từ nhà tôi đến công ty mất nửa tiếng.' },
    { id: 'zh_sh_32', stage: 2, cat: 'Nhờ vả', zh: '你能帮我买一张电影票吗？', py: 'Nǐ néng bāng wǒ mǎi yì zhāng diànyǐng piào ma?', vi: 'Bạn có thể giúp tôi mua một vé xem phim không?' },
    { id: 'zh_sh_33', stage: 2, cat: 'Thời tiết', zh: '外面在下雨，别忘了带雨伞。', py: 'Wàimiàn zài xiàyǔ, bié wàng le dài yǔsǎn.', vi: 'Bên ngoài đang mưa, đừng quên mang ô.' },
    { id: 'zh_sh_34', stage: 2, cat: 'Hoàn thành (了)', zh: '昨天我和朋友去踢足球了。', py: 'Zuótiān wǒ hé péngyou qù tī zúqiú le.', vi: 'Hôm qua tôi và bạn đi đá bóng rồi.' },
    { id: 'zh_sh_35', stage: 2, cat: 'Mời mọc', zh: '晚上你有空吗？我们一起吃饭吧。', py: 'Wǎnshang nǐ yǒu kòng ma? Wǒmen yìqǐ chīfàn ba.', vi: 'Buổi tối bạn có rảnh không? Chúng ta đi ăn cùng nhé.' },
    { id: 'zh_sh_36', stage: 2, cat: 'Xin lỗi', zh: '真不好意思，我迟到了十分钟。', py: 'Zhēn bù hǎoyìsi, wǒ chídào le shí fēnzhōng.', vi: 'Thật ngại quá, tôi đến muộn 10 phút rồi.' },
    { id: 'zh_sh_37', stage: 2, cat: 'Khen ngợi', zh: '你的中文说得越来越好了！', py: 'Nǐ de Zhōngwén shuō de yuè lái yuè hǎo le!', vi: 'Tiếng Trung của bạn nói ngày càng hay đấy!' },
    { id: 'zh_sh_38', stage: 2, cat: 'Khoảng cách', zh: '学校离这里不远，走路五分钟。', py: 'Xuéxiào lí zhèlǐ bù yuǎn, zǒulù wǔ fēnzhōng.', vi: 'Trường học cách đây không xa, đi bộ 5 phút.' },
    { id: 'zh_sh_39', stage: 2, cat: 'Ăn uống', zh: '服务员，请给我们菜单。', py: 'Fúwùyuán, qǐng gěi wǒmen càidān.', vi: 'Nhân viên ơi, cho chúng tôi xem thực đơn.' },
    { id: 'zh_sh_40', stage: 2, cat: 'Động viên', zh: '别着急，我们可以慢慢来。', py: 'Bié zháojí, wǒmen kěyǐ mànman lái.', vi: 'Đừng vội, chúng ta có thể làm từ từ.' },

    // --- HSK 3 (20 câu: zh_sh_41..60) ---
    { id: 'zh_sh_41', stage: 3, cat: 'Tuy… nhưng…', zh: '虽然中文有点儿难，但是很有意思。', py: 'Suīrán Zhōngwén yǒudiǎnr nán, dànshì hěn yǒuyìsi.', vi: 'Tuy tiếng Trung hơi khó nhưng rất thú vị.' },
    { id: 'zh_sh_42', stage: 3, cat: 'Vì… nên…', zh: '因为明天要考试，所以我今晚要复习。', py: 'Yīnwèi míngtiān yào kǎoshì, suǒyǐ wǒ jīnwǎn yào fùxí.', vi: 'Vì ngày mai phải thi nên tối nay tôi phải ôn tập.' },
    { id: 'zh_sh_43', stage: 3, cat: 'Câu chữ 把', zh: '我已经把今天的作业做完了。', py: 'Wǒ yǐjīng bǎ jīntiān de zuòyè zuò wán le.', vi: 'Tôi đã làm xong bài tập hôm nay rồi.' },
    { id: 'zh_sh_44', stage: 3, cat: 'Câu chữ 把', zh: '请把空调打开，房间里有点儿热。', py: 'Qǐng bǎ kōngtiáo dǎkāi, fángjiān lǐ yǒudiǎnr rè.', vi: 'Làm ơn bật điều hòa lên, trong phòng hơi nóng.' },
    { id: 'zh_sh_45', stage: 3, cat: 'Nếu… thì…', zh: '如果明天不下雨，我们就去运动。', py: 'Rúguǒ míngtiān bú xiàyǔ, wǒmen jiù qù yùndòng.', vi: 'Nếu ngày mai không mưa thì chúng ta đi tập thể thao.' },
    { id: 'zh_sh_46', stage: 3, cat: 'Ngoài… ra…', zh: '除了英语以外，我也在自学中文。', py: 'Chúle Yīngyǔ yǐwài, wǒ yě zài zìxué Zhōngwén.', vi: 'Ngoài tiếng Anh ra, tôi cũng đang tự học tiếng Trung.' },
    { id: 'zh_sh_47', stage: 3, cat: 'Trước… sau…', zh: '每天晚上我先背生词，再练口语。', py: 'Měitiān wǎnshang wǒ xiān bèi shēngcí, zài liàn kǒuyǔ.', vi: 'Mỗi tối tôi học từ mới trước, rồi mới luyện nói.' },
    { id: 'zh_sh_48', stage: 3, cat: 'Vừa… vừa…', zh: '她一边听音乐，一边写作业。', py: 'Tā yìbiān tīng yīnyuè, yìbiān xiě zuòyè.', vi: 'Cô ấy vừa nghe nhạc vừa làm bài tập.' },
    { id: 'zh_sh_49', stage: 3, cat: 'Kế hoạch', zh: '我打算今年暑假和家人去海边。', py: 'Wǒ dǎsuàn jīnnián shǔjià hé jiārén qù hǎibiān.', vi: 'Tôi dự định kỳ nghỉ hè năm nay đi biển cùng gia đình.' },
    { id: 'zh_sh_50', stage: 3, cat: 'Bổ ngữ kết quả', zh: '老师讲得很清楚，我都听懂了。', py: 'Lǎoshī jiǎng de hěn qīngchu, wǒ dōu tīng dǒng le.', vi: 'Thầy/cô giảng rất rõ ràng, tôi đều nghe hiểu hết rồi.' },
    { id: 'zh_sh_51', stage: 3, cat: 'Học tập', zh: '每天练习听力能提高你的汉语水平。', py: 'Měitiān liànxí tīnglì néng tígāo nǐ de Hànyǔ shuǐpíng.', vi: 'Luyện nghe mỗi ngày có thể nâng cao trình độ tiếng Trung của bạn.' },
    { id: 'zh_sh_52', stage: 3, cat: 'Quan tâm', zh: '我对人工智能和数据科学很感兴趣。', py: 'Wǒ duì réngōng zhìnéng hé shùjù kēxué hěn gǎn xìngqù.', vi: 'Tôi rất hứng thú với trí tuệ nhân tạo và khoa học dữ liệu.' },
    { id: 'zh_sh_53', stage: 3, cat: 'Câu chữ 把', zh: '麻烦帮我把桌子放在窗户旁边。', py: 'Máfan bāng wǒ bǎ zhuōzi fàng zài chuānghu pángbiān.', vi: 'Phiền bạn giúp tôi đặt cái bàn ở cạnh cửa sổ.' },
    { id: 'zh_sh_54', stage: 3, cat: 'So sánh bằng', zh: '这座城市和以前完全不一样了。', py: 'Zhè zuò chéngshì hé yǐqián wánquán bù yíyàng le.', vi: 'Thành phố này hoàn toàn khác so với trước đây rồi.' },
    { id: 'zh_sh_55', stage: 3, cat: 'Trí nhớ', zh: '我记得他好像是去年毕业的。', py: 'Wǒ jìde tā hǎoxiàng shì qùnián bìyè de.', vi: 'Tôi nhớ hình như anh ấy tốt nghiệp năm ngoái.' },
    { id: 'zh_sh_56', stage: 3, cat: 'Thay đổi', zh: '为了健康，我决定每天早睡早起。', py: 'Wèile jiànkāng, wǒ juédìng měitiān zǎo shuì zǎo qǐ.', vi: 'Vì sức khỏe, tôi quyết định mỗi ngày ngủ sớm dậy sớm.' },
    { id: 'zh_sh_57', stage: 3, cat: 'Kinh nghiệm', zh: '遇到不明白的问题，一定要多问。', py: 'Yùdào bù míngbai de wèntí, yídìng yào duō wèn.', vi: 'Gặp vấn đề chưa hiểu, nhất định phải hỏi nhiều hơn.' },
    { id: 'zh_sh_58', stage: 3, cat: 'Thói quen', zh: '我习惯用手机记录每天的计划。', py: 'Wǒ xíguàn yòng shǒujī jìlù měitiān de jìhuà.', vi: 'Tôi quen dùng điện thoại ghi lại kế hoạch mỗi ngày.' },
    { id: 'zh_sh_59', stage: 3, cat: 'Mua sắm', zh: '这个网站的东西质量好，价格也合理。', py: 'Zhège wǎngzhàn de dōngxi zhìliàng hǎo, jiàgé yě hélǐ.', vi: 'Đồ trên trang web này chất lượng tốt, giá cả cũng hợp lý.' },
    { id: 'zh_sh_60', stage: 3, cat: 'Giao tiếp', zh: '如果有什么需要帮忙的，随时告诉我。', py: 'Rúguǒ yǒu shénme xūyào bāngmáng de, suíshí gàosu wǒ.', vi: 'Nếu có việc gì cần giúp, cứ nói với tôi bất cứ lúc nào.' },

    // --- HSK 4 (20 câu: zh_sh_61..80) ---
    { id: 'zh_sh_61', stage: 4, cat: 'Dù… vẫn… (无论)', zh: '无论遇到什么困难，都不要放弃。', py: 'Wúlùn yùdào shénme kùnnan, dōu bú yào fàngqì.', vi: 'Dù gặp khó khăn gì đi nữa cũng đừng bỏ cuộc.' },
    { id: 'zh_sh_62', stage: 4, cat: 'Cho dù (即使)', zh: '即使时间很少，我也坚持每天复习。', py: 'Jíshǐ shíjiān hěn shǎo, wǒ yě jiānchí měitiān fùxí.', vi: 'Cho dù thời gian rất ít, tôi vẫn kiên trì ôn tập mỗi ngày.' },
    { id: 'zh_sh_63', stage: 4, cat: 'Không chỉ… mà còn…', zh: '他不仅学习成绩优秀，而且非常热心。', py: 'Tā bùjǐn xuéxí chéngjì yōuxiù, érqiě fēicháng rèxīn.', vi: 'Anh ấy không chỉ có thành tích học tập xuất sắc mà còn rất nhiệt tình.' },
    { id: 'zh_sh_64', stage: 4, cat: 'Câu chữ 被', zh: '我的手机不小心被弟弟摔坏了。', py: 'Wǒ de shǒujī bù xiǎoxīn bèi dìdi shuāi huài le.', vi: 'Điện thoại của tôi vô tình bị em trai làm rơi hỏng mất rồi.' },
    { id: 'zh_sh_65', stage: 4, cat: 'Đã… thì… (既然)', zh: '既然你已经决定了，我就支持你的选择。', py: 'Jìrán nǐ yǐjīng juédìng le, wǒ jiù zhīchí nǐ de xuǎnzé.', vi: 'Đã quyết định rồi thì tôi ủng hộ lựa chọn của bạn.' },
    { id: 'zh_sh_66', stage: 4, cat: 'Kỷ luật', zh: '合理安排时间可以大大提高学习效率。', py: 'Hélǐ ānpái shíjiān kěyǐ dàdà tígāo xuéxí xiàolǜ.', vi: 'Sắp xếp thời gian hợp lý có thể nâng cao đáng kể hiệu suất học tập.' },
    { id: 'zh_sh_67', stage: 4, cat: 'Công nghệ', zh: '人工智能的发展改变了我们的生活方式。', py: 'Réngōng zhìnéng de fāzhǎn gǎibiàn le wǒmen de shēnghuó fāngshì.', vi: 'Sự phát triển của trí tuệ nhân tạo đã thay đổi lối sống của chúng ta.' },
    { id: 'zh_sh_68', stage: 4, cat: 'Tự học', zh: '养成每天复习的习惯，比临时抱佛脚有效得多。', py: 'Yǎngchéng měitiān fùxí de xíguàn, bǐ línshí bào fójiǎo yǒuxiào de duō.', vi: 'Rèn thói quen ôn tập mỗi ngày hiệu quả hơn nhiều so với nước đến chân mới nhảy.' },
    { id: 'zh_sh_69', stage: 4, cat: 'Đánh giá', zh: '这部电影非常值得一看，情节很吸引人。', py: 'Zhè bù diànyǐng fēicháng zhídé yí kàn, qíngjié hěn xīyǐn rén.', vi: 'Bộ phim này rất đáng xem, cốt truyện vô cùng lôi cuốn.' },
    { id: 'zh_sh_70', stage: 4, cat: 'Bất kể (不管)', zh: '不管结果怎么样，只要努力过就不后悔。', py: 'Bùguǎn jiéguǒ zěnmeyàng, zhǐyào nǔlì guo jiù bú hòuhuǐ.', vi: 'Bất kể kết quả thế nào, chỉ cần đã nỗ lực thì sẽ không hối hận.' },
    { id: 'zh_sh_71', stage: 4, cat: 'Phỏng vấn', zh: '感谢您给我这次宝贵的面试机会。', py: 'Gǎnxiè nín gěi wǒ zhè cì bǎoguì de miànshì jīhuì.', vi: 'Cảm ơn anh/chị đã cho tôi cơ hội phỏng vấn quý báu lần này.' },
    { id: 'zh_sh_72', stage: 4, cat: 'Quan điểm', zh: '在我看来，沟通能力在团队合作中最重要。', py: 'Zài wǒ kànlái, gōutōng nénglì zài tuánduì hézuò zhōng zuì zhòngyào.', vi: 'Theo tôi, kỹ năng giao tiếp là quan trọng nhất trong làm việc nhóm.' },
    { id: 'zh_sh_73', stage: 4, cat: 'Chuyển ý (然而)', zh: '这个方案成本较低，然而风险也比较高。', py: 'Zhège fāng\'àn chéngběn jiào dī, rán\'ér fēngxiǎn yě bǐjiào gāo.', vi: 'Phương án này chi phí khá thấp, tuy nhiên rủi ro cũng tương đối cao.' },
    { id: 'zh_sh_74', stage: 4, cat: 'Mua bán', zh: '顾客越来越看重产品的实用性和售后服务。', py: 'Gùkè yuè lái yuè kànzhòng chǎnpǐn de shíyòngxìng hé shòuhòu fúwù.', vi: 'Khách hàng ngày càng coi trọng tính thực dụng và dịch vụ hậu mãi của sản phẩm.' },
    { id: 'zh_sh_75', stage: 4, cat: 'Giải quyết vấn đề', zh: '面对压力时，保持冷静才能找到解决问题的办法。', py: 'Miànduì yālì shí, bǎochí lěngjìng cái néng zhǎodào jiějué wèntí de bànfǎ.', vi: 'Khi đối mặt với áp lực, giữ bình tĩnh mới có thể tìm ra cách giải quyết vấn đề.' },
    { id: 'zh_sh_76', stage: 4, cat: 'Khuyến khích', zh: '失败并不可怕，可怕的是从此失去信心。', py: 'Shībài bìng bù kěpà, kěpà de shì cóngcǐ shīqù xìnxīn.', vi: 'Thất bại vốn không đáng sợ, đáng sợ là từ đó đánh mất niềm tin.' },
    { id: 'zh_sh_77', stage: 4, cat: 'Thay vì (与其…不如…)', zh: '与其花时间抱怨，不如马上开始行动。', py: 'Yǔqí huā shíjiān bàoyuàn, bùrú mǎshàng kāishǐ xíngdòng.', vi: 'Thay vì tốn thời gian than phiền, chi bằng bắt tay hành động ngay.' },
    { id: 'zh_sh_78', stage: 4, cat: 'Sức khỏe', zh: '长期熬夜不仅影响效率，还会伤害身体健康。', py: 'Chángqī áoyè bùjǐn yǐngxiǎng xiàolǜ, hái huì shānghài shēntǐ jiànkāng.', vi: 'Thức khuya kéo dài không chỉ ảnh hưởng hiệu suất mà còn gây hại cho sức khỏe.' },
    { id: 'zh_sh_79', stage: 4, cat: 'Thành ngữ', zh: '学习语言不能半途而废，要学会一举两得。', py: 'Xuéxí yǔyán bù néng bàntú\'érfèi, yào xuéhuì yì jǔ liǎng dé.', vi: 'Học ngoại ngữ không được bỏ dở giữa chừng, hãy biết cách một công đôi việc.' },
    { id: 'zh_sh_80', stage: 4, cat: 'Tóm tắt (总而言之)', zh: '总而言之，坚持和耐心是成功的关键。', py: 'Zǒng\'éryánzhī, jiānchí hé nàixīn shì chénggōng de guānjiàn.', vi: 'Nói tóm lại, sự kiên trì và nhẫn nại là chìa khóa của thành công.' }
  ];

  const ZH_PINYIN = {
    tones: [
      { sym: 'ā  (1)', name: 'Thanh 1 (Âm bình)', mark: '55', sample: '妈', py: 'mā', mean: 'mẹ', tip: 'Đọc cao, phẳng và kéo đều như ngân nốt cao (không đi xuống).' },
      { sym: 'á  (2)', name: 'Thanh 2 (Dương bình)', mark: '35', sample: '麻', py: 'má', mean: 'tê / cây gai', tip: 'Kéo giọng đi lên nhanh như đang ngạc nhiên hỏi "Hả?".' },
      { sym: 'ǎ  (3)', name: 'Thanh 3 (Thượng thanh)', mark: '214', sample: '马', py: 'mǎ', mean: 'con ngựa', tip: 'Xuống thấp rồi hơi nhếch lên; khi đi trước thanh 1/2/4 thường chỉ đọc nửa phần trầm.' },
      { sym: 'à  (4)', name: 'Thanh 4 (Khứ thanh)', mark: '51', sample: '骂', py: 'mà', mean: 'mắng', tip: 'Đọc mạnh, dứt khoát từ cao rơi xuống thấp giống tiếng quát ngắn.' },
      { sym: 'a  (0)', name: 'Thanh nhẹ', mark: '•', sample: '吗', py: 'ma', mean: 'không? (cuối câu)', tip: 'Không đánh dấu thanh, đọc rất ngắn và nhẹ tùy theo âm đứng trước.' }
    ],
    initials: [
      { sym: 'b', sample: '爸爸', py: 'bàba', mean: 'bố', tip: 'Giống âm "p/b" không bật hơi của tiếng Việt (khép môi nhẹ, không phả hơi mạnh).' },
      { sym: 'p', sample: '朋友', py: 'péngyou', mean: 'bạn bè', tip: 'Bật hơi mạnh từ hai môi (đặt tờ giấy trước miệng sẽ thấy bay).' },
      { sym: 'm', sample: '妈妈', py: 'māma', mean: 'mẹ', tip: 'Đọc giống chữ "m" tiếng Việt.' },
      { sym: 'f', sample: '饭', py: 'fàn', mean: 'cơm', tip: 'Đọc giống chữ "ph" tiếng Việt.' },
      { sym: 'd', sample: '大', py: 'dà', mean: 'to, lớn', tip: 'Giống chữ "t" tiếng Việt, KHÔNG bật hơi.' },
      { sym: 't', sample: '他', py: 'tā', mean: 'anh ấy', tip: 'Giống chữ "th" tiếng Việt, có bật hơi rõ.' },
      { sym: 'n', sample: '你', py: 'nǐ', mean: 'bạn', tip: 'Đọc giống "n" tiếng Việt.' },
      { sym: 'l', sample: '来', py: 'lái', mean: 'đến', tip: 'Đọc giống "l" tiếng Việt.' },
      { sym: 'g', sample: '哥哥', py: 'gēge', mean: 'anh trai', tip: 'Giống chữ "c/k" tiếng Việt (không bật hơi).' },
      { sym: 'k', sample: '看', py: 'kàn', mean: 'nhìn, xem', tip: 'Giống "kh" tiếng Việt nhưng bật hơi mạnh từ cuống họng.' },
      { sym: 'h', sample: '好', py: 'hǎo', mean: 'tốt, khỏe', tip: 'Giữa "h" và "kh" nhẹ của tiếng Việt.' },
      { sym: 'j', sample: '家', py: 'jiā', mean: 'nhà', tip: 'Mặt lưỡi áp vòm trên, giống "ch" cười nhẹ, KHÔNG bật hơi.' },
      { sym: 'q', sample: '去', py: 'qù', mean: 'đi', tip: 'Giống "j" nhưng BẬT HƠI mạnh (gần "ch" bật hơi).' },
      { sym: 'x', sample: '谢', py: 'xiè', mean: 'cảm ơn', tip: 'Đầu lưỡi thấp, giống "x" nhẹ kéo mép miệng.' },
      { sym: 'zh', sample: '中国', py: 'Zhōngguó', mean: 'Trung Quốc', tip: 'Uốn đầu lưỡi lên vòm cứng, không bật hơi (gần "tr").' },
      { sym: 'ch', sample: '吃', py: 'chī', mean: 'ăn', tip: 'Uốn đầu lưỡi như "zh" nhưng BẬT HƠI mạnh.' },
      { sym: 'sh', sample: '书', py: 'shū', mean: 'sách', tip: 'Uốn đầu lưỡi lên trên giống "s" nặng tiếng Việt.' },
      { sym: 'r', sample: '人', py: 'rén', mean: 'người', tip: 'Uốn đầu lưỡi, rung nhẹ dây thanh (giống "r" nhẹ pha "d").' },
      { sym: 'z', sample: '在', py: 'zài', mean: 'ở', tip: 'Đầu lưỡi sau răng trên, không bật hơi (gần "ch/ts").' },
      { sym: 'c', sample: '菜', py: 'cài', mean: 'món ăn, rau', tip: 'Giống "z" nhưng BẬT HƠI mạnh xì qua khe răng.' },
      { sym: 's', sample: '三', py: 'sān', mean: 'số 3', tip: 'Đọc giống "x" thẳng lưỡi tiếng Việt.' }
    ],
    finals: [
      { sym: 'a', sample: '爸', py: 'bà', mean: 'bố', tip: 'Mở miệng rộng như "a" tiếng Việt.' },
      { sym: 'o', sample: '我', py: 'wǒ', mean: 'tôi', tip: 'Tròn môi hơi lướt "ua/uô".' },
      { sym: 'e', sample: '喝', py: 'hē', mean: 'uống', tip: 'Gần giống âm "ưa/ơ" tiếng Việt, hơi kéo về sau họng.' },
      { sym: 'i', sample: '你', py: 'nǐ', mean: 'bạn', tip: 'Thường giống "i", riêng sau z/c/s/zh/ch/sh/r đọc âm "ư" câm ngắn.' },
      { sym: 'u', sample: '书', py: 'shū', mean: 'sách', tip: 'Tròn môi chặt như "u" tiếng Việt.' },
      { sym: 'ü', sample: '女', py: 'nǚ', mean: 'nữ', tip: 'Đọc "i" nhưng giữ môi tròn như đang huýt sáo.' },
      { sym: 'ai', sample: '来', py: 'lái', mean: 'đến', tip: 'Giống "ai" tiếng Việt.' },
      { sym: 'ei', sample: '杯', py: 'bēi', mean: 'cốc', tip: 'Giống "ây/êi" tiếng Việt.' },
      { sym: 'ao', sample: '好', py: 'hǎo', mean: 'tốt', tip: 'Giống "ao" tiếng Việt.' },
      { sym: 'ou', sample: '口', py: 'kǒu', mean: 'miệng / nhân khẩu', tip: 'Giống "âu" tiếng Việt.' },
      { sym: 'an', sample: '饭', py: 'fàn', mean: 'cơm', tip: 'Đầu lưỡi chạm lợi trên như "an".' },
      { sym: 'en', sample: '人', py: 'rén', mean: 'người', tip: 'Gần giống "ân" tiếng Việt.' },
      { sym: 'ang', sample: '忙', py: 'máng', mean: 'bận', tip: 'Ngân mũi sau như "ang" kéo sâu.' },
      { sym: 'eng', sample: '朋友', py: 'péngyou', mean: 'bạn bè', tip: 'Gần giống "âng/ơng".' },
      { sym: 'ing', sample: '请', py: 'qǐng', mean: 'xin mời', tip: 'Đọc như "i-âng" lướt nhanh.' },
      { sym: 'ong', sample: '中', py: 'zhōng', mean: 'giữa, Trung', tip: 'Tròn môi như "ung" tiếng Việt.' },
      { sym: 'ie', sample: '谢', py: 'xiè', mean: 'cảm ơn', tip: 'Đọc gần "i-e/iê".' },
      { sym: 'uo', sample: '国', py: 'guó', mean: 'quốc gia', tip: 'Đọc gần "ua/uô".' },
      { sym: 'ian', sample: '天', py: 'tiān', mean: 'ngày, trời', tip: 'Đọc gần "iên" chứ không phải "i-an".' },
      { sym: 'uan', sample: '越南', py: 'Yuènán', mean: 'Việt Nam', tip: 'Đọc lướt "u-an", riêng sau j/q/x đọc "uyên".' },
      { sym: 'iao', sample: '叫', py: 'jiào', mean: 'tên là', tip: 'Đọc lướt "i-eo/i-ao".' }
    ],
    sandhi: [
      { title: 'Hai thanh 3 đi liền nhau', desc: 'Chữ đầu đọc thành thanh 2. Ví dụ: 你好 (nǐ + hǎo) → đọc là ní hǎo.' },
      { title: 'Biến điệu của 不 (bù)', desc: 'Trước thanh 4 đọc thành bú (thanh 2). Ví dụ: 不是 (bú shì), 不客气 (bú kèqi).' },
      { title: 'Biến điệu của 一 (yī)', desc: 'Trước thanh 4 đọc yí (一个 yí gè); trước thanh 1/2/3 đọc yì (一天 yì tiān).' }
    ]
  };

  global.ZH_DATA = {
    stages: ZH_STAGES,
    lessons: ZH_LESSONS,
    flashcards: ZH_FLASHCARDS,
    shadowing: ZH_SHADOWING,
    pinyin: ZH_PINYIN
  };
})(window);
