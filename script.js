(() => {
    'use strict';

    const STORAGE_KEY = 'mugenKiyaku.agreedIndices.v1';
    const MIN_LEN = 40;
    const MAX_LEN = 400;
    const BATCH_SIZE = 20;

    const CHAR_POOL =
        'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん' +
        'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン' +
        '一二三四五六七八九十本条項者当社利用契約規定同意権利義務責任損害賠償禁止事項変更通知情報管理' +
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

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

    function hashSeed(index) {
        let h = 2166136261 ^ index;
        h = Math.imul(h, 16777619);
        h ^= h >>> 13;
        h = Math.imul(h, 16777619);
        return h >>> 0;
    }

    function generateClauseText(index) {
        const rand = mulberry32(hashSeed(index));
        const len = MIN_LEN + Math.floor(rand() * (MAX_LEN - MIN_LEN + 1));
        let out = '';
        for (let i = 0; i < len; i++) {
            out += CHAR_POOL[Math.floor(rand() * CHAR_POOL.length)];
        }
        return out;
    }

    function loadAgreed() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return new Set();
            return new Set(JSON.parse(raw));
        } catch (e) {
            return new Set();
        }
    }

    function saveAgreed(set) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    }

    const agreed = loadAgreed();
    const seen = new Set();
    let nextIndex = 0;
    let loading = false;

    const clauseList = document.getElementById('clause-list');
    const sentinel = document.getElementById('sentinel');
    const agreedCountEl = document.getElementById('agreed-count');
    const seenCountEl = document.getElementById('seen-count');
    const progressFill = document.getElementById('progress-fill');
    const jumpForm = document.getElementById('jump-form');
    const jumpInput = document.getElementById('jump-input');
    const agreeAllBtn = document.getElementById('agree-all-btn');
    const agreeAllCheckbox = document.getElementById('agree-all-checkbox');
    const warningBar = document.getElementById('warning-bar');
    const completeOverlay = document.getElementById('complete-overlay');
    const completeShareBtn = document.getElementById('complete-share-btn');
    const viewAgreedBtn = document.getElementById('view-agreed-btn');
    const closeCompleteBtn = document.getElementById('close-complete-btn');
    const agreedOverlay = document.getElementById('agreed-overlay');
    const agreedList = document.getElementById('agreed-list');
    const closeAgreedBtn = document.getElementById('close-agreed-btn');

    function tweetUrlForClause(index, text) {
        const limit = 260;
        const body = text.length > limit ? text.slice(0, limit) + '…' : text;
        const status = `【第${index}条】\n${body}`;
        const url = new URL('https://twitter.com/intent/tweet');
        url.searchParams.set('text', status);
        url.searchParams.set('url', location.href.split('#')[0] + `#clause-${index}`);
        return url.toString();
    }

    function tweetUrlForAllAgreed() {
        const count = agreed.size;
        const status = `無限規約の${count}件の条項すべてに同意しました。`;
        const url = new URL('https://twitter.com/intent/tweet');
        url.searchParams.set('text', status);
        url.searchParams.set('url', location.href.split('#')[0]);
        return url.toString();
    }

    function updateCounters() {
        agreedCountEl.textContent = String(agreed.size);
        seenCountEl.textContent = String(seen.size);
        const ratio = seen.size === 0 ? 0 : agreed.size / seen.size;
        progressFill.style.width = `${Math.min(100, Math.round(ratio * 100))}%`;
    }

    let warningTimer = null;
    function showWarning() {
        warningBar.classList.remove('hidden');
        clearTimeout(warningTimer);
        warningTimer = setTimeout(() => {
            warningBar.classList.add('hidden');
        }, 4000);
    }

    function allSeenAgreed() {
        if (seen.size === 0) return false;
        for (const idx of seen) {
            if (!agreed.has(idx)) return false;
        }
        return true;
    }

    function buildClauseElement(index) {
        const text = generateClauseText(index);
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
        checkbox.checked = agreed.has(index) || agreeAllCheckbox.checked;
        if (checkbox.checked) {
            agreed.add(index);
        }
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                agreed.add(index);
            } else {
                agreed.delete(index);
                if (agreeAllCheckbox.checked) {
                    agreeAllCheckbox.checked = false;
                    showWarning();
                }
            }
            saveAgreed(agreed);
            updateCounters();
        });
        label.appendChild(checkbox);
        label.appendChild(document.createTextNode('この条項に同意する'));

        const shareBtn = document.createElement('a');
        shareBtn.className = 'twitter-btn small';
        shareBtn.href = tweetUrlForClause(index, text);
        shareBtn.target = '_blank';
        shareBtn.rel = 'noopener noreferrer';
        shareBtn.textContent = 'Xでシェア';

        controls.appendChild(label);
        controls.appendChild(shareBtn);

        wrapper.appendChild(title);
        wrapper.appendChild(body);
        wrapper.appendChild(controls);

        seen.add(index);
        return wrapper;
    }

    function appendBatch(startIndex, count) {
        const frag = document.createDocumentFragment();
        for (let i = 0; i < count; i++) {
            frag.appendChild(buildClauseElement(startIndex + i));
        }
        clauseList.appendChild(frag);
        nextIndex = startIndex + count;
        updateCounters();
    }

    function loadMore() {
        if (loading) return;
        loading = true;
        appendBatch(nextIndex, BATCH_SIZE);
        loading = false;
    }

    function jumpTo(index) {
        clauseList.innerHTML = '';
        seen.clear();
        nextIndex = Math.max(0, index);
        loadMore();
        window.scrollTo({ top: clauseList.offsetTop - 10, behavior: 'instant' in window ? 'instant' : 'auto' });
    }

    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                loadMore();
            }
        }
    }, { rootMargin: '600px' });

    observer.observe(sentinel);

    jumpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = parseInt(jumpInput.value, 10);
        if (Number.isFinite(value) && value >= 0) {
            jumpTo(value);
        }
    });

    agreeAllCheckbox.addEventListener('change', () => {
        if (agreeAllCheckbox.checked) {
            for (const idx of seen) {
                agreed.add(idx);
            }
            document.querySelectorAll('.clause input[type="checkbox"]').forEach((cb) => {
                cb.checked = true;
            });
            saveAgreed(agreed);
            updateCounters();
            warningBar.classList.add('hidden');
        }
    });

    agreeAllBtn.addEventListener('click', () => {
        if (!agreeAllCheckbox.checked || !allSeenAgreed()) {
            showWarning();
            return;
        }
        completeOverlay.classList.remove('hidden');
    });

    completeShareBtn.addEventListener('click', () => {
        window.open(tweetUrlForAllAgreed(), '_blank', 'noopener,noreferrer');
    });

    closeCompleteBtn.addEventListener('click', () => {
        completeOverlay.classList.add('hidden');
    });

    function renderAgreedList() {
        agreedList.innerHTML = '';
        const sorted = Array.from(agreed).sort((a, b) => a - b);
        if (sorted.length === 0) {
            const empty = document.createElement('p');
            empty.textContent = '同意した規約はまだありません。';
            agreedList.appendChild(empty);
            return;
        }
        for (const index of sorted) {
            const text = generateClauseText(index);
            const item = document.createElement('div');
            item.className = 'agreed-item';

            const title = document.createElement('h4');
            title.textContent = `第${index}条`;

            const body = document.createElement('p');
            body.textContent = text;

            const shareBtn = document.createElement('a');
            shareBtn.className = 'twitter-btn small';
            shareBtn.href = tweetUrlForClause(index, text);
            shareBtn.target = '_blank';
            shareBtn.rel = 'noopener noreferrer';
            shareBtn.textContent = 'Xでシェア';

            item.appendChild(title);
            item.appendChild(body);
            item.appendChild(shareBtn);
            agreedList.appendChild(item);
        }
    }

    viewAgreedBtn.addEventListener('click', () => {
        renderAgreedList();
        completeOverlay.classList.add('hidden');
        agreedOverlay.classList.remove('hidden');
    });

    closeAgreedBtn.addEventListener('click', () => {
        agreedOverlay.classList.add('hidden');
    });

    // initial load
    loadMore();
    loadMore();
})();
