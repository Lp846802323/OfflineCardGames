/* 出牌倒计时：人类回合出现 .gd-timer[data-run="1"] 时从 20 开始倒数（对齐腾讯大掼蛋）；
 * Blazor 重渲染保留 DOM 元素时倒计时持续；元素被替换则重新计 20。
 * 到 0 自动出牌：有选中牌直接出；没有则先按一次提示再出；压不过（出牌钮不可用）则点不出。
 * 并弹"你操作太慢了"提示，对齐腾讯超时体验。 */
(function () {
    'use strict';
    var TOTAL = 20;

    function qs(sel) { return document.querySelector(sel); }

    function autoAct() {
        var play = qs('.gd-actions .gd-btn-primary:not([disabled])');
        if (play) { play.click(); return; }
        var hint = qs('.gd-actions .gd-btn-hint:not([disabled])');
        if (hint) {
            hint.click();
            setTimeout(function () {
                var p = qs('.gd-actions .gd-btn-primary:not([disabled])');
                if (p) p.click();
                else {
                    var pass = qs('.gd-actions .gd-btn-pass:not([disabled])');
                    if (pass) pass.click();
                }
            }, 300);
        }
    }

    function slowToast() {
        var t = document.createElement('div');
        t.className = 'gd-toast gd-toast-slow';
        t.textContent = '你操作太慢了';
        document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 2500);
    }

    setInterval(function () {
        var el = qs('.gd-timer');
        if (!el || el.getAttribute('data-run') !== '1') return;
        if (!el.__start) el.__start = Date.now();
        var left = TOTAL - Math.floor((Date.now() - el.__start) / 1000);
        var b = el.querySelector('b');
        if (left > 0) {
            if (b) b.textContent = left;
            el.classList.toggle('hot', left <= 5);
            return;
        }
        if (b) b.textContent = 0;
        el.classList.add('hot');
        if (!el.__done) {
            el.__done = true;
            slowToast();
            autoAct();
        }
    }, 250);
})();
