/*
 * HSK Path — Interactive Mandarin Pinyin chart
 * Inventory: 411 standard/common syllable spellings (407 base + dia, tei, zhei, kei), grouped by initial.
 * The chart lists toneless syllables; tone variants are offered as pronunciation practice.
 */
(function (global) {
  'use strict';

  if (global.__ZH_PINYIN_CHART_INIT__) return;
  global.__ZH_PINYIN_CHART_INIT__ = true;

  const ROWS = [
    { initial: '∅', label: 'Không có thanh mẫu', syllables: 'a o e ai ei ao ou an en ang eng er yi ya yo ye yao you yan yin yang ying yong wu wa wo wai wei wan wen wang weng yu yue yuan yun' },
    { initial: 'b', label: 'b', syllables: 'ba bo bai bei bao ban ben bang beng bi bie biao bian bin bing bu' },
    { initial: 'p', label: 'p', syllables: 'pa po pai pei pao pou pan pen pang peng pi pie piao pian pin ping pu' },
    { initial: 'm', label: 'm', syllables: 'ma mo me mai mei mao mou man men mang meng mi mie miao miu mian min ming mu' },
    { initial: 'f', label: 'f', syllables: 'fa fo fei fou fan fen fang feng fu' },
    { initial: 'd', label: 'd', syllables: 'da de dai dei dao dou dan den dang deng dong di dia die diao diu dian ding du duo dui duan dun' },
    { initial: 't', label: 't', syllables: 'ta te tai tao tou tan tang teng tong ti tie tiao tian ting tu tuo tui tuan tun tei' },
    { initial: 'n', label: 'n', syllables: 'na ne nai nei nao nou nan nen nang neng nong ni nie niao niu nian nin niang ning nu nuo nuan nun nü nüe' },
    { initial: 'l', label: 'l', syllables: 'la lo le lai lei lao lou lan lang leng long li lia lie liao liu lian lin liang ling lu luo luan lun lü lüe' },
    { initial: 'z', label: 'z', syllables: 'zi za ze zai zei zao zou zan zen zang zeng zong zu zuo zui zuan zun' },
    { initial: 'c', label: 'c', syllables: 'ci ca ce cai cao cou can cen cang ceng cong cu cuo cui cuan cun' },
    { initial: 's', label: 's', syllables: 'si sa se sai sao sou san sen sang seng song su suo sui suan sun' },
    { initial: 'zh', label: 'zh', syllables: 'zhi zha zhe zhei zhai zhao zhou zhan zhen zhang zheng zhong zhu zhua zhuo zhuai zhui zhuan zhun zhuang' },
    { initial: 'ch', label: 'ch', syllables: 'chi cha che chai chao chou chan chen chang cheng chong chu chua chuo chuai chui chuan chun chuang' },
    { initial: 'sh', label: 'sh', syllables: 'shi sha she shai shei shao shou shan shen shang sheng shu shua shuo shuai shui shuan shun shuang' },
    { initial: 'r', label: 'r', syllables: 'ri re rao rou ran ren rang reng rong ru ruo rui ruan run' },
    { initial: 'j', label: 'j', syllables: 'ji jia jie jiao jiu jian jin jiang jing jiong ju jue juan jun' },
    { initial: 'q', label: 'q', syllables: 'qi qia qie qiao qiu qian qin qiang qing qiong qu que quan qun' },
    { initial: 'x', label: 'x', syllables: 'xi xia xie xiao xiu xian xin xiang xing xiong xu xue xuan xun' },
    { initial: 'g', label: 'g', syllables: 'ga ge gai gei gao gou gan gen gang geng gong gu gua guo guai gui guan gun guang' },
    { initial: 'k', label: 'k', syllables: 'ka ke kai kei kao kou kan ken kang keng kong ku kua kuo kuai kui kuan kun kuang' },
    { initial: 'h', label: 'h', syllables: 'ha he hai hei hao hou han hen hang heng hong hu hua huo huai hui huan hun huang' }
  ];

  const FINAL_GROUPS = [
    { label: 'Nhóm a', finals: ['a', 'ai', 'ao', 'an', 'ang'] },
    { label: 'Nhóm o', finals: ['o', 'ong', 'ou'] },
    { label: 'Nhóm e', finals: ['e', 'ei', 'en', 'eng', 'er'] },
    { label: 'Nhóm i', finals: ['i', 'ia', 'iao', 'ie', 'iu', 'ian', 'iang', 'in', 'ing', 'iong', 'i*'] },
    { label: 'Nhóm u', finals: ['u', 'ua', 'uo', 'ui', 'uai', 'uan', 'un', 'uang', 'ueng'] },
    { label: 'Nhóm ü', finals: ['ü', 'üe', 'üan', 'ün'] }
  ];
  const FINALS = FINAL_GROUPS.flatMap((group) => group.finals);
  const TOTAL = ROWS.reduce((sum, row) => sum + row.syllables.split(/\s+/).filter(Boolean).length, 0);

  const TONE_MARKS = {
    a: ['ā', 'á', 'ǎ', 'à'], e: ['ē', 'é', 'ě', 'è'], i: ['ī', 'í', 'ǐ', 'ì'],
    o: ['ō', 'ó', 'ǒ', 'ò'], u: ['ū', 'ú', 'ǔ', 'ù'], 'ü': ['ǖ', 'ǘ', 'ǚ', 'ǜ']
  };
  const TONE_NAMES = ['Thanh 1', 'Thanh 2', 'Thanh 3', 'Thanh 4'];

  /*
   * Web Speech thường không đọc dấu thanh Pinyin (ā/á/ǎ/à) một cách ổn định.
   * Vì vậy, âm thanh được phát bằng chữ Hán mẫu có cách đọc đúng thanh tương ứng.
   * null nghĩa là chưa có mẫu phổ thông đáng tin cậy cho thanh đó; nút sẽ bị khóa
   * thay vì phát một âm không đúng rồi khiến người học hiểu nhầm.
   */
  const TONE_AUDIO_EXAMPLES = {
    // --- Nhóm không thanh mẫu (∅) (36) ---
    a: ['阿', null, null, null],
    o: ['噢', null, null, null],
    e: [null, '鹅', null, '饿'],
    ai: ['哀', '癌', '矮', '爱'],
    ei: [null, null, null, null], // Thán từ (诶 ēi/éi/ěi/èi), dễ đọc lệch thanh
    ao: ['凹', '遨', '袄', '傲'],
    ou: ['欧', null, '偶', null],
    an: ['安', null, '俺', '暗'],
    en: ['恩', null, null, '摁'],
    ang: ['肮', '昂', null, '盎'],
    eng: [null, null, null, null], // Âm hiếm (嗯/ēng), không có mẫu TTS ổn định
    er: [null, '儿', '耳', '二'],
    yi: ['衣', '姨', '椅', '意'],
    ya: ['鸭', '牙', '雅', '亚'],
    yo: ['哟', null, null, null],
    ye: ['噎', '爷', '也', '夜'],
    yao: ['腰', '摇', '咬', '药'],
    you: ['优', '油', '有', '右'],
    yan: ['烟', '盐', '眼', '验'],
    yin: ['音', '银', '引', '印'],
    yang: ['央', '羊', '养', '样'],
    ying: ['英', '迎', '影', '硬'],
    yong: ['拥', null, '永', '用'],
    wu: ['屋', '无', '五', '雾'],
    wa: ['蛙', '娃', '瓦', '袜'],
    wo: ['窝', null, '我', '卧'],
    wai: ['歪', null, null, '外'],
    wei: ['微', '围', '伟', '位'],
    wan: ['弯', '完', '碗', '万'],
    wen: ['温', '文', '吻', '问'],
    wang: ['汪', '王', '网', '忘'],
    weng: ['翁', null, null, '瓮'],
    yu: ['迂', '鱼', '雨', '玉'],
    yue: ['约', null, null, '月'],
    yuan: ['冤', '元', '远', '院'],
    yun: [null, '云', '允', '运'],

    // --- Nhóm b (16) ---
    ba: ['八', '拔', '把', '爸'],
    bo: ['波', '脖', '跛', null],
    bai: ['掰', '白', '百', '拜'],
    bei: ['杯', null, '北', '被'],
    bao: ['包', '雹', '饱', '抱'],
    ban: ['班', null, '板', '半'],
    ben: ['奔', null, '本', '笨'],
    bang: ['帮', null, '榜', '棒'],
    beng: ['崩', '甭', null, '蹦'],
    bi: ['逼', '鼻', '笔', '币'],
    bie: ['憋', '别', null, null],
    biao: ['标', null, '表', null],
    bian: ['边', null, '贬', '变'],
    bin: ['宾', null, null, '鬓'],
    bing: ['冰', null, '饼', '病'],
    bu: [null, null, '补', '布'],

    // --- Nhóm p (17) ---
    pa: ['趴', '爬', null, '怕'],
    po: ['坡', '婆', '叵', '破'],
    pai: ['拍', '排', null, '派'],
    pei: ['胚', '陪', null, '配'],
    pao: ['抛', '袍', '跑', '炮'],
    pou: ['剖', null, null, null],
    pan: ['攀', '盘', null, '盼'],
    pen: ['喷', '盆', null, null],
    pang: ['乓', '旁', null, '胖'],
    peng: ['烹', '朋', '捧', '碰'],
    pi: ['批', '皮', '匹', '僻'],
    pie: ['瞥', null, null, null],
    piao: ['飘', '瓢', null, '票'],
    pian: ['篇', null, null, '骗'],
    pin: ['拼', '贫', '品', '聘'],
    ping: ['乒', '平', null, null],
    pu: ['扑', '葡', '普', '瀑'],

    // --- Nhóm m (19) ---
    ma: ['妈', '麻', '马', '骂'],
    mo: ['摸', '魔', null, '墨'],
    me: [null, null, null, null], // Chỉ dùng thanh nhẹ (么 me, cũng đọc yāo)
    mai: [null, '霾', '买', '卖'],
    mei: [null, '梅', '美', '妹'],
    mao: ['猫', '毛', '卯', '帽'],
    mou: [null, '谋', '某', null],
    man: [null, '瞒', '满', '慢'],
    men: [null, '门', null, '焖'],
    mang: [null, '忙', '蟒', null],
    meng: [null, '萌', '猛', '梦'],
    mi: ['咪', '迷', '米', '密'],
    mie: ['咩', null, null, '灭'],
    miao: ['喵', '苗', '秒', '妙'],
    miu: [null, null, null, '谬'],
    mian: [null, '棉', '免', '面'],
    min: [null, '民', '敏', null],
    ming: [null, '明', null, '命'],
    mu: [null, null, '母', '木'],

    // --- Nhóm f (9) ---
    fa: ['发', '罚', '法', null],
    fo: [null, '佛', null, null],
    fei: ['飞', '肥', '匪', '费'],
    fou: [null, null, '否', null],
    fan: ['翻', '烦', '反', '饭'],
    fen: ['芬', '坟', '粉', '份'],
    fang: ['方', '房', '访', '放'],
    feng: ['风', '逢', '讽', '奉'],
    fu: ['夫', '福', '府', '富'],

    // --- Nhóm d (23) ---
    da: ['搭', '达', '打', '大'],
    de: [null, '德', null, null],
    dai: ['呆', null, '歹', '带'],
    dei: [null, null, null, null], // 得 (děi) đa âm, TTS đứng riêng thường đọc dé
    dao: ['刀', null, '岛', '到'],
    dou: ['兜', null, '抖', '豆'],
    dan: ['丹', null, '胆', '蛋'],
    den: [null, null, null, '扽'],
    dang: ['当', null, '党', '荡'],
    deng: ['灯', null, '等', '凳'],
    dong: ['东', null, '懂', '洞'],
    di: ['低', '敌', '底', '弟'],
    dia: [null, null, '嗲', null],
    die: ['爹', '蝶', null, null],
    diao: ['雕', null, null, '钓'],
    diu: ['丢', null, null, null],
    dian: ['颠', null, '点', '电'],
    ding: ['盯', null, '顶', '定'],
    du: ['嘟', '读', '堵', '度'],
    duo: ['多', '夺', '朵', '剁'],
    dui: ['堆', null, null, '对'],
    duan: ['端', null, '短', '段'],
    dun: ['蹲', null, '盹', '顿'],

    // --- Nhóm t (20) ---
    ta: ['他', null, '塔', '榻'],
    te: [null, null, null, '特'],
    tai: ['胎', '台', null, '太'],
    tao: ['涛', '桃', '讨', '套'],
    tou: ['偷', '头', null, '透'],
    tan: ['贪', '谈', '坦', '探'],
    tang: ['汤', '糖', '躺', '烫'],
    teng: [null, '疼', null, null],
    tong: ['通', '同', '桶', '痛'],
    ti: ['梯', '题', '体', '替'],
    tie: ['贴', null, '铁', null],
    tiao: ['挑', '条', '窕', '跳'],
    tian: ['天', '田', '舔', null],
    ting: ['听', '停', '挺', null],
    tu: ['秃', '图', '土', '兔'],
    tuo: ['拖', '驼', '妥', '唾'],
    tui: ['推', '颓', '腿', '退'],
    tuan: ['湍', '团', null, null],
    tun: ['吞', '豚', null, null],
    tei: [null, null, null, null], // 忒 (tēi/tè) khẩu ngữ, TTS thường đọc tè

    // --- Nhóm n (25) ---
    na: [null, '拿', '哪', '纳'],
    ne: [null, null, null, '讷'],
    nai: [null, null, '奶', '耐'],
    nei: [null, null, '馁', '内'],
    nao: [null, '挠', '脑', '闹'],
    nou: [null, null, null, '耨'],
    nan: ['囡', '男', '腩', null],
    nen: [null, null, null, '嫩'],
    nang: [null, '囊', null, null],
    neng: [null, '能', null, null],
    nong: [null, '农', null, '弄'],
    ni: ['妮', '尼', '你', '逆'],
    nie: ['捏', null, null, '聂'],
    niao: [null, null, '鸟', '尿'],
    niu: ['妞', '牛', '纽', null],
    nian: ['蔫', '年', '碾', '念'],
    nin: [null, '您', null, null],
    niang: [null, '娘', null, '酿'],
    ning: [null, '凝', null, '泞'],
    nu: [null, '奴', '努', '怒'],
    nuo: [null, '挪', null, '诺'],
    nuan: [null, null, '暖', null],
    nun: [null, null, null, null], // Âm địa phương/hiếm, không có chữ phổ thông chuẩn
    nü: [null, null, '女', null],
    nüe: [null, null, null, '虐'],

    // --- Nhóm l (26) ---
    la: ['拉', null, null, '辣'],
    lo: [null, null, null, null], // Trợ từ thanh nhẹ (咯 lo), TTS dễ đọc lệch
    le: [null, null, null, '乐'],
    lai: [null, '来', null, '赖'],
    lei: [null, '雷', '蕾', '泪'],
    lao: ['捞', '劳', '老', '涝'],
    lou: [null, '楼', '篓', '漏'],
    lan: [null, '蓝', '懒', '烂'],
    lang: [null, '狼', '朗', '浪'],
    leng: [null, '棱', '冷', '愣'],
    long: [null, '龙', '拢', null],
    li: [null, '梨', '里', '力'],
    lia: [null, null, '俩', null],
    lie: [null, null, null, '烈'],
    liao: [null, '聊', null, '料'],
    liu: ['溜', '流', '柳', '六'],
    lian: [null, '连', '脸', '练'],
    lin: [null, '林', '凛', '吝'],
    liang: [null, '凉', '两', '亮'],
    ling: [null, '零', '领', '另'],
    lu: ['撸', '炉', '鲁', '路'],
    luo: [null, '萝', '裸', '洛'],
    luan: [null, '峦', '卵', '乱'],
    lun: [null, '轮', null, '论'],
    lü: [null, '驴', '旅', '律'],
    lüe: [null, null, null, '略'],

    // --- Nhóm z (17) ---
    zi: ['资', null, '紫', '字'],
    za: ['匝', '杂', null, null],
    ze: [null, '责', null, '仄'],
    zai: ['灾', null, '宰', '在'],
    zei: [null, '贼', null, null],
    zao: ['糟', '凿', '早', '造'],
    zou: ['邹', null, '走', '奏'],
    zan: ['簪', '咱', null, '赞'],
    zen: [null, null, '怎', null],
    zang: ['赃', null, null, '葬'],
    zeng: ['增', null, null, '赠'],
    zong: ['宗', null, '总', '纵'],
    zu: ['租', '足', '祖', null],
    zuo: [null, '昨', '左', '做'],
    zui: [null, null, '嘴', '醉'],
    zuan: ['钻', null, '纂', '攥'],
    zun: ['尊', null, null, null],

    // --- Nhóm c (16) ---
    ci: ['疵', '词', '此', '次'],
    ca: ['擦', null, null, null],
    ce: [null, null, null, '策'],
    cai: ['猜', '才', '彩', '菜'],
    cao: ['操', '槽', '草', null],
    cou: [null, null, null, '凑'],
    can: ['餐', '残', '惨', '灿'],
    cen: [null, '岑', null, null],
    cang: ['仓', '藏', null, null],
    ceng: [null, '层', null, '蹭'],
    cong: ['葱', '从', null, null],
    cu: ['粗', null, null, '醋'],
    cuo: ['搓', '痤', null, '错'],
    cui: ['催', null, '璀', '脆'],
    cuan: ['蹿', null, null, '窜'],
    cun: ['村', '存', '忖', '寸'],

    // --- Nhóm s (16) ---
    si: ['丝', null, '死', '四'],
    sa: ['仨', null, '洒', '萨'],
    se: [null, null, null, '色'],
    sai: ['腮', null, null, '赛'],
    sao: ['骚', null, '嫂', null],
    sou: ['搜', null, '叟', '嗽'],
    san: ['三', null, '伞', '散'],
    sen: ['森', null, null, null],
    sang: ['桑', null, '嗓', null],
    seng: ['僧', null, null, null],
    song: ['松', null, '耸', '送'],
    su: ['苏', '俗', null, '素'],
    suo: ['缩', null, '所', null],
    sui: ['虽', '随', '髓', '岁'],
    suan: ['酸', null, null, '算'],
    sun: ['孙', null, '损', null],

    // --- Nhóm zh (20) ---
    zhi: ['知', '直', '纸', '志'],
    zha: ['渣', '闸', '眨', '榨'],
    zhe: ['遮', '折', '者', '这'],
    zhei: [null, null, null, null], // Khẩu ngữ của 这, TTS đứng riêng luôn đọc zhè
    zhai: ['摘', '宅', '窄', '债'],
    zhao: ['招', '睡着', '找', '照'],
    zhou: ['周', '轴', '肘', '咒'],
    zhan: ['沾', null, '展', '站'],
    zhen: ['真', null, '枕', '阵'],
    zhang: ['章', null, '掌', '账'],
    zheng: ['争', null, '整', '正'],
    zhong: ['中', null, '肿', '众'],
    zhu: ['猪', '竹', '煮', '住'],
    zhua: ['抓', null, null, null],
    zhuo: ['桌', '浊', null, null],
    zhuai: [null, null, null, null], // 拽 (zhuāi/zhuài/yè) đa âm, dễ đọc lệch
    zhui: ['追', null, null, '坠'],
    zhuan: ['专', null, null, '赚'],
    zhun: ['谆', null, '准', null],
    zhuang: ['装', null, null, '撞'],

    // --- Nhóm ch (19) ---
    chi: ['吃', '迟', '尺', '翅'],
    cha: ['插', '茶', null, '岔'],
    che: ['车', null, '扯', '撤'],
    chai: ['拆', '柴', null, null],
    chao: ['超', '潮', '炒', null],
    chou: ['抽', '愁', '丑', '臭'],
    chan: ['搀', '馋', '产', '忏'],
    chen: ['嗔', '尘', null, '衬'],
    chang: ['昌', '常', '厂', '唱'],
    cheng: ['撑', '成', '逞', '秤'],
    chong: ['充', '虫', '宠', null],
    chu: ['初', '厨', '楚', '触'],
    chua: [null, null, null, null], // Từ tượng thanh hiếm (欻 chuā/xū)
    chuo: ['戳', null, null, '辍'],
    chuai: [null, null, null, '踹'],
    chui: ['吹', '锤', null, null],
    chuan: ['穿', '船', '喘', '串'],
    chun: ['春', '纯', '蠢', null],
    chuang: ['窗', '床', '闯', '创'],

    // --- Nhóm sh (19) ---
    shi: ['师', '十', '史', '是'],
    sha: ['沙', '啥', '傻', '霎'],
    she: ['奢', '蛇', null, '社'],
    shai: ['筛', null, null, '晒'],
    shei: [null, '谁', null, null],
    shao: ['烧', '勺', '少', '哨'],
    shou: ['收', null, '手', '受'],
    shan: ['山', null, '闪', '善'],
    shen: ['深', '神', '审', '肾'],
    shang: ['商', null, '赏', '上'],
    sheng: ['生', '绳', '省', '盛'],
    shu: ['书', '赎', '鼠', '树'],
    shua: ['刷', null, '耍', null],
    shuo: ['说', null, null, '硕'],
    shuai: ['摔', null, '甩', '帅'],
    shui: [null, null, '水', '睡'], // 谁 thường đọc shéi nên đã chuyển sang shei
    shuan: ['栓', null, null, '涮'],
    shun: [null, null, '吮', '顺'],
    shuang: ['双', null, '爽', null],

    // --- Nhóm r (14) ---
    ri: [null, null, null, '日'],
    re: [null, null, '惹', '热'],
    rao: [null, '饶', '扰', '绕'],
    rou: [null, '柔', null, '肉'],
    ran: [null, '然', '染', null],
    ren: [null, '人', '忍', '任'],
    rang: [null, '瓤', '壤', '让'],
    reng: ['扔', '仍', null, null],
    rong: [null, '荣', '冗', null],
    ru: [null, '如', '乳', '入'],
    ruo: [null, null, null, '弱'],
    rui: [null, null, '蕊', '锐'],
    ruan: [null, null, '软', null],
    run: [null, null, null, '润'],

    // --- Nhóm j (14) ---
    ji: ['鸡', '及', '几', '记'],
    jia: ['家', '荚', '假', '价'],
    jie: ['接', '节', '姐', '借'],
    jiao: ['焦', '嚼', '脚', '叫'],
    jiu: ['究', null, '酒', '就'],
    jian: ['尖', null, '简', '见'],
    jin: ['金', null, '紧', '进'],
    jiang: ['江', null, '讲', '酱'],
    jing: ['京', null, '景', '静'],
    jiong: [null, null, '窘', null],
    ju: ['居', '局', '举', '句'],
    jue: ['撅', '绝', null, null],
    juan: ['捐', null, null, '倦'],
    jun: ['军', null, null, '俊'],

    // --- Nhóm q (14) ---
    qi: ['七', '骑', '起', '气'],
    qia: ['掐', null, null, '恰'],
    qie: [null, '茄', '且', '窃'],
    qiao: ['敲', '桥', '巧', '俏'],
    qiu: ['秋', '求', '糗', null],
    qian: ['千', '钱', '浅', '欠'],
    qin: ['亲', '琴', '寝', '沁'],
    qiang: ['枪', '墙', '抢', '呛'],
    qing: ['青', '情', '请', '庆'],
    qiong: [null, '穷', null, null],
    qu: ['区', '渠', '取', '去'],
    que: ['缺', '瘸', null, '确'],
    quan: ['圈', '全', '犬', '劝'],
    qun: [null, '群', null, null],

    // --- Nhóm x (14) ---
    xi: ['西', '习', '洗', '细'],
    xia: ['虾', '霞', null, '下'],
    xie: ['些', '鞋', '写', '谢'],
    xiao: ['消', null, '小', '笑'],
    xiu: ['修', null, '朽', '绣'],
    xian: ['先', '闲', '显', '现'],
    xin: ['新', null, null, '信'],
    xiang: ['香', '祥', '想', '向'],
    xing: ['星', '行', '醒', '姓'],
    xiong: ['兄', '熊', null, null],
    xu: ['需', '徐', '许', '续'],
    xue: ['靴', '学', '雪', '血'],
    xuan: ['轩', '玄', '选', '炫'],
    xun: ['熏', '寻', null, '训'],

    // --- Nhóm g (19) ---
    ga: ['旮', null, null, '尬'],
    ge: ['哥', '格', null, '个'],
    gai: ['该', null, '改', '盖'],
    gei: [null, null, '给', null],
    gao: ['高', null, '搞', '告'],
    gou: ['沟', null, '狗', '够'],
    gan: ['甘', null, '感', '赣'],
    gen: ['跟', null, null, '亘'],
    gang: ['刚', null, '港', '杠'],
    geng: ['耕', null, '梗', '更'],
    gong: ['工', null, '巩', '共'],
    gu: ['姑', null, '古', '故'],
    gua: ['瓜', null, '寡', '挂'],
    guo: ['锅', '国', '果', '过'],
    guai: ['乖', null, '拐', '怪'],
    gui: ['归', null, '鬼', '贵'],
    guan: ['关', null, '管', '罐'],
    gun: [null, null, '滚', '棍'],
    guang: ['光', null, '广', '逛'],

    // --- Nhóm k (19) ---
    ka: ['喀', null, '卡', null],
    ke: ['科', null, '可', '课'],
    kai: ['开', null, '凯', null],
    kei: [null, null, null, null], // Khẩu ngữ/hiếm (尅 kēi)
    kao: [null, null, '考', '靠'],
    kou: ['抠', null, '口', '扣'],
    kan: ['刊', null, '砍', '看'],
    ken: [null, null, '肯', null],
    kang: ['康', '扛', null, '抗'],
    keng: ['坑', null, null, null],
    kong: ['空', null, '恐', '控'],
    ku: ['哭', null, '苦', '裤'],
    kua: ['夸', null, '垮', '跨'],
    kuo: [null, null, null, '阔'],
    kuai: [null, null, null, '快'],
    kui: ['亏', '葵', null, '愧'],
    kuan: ['宽', null, '款', null],
    kun: ['昆', null, '捆', '困'],
    kuang: ['筐', '狂', null, '矿'],

    // --- Nhóm h (19) ---
    ha: ['哈', null, null, null],
    he: ['喝', '河', null, '贺'],
    hai: [null, '孩', '海', '害'],
    hei: ['黑', null, null, null],
    hao: ['蒿', '豪', '好', '号'],
    hou: [null, '猴', '吼', '后'],
    han: ['酣', '寒', '喊', '汗'],
    hen: [null, '痕', '很', '恨'],
    hang: [null, '航', null, null],
    heng: ['亨', '恒', null, null],
    hong: ['轰', '红', null, null],
    hu: ['呼', '湖', '虎', '户'],
    hua: ['花', '华', null, '画'],
    huo: ['豁', '活', '火', '或'],
    huai: [null, '怀', null, '坏'],
    hui: ['灰', '回', '毁', '绘'],
    huan: ['欢', '环', '缓', '换'],
    hun: ['婚', '魂', null, '混'],
    huang: ['荒', '黄', '谎', null]
  };

  const root = document.getElementById('zh-pinyin-chart');
  if (!root) return;

  let selectedSyllable = 'ma';
  let searchTerm = '';
  let initialFilter = 'all';
  let finalFilter = 'all';

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function plainPinyin(value) {
    return String(value || '').toLowerCase().trim()
      .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e')
      .replace(/[īíǐì]/g, 'i').replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u')
      .replace(/[ǖǘǚǜ]/g, 'ü');
  }

  function getFinal(syllable, initial) {
    if (initial === '∅') {
      const zeroMap = {
        yi: 'i', ya: 'ia', yo: 'o', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in',
        yang: 'iang', ying: 'ing', yong: 'iong', wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai',
        wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng', yu: 'ü', yue: 'üe',
        yuan: 'üan', yun: 'ün'
      };
      return zeroMap[syllable] || syllable;
    }
    let rest = syllable.slice(initial.length);
    if (['z', 'c', 's', 'zh', 'ch', 'sh', 'r'].includes(initial) && rest === 'i') return 'i*';
    if (['j', 'q', 'x'].includes(initial)) {
      if (rest === 'u') return 'ü';
      if (rest === 'ue') return 'üe';
      if (rest === 'uan') return 'üan';
      if (rest === 'un') return 'ün';
    }
    return rest;
  }

  function tonePinyin(syllable, tone) {
    if (tone < 1 || tone > 4) return syllable;
    const chars = Array.from(syllable);
    let target = -1;
    const find = (vowel) => chars.findIndex((ch) => ch === vowel);
    target = find('a');
    if (target < 0) target = find('e');
    if (target < 0 && syllable.includes('ou')) target = find('o');
    if (target < 0) {
      for (let i = chars.length - 1; i >= 0; i--) {
        if (TONE_MARKS[chars[i]]) { target = i; break; }
      }
    }
    if (target >= 0) chars[target] = TONE_MARKS[chars[target]][tone - 1];
    return chars.join('');
  }

  function getRows() {
    return ROWS.map((row) => ({
      ...row,
      items: row.syllables.split(/\s+/).filter(Boolean).map((syllable) => ({
        syllable,
        final: getFinal(syllable, row.initial)
      }))
    }));
  }

  const NORMALIZED_ROWS = getRows();
  const SYLLABLE_LOOKUP = new Map();
  NORMALIZED_ROWS.forEach((row) => row.items.forEach((item) => {
    SYLLABLE_LOOKUP.set(item.syllable, { ...item, initial: row.initial, initialLabel: row.label });
  }));

  function renderMatrix() {
    const query = plainPinyin(searchTerm);
    const visibleFinals = finalFilter === 'all' ? FINALS : FINALS.filter((final) => final === finalFilter);
    const rows = NORMALIZED_ROWS.filter((row) => initialFilter === 'all' || row.initial === initialFilter);
    const colGroupHtml = FINAL_GROUPS.map((group) => {
      const span = group.finals.filter((final) => visibleFinals.includes(final)).length;
      return span ? `<th colspan="${span}" class="zh-py-group-head">${escapeHtml(group.label)}</th>` : '';
    }).join('');
    const finalHeadHtml = visibleFinals.map((final) => `<th scope="col" class="zh-py-final-head">${escapeHtml(final)}</th>`).join('');

    let matchCount = 0;
    const bodyHtml = rows.map((row) => {
      const cells = visibleFinals.map((final) => {
        const items = row.items.filter((entry) => entry.final === final);
        const matches = items.filter((item) => !query || item.syllable.includes(query));
        matchCount += matches.length;
        if (!items.length) return '<td class="zh-py-empty" aria-hidden="true"></td>';
        if (!matches.length) return '<td class="zh-py-filtered" aria-hidden="true"></td>';
        const buttons = matches.map((item) => {
          const isSelected = selectedSyllable === item.syllable;
          return `<button type="button" class="zh-py-cell${isSelected ? ' is-selected' : ''}" data-py-syllable="${escapeHtml(item.syllable)}" aria-pressed="${isSelected}" title="Chọn âm ${escapeHtml(item.syllable)}">${escapeHtml(item.syllable)}</button>`;
        }).join('');
        return `<td class="zh-py-cell-wrap"><div class="flex flex-col gap-0.5">${buttons}</div></td>`;
      }).join('');
      return `<tr><th scope="row" class="zh-py-initial-head">${row.initial === '∅' ? '∅' : escapeHtml(row.initial)}</th>${cells}</tr>`;
    }).join('');

    root.querySelector('#zh-py-chart-count').textContent = `${matchCount} / ${TOTAL} âm tiết`;
    root.querySelector('#zh-py-chart-table').innerHTML = `
      <table class="zh-py-matrix" aria-label="Bảng tổ hợp âm tiết Pinyin tiếng Trung">
        <thead>
          <tr><th class="zh-py-corner" rowspan="2">Thanh mẫu<br><span>↓</span></th>${colGroupHtml}</tr>
          <tr>${finalHeadHtml}</tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
      </table>`;

    const noResults = root.querySelector('#zh-py-chart-empty');
    noResults.classList.toggle('hidden', matchCount > 0);
    renderDetail();
  }

  function renderDetail() {
    const info = SYLLABLE_LOOKUP.get(selectedSyllable);
    const panel = root.querySelector('#zh-py-chart-detail');
    if (!info) {
      panel.innerHTML = '<p class="text-sm text-slate-500">Chọn một âm tiết trong bảng để xem chi tiết.</p>';
      return;
    }
    const audioExamples = TONE_AUDIO_EXAMPLES[info.syllable] || [null, null, null, null];
    const tones = [1, 2, 3, 4].map((tone) => {
      const marked = tonePinyin(info.syllable, tone);
      const sampleChar = audioExamples[tone - 1];
      const playable = Boolean(sampleChar);
      return `<button type="button" ${playable ? `data-py-tone="${tone}"` : 'disabled'} class="zh-py-tone-button${playable ? '' : ' is-unavailable'}" title="${playable ? `Nghe âm mẫu ${escapeHtml(sampleChar)} (${escapeHtml(marked)})` : 'Chưa có mẫu âm thanh đáng tin cậy cho thanh này'}">
        <span class="block text-lg font-extrabold">${escapeHtml(marked)}</span>
        <span class="block text-[10px] text-slate-500">${TONE_NAMES[tone - 1]}</span>
        <span class="block text-sm font-bold mt-1">${playable ? escapeHtml(sampleChar) : '—'}</span>
        <span class="block text-[10px] ${playable ? 'text-rose-600 dark:text-rose-300' : 'text-slate-400'}">${playable ? '▶ Nghe mẫu' : 'Chưa có mẫu'}</span>
      </button>`;
    }).join('');

    const initialDescription = info.initial === '∅'
      ? 'Âm tiết không có phụ âm đầu; một số âm được viết với y hoặc w theo quy tắc chính tả.'
      : `Thanh mẫu: ${info.initial}. Vận mẫu: ${info.final === 'i*' ? 'i đặc biệt sau z, c, s, zh, ch, sh, r' : info.final}.`;
    const spellingNote = ['j', 'q', 'x'].includes(info.initial) && ['ü', 'üe', 'üan', 'ün'].includes(info.final)
      ? 'Lưu ý: sau j, q, x, dấu hai chấm của ü được lược bỏ trong cách viết (ju, jue, juan, jun), nhưng âm vẫn thuộc nhóm ü.'
      : '';

    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-rose-500">Âm tiết đang chọn</p>
          <div class="flex items-baseline gap-2 mt-1"><span class="text-3xl sm:text-4xl font-black tracking-tight">${escapeHtml(info.syllable)}</span><span class="text-xs text-slate-500">${escapeHtml(info.initial === '∅' ? 'Không thanh mẫu' : `Thanh mẫu ${info.initial}`)}</span></div>
        </div>
        <span class="text-[11px] text-slate-500 dark:text-slate-400">Chọn một thanh bên dưới để nghe ví dụ có chữ Hán tương ứng.</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">${tones}</div>
      <div class="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-1">
        <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(initialDescription)}</p>
        ${spellingNote ? `<p class="text-xs text-amber-700 dark:text-amber-300">${escapeHtml(spellingNote)}</p>` : ''}
      </div>
      <p class="mt-2 text-[10px] leading-relaxed text-slate-400">Âm thanh được đọc từ chữ Hán mẫu có cách phát âm tương ứng, không đọc trực tiếp ký tự Pinyin có dấu vì giọng TTS trên trình duyệt thường xử lý dấu thanh không chính xác. Một số âm tiết không có từ thông dụng ở đủ cả bốn thanh nên nút thiếu mẫu sẽ bị khóa.</p>`;
  }

  function applyFilters() {
    searchTerm = root.querySelector('#zh-py-chart-search').value;
    initialFilter = root.querySelector('#zh-py-chart-initial-filter').value;
    finalFilter = root.querySelector('#zh-py-chart-final-filter').value;
    renderMatrix();
  }

  function playText(text) {
    let rate = 1;
    try {
      const saved = JSON.parse(localStorage.getItem('zh_progress_v1') || '{}');
      rate = Number(saved.speechRate) || 1;
    } catch (_) { /* Dùng tốc độ mặc định nếu dữ liệu lưu bị lỗi. */ }

    if (global.ZhSpeech && typeof global.ZhSpeech.speak === 'function') {
      global.ZhSpeech.speak(text, rate);
    } else if ('speechSynthesis' in global) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = rate;
      global.speechSynthesis.cancel();
      global.speechSynthesis.speak(utterance);
    }
  }

  function init() {
    root.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-base font-extrabold">Bảng ghép âm Pinyin</h2>
              <span class="px-2 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">${TOTAL} âm tiết</span>
              <span class="px-2 py-1 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">21 thanh mẫu · 35 vận mẫu</span>
            </div>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Mỗi ô là một cách ghép âm hợp lệ trong tiếng Phổ thông. Ô trống biểu thị tổ hợp không dùng trong bảng này.</p>
          </div>
          <div class="text-xs font-semibold text-emerald-600 dark:text-emerald-400" id="zh-py-chart-count" aria-live="polite">${TOTAL} / ${TOTAL} âm tiết</div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label class="sm:col-span-1">
            <span class="sr-only">Tìm âm tiết</span>
            <input id="zh-py-chart-search" type="search" placeholder="Tìm ba, zhōng, xue..." class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-rose-400">
          </label>
          <label>
            <span class="sr-only">Lọc thanh mẫu</span>
            <select id="zh-py-chart-initial-filter" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm">
              <option value="all">Tất cả thanh mẫu</option>
              ${ROWS.map((row) => `<option value="${escapeHtml(row.initial)}">${row.initial === '∅' ? 'Không có thanh mẫu' : `Thanh mẫu ${escapeHtml(row.initial)}`}</option>`).join('')}
            </select>
          </label>
          <label>
            <span class="sr-only">Lọc vận mẫu</span>
            <select id="zh-py-chart-final-filter" class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm">
              <option value="all">Tất cả vận mẫu</option>
              ${FINALS.map((final) => `<option value="${escapeHtml(final)}">Vận mẫu ${escapeHtml(final === 'i*' ? 'i đặc biệt' : final)}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div id="zh-py-chart-table" class="zh-py-table-scroll" tabindex="0" aria-label="Bảng có thể cuộn ngang để xem các vận mẫu"></div>
          <div id="zh-py-chart-empty" class="hidden px-4 py-8 text-center text-sm text-slate-500">Không tìm thấy âm tiết phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.</div>
        </div>

        <div id="zh-py-chart-detail" class="rounded-2xl border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/20 p-4" aria-live="polite"></div>
        <p class="text-[10px] leading-relaxed text-slate-400">Gợi ý: dùng thanh tìm kiếm để tra nhanh; chọn một ô để mở chi tiết và nghe các mẫu thanh điệu. Danh sách âm tiết tham khảo từ <a href="https://www.macalaoshi.com/en/guides/pinyin-chart" target="_blank" rel="noopener noreferrer" class="underline hover:text-rose-500">bảng Pinyin phổ thông</a>; các mục hiếm được giữ lại để tra cứu.</p>
      </div>`;

    root.addEventListener('input', (event) => {
      if (event.target && event.target.id === 'zh-py-chart-search') applyFilters();
    });
    root.addEventListener('change', (event) => {
      if (event.target && (event.target.id === 'zh-py-chart-initial-filter' || event.target.id === 'zh-py-chart-final-filter')) applyFilters();
    });
    root.addEventListener('click', (event) => {
      const cell = event.target.closest('[data-py-syllable]');
      if (cell) {
        selectedSyllable = cell.dataset.pySyllable;
        renderMatrix();
        return;
      }
      const toneButton = event.target.closest('[data-py-tone]');
      if (toneButton) {
        const tone = Number(toneButton.dataset.pyTone);
        const sampleChar = TONE_AUDIO_EXAMPLES[selectedSyllable]?.[tone - 1];
        if (sampleChar) playText(sampleChar);
        return;
      }
    });

    renderMatrix();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(window);
