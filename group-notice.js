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
    const DETAIL_LABELS = {
        ja: 'お知らせの詳細',
        en: 'Notice details',
        vi: 'Chi tiết thông báo',
        zh: '公告详情',
        'zh-tw': '公告詳情'
    };
    const CLOSE_LABELS = {
        ja: '閉じる',
        en: 'Close',
        vi: 'Đóng',
        zh: '关闭',
        'zh-tw': '關閉'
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
        const detailLabel = DETAIL_LABELS[labelKey] || DETAIL_LABELS.ja;
        const closeLabel = CLOSE_LABELS[labelKey] || CLOSE_LABELS.ja;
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
            #group-notice-dialog::backdrop {
                background: rgb(2 6 23 / 70%);
                backdrop-filter: blur(4px);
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
        section.className = 'relative flex items-center bg-amber-300 text-amber-950 border-b-2 border-amber-500 shadow-md';
        section.setAttribute('role', 'region');
        section.setAttribute('aria-label', label);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-amber-950';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-label', `${label}: ${detailLabel}`);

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
        button.appendChild(row);
        button.className = 'min-w-0 flex-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-amber-950';

        const dismissButton = document.createElement('button');
        dismissButton.type = 'button';
        dismissButton.className = 'mr-2 shrink-0 grid h-8 w-8 place-items-center rounded-full text-xl font-black leading-none text-amber-950 hover:bg-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-950';
        dismissButton.textContent = '×';
        dismissButton.setAttribute('aria-label', `${closeLabel}: ${label}`);
        dismissButton.addEventListener('click', () => section.remove());

        section.append(button, dismissButton);
        header.appendChild(section);

        const dialog = document.createElement('dialog');
        dialog.id = 'group-notice-dialog';
        dialog.className = 'w-[calc(100%-2rem)] max-w-2xl rounded-2xl p-0 shadow-2xl';
        dialog.setAttribute('aria-labelledby', 'group-notice-dialog-title');

        const dialogContent = document.createElement('div');
        dialogContent.className = 'p-6 sm:p-8';

        const dialogHeader = document.createElement('div');
        dialogHeader.className = 'mb-5 flex items-center justify-between gap-4';

        const dialogTitle = document.createElement('h2');
        dialogTitle.id = 'group-notice-dialog-title';
        dialogTitle.className = 'text-lg font-bold text-slate-900';
        dialogTitle.textContent = `📢 ${detailLabel}`;

        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = 'rounded-full bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200';
        closeButton.textContent = closeLabel;
        closeButton.addEventListener('click', () => dialog.close());

        const detailText = document.createElement('p');
        detailText.className = 'whitespace-pre-wrap break-words text-sm leading-7 text-slate-700';
        detailText.textContent = text;

        dialogHeader.append(dialogTitle, closeButton);
        dialogContent.append(dialogHeader, detailText);
        dialog.appendChild(dialogContent);
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            dialog.close();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && dialog.open) {
                event.preventDefault();
                dialog.close();
            }
        });
        document.body.appendChild(dialog);
        button.addEventListener('click', () => dialog.showModal());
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

    window.groupNoticeReady = loadNotice();
})();
