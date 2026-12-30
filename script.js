(() => {
    'use strict';

    const STORAGE_KEY = 'mugenKiyaku.agreeAllStatus.v1';
    const SITE_URL = 'https://mugen-kiyaku.trims.cash/';
    const X_LOGO_PATH = 'M714.163 519.284L1160.89 0H1055.03L667.137 450.887L357.328 0H0L468.492 681.821L0 1226.37H105.866L515.491 750.218L842.672 1226.37H1200L714.137 519.284H714.163ZM569.165 687.828L521.697 619.934L144.011 79.6944H306.615L611.412 515.685L658.88 583.579L1055.08 1150.3H892.476L569.165 687.854V687.828Z';

    function createXIcon() {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 1200 1227');
        svg.setAttribute('width', '1200');
        svg.setAttribute('height', '1227');
        svg.setAttribute('aria-hidden', 'true');
        svg.classList.add('x-icon');
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', X_LOGO_PATH);
        path.setAttribute('fill', 'currentColor');
        svg.appendChild(path);
        return svg;
    }
    const MIN_LEN = 40;
    const MAX_LEN = 400;
    const BATCH_SIZE = 20;

    const KANA_POOL =
        'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん' +
        'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
    const ALPHABET_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    // 英文での各文字の出現頻度（1万文字あたり）
    const LETTER_FREQUENCIES = {
        e: 1270, t: 906, a: 817, o: 751, i: 697, n: 675, s: 633, h: 609, r: 599,
        d: 425, l: 403, c: 278, u: 276, m: 241, w: 236, f: 223, g: 202, y: 197,
        p: 193, b: 149, v: 98, k: 77, j: 15, x: 15, q: 10, z: 7,
    };
    const ENGLISH_POOL = Object.entries(LETTER_FREQUENCIES)
        .map(([letter, count]) => letter.repeat(count))
        .join('');

    const WORD_LIST = [
        '契約', '規約', '同意', '承諾', '権利', '義務', '責任', '損害', '賠償',
        '禁止', '事項', '変更', '通知', '情報', '管理', '利用', '当社', '甲',
        '乙', '第三者', '本条', '前条', '規定', '定め', '解除', '解約', '無効',
        '有効', '効力', '準拠', '法令', '遵守', '措置', '免責', '保証', '保護',
        '取扱', '開示', '同項', '各号',
        'は', 'が', 'を', 'に', 'の', 'と', 'で', 'へ', 'から', 'まで',
        'ならない', 'なければ', 'する', 'すること', 'するものとする', 'できる',
        'できない', 'とする', 'について', 'に基づき', 'に関し', 'により', 'した場合',
        'したとき', 'ものとする', 'とみなす', 'とみなされる',
    ];
    const WORD_PROBABILITY = 0.05;

    // 常用漢字（2136字）
    const KANJI_POOL =
        '一丁七万丈三上下不与且世丘丙両並中串丸丹主丼久乏乗乙九乞乱乳乾亀了予争事二互五井亜亡交享京亭人仁今介仏仕他付仙代令以仮仰仲件任企伎伏伐休会伝伯伴伸伺似但位低住佐' +
        '体何余作佳併使例侍供依価侮侯侵侶便係促俊俗保信修俳俵俸俺倉個倍倒候借倣値倫倹偉偏停健側偵偶偽傍傑傘備催傲債傷傾僅働像僕僚僧儀億儒償優元兄充兆先光克免児党入全八公' +
        '六共兵具典兼内円冊再冒冗写冠冥冬冶冷凄准凍凝凡処凶凸凹出刀刃分切刈刊刑列初判別利到制刷券刹刺刻則削前剖剛剣剤剥副剰割創劇力功加劣助努励労効劾勃勅勇勉動勘務勝募勢' +
        '勤勧勲勾匂包化北匠匹区医匿十千升午半卑卒卓協南単博占印危即却卵卸厄厘厚原厳去参又及友双反収叔取受叙口古句叫召可台叱史右号司各合吉同名后吏吐向君吟否含吸吹呂呈呉告' +
        '周呪味呼命和咲咽哀品員哲哺唄唆唇唐唯唱唾商問啓善喉喚喜喝喩喪喫営嗅嗣嘆嘱嘲器噴嚇囚四回因団困囲図固国圏園土圧在地坂均坊坑坪垂型垣埋城域執培基埼堀堂堅堆堕堤堪報場' +
        '塀塁塊塑塔塗塚塞塡塩塾境墓増墜墨墳墾壁壇壊壌士壮声壱売変夏夕外多夜夢大天太夫央失奇奈奉奏契奔奥奨奪奮女奴好如妃妄妊妖妙妥妨妬妹妻姉始姓委姫姻姿威娘娠娯婆婚婦婿媒' +
        '媛嫁嫉嫌嫡嬢子孔字存孝季孤学孫宅宇守安完宗官宙定宛宜宝実客宣室宮宰害宴宵家容宿寂寄密富寒寛寝察寡寧審寮寸寺対寿封専射将尉尊尋導小少尚就尺尻尼尽尾尿局居屈届屋展属' +
        '層履屯山岐岡岩岬岳岸峠峡峰島崇崎崖崩嵐川州巡巣工左巧巨差己巻巾市布帆希帝帥師席帯帰帳常帽幅幕幣干平年幸幹幻幼幽幾庁広床序底店府度座庫庭庶康庸廃廉廊延廷建弁弄弊式' +
        '弐弓弔引弟弥弦弧弱張強弾当彙形彩彫彰影役彼往征径待律後徐徒従得御復循微徳徴徹心必忌忍志忘忙応忠快念怒怖思怠急性怨怪恋恐恒恣恥恨恩恭息恵悔悟悠患悦悩悪悲悼情惑惜惧' +
        '惨惰想愁愉意愚愛感慄慈態慌慎慕慢慣慨慮慰慶憂憎憤憧憩憬憲憶憾懇懐懲懸成我戒戚戦戯戴戸戻房所扇扉手才打払扱扶批承技抄把抑投抗折抜択披抱抵抹押抽担拉拍拐拒拓拘拙招拝' +
        '拠拡括拭拳拶拷拾持指挑挙挟挨挫振挿捉捕捗捜捨据捻掃授掌排掘掛採探接控推措掲描提揚換握揮援揺損搬搭携搾摂摘摩摯撃撤撮撲擁操擦擬支改攻放政故敏救敗教敢散敬数整敵敷文' +
        '斉斎斑斗料斜斤斥斬断新方施旅旋族旗既日旦旧旨早旬旺昆昇明易昔星映春昧昨昭是昼時晩普景晴晶暁暇暑暖暗暦暫暮暴曇曖曜曲更書曹曽替最月有服朕朗望朝期木未末本札朱朴机朽' +
        '杉材村束条来杯東松板析枕林枚果枝枠枢枯架柄某染柔柱柳柵査柿栃栄栓校株核根格栽桁桃案桑桜桟梅梗梨械棄棋棒棚棟森棺椅植椎検業極楷楼楽概構様槽標模権横樹橋機欄欠次欧欲' +
        '欺款歌歓止正武歩歯歳歴死殉殊残殖殴段殺殻殿毀母毎毒比毛氏民気水氷永氾汁求汎汗汚江池汰決汽沃沈沖沙没沢河沸油治沼沿況泉泊泌法泡波泣泥注泰泳洋洗洞津洪活派流浄浅浜浦' +
        '浪浮浴海浸消涙涯液涼淑淡淫深混添清渇済渉渋渓減渡渦温測港湖湧湯湾湿満源準溝溶溺滅滋滑滝滞滴漁漂漆漏演漠漢漫漬漸潔潜潟潤潮潰澄激濁濃濫濯瀬火灯灰災炉炊炎炭点為烈無' +
        '焦然焼煎煙照煩煮熊熟熱燃燥爆爪爵父爽片版牙牛牧物牲特犠犬犯状狂狙狩独狭猛猟猫献猶猿獄獣獲玄率玉王玩珍珠班現球理琴瑠璃璧環璽瓦瓶甘甚生産用田由甲申男町画界畏畑畔留' +
        '畜畝略番異畳畿疎疑疫疲疾病症痕痘痛痢痩痴瘍療癒癖発登白百的皆皇皮皿盆益盗盛盟監盤目盲直相盾省眉看県真眠眺眼着睡督睦瞬瞭瞳矛矢知短矯石砂研砕砲破硝硫硬碁碑確磁磨礁' +
        '礎示礼社祈祉祖祝神祥票祭禁禅禍福秀私秋科秒秘租秩称移程税稚種稲稼稽稿穀穂積穏穫穴究空突窃窒窓窟窮窯立竜章童端競竹笑笛符第筆等筋筒答策箇箋算管箱箸節範築篤簡簿籍籠' +
        '米粉粋粒粗粘粛粧精糖糧糸系糾紀約紅紋納純紙級紛素紡索紫累細紳紹紺終組経結絞絡給統絵絶絹継続維綱網綻綿緊総緑緒線締編緩緯練緻縁縄縛縦縫縮績繁繊織繕繭繰缶罪置罰署罵' +
        '罷羅羊美羞群羨義羽翁翌習翻翼老考者耐耕耗耳聖聞聴職肉肌肖肘肝股肢肥肩肪肯育肺胃胆背胎胞胴胸能脂脅脇脈脊脚脱脳腎腐腕腫腰腸腹腺膚膜膝膨膳臆臓臣臨自臭至致臼興舌舎舗' +
        '舞舟航般舶舷船艇艦良色艶芋芝芯花芳芸芽苗苛若苦英茂茎茨茶草荒荘荷菊菌菓菜華萎落葉著葛葬蒸蓄蓋蔑蔵蔽薄薦薪薫薬藍藤藩藻虎虐虚虜虞虫虹蚊蚕蛇蛍蛮蜂蜜融血衆行術街衛衝' +
        '衡衣表衰衷袋袖被裁裂装裏裕補裸製裾複褐褒襟襲西要覆覇見規視覚覧親観角解触言訂訃計討訓託記訟訪設許訳訴診証詐詔評詞詠詣試詩詮詰話該詳誇誉誌認誓誕誘語誠誤説読誰課調' +
        '談請論諦諧諭諮諸諾謀謁謄謎謙講謝謡謹識譜警議譲護谷豆豊豚象豪貌貝貞負財貢貧貨販貪貫責貯貴買貸費貼貿賀賂賃賄資賊賓賛賜賞賠賢賦質賭購贈赤赦走赴起超越趣足距跡路跳践' +
        '踊踏踪蹴躍身車軌軍軒軟転軸軽較載輝輩輪輸轄辛辞辣辱農辺込迅迎近返迫迭述迷追退送逃逆透逐逓途通逝速造連逮週進逸遂遅遇遊運遍過道達違遜遠遡遣適遭遮遵遷選遺避還那邦邪' +
        '邸郊郎郡部郭郵郷都酌配酎酒酔酢酪酬酵酷酸醒醜醸采釈里重野量金釜針釣鈍鈴鉄鉛鉢鉱銀銃銅銘銭鋭鋳鋼錠錦錬錮錯録鍋鍛鍵鎌鎖鎮鏡鐘鑑長門閉開閑間関閣閥閲闇闘阜阪防阻附降' +
        '限陛院陣除陥陪陰陳陵陶陸険陽隅隆隊階随隔隙際障隠隣隷隻雄雅集雇雌雑離難雨雪雰雲零雷電需震霊霜霧露青静非面革靴韓音韻響頂頃項順須預頑頒頓領頭頰頻頼題額顎顔顕願類顧' +
        '風飛食飢飯飲飼飽飾餅養餌餓館首香馬駄駅駆駐駒騎騒験騰驚骨骸髄高髪鬱鬼魂魅魔魚鮮鯨鳥鳴鶏鶴鹿麓麗麦麺麻黄黒黙鼓鼻齢';

    // '|' は黒塗りの単位
    const REDACTED_TEMPLATES = [
        '{party}|は、|{party}|に対し、|{matter}|に関する|{thing}|を|{act}|しなければならない|。',
        '{party}|が|{matter}|に違反した場合、|{party}|は|{thing}|を|{act}|することができる|。',
        '{party}|は、|事前の|{thing}|なく|{matter}|を|{act}|してはならない|。',
        '{matter}|により|{party}|に生じた|{thing}|について、|{party}|は|一切の責任を負わない|。',
        '{party}|は、|{matter}|および|{thing}|を|第三者に|{act}|することに|同意|する|。',
        '前項の|{thing}|は、|{matter}|の終了後も|なお|その効力を有する|。',
        'ただし、|{party}|が|{matter}|を|{act}|した場合は、|この限りでない|。',
    ];
    const REDACTED_WORDS = {
        party: ['甲', '乙', '当社', '利用者', '第三者', '管理者', '代理人'],
        matter: ['本契約', '本規約', '本サービス', '秘密情報', '個人情報', '利用料金', '知的財産権', '登録情報'],
        thing: ['損害', '通知', '承諾', '権利', '義務', '記録', '報告書', '違約金'],
        act: ['開示', '提供', '変更', '解除', '請求', '譲渡', '削除', '保存'],
    };
    const REDACTION_PROBABILITY = 0.7;

    const REFERENCE_TEMPLATES = [
        '本条の定めは、{ref}に準ずる。',
        '本条における用語の定義は、{ref}の定めるところによる。',
        '本条に定めのない事項については、{ref}の定めに従う。',
        '本条の適用にあたっては、あらかじめ{ref}を参照しなければならない。',
        '本条への同意は、{ref}への同意を条件とする。',
        '本条の解釈に疑義が生じた場合は、{ref}による。',
        '{ref}の規定は、本条について準用する。',
    ];
    const REFERENCE_PROVISO = 'ただし、{ref}に別段の定めがある場合は、この限りでない。';
    const REFERENCE_MAX_DIGITS = 12;

    // 重複は出やすさの重み
    const LATIN_SEPARATORS = { probability: 0.18, list: [' ', ' ', ' ', ' ', ' ', ' ', ', ', '. '] };
    const ENGLISH_SEPARATORS = { probability: 0.18, list: [...Array(16).fill(' '), ', ', '. '] };
    const JAPANESE_SEPARATORS = { probability: 0.08, list: ['、', '、', '。', '\u3000'] };

    // 各章はそれぞれ第1条から無限に続く
    // idは本文のシードになるので、順番を入れ替えてもidを変えなければ本文は変わらない
    const CHAPTERS = [
        { id: 'original', generate: (rand) => generateRandomText(rand, KANA_POOL + '、。', WORD_PROBABILITY) },
        { id: 'reference', generate: generateReferenceText, linkReferences: true },
        { id: 'redacted', generate: generateRedactedText },
        { id: 'kanji', generate: (rand) => generateRandomText(rand, KANJI_POOL, 0, JAPANESE_SEPARATORS) },
        { id: 'alphabet', generate: (rand) => generateRandomText(rand, ALPHABET_POOL, 0, LATIN_SEPARATORS) },
        { id: 'kana', generate: (rand) => generateRandomText(rand, KANA_POOL, 0, JAPANESE_SEPARATORS) },
        { id: 'english', generate: generateEnglishText },
    ];

    // Mulberry32 seeded PRNG
    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function hashSeed(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        h ^= h >>> 13;
        h = Math.imul(h, 16777619);
        h ^= h >>> 16;
        return h >>> 0;
    }

    function pick(rand, list) {
        return list[Math.floor(rand() * list.length)];
    }

    function generateRandomText(rand, charPool, wordProbability, separators = null) {
        const len = MIN_LEN + Math.floor(rand() * (MAX_LEN - MIN_LEN + 1));
        let out = '';
        let canSeparate = false;
        for (let i = 0; i < len; i++) {
            // 区切りは先頭・末尾に置かず、連続もさせない
            if (separators && canSeparate && i < len - 1 && rand() < separators.probability) {
                out += pick(rand, separators.list);
                canSeparate = false;
                continue;
            }
            out += rand() < wordProbability ? pick(rand, WORD_LIST) : pick(rand, charPool);
            canSeparate = true;
        }
        return out;
    }

    function generateEnglishText(rand) {
        return generateRandomText(rand, ENGLISH_POOL, 0, ENGLISH_SEPARATORS)
            .replace(/(^|\. )([a-z])/g, (match) => match.toUpperCase());
    }

    // 元の文言はDOMにも共有文にも残さず、生成時点で█に置き換える
    function generateRedactedText(rand) {
        const sentences = 2 + Math.floor(rand() * 5);
        let out = '';
        for (let i = 0; i < sentences; i++) {
            for (const segment of pick(rand, REDACTED_TEMPLATES).split('|')) {
                const text = segment.replace(/\{(\w+)\}/, (_, key) => pick(rand, REDACTED_WORDS[key]));
                const redacted = text !== '。' && rand() < REDACTION_PROBABILITY;
                out += redacted ? '█'.repeat(text.length) : text;
            }
        }
        return out;
    }

    function generateReferenceText(rand) {
        const reference = () => {
            const digits = 1 + Math.floor(rand() * REFERENCE_MAX_DIGITS);
            const min = 10 ** (digits - 1);
            return `第${min + Math.floor(rand() * min * 9)}条`;
        };
        const first = Math.floor(rand() * REFERENCE_TEMPLATES.length);
        const templates = [REFERENCE_TEMPLATES[first]];
        if (rand() < 0.4) {
            const offset = 1 + Math.floor(rand() * (REFERENCE_TEMPLATES.length - 1));
            templates.push(REFERENCE_TEMPLATES[(first + offset) % REFERENCE_TEMPLATES.length]);
        }
        if (rand() < 0.3) {
            templates.push(REFERENCE_PROVISO);
        }
        return templates.map((t) => t.replace('{ref}', reference)).join('');
    }

    function generateClauseText(chapter, index) {
        const { id, generate } = CHAPTERS[chapter - 1];
        // 章の導入前に共有されたURLの本文が変わらないよう、もとの規約は条番号だけをシードにする
        const seed = id === 'original' ? String(index) : `${id}:${index}`;
        return generate(mulberry32(hashSeed(seed)));
    }

    function loadAgreeAllStatus() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { agreedAll: false, count: 0 };
            const parsed = JSON.parse(raw);
            return {
                agreedAll: Boolean(parsed.agreedAll),
                count: Number.isFinite(parsed.count) ? parsed.count : 0,
            };
        } catch (e) {
            return { agreedAll: false, count: 0 };
        }
    }

    function saveAgreeAllStatus(status) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(status));
        } catch (e) {
            // 保存できない環境でも同意の操作は続けられるようにする
        }
    }

    const agreeAllStatus = loadAgreeAllStatus();
    const agreed = new Set();
    const seen = new Set();
    let currentChapter = 1;
    let nextIndex = 1n;
    let loading = false;

    const clauseList = document.getElementById('clause-list');
    const sentinel = document.getElementById('sentinel');
    const jumpForm = document.getElementById('jump-form');
    const jumpInput = document.getElementById('jump-input');
    const chapterSelect = document.getElementById('chapter-select');
    const chapterHeading = document.getElementById('chapter-heading');
    const agreeAllBtn = document.getElementById('agree-all-btn');
    const agreeAllCheckbox = document.getElementById('agree-all-checkbox');
    const agreeStatus = document.getElementById('agree-status');
    const warningBar = document.getElementById('warning-bar');
    const completeOverlay = document.getElementById('complete-overlay');
    const completeShareBtn = document.getElementById('complete-share-btn');
    const closeCompleteBtn = document.getElementById('close-complete-btn');

    function setClauseParams(url, chapter, index) {
        if (chapter === 1) {
            url.searchParams.delete('chapter');
        } else {
            url.searchParams.set('chapter', String(chapter));
        }
        url.searchParams.set('clause', String(index));
    }

    function pageUrlForClause(chapter, index) {
        const url = new URL(SITE_URL);
        setClauseParams(url, chapter, index);
        return url.toString();
    }

    const TWEET_MAX_WEIGHT = 270;
    const TCO_URL_WEIGHT = 23;
    const TWEET_INDEX_MAX_DIGITS = 60;

    function tweetCharWeight(ch) {
        return ch.codePointAt(0) > 0x1000 ? 2 : 1;
    }

    function tweetWeight(str) {
        let weight = 0;
        for (const ch of str) {
            weight += tweetCharWeight(ch);
        }
        return weight;
    }

    function truncateToWeight(str, maxWeight) {
        let weight = 0;
        let result = '';
        for (const ch of str) {
            const w = tweetCharWeight(ch);
            if (weight + w > maxWeight) break;
            weight += w;
            result += ch;
        }
        return result;
    }

    function tweetUrlForClause(chapter, index, text) {
        const digits = String(index);
        const shownIndex = digits.length > TWEET_INDEX_MAX_DIGITS
            ? digits.slice(0, TWEET_INDEX_MAX_DIGITS) + '…'
            : digits;
        const prefix = `【第${chapter}章 第${shownIndex}条】\n`;
        const suffix = `\n${pageUrlForClause(chapter, index)}`;
        const reserved = tweetWeight(prefix) + tweetCharWeight('\n') + TCO_URL_WEIGHT;
        const bodyLimit = TWEET_MAX_WEIGHT - reserved;
        const truncated = tweetWeight(text) > bodyLimit;
        const body = truncated ? truncateToWeight(text, bodyLimit - 1) + '…' : text;
        const status = `${prefix}${body}${suffix}`;
        const url = new URL('https://twitter.com/intent/tweet');
        url.searchParams.set('text', status);
        return url.toString();
    }

    function tweetUrlForAllAgreed() {
        const status = `無限規約のすべてに同意しました。\n${SITE_URL}`;
        const url = new URL('https://twitter.com/intent/tweet');
        url.searchParams.set('text', status);
        return url.toString();
    }

    let warningTimer = null;
    function showWarning() {
        warningBar.classList.remove('hidden');
        clearTimeout(warningTimer);
        warningTimer = setTimeout(() => {
            warningBar.classList.add('hidden');
        }, 4000);
    }

    function updateAgreeStatusDisplay() {
        if (agreeAllStatus.agreedAll) {
            agreeStatus.textContent = `すべての条項に同意済みです(${agreeAllStatus.count}回目)`;
            agreeStatus.classList.remove('hidden');
        } else {
            agreeStatus.classList.add('hidden');
        }
    }

    // 「第N条」を同じ章のその条へのリンクにする
    function appendLinkedText(parent, chapter, index, text) {
        for (const part of text.split(/(第\d+条)/)) {
            const match = part.match(/^第(\d+)条$/);
            if (!match) {
                parent.appendChild(document.createTextNode(part));
                continue;
            }
            const target = BigInt(match[1]);
            // パスだけを渡すと「//」始まりのときに別ホストと解釈されるため、現在のURLから作る
            const url = new URL(location.href);
            url.search = '';
            url.hash = '';
            setClauseParams(url, chapter, target);
            const link = document.createElement('a');
            link.className = 'clause-ref';
            link.href = url.toString();
            link.textContent = part;
            link.addEventListener('click', (e) => {
                // 新しいタブで開く操作はブラウザに任せる
                if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                // 「戻る」でリンク元の条に戻れるよう、移動前の位置を履歴に残す
                const from = new URL(location.href);
                setClauseParams(from, chapter, index);
                history.replaceState(null, '', from);
                history.pushState(null, '', url);
                jumpInput.value = String(target);
                jumpTo(target, false);
            });
            parent.appendChild(link);
        }
    }

    function buildClauseElement(index) {
        const chapter = currentChapter;
        const key = `${chapter}:${index}`;
        const text = generateClauseText(chapter, index);
        const wrapper = document.createElement('section');
        wrapper.className = 'clause';
        wrapper.id = `clause-${index}`;
        wrapper.dataset.index = String(index);

        const title = document.createElement('h3');
        title.className = 'clause-title';
        title.textContent = `第${index}条`;

        const body = document.createElement('p');
        body.className = 'clause-body';
        if (CHAPTERS[chapter - 1].linkReferences) {
            appendLinkedText(body, chapter, index, text);
        } else {
            body.textContent = text;
        }

        const controls = document.createElement('div');
        controls.className = 'clause-controls';

        const label = document.createElement('label');
        label.className = 'agree-label';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = agreed.has(key) || agreeAllCheckbox.checked;
        if (checkbox.checked) {
            agreed.add(key);
        }
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                agreed.add(key);
            } else {
                agreed.delete(key);
                if (agreeAllCheckbox.checked) {
                    agreeAllCheckbox.checked = false;
                    showWarning();
                }
            }
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode('この条項に同意する'));

        const shareBtn = document.createElement('a');
        shareBtn.className = 'twitter-btn small icon-only';
        shareBtn.href = tweetUrlForClause(chapter, index, text);
        shareBtn.target = '_blank';
        shareBtn.rel = 'noopener noreferrer';
        shareBtn.setAttribute('aria-label', 'Xでシェア');
        shareBtn.title = 'Xでシェア';
        shareBtn.appendChild(createXIcon());

        controls.appendChild(label);
        controls.appendChild(shareBtn);

        wrapper.appendChild(title);
        wrapper.appendChild(body);
        wrapper.appendChild(controls);

        seen.add(key);
        return wrapper;
    }

    function appendBatch(startIndex, count) {
        const frag = document.createDocumentFragment();
        for (let i = 0n; i < count; i++) {
            frag.appendChild(buildClauseElement(startIndex + i));
        }
        clauseList.appendChild(frag);
        nextIndex = startIndex + count;
    }

    function loadMore() {
        if (loading) return;
        loading = true;
        appendBatch(nextIndex, BigInt(BATCH_SIZE));
        loading = false;
    }

    function setChapter(chapter) {
        currentChapter = chapter;
        chapterSelect.value = String(chapter);
        chapterHeading.textContent = `第${chapter}章`;
    }

    function scrollToClause(index) {
        const target = index === 1n ? chapterHeading : document.getElementById(`clause-${index}`);
        if (!target) return;
        const stickyOffset = document.getElementById('toolbar').getBoundingClientRect().bottom;
        const top = target.getBoundingClientRect().top + window.scrollY - stickyOffset - 10;
        window.scrollTo({ top, behavior: 'instant' in window ? 'instant' : 'auto' });
    }

    function jumpTo(index, updateUrl = true) {
        clauseList.innerHTML = '';
        seen.clear();
        nextIndex = index < 1n ? 1n : index;
        loadMore();
        requestAnimationFrame(() => {
            requestAnimationFrame(() => scrollToClause(index));
        });
        if (updateUrl) {
            const url = new URL(location.href);
            setClauseParams(url, currentChapter, index);
            history.replaceState(null, '', url);
        }
    }

    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                loadMore();
            }
        }
    }, { rootMargin: '600px' });

    observer.observe(sentinel);

    function parseIndex(raw) {
        const trimmed = raw.trim();
        if (!/^\d+$/.test(trimmed)) return null;
        const index = BigInt(trimmed);
        return index >= 1n ? index : null;
    }

    jumpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = parseIndex(jumpInput.value);
        if (value !== null) {
            jumpTo(value);
        }
    });

    chapterSelect.addEventListener('change', () => {
        setChapter(Number(chapterSelect.value));
        jumpInput.value = '1';
        jumpTo(1n);
    });

    agreeAllCheckbox.addEventListener('change', () => {
        if (agreeAllCheckbox.checked) {
            for (const idx of seen) {
                agreed.add(idx);
            }
            document.querySelectorAll('.clause input[type="checkbox"]').forEach((cb) => {
                cb.checked = true;
            });
            warningBar.classList.add('hidden');
        }
    });

    agreeAllBtn.addEventListener('click', () => {
        if (!agreeAllCheckbox.checked) {
            showWarning();
            return;
        }
        agreeAllStatus.agreedAll = true;
        agreeAllStatus.count += 1;
        saveAgreeAllStatus(agreeAllStatus);
        updateAgreeStatusDisplay();
        completeOverlay.classList.remove('hidden');
    });

    completeShareBtn.addEventListener('click', () => {
        window.open(tweetUrlForAllAgreed(), '_blank', 'noopener,noreferrer');
    });

    closeCompleteBtn.addEventListener('click', () => {
        completeOverlay.classList.add('hidden');
    });

    function indexFromQuery() {
        const raw = new URLSearchParams(location.search).get('clause');
        if (raw === null) return null;
        return parseIndex(raw);
    }

    function chapterFromQuery() {
        const raw = new URLSearchParams(location.search).get('chapter');
        if (raw === null || !/^\d+$/.test(raw)) return null;
        const chapter = Number(raw);
        return chapter >= 1 && chapter <= CHAPTERS.length ? chapter : null;
    }

    // 参照リンクで移動したあとの「戻る」「進む」
    window.addEventListener('popstate', () => {
        const index = indexFromQuery() ?? 1n;
        setChapter(chapterFromQuery() ?? 1);
        jumpInput.value = String(index);
        jumpTo(index, false);
    });

    // initial load
    // 章や条の指定が無効なら1として扱い、URLも合わせる
    function normalizeUrl() {
        const params = new URLSearchParams(location.search);
        const badChapter = params.has('chapter') && chapterFromQuery() === null;
        const badClause = params.has('clause') && indexFromQuery() === null;
        if (!badChapter && !badClause) return;
        const url = new URL(location.href);
        setClauseParams(url, chapterFromQuery() ?? 1, indexFromQuery() ?? 1n);
        history.replaceState(null, '', url);
    }

    normalizeUrl();
    setChapter(chapterFromQuery() ?? 1);

    if (agreeAllStatus.agreedAll) {
        agreeAllCheckbox.checked = true;
    }
    updateAgreeStatusDisplay();

    const queryIndex = indexFromQuery();
    if (queryIndex !== null) {
        jumpInput.value = String(queryIndex);
        jumpTo(queryIndex, false);
        window.addEventListener('load', () => scrollToClause(queryIndex));
    } else {
        loadMore();
        loadMore();
    }
})();
