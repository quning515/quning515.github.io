(function () {
    const API_BASE = 'https://fujimirv.jptungri.shop';
    const GROUP_ID = 38;
    const LABELS = {
        ja: 'お知らせ',
        en: 'Notice',
        vi: 'Thông báo',
        zh: '公告',
        'zh-tw': '公告'
    };

    function getNoticeText(payload) {
        if (typeof payload === 'string') return payload.trim();
        if (!payload || typeof payload !== 'object') return '';

        const fields = ['notice', 'content', 'message', 'announcement', 'noticeContent', 'activity'];
        for (const field of fields) {
            const value = payload[field];
            if (typeof value === 'string' && value.trim()) return value.trim();
            if (value && typeof value === 'object') {
                const nestedText = getNoticeText(value);
                if (nestedText) return nestedText;
            }
        }
        return '';
    }

    async function fetchNotice(url) {
        const response = await fetch(url, {
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) {
            throw new Error(`公告读取失败 (HTTP ${response.status})`);
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            throw new Error('公告 API 返回的不是 JSON');
        }

        return getNoticeText(await response.json());
    }

    function renderNotice(text) {
        const header = document.querySelector('body > header');
        if (!header) return;

        const language = document.documentElement.lang.toLowerCase();
        const labelKey = language === 'zh-hans' || language === 'zh-cn' ? 'zh' : language;
        const label = LABELS[labelKey] || LABELS.ja;
        const style = document.createElement('style');
        style.textContent = `
            @keyframes group-notice-scroll {
                from { transform: translateX(0); }
                to { transform: translateX(-50%); }
            }
            .group-notice-track {
                display: flex;
                width: max-content;
                animation: group-notice-scroll 24s linear infinite;
            }
            #group-notice:hover .group-notice-track,
            #group-notice:focus-within .group-notice-track {
                animation-play-state: paused;
            }
            @media (prefers-reduced-motion: reduce) {
                .group-notice-track {
                    width: 100%;
                    animation: none;
                }
                .group-notice-copy + .group-notice-copy {
                    display: none;
                }
            }
        `;
        document.head.appendChild(style);

        const section = document.createElement('section');
        section.id = 'group-notice';
        section.className = 'bg-amber-300 text-amber-950 border-b-2 border-amber-500 shadow-md';
        section.setAttribute('role', 'region');
        section.setAttribute('aria-label', label);

        const row = document.createElement('div');
        row.className = 'max-w-6xl mx-auto px-4 py-3 flex items-center gap-3';

        const badge = document.createElement('span');
        badge.className = 'shrink-0 rounded-full bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow';
        badge.textContent = `📢 ${label}`;

        const viewport = document.createElement('div');
        viewport.className = 'overflow-hidden flex-1 font-bold text-sm sm:text-base';

        const accessibleText = document.createElement('p');
        accessibleText.className = 'sr-only';
        accessibleText.textContent = text;

        const track = document.createElement('div');
        track.className = 'group-notice-track';
        track.setAttribute('aria-hidden', 'true');

        for (let copyIndex = 0; copyIndex < 2; copyIndex++) {
            const copy = document.createElement('span');
            copy.className = 'group-notice-copy whitespace-nowrap pr-16';
            copy.textContent = text;
            track.appendChild(copy);
        }

        viewport.append(accessibleText, track);
        row.append(badge, viewport);
        section.appendChild(row);
        header.insertAdjacentElement('afterend', section);
    }

    async function loadNotice() {
        let notice;
        let noticeApiError;
        try {
            notice = await fetchNotice(`${API_BASE}/api/public/group-activities/${GROUP_ID}/notice`);
            if (notice) renderNotice(notice);
            return;
        } catch (error) {
            noticeApiError = error;
        }

        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        try {
            notice = await fetchNotice(
                `${API_BASE}/api/public/group-activities/${GROUP_ID}/calendar?month=${month}`
            );
            if (notice) renderNotice(notice);
        } catch (calendarError) {
            console.error('团体公告加载失败:', { noticeApiError, calendarError });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadNotice, { once: true });
    } else {
        loadNotice();
    }
})();
