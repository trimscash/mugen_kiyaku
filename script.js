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

    // 各章はそれぞれ第1条から無限に続く
    const CHAPTERS = [
        { charPool: KANA_POOL + '、。', wordProbability: WORD_PROBABILITY },
        { charPool: ALPHABET_POOL, wordProbability: 0 },
        { charPool: KANA_POOL, wordProbability: 0 },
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

    function generateClauseText(chapter, index) {
        const { charPool, wordProbability } = CHAPTERS[chapter - 1];
        // 第1章は章の導入前に共有されたURLの本文が変わらないよう、条番号だけをシードにする
        const rand = mulberry32(hashSeed(chapter === 1 ? String(index) : `${chapter}:${index}`));
        const len = MIN_LEN + Math.floor(rand() * (MAX_LEN - MIN_LEN + 1));
        let out = '';
        for (let i = 0; i < len; i++) {
            if (rand() < wordProbability) {
                out += WORD_LIST[Math.floor(rand() * WORD_LIST.length)];
            } else {
                out += charPool[Math.floor(rand() * charPool.length)];
            }
        }
        return out;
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(status));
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
        const prefix = `【第${chapter}章 第${index}条】\n`;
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
        body.textContent = text;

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
        return BigInt(trimmed);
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

    // initial load
    CHAPTERS.forEach((_, i) => {
        chapterSelect.add(new Option(`第${i + 1}章`, String(i + 1)));
    });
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
