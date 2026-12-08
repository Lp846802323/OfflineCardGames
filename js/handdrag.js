/* 离线掼蛋 · 手牌拖动（Pointer Events 统一鼠标与触屏）
 * 长按 260ms 或按下后移动超过阈值即进入拖动；拖动结束回调 .NET JsReorder(from, insert)。
 * 短按不打断 Blazor 的点击选牌逻辑。
 */
window.gdHandDrag = (function () {
    var LONG_PRESS_MS = 260;
    var MOVE_TOL = 9;

    function init(container, dotNetRef) {
        if (!container || container.__gdDrag) return;
        var st = {
            container: container, ref: dotNetRef,
            down: null, timer: 0, dragging: false,
            ghost: null, from: -1, over: -1, before: true, suppress: false
        };
        container.__gdDrag = st;

        function wraps() {
            return Array.prototype.slice.call(container.querySelectorAll('.gd-cardwrap'));
        }
        function indexOf(el) { return wraps().indexOf(el); }
        function noDrag() { return container.classList.contains('gd-nodrag'); }

        function startDrag() {
            if (!st.down) return;
            st.dragging = true;
            st.from = st.down.index;
            var wrap = wraps()[st.from];
            if (wrap) {
                st.ghost = wrap.cloneNode(true);
                st.ghost.className += ' gd-ghost';
                document.body.appendChild(st.ghost);
                moveGhost(st.down.x, st.down.y);
            }
            document.body.classList.add('gd-dragging');
            if (st.down.wrap) st.down.wrap.classList.add('gd-dragsrc');
        }

        function moveGhost(x, y) {
            if (!st.ghost) return;
            st.ghost.style.left = x + 'px';
            st.ghost.style.top = y + 'px';
        }

        function clearMarks() {
            wraps().forEach(function (w) {
                w.classList.remove('gd-drop-before', 'gd-drop-after', 'gd-dragsrc');
            });
        }

        function updateHover(x, y) {
            var mark = { over: -1, before: true };
            if (st.ghost) st.ghost.style.display = 'none';
            var el = document.elementFromPoint(x, y);
            if (st.ghost) st.ghost.style.display = '';
            var wrap = el && el.closest ? el.closest('.gd-cardwrap') : null;
            clearMarks();
            if (wrap && container.contains(wrap)) {
                var r = wrap.getBoundingClientRect();
                var before = x < r.left + r.width / 2;
                wrap.classList.add(before ? 'gd-drop-before' : 'gd-drop-after');
                mark.over = indexOf(wrap);
                mark.before = before;
            }
            st.over = mark.over;
            st.before = mark.before;
        }

        function endDrag(commit) {
            var from = st.from, over = st.over, before = st.before;
            var total = wraps().length;
            cleanupDrag();
            if (!commit || from < 0) return;
            var insert;
            if (over < 0) {
                var x = st.upX || 0;
                var cr = container.getBoundingClientRect();
                insert = x < cr.left + cr.width / 2 ? 0 : total;
            } else {
                insert = before ? over : over + 1;
            }
            if (insert !== from && insert !== from + 1) {
                st.suppress = true;
                st.ref.invokeMethodAsync('JsReorder', from, insert);
            }
        }

        function cleanupDrag() {
            st.dragging = false;
            st.from = -1; st.over = -1;
            if (st.ghost && st.ghost.parentNode) st.ghost.parentNode.removeChild(st.ghost);
            st.ghost = null;
            clearMarks();
            document.body.classList.remove('gd-dragging');
        }

        function onDown(e) {
            if (noDrag()) return;
            if (e.button !== undefined && e.button !== 0) return;
            var wrap = e.target.closest ? e.target.closest('.gd-cardwrap') : null;
            if (!wrap || !container.contains(wrap)) return;
            st.down = { x: e.clientX, y: e.clientY, index: indexOf(wrap), wrap: wrap };
            st.dragging = false;
            st.timer = setTimeout(startDrag, LONG_PRESS_MS);
        }

        function onMove(e) {
            if (!st.down && !st.dragging) return;
            var x = e.clientX, y = e.clientY;
            if (!st.dragging) {
                var dx = x - st.down.x, dy = y - st.down.y;
                if (dx * dx + dy * dy > MOVE_TOL * MOVE_TOL) {
                    clearTimeout(st.timer);
                    st.down = null;
                }
                return;
            }
            e.preventDefault();
            moveGhost(x, y);
            updateHover(x, y);
        }

        function onUp(e) {
            clearTimeout(st.timer);
            st.upX = e.clientX;
            if (st.dragging) { endDrag(true); }
            st.down = null;
        }

        function onCancel() {
            clearTimeout(st.timer);
            if (st.dragging) endDrag(false);
            st.down = null;
        }

        function onClickCapture(e) {
            if (!st.suppress) return;
            st.suppress = false;
            e.stopPropagation();
            e.preventDefault();
        }

        container.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
        container.addEventListener('click', onClickCapture, true);
    }

    function destroy(container) {
        if (!container || !container.__gdDrag) return;
        delete container.__gdDrag;
    }

    return { init: init, destroy: destroy };
})();
