"""ricekit dots: one dot per tab and the active title, centred. Nothing else."""
# --- ricekit shared helpers (inlined into each tab bar at install time) ---
import os
import time

import kitty.tab_bar as _tb
from kitty.boss import get_boss
from kitty.fast_data_types import Screen, add_timer, get_options, wcswidth
from kitty.tab_bar import DrawData, ExtraData, TabBarData, as_rgb
from kitty.utils import color_as_int

_stats = {'cpu': 0, 'ram': 0}
_prev = [None]


def _c(color) -> int:
    return as_rgb(color_as_int(color))


def _ansi(n: int) -> int:
    return _c(getattr(get_options(), f'color{n}'))


def _cpu() -> int:
    with open('/proc/stat') as f:
        p = [int(x) for x in f.readline().split()[1:]]
    idle, total = p[3] + p[4], sum(p)
    old, _prev[0] = _prev[0], (idle, total)
    if not old or total == old[1]:
        return 0
    return round(100 * (1 - (idle - old[0]) / (total - old[1])))


def _ram() -> int:
    m = {}
    with open('/proc/meminfo') as f:
        for line in f:
            k, v = line.split(':', 1)
            m[k] = int(v.split()[0])
    return round(100 * (1 - m['MemAvailable'] / m['MemTotal']))


def _tick(timer_id) -> None:
    try:
        _stats['cpu'], _stats['ram'] = _cpu(), _ram()
    except Exception:
        pass
    tm = get_boss().active_tab_manager
    if tm is not None:
        tm.mark_tab_bar_dirty()


def _timer() -> None:
    if not getattr(_tb, '_ricekit_timer', None):
        _tb._ricekit_timer = add_timer(_tick, 2.0, True)


def _cwd() -> str:
    w = get_boss().active_window
    return (w.cwd_of_child if w else None) or ''


def _short(path: str) -> str:
    home = os.path.expanduser('~')
    if path.startswith(home):
        path = '~' + path[len(home):]
    parts = path.split('/')
    return '…/' + '/'.join(parts[-2:]) if len(parts) > 3 else path


def _branch(path: str) -> str:
    while path and path != '/':
        g = os.path.join(path, '.git')
        try:
            if os.path.isfile(g):
                with open(g) as f:
                    g = os.path.join(path, f.read().split('gitdir:', 1)[1].strip())
            with open(os.path.join(g, 'HEAD')) as f:
                head = f.read().strip()
            return head.rsplit('/', 1)[-1] if head.startswith('ref:') else head[:7]
        except (OSError, IndexError):
            path = os.path.dirname(path)
    return ''


def _draw(screen: Screen, text: str, fg: int, bg: int, bold: bool = False) -> None:
    c = screen.cursor
    c.fg, c.bg, c.bold = fg, bg, bold
    screen.draw(text)


def _title(tab: TabBarData, room: int) -> str:
    t = tab.title
    room = max(6, room)
    return t[:room - 1] + '…' if len(t) > room else t


def _right(screen: Screen, segs, bar: int) -> None:
    """Right-align (text, fg, bg, bold) segments, dropping from the left when there is no room."""
    free = screen.columns - screen.cursor.x
    while segs and sum(wcswidth(s[0]) for s in segs) + 1 > free:
        segs.pop(0)
    width = sum(wcswidth(s[0]) for s in segs)
    _draw(screen, ' ' * max(0, free - width), bar, bar)
    for text, fg, bg, bold in segs:
        _draw(screen, text, fg, bg, bold)
# --- end helpers ---



def draw_tab(draw_data: DrawData, screen: Screen, tab: TabBarData, before: int,
             max_title_length: int, index: int, is_last: bool, extra_data: ExtraData) -> int:
    bar, acc, mut = _c(draw_data.default_bg), _c(draw_data.active_bg), _c(draw_data.inactive_fg)
    tm = get_boss().active_tab_manager
    if index == 1 and tm is not None:
        dots = ''.join('●' if t.id == tm.active_tab.id else '·' for t in tm.tabs)
        label = f'{dots}   {_title(tm.active_tab, 40) if tm.active_tab else ""}'
        pad = max(0, (screen.columns - wcswidth(label)) // 2)
        _draw(screen, ' ' * pad, bar, bar)
        for ch in dots:
            _draw(screen, ch, acc if ch == '●' else mut, bar, ch == '●')
        _draw(screen, label[len(dots):], mut, bar)
    if is_last:
        _draw(screen, ' ' * max(0, screen.columns - screen.cursor.x), bar, bar)
    return screen.cursor.x
