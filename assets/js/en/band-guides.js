/* =====================================================================
       13. PHÍM TẮT TIỆN DỤNG & KHỞI CHẠY AN TOÀN
    ===================================================================== */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('confirm-modal').classList.contains('hidden')) closeConfirmModal();
        else if (!document.getElementById('edit-card-modal').classList.contains('hidden')) closeEditCardModal();
        else if (!document.getElementById('lesson-modal').classList.contains('hidden')) closeLessonModal();
        return;
      }
      const target = e.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
      if (['input', 'textarea', 'select', 'button', 'a'].includes(tag) || (target && target.isContentEditable)) return;
      const modalOpen = ['lesson-modal', 'edit-card-modal', 'confirm-modal'].some(id => {
        const modal = document.getElementById(id);
        return modal && !modal.classList.contains('hidden');
      });
      if (modalOpen) return;
      if (activeTab === 'flashcards' && fcView === 'study') {
        if (e.code === 'Space') {
          e.preventDefault();
          flipFlashcard();
        } else if (fcIsFlipped && e.key === '1') rateFlashcard('hard');
        else if (fcIsFlipped && e.key === '2') rateFlashcard('good');
        else if (fcIsFlipped && e.key === '3') rateFlashcard('easy');
        else if (e.key === 'ArrowRight') nextFlashcard();
        else if (e.key === 'ArrowLeft') prevFlashcard();
      }
    });

    /* =====================================================================
       IELTS PATH 3.0 — BAND LEARNING LAYERS
       Notes: these are learning guides and illustrative samples, not official
       scores. Band 6.5 is described as a learning target between public integer
       descriptors 6 and 7; IELTS does not publish a separate 6.5 descriptor.
    ===================================================================== */
    function getBandGroupFromStage(stage) {
      const n = Number(stage || 2);
      if (n <= 1) return 'foundation';
      if (n === 2) return 'band-4';
      if (n === 3) return 'band-5';
      return 'band-6';
    }

    function getBandRangeLabel(stage) {
      const group = getBandGroupFromStage(stage);
      return group === 'foundation' ? 'Nền tảng' :
        group === 'band-4' ? 'Band 4.0–4.5' :
        group === 'band-5' ? 'Band 5.0–5.5' : 'Band 6.0–6.5';
    }

    function setSpeakingBand(value) {
      if (!['4.0', '5.0', '6.0', '6.5'].includes(value)) return;
      spBandTarget = value;
      renderSpeakingBandPanel();
    }

    function setReadingBandFilter(value) {
      rdBandFilter = value;
      renderReadingPanel();
    }

    function setWritingBandFilter(value) {
      wrBandFilter = value;
      renderWritingPanel();
    }

    function setWritingExampleBand(value) {
      if (!['4.0', '5.0', '6.0', '6.5'].includes(value)) return;
      wrExampleBand = value;
      renderWritingBandGuide();
    }

    const SPEAKING_BAND_GUIDES = {
      '4.0': {
        title: 'Nói được ý cơ bản về chủ đề quen thuộc',
        summary: 'Mục tiêu là truyền đạt ý chính bằng câu đơn dễ hiểu. Cần giảm những khoảng dừng làm đứt mạch và tăng độ rõ của phát âm.',
        criteria: [
          ['Fluency & Coherence', 'Câu trả lời thường ngắn; có thể dừng lâu, lặp lại hoặc tự sửa. Nối ý còn đơn giản và đôi khi thiếu mạch lạc.'],
          ['Lexical Resource', 'Đủ từ cho chủ đề quen thuộc; dễ lặp từ hoặc dùng từ chưa đúng. Hầu như chưa diễn đạt lại linh hoạt.'],
          ['Grammar', 'Chủ yếu dùng câu đơn; câu ngắn có thể đúng nhưng lỗi xuất hiện thường xuyên khi cố nói câu dài.'],
          ['Pronunciation', 'Âm, trọng âm và nhịp câu chưa ổn định; phát âm sai có thể khiến người nghe phải cố gắng để hiểu.']
        ],
        focus: 'Tập trả lời trực tiếp 2–3 câu; ưu tiên câu đúng, âm cuối, trọng âm từ và nhịp cụm từ. Đừng cố nhồi idiom.'
      },
      '5.0': {
        title: 'Duy trì câu trả lời đơn giản và bắt đầu mở rộng',
        summary: 'Mục tiêu là duy trì cuộc nói chuyện về chủ đề quen thuộc, dùng từ đủ nghĩa và thử câu phức, nhưng cần kiểm soát sự ngập ngừng và lỗi.',
        criteria: [
          ['Fluency & Coherence', 'Thường duy trì được lượt nói nhưng còn dựa vào tốc độ chậm, lặp lại và tự sửa; từ nối có thể bị dùng quá nhiều.'],
          ['Lexical Resource', 'Có thể nói về chủ đề quen thuộc và một số chủ đề khác nhưng độ linh hoạt còn hạn chế; paraphrase chưa phải lúc nào cũng thành công.'],
          ['Grammar', 'Câu cơ bản tương đối có kiểm soát; câu phức còn ít, thường có lỗi hoặc phải diễn đạt lại.'],
          ['Pronunciation', 'Có một số đặc điểm phát âm rõ hơn, nhưng độ ổn định của trọng âm, nhịp và ngữ điệu còn dao động.']
        ],
        focus: 'Dùng khung Answer → Reason → Example. Mỗi câu trả lời nên có ít nhất một lý do cụ thể; luyện câu because/although/when nhưng phải đúng.'
      },
      '6.0': {
        title: 'Phát triển câu trả lời dài hơn, tương đối rõ nghĩa',
        summary: 'Mục tiêu là nói đủ dài về nhiều chủ đề, paraphrase được phần lớn ý và dùng câu đơn/câu phức. Lỗi vẫn có thể xuất hiện nhưng nhìn chung không cản trở giao tiếp.',
        criteria: [
          ['Fluency & Coherence', 'Có thể nói thành lượt dài; đôi lúc mất mạch do ngập ngừng, lặp hoặc tự sửa. Biết dùng nhiều cách nối ý nhưng đôi khi chưa tự nhiên.'],
          ['Lexical Resource', 'Có vốn từ đủ để thảo luận chủ đề ở mức tương đối chi tiết; đôi lúc chọn từ chưa phù hợp nhưng ý chính vẫn rõ; thường paraphrase được.'],
          ['Grammar', 'Kết hợp câu đơn và câu phức; độ linh hoạt chưa đều. Lỗi trong cấu trúc phức có thể thường xuyên nhưng ít khi làm người nghe không hiểu.'],
          ['Pronunciation', 'Có sử dụng nhiều đặc điểm ngữ âm; kiểm soát chưa đồng đều. Nhìn chung có thể hiểu mà không cần nỗ lực quá nhiều.']
        ],
        focus: 'Phát triển ý theo chuỗi Reason → Explanation → Example → Result. Ghi âm để tìm lỗi lặp lại, không chỉ đếm tốc độ nói.'
      },
      '6.5': {
        title: 'Tiến gần mô tả band 7 ở một số mặt, đồng thời giữ ổn định nền band 6',
        summary: 'Đây là mục tiêu học tập nội suy giữa mô tả công khai band 6 và 7, không phải bộ tiêu chí IELTS độc lập. Cần nâng sự ổn định và tính linh hoạt trên cả bốn tiêu chí.',
        criteria: [
          ['Fluency & Coherence', 'Duy trì lượt nói dài với ít đoạn đứt mạch hơn; phát triển chủ đề có trình tự và dùng discourse markers linh hoạt hơn.'],
          ['Lexical Resource', 'Chọn từ và collocation chính xác hơn; diễn đạt lại tự nhiên; chỉ dùng từ ít gặp/idiom khi phù hợp, không gượng ép.'],
          ['Grammar', 'Dùng đa dạng cấu trúc với kiểm soát tốt hơn; tăng số câu chính xác, giảm lỗi lặp lại ở cấu trúc quen thuộc.'],
          ['Pronunciation', 'Duy trì rõ âm, trọng âm, nhịp và ngữ điệu ổn định hơn trong cả câu dài; ưu tiên khả năng dễ hiểu, không phải bắt chước một accent.']
        ],
        focus: 'Tập trung sửa lỗi có hệ thống: ghi lại 3 lỗi lặp lại sau mỗi lần nói, luyện lại câu có lỗi và kiểm tra độ rõ khi nói tự nhiên.'
      }
    };

    const SPEAKING_BAND_SAMPLES = {
      1: {
        question: 'Do you enjoy studying in the morning?',
        4.0: 'Yes, I do. I like the morning because it is quiet. I can read my books and remember some new words.',
        5.0: 'Yes, I prefer studying in the morning because I feel more awake. My house is usually quiet, so I can concentrate better. I sometimes review vocabulary before class.',
        6.0: 'Yes, I tend to study in the morning, mainly because I feel refreshed after a good night’s sleep. Since there are fewer distractions at that time, I can focus on difficult tasks and remember new vocabulary more easily.',
        6.5: 'Generally, I prefer early-morning study sessions. I find it easier to concentrate before the day becomes busy, and I can deal with demanding tasks while my mind feels fresh. That said, I still do a short vocabulary review in the evening when my schedule allows.'
      },
      2: {
        question: 'Describe a useful skill you learned.',
        4.0: 'A useful skill I learned is cooking. I learned it from my mother at home. At first, it was difficult because I did not know how to use the ingredients. I practised many times. Now I can cook simple meals for myself. I think this skill is useful because I can save money and look after myself.',
        5.0: 'One useful skill I have learned is cooking. I started learning it at home by watching my mother prepare meals. In the beginning, I sometimes added too much salt or cooked things for too long. However, after practising regularly, I became more confident. I can now prepare a few simple dishes. This is useful because it saves money and helps me become more independent.',
        6.0: 'A practical skill I have developed is cooking basic meals. I learned it from my mother, who showed me how to prepare ingredients and manage cooking time. It took a while to become confident because I had to learn how different ingredients behave when they are heated. I gradually improved by following simple recipes and correcting my mistakes. These days, I can prepare several meals without much help. The skill is useful because it gives me more control over what I eat, saves money and makes daily life easier.',
        6.5: 'A skill that has proved particularly useful is preparing simple, balanced meals. I picked it up at home by observing my mother and then experimenting with recipes myself. Initially, I found it difficult to coordinate several steps at once, especially when timing mattered. Through repeated practice, I learned to prepare ingredients in advance and adjust seasoning gradually. I can now cook a range of everyday dishes with little assistance. Beyond saving money, the skill has made me more independent and more aware of what I eat.'
      },
      3: {
        question: 'Do you think technology has changed the way people learn?',
        4.0: 'Yes, I think so. People can study online now. They can watch videos and use apps. It is easier than before, but some people still need teachers.',
        5.0: 'Yes, technology has changed learning because students can find information quickly and study at home. For example, they can watch lessons online when they have free time. However, they may become distracted by social media.',
        6.0: 'Definitely. Digital tools have made learning more flexible because students can access lessons, dictionaries and practice materials from almost anywhere. They can also review difficult topics at their own pace. However, technology does not automatically improve learning; students still need guidance and self-discipline.',
        6.5: 'Yes, considerably. Technology has widened access to educational resources and allows learners to study at a pace that suits them. For instance, recorded lessons can be revisited whenever a concept is unclear. Nevertheless, access to information is not the same as understanding it, so effective learning still depends on guidance, active practice and the ability to evaluate online material.'
      }
    };

    function renderSpeakingBandPanel() {
      const host = document.getElementById('sp-band-panel');
      const select = document.getElementById('sp-band-select');
      if (!host || !select) return;
      select.value = spBandTarget;
      const guide = SPEAKING_BAND_GUIDES[spBandTarget] || SPEAKING_BAND_GUIDES['6.0'];
      const sampleSet = SPEAKING_BAND_SAMPLES[spPart] || SPEAKING_BAND_SAMPLES[1];
      host.innerHTML = `
        <div class="rounded-xl bg-indigo-50 dark:bg-indigo-950/35 p-3.5 space-y-1">
          <div class="flex flex-wrap items-center gap-2"><span class="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold">Band ${escapeHtml(spBandTarget)} • mục tiêu luyện tập</span><strong class="text-sm text-slate-900 dark:text-white">${escapeHtml(guide.title)}</strong></div>
          <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">${escapeHtml(guide.summary)}</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${guide.criteria.map(([name,desc]) => `<div class="rounded-xl border border-slate-200 dark:border-slate-700 p-3"><div class="text-xs font-bold text-indigo-700 dark:text-indigo-300">${escapeHtml(name)}</div><p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">${escapeHtml(desc)}</p></div>`).join('')}
        </div>
        <div class="rounded-xl border border-emerald-200 dark:border-emerald-900/70 p-3.5 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-xs text-emerald-700 dark:text-emerald-300">Câu trả lời minh họa cho Band ${escapeHtml(spBandTarget)}</strong><span class="text-[10px] text-slate-400">Part ${spPart}</span></div>
          <p class="text-xs font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(sampleSet.question)}</p>
          <p class="text-sm leading-relaxed text-slate-700 dark:text-slate-200">${escapeHtml(sampleSet[spBandTarget])}</p>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Gợi ý luyện tập: ${escapeHtml(guide.focus)}</p>
        </div>
        <p class="text-[10px] text-slate-500 dark:text-slate-400">Lưu ý: câu mẫu chỉ minh họa cách phát triển ngôn ngữ ở các mức khác nhau, không phải câu trả lời đã được giám khảo chấm band. Điểm Speaking đánh giá toàn bộ phần thi theo cả bốn tiêu chí; công cụ nhận diện giọng nói của web không thể chấm chính xác Pronunciation.</p>
      `;
    }

    const READING_BAND_GUIDES = {
      foundation: {
        title: 'Nền tảng đọc hiểu',
        goal: 'Nắm nghĩa câu đơn, xác định chủ thể – hành động – thời gian và tìm thông tin được nêu trực tiếp.',
        methods: ['Đọc câu hỏi trước để biết cần tìm thông tin gì.', 'Gạch từ khóa, sau đó tìm từ đồng nghĩa đơn giản trong bài.', 'Không dùng kiến thức bên ngoài để tự suy ra đáp án.', 'Với True / False / Not Given: phân biệt thông tin trái ngược với thông tin không được đề cập.']
      },
      'band-4': {
        title: 'Mục tiêu luyện tập Band 4.0–4.5',
        goal: 'Đọc lấy ý chính và chi tiết rõ ràng; hiểu câu đơn và nhận diện paraphrase ở mức cơ bản.',
        methods: ['Skim tiêu đề và câu đầu mỗi đoạn để đoán chủ đề.', 'Scan tên riêng, con số, mốc thời gian và danh từ chính.', 'Đối chiếu cả câu chứa bằng chứng, không chọn chỉ vì thấy một từ giống câu hỏi.', 'Phân biệt FALSE (bài nói ngược lại) với NOT GIVEN (bài không xác nhận cũng không phủ định).']
      },
      'band-5': {
        title: 'Mục tiêu luyện tập Band 5.0–5.5',
        goal: 'Theo dõi ý chính của đoạn, xử lý paraphrase rõ hơn và kết hợp nhiều câu làm bằng chứng.',
        methods: ['Tìm từ đồng nghĩa, đổi loại từ và diễn đạt lại thay vì tìm đúng nguyên văn.', 'Đọc câu trước và sau vị trí chứa từ khóa để hiểu phạm vi thông tin.', 'Với Matching Headings, chọn ý bao quát cả đoạn, không chọn chi tiết nổi bật nhất.', 'Ghi lại lý do sai: bỏ sót phủ định, nhầm đối tượng, nhầm thời gian hay suy luận quá mức.']
      },
      'band-6': {
        title: 'Mục tiêu luyện tập Band 6.0–6.5',
        goal: 'Đọc văn bản học thuật dài hơn, theo dõi lập luận và xử lý thông tin được diễn đạt gián tiếp.',
        methods: ['Xác định vai trò từng đoạn: luận điểm, bằng chứng, phản biện hay ví dụ.', 'Theo dõi đại từ tham chiếu và từ nối để không mất mạch lập luận.', 'Với Matching Information, tìm đúng chi tiết được hỏi thay vì chỉ chọn đoạn cùng chủ đề.', 'Quản lý thời gian theo số câu và độ dài passage; cuối bài kiểm tra lại chính tả ở dạng điền từ.']
      }
    };

    function renderReadingBandGuide() {
      const host = document.getElementById('rd-band-guide');
      if (!host) return;
      const guide = READING_BAND_GUIDES[rdBandFilter] || {
        title: 'Chọn mức luyện tập',
        goal: 'Các bài đọc được nhóm theo độ dài, độ phức tạp ngôn ngữ và kỹ năng trọng tâm; nhóm band chỉ là mục tiêu luyện tập.',
        methods: ['Chọn mức phù hợp với khả năng hiện tại.', 'Đọc bằng chứng trong passage trước khi xem giải thích.', 'Ghi lại dạng câu hỏi thường sai và nguyên nhân.', 'Không quy đổi điểm một bài mini thành band Reading.']
      };
      const counts = rdBandFilter === 'all' ? getAllReadings().length : getAllReadings().filter(r => getBandGroupFromStage(r.stage) === rdBandFilter).length;
      host.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="text-sm font-bold text-indigo-800 dark:text-indigo-200">${escapeHtml(guide.title)}</h3><span class="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">${counts} bài trong bộ lọc</span></div>
        <p class="text-xs leading-relaxed text-slate-700 dark:text-slate-300">${escapeHtml(guide.goal)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">${guide.methods.map((m,i)=>`<div class="flex gap-2 text-xs text-slate-600 dark:text-slate-300"><span class="font-bold text-indigo-600 dark:text-indigo-400">${i+1}.</span><span>${escapeHtml(m)}</span></div>`).join('')}</div>
        <p class="text-[10px] text-slate-500 dark:text-slate-400">Đây là nhóm độ khó để chọn tài liệu, không phải dự đoán band của bạn. Một bài đọc ngắn hoặc vài câu hỏi không đủ để suy ra band IELTS. Bài thi Academic Reading hoàn chỉnh có 3 passages, 40 câu và 60 phút.</p>
      `;
    }

    const WRITING_BAND_GUIDES = {
      '4.0': {
        title: 'Band 4.0 – Ưu tiên trả lời đúng trọng tâm bằng câu rõ nghĩa',
        criteria: [
          ['Task Achievement / Response','Có thể bỏ sót một phần đề; ý chính còn đơn giản, lặp lại hoặc chưa được hỗ trợ đầy đủ.'],
          ['Coherence & Cohesion','Có ý nhưng sắp xếp và tiến triển chưa rõ; liên kết giữa câu còn hạn chế.'],
          ['Lexical Resource','Vốn từ cơ bản, lặp từ và có lựa chọn từ chưa phù hợp.'],
          ['Grammar Range & Accuracy','Chủ yếu dùng cấu trúc đơn giản; lỗi ngữ pháp và dấu câu xuất hiện thường xuyên.']
        ],
        advice: 'Trước tiên hãy phân tích đề, viết câu trả lời trực tiếp và đảm bảo mỗi câu đều góp phần trả lời câu hỏi.'
      },
      '5.0': {
        title: 'Band 5.0 – Trả lời được đề nhưng cần phát triển và kiểm soát tốt hơn',
        criteria: [
          ['Task Achievement / Response','Đáp ứng nhìn chung yêu cầu đề nhưng một số điểm có thể chưa phát triển đủ hoặc còn chung chung.'],
          ['Coherence & Cohesion','Có tổ chức đoạn nhưng tiến triển ý chưa luôn rõ; từ nối có thể lặp hoặc dùng chưa tự nhiên.'],
          ['Lexical Resource','Đủ từ để diễn đạt chủ đề nhưng phạm vi còn hạn chế; paraphrase và collocation chưa ổn định.'],
          ['Grammar Range & Accuracy','Câu cơ bản có thể kiểm soát tương đối; cấu trúc phức còn ít và thường mắc lỗi.']
        ],
        advice: 'Phát triển mỗi luận điểm theo Point → Explain → Example; ưu tiên dùng từ đúng ngữ cảnh thay vì thay bằng từ khó.'
      },
      '6.0': {
        title: 'Band 6.0 – Có lập trường/overview rõ và phát triển ý tương đối phù hợp',
        criteria: [
          ['Task Achievement / Response','Đáp ứng các phần chính của đề; có overview phù hợp ở Task 1 hoặc lập trường liên quan ở Task 2, dù phát triển có thể chưa đều.'],
          ['Coherence & Cohesion','Có tiến triển tổng thể rõ; tổ chức đoạn tương đối hợp lý nhưng liên kết đôi lúc máy móc hoặc thiếu chính xác.'],
          ['Lexical Resource','Vốn từ đủ để diễn đạt; có thể xuất hiện từ dùng chưa chuẩn nhưng ý nhìn chung rõ.'],
          ['Grammar Range & Accuracy','Kết hợp câu đơn và phức; lỗi trong cấu trúc phức còn xảy ra nhưng thường không cản trở hiểu nghĩa.']
        ],
        advice: 'Tăng độ cụ thể của ví dụ, kiểm tra xem mỗi đoạn có một trọng tâm rõ và sử dụng câu phức có kiểm soát.'
      },
      '6.5': {
        title: 'Band 6.5 – Mục tiêu học tập giữa mô tả công khai band 6 và 7',
        criteria: [
          ['Task Achievement / Response','Bao quát các phần của đề rõ hơn, chọn thông tin/luận điểm có trọng tâm và hỗ trợ cụ thể hơn.'],
          ['Coherence & Cohesion','Sắp xếp ý theo trình tự logic hơn; dùng tham chiếu và từ nối linh hoạt, giảm liên kết máy móc.'],
          ['Lexical Resource','Tăng độ chính xác, phạm vi và khả năng dùng collocation; có thể dùng từ ít gặp khi thật sự phù hợp.'],
          ['Grammar Range & Accuracy','Đa dạng cấu trúc với kiểm soát tốt hơn; tăng tỷ lệ câu chính xác và giảm lỗi lặp.']
        ],
        advice: 'Tập trung vào độ chính xác và chiều sâu lập luận. Không cần cố nhồi idiom hoặc từ hiếm; mọi lựa chọn phải phục vụ ý nghĩa.'
      }
    };

    const WRITING_BAND_SAMPLES = {
      '4.0': 'I think online learning is good. Students can study at home and save time. They can watch lessons on a computer. However, some students do not have good internet. I think online learning is useful, but studying in a classroom is also good.',
      '5.0': 'I believe online learning has several benefits because students can study from home and save travelling time. For example, they can watch a lesson again if they do not understand it. However, it may be difficult for people who have an unreliable internet connection. Therefore, online learning is useful, although it may not suit everyone.',
      '6.0': 'Online learning can make education more accessible because students are able to attend lessons without travelling. This is particularly helpful for people who live far from schools or have busy schedules. However, its effectiveness depends on reliable internet access and learners’ ability to manage their time. For this reason, I believe online courses should complement rather than completely replace classroom teaching.',
      '6.5': 'Online learning offers a practical way to widen access to education, particularly for learners who live far from teaching centres or have competing responsibilities. Nevertheless, convenience alone does not guarantee effective learning: students also need reliable technology, regular feedback and opportunities to interact. In my view, digital courses work best as part of a blended system, rather than as a universal replacement for face-to-face teaching.'
    };

    function renderWritingBandGuide() {
      const host = document.getElementById('wr-band-guide');
      if (!host) return;
      const guide = WRITING_BAND_GUIDES[wrExampleBand] || WRITING_BAND_GUIDES['6.0'];
      const count = wrBandFilter === 'all' ? DEFAULT_WRITING.length : DEFAULT_WRITING.filter(w => getBandGroupFromStage(w.stage) === wrBandFilter).length;
      host.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div><h3 class="text-sm font-bold text-violet-800 dark:text-violet-200">Phân tầng tiêu chí Writing</h3><p class="text-[11px] text-slate-600 dark:text-slate-300 mt-1">${count} bài viết trong bộ lọc hiện tại • Mục tiêu theo chặng không phải band được chấm.</p></div>
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Xem ví dụ mức <select id="wr-example-band" onchange="setWritingExampleBand(this.value)" class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm font-bold"><option>4.0</option><option>5.0</option><option>6.0</option><option>6.5</option></select></label>
        </div>
        <div class="rounded-xl bg-white/80 dark:bg-slate-900/70 p-3"><strong class="text-xs text-violet-700 dark:text-violet-300">${escapeHtml(guide.title)}</strong><div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">${guide.criteria.map(([name,desc])=>`<div class="text-xs"><strong class="text-slate-800 dark:text-slate-100">${escapeHtml(name)}</strong><p class="mt-0.5 text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(desc)}</p></div>`).join('')}</div><p class="mt-2 text-xs text-slate-600 dark:text-slate-300"><strong>Việc nên làm:</strong> ${escapeHtml(guide.advice)}</p></div>
        <div class="rounded-xl border border-violet-200 dark:border-violet-900/60 p-3 space-y-2"><div class="text-xs font-bold text-violet-700 dark:text-violet-300">Đoạn minh họa theo mức Band ${escapeHtml(wrExampleBand)}</div><p class="text-[11px] text-slate-500 dark:text-slate-400">Đề chung: “Some people believe students should study online rather than attend classes in person. To what extent do you agree or disagree?”</p><p class="text-sm leading-relaxed text-slate-700 dark:text-slate-200">${escapeHtml(WRITING_BAND_SAMPLES[wrExampleBand])}</p><p class="text-[10px] text-slate-500 dark:text-slate-400">Đây là đoạn minh họa để so sánh cách diễn đạt và phát triển ý, không phải bài Task 2 hoàn chỉnh 250 từ và không phải bài đã được giám khảo xác nhận band.</p></div>
        <p class="text-[10px] text-slate-500 dark:text-slate-400">Chuẩn thi Academic: Task 1 tối thiểu 150 từ (khoảng 20 phút), Task 2 tối thiểu 250 từ (khoảng 40 phút); Task 2 có trọng số gấp đôi Task 1. Các bài ngắn trong kho được giữ lại như bài luyện kỹ năng, không được coi là full test.</p>
      `;
      const select = document.getElementById('wr-example-band');
      if (select) select.value = wrExampleBand;
    }
