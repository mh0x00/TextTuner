(function() {
    'use strict';

    const STYLE_ID = 'deepseek-full-rtl-v11';

    function injectRTLStyles() {
        const html = document.documentElement;
        if (html.getAttribute('dir') !== 'rtl') {
            html.setAttribute('dir', 'rtl');
            html.setAttribute('lang', 'fa');
        }

        if (!document.getElementById(STYLE_ID)) {
            const style = document.createElement('style');
            style.id = STYLE_ID;
            style.textContent = `
            
                html[dir="rtl"],
                html[dir="rtl"] body {
                    direction: rtl !important;
                    text-align: right;
                    overflow-x: hidden !important;
                }

            
                html[dir="rtl"] .ds-rtl-sidebar-container {
                    right: 0 !important;
                    left: auto !important;
                    transform-origin: right center !important;
                    border-left: 1px solid rgba(255, 255, 255, 0.08) !important;
                    border-right: none !important;
                }

    
                html[dir="rtl"] .ds-rtl-icon-group {
                    display: flex !important;
                    align-items: center !important;
                    gap: 8px !important;
                    margin-right: auto !important;
                }

                html[dir="rtl"] .ds-button--icon {
                    margin-inline: 2px !important;
                }

        
                html[dir="rtl"].ds-sidebar-is-closed .ds-rtl-floating-controls {
                    position: fixed !important;
                    top: 12px !important;
                    right: 16px !important;
                    left: auto !important;
                    z-index: 99999 !important;
                    display: flex !important;
                    flex-direction: row !important;
                    align-items: center !important;
                    gap: 8px !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    transform: none !important;
                    background: transparent !important;
                }

                
                html[dir="rtl"].ds-sidebar-is-closed .ds-rtl-chat-title {
                    padding-right: 145px !important;
                    padding-left: 24px !important;
                    box-sizing: border-box !important;
                }

                html[dir="rtl"] textarea {
                    direction: rtl !important;
                    text-align: right !important;
                    unicode-bidi: plaintext !important;
                }

                
                html[dir="rtl"] pre,
                html[dir="rtl"] code,
                html[dir="rtl"] .katex,
                html[dir="rtl"] .md-code-block {
                    direction: ltr !important;
                    text-align: left !important;
                    unicode-bidi: isolate !important;
                }

        
                html[dir="rtl"] .ds-markdown,
                html[dir="rtl"] p,
                html[dir="rtl"] li {
                    unicode-bidi: plaintext;
                }

                
                html[dir="rtl"] .ds-rtl-msg-nav {
                    right: auto !important;
                    left: 16px !important;
                    align-items: flex-start !important;
                }

                html[dir="rtl"] .ds-rtl-msg-nav > div,
                html[dir="rtl"] .ds-rtl-msg-nav [role="tooltip"] {
                    right: auto !important;
                    left: 100% !important;
                    margin-left: 8px !important;
                    margin-right: 0 !important;
                    text-align: right !important;
                    direction: rtl !important;
                }
            `;
            document.head.appendChild(style);
        }

        manageSidebarAndIcons();
        moveMessageNavigator();
    }

    function manageSidebarAndIcons() {
        
        const iconButtons = Array.from(document.querySelectorAll('.ds-button--icon'));
        if (iconButtons.length === 0) return;

        const headerButtons = iconButtons.slice(0, 3);
        const controlsWrapper = headerButtons[0]?.parentElement;

        if (!controlsWrapper) return;
        controlsWrapper.classList.add('ds-rtl-icon-group');

        let sidebarEl = controlsWrapper.closest('nav, aside');
        if (!sidebarEl) {
            let parent = controlsWrapper.parentElement;
            while (parent && parent !== document.body) {
                const rect = parent.getBoundingClientRect();
                if (rect.height > window.innerHeight * 0.8 && rect.width >= 200 && rect.width <= 360) {
                    sidebarEl = parent;
                    break;
                }
                parent = parent.parentElement;
            }
        }

        if (sidebarEl) {
            sidebarEl.classList.add('ds-rtl-sidebar-container');
            if (sidebarEl.style.transform && sidebarEl.style.transform.includes('-')) {
                sidebarEl.style.transform = sidebarEl.style.transform.replace(/-/g, '');
            }
        }

        const firstBtnRect = headerButtons[0].getBoundingClientRect();
        const isOffScreenOrCollapsed =
            !sidebarEl ||
            sidebarEl.getBoundingClientRect().width < 120 ||
            firstBtnRect.right > window.innerWidth + 10 ||
            firstBtnRect.left < -10 ||
            window.getComputedStyle(sidebarEl).visibility === 'hidden';

        if (isOffScreenOrCollapsed) {
            document.documentElement.classList.add('ds-sidebar-is-closed');
            controlsWrapper.classList.add('ds-rtl-floating-controls');
        } else {
            document.documentElement.classList.remove('ds-sidebar-is-closed');
            controlsWrapper.classList.remove('ds-rtl-floating-controls');
        }

        const topElements = document.querySelectorAll('div, header');
        topElements.forEach(el => {
            if (el.classList.contains('ds-rtl-chat-title') || el.contains(controlsWrapper)) return;
            const rect = el.getBoundingClientRect();
            if (rect.top >= 0 && rect.top < 25 && rect.height >= 32 && rect.height <= 65 && rect.width > window.innerWidth * 0.4) {
                if (el.innerText && el.innerText.trim().length > 0) {
                    el.classList.add('ds-rtl-chat-title');
                }
            }
        });
    }

    function moveMessageNavigator() {
        const candidates = document.querySelectorAll('div');
        candidates.forEach(el => {
            if (el.classList.contains('ds-rtl-msg-nav')) return;

            const style = window.getComputedStyle(el);
            const rect = el.getBoundingClientRect();

            const isFixedOrAbs = style.position === 'fixed' || style.position === 'absolute';
            const isNearRightEdge = rect.right > window.innerWidth - 50 && rect.width > 0 && rect.width < 60;
            const isVerticallyCentered = rect.top > 80 && rect.bottom < window.innerHeight - 80;
            const hasMultipleItems = el.children.length >= 2;

            if (isFixedOrAbs && isNearRightEdge && isVerticallyCentered && hasMultipleItems) {
                el.classList.add('ds-rtl-msg-nav');
            }
        });
    }

    injectRTLStyles();

    const observer = new MutationObserver(() => {
        injectRTLStyles();
    });

    observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
    });
})();