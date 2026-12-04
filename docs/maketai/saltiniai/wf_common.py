# Bendri žemo tikslumo maketų komponentai (HTML/CSS -> PNG per Playwright)

CSS = r"""
:root{--ink:#1b1b1b;--mu:#666;--li:#1b1b1b;--soft:#f0f0f0;--mid:#b9b9b9;--fill:#3a3a3a}
*{box-sizing:border-box}
body{margin:0;background:#fff;font-family:"Liberation Sans",Arial,sans-serif;color:var(--ink);font-size:13px;line-height:1.3}
.canvas{display:inline-block;padding:0;background:#fff}
.frame{width:1000px;border:2px solid var(--li);background:#fff;position:relative}
.chrome{height:30px;background:var(--soft);border-bottom:2px solid var(--li);display:flex;align-items:center;padding:0 10px;gap:6px}
.dot{width:10px;height:10px;border:1.6px solid var(--li);border-radius:50%}
.url{margin-left:26px;height:19px;width:430px;border:1.6px solid var(--li);border-radius:4px;font-size:10.5px;color:#444;padding:2px 7px;background:#fff}
.topbar{display:flex;align-items:center;gap:18px;padding:9px 16px;border-bottom:2px solid var(--li)}
.logo{border:2px solid var(--li);padding:4px 10px;font-weight:700;font-size:15px;letter-spacing:.3px}
.nav{font-size:13.5px}
.nav b{font-weight:700}
.sp{flex:1}
.bell{position:relative;width:30px;height:30px;border:1.6px solid var(--li);border-radius:50%;display:flex;align-items:center;justify-content:center}
.bell .cnt{position:absolute;top:-6px;right:-7px}
.user{display:flex;align-items:center;gap:6px;border:1.6px solid var(--li);border-radius:16px;padding:2px 10px 2px 3px;font-size:12.5px}
.cnt{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--ink);color:#fff;font-size:10px;font-weight:700;line-height:1}
.av{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1.6px solid var(--li);border-radius:50%;font-size:10.5px;font-weight:700;background:#fff;flex:none}
.av.sm{width:18px;height:18px;font-size:9px;border-width:1.3px}
.av.lg{width:30px;height:30px;font-size:13px}
.stack{display:inline-flex}
.stack .av{margin-left:-2px}
.stack .av:first-child{margin-left:0}
.mu{color:var(--mu)}
.s{font-size:11.5px}
.xs{font-size:10.5px}
.b{font-weight:700}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border:1.6px solid var(--li);border-radius:5px;padding:4px 10px;font-size:12px;background:#fff;white-space:nowrap;line-height:1.2}
.btn.pri{background:#222;color:#fff;border-color:#222}
.btn.dis{color:#a5a5a5;border-color:#bdbdbd}
.btn.sm{padding:2px 7px;font-size:11px}
.btn.ic{padding:3px 5px}
.btn.big{padding:9px 12px;font-size:13.5px}
.in{display:flex;align-items:center;border:1.6px solid var(--li);border-radius:4px;height:28px;padding:0 8px;color:#8a8a8a;font-size:12px;background:#fff}
.in.v{color:var(--ink)}
.in.err{border-width:2.4px}
.lbl{font-size:11.5px;margin:6px 0 3px}
.card{border:1.6px solid var(--li);border-radius:6px;padding:10px 12px;background:#fff}
.ct{display:flex;align-items:center;gap:7px;font-weight:700;font-size:13.5px;margin-bottom:8px}
.badge{display:inline-block;border:1.3px solid var(--li);border-radius:4px;padding:1px 6px;font-size:10.5px;font-weight:400;line-height:1.3;white-space:nowrap}
.badge.dark{background:#222;color:#fff;border-color:#222}
.badge.dash{border-style:dashed}
.chip{display:inline-flex;align-items:center;gap:4px;border:1.3px solid var(--li);border-radius:12px;padding:2px 9px;font-size:11.5px;white-space:nowrap}
.chip.on{background:#222;color:#fff;border-color:#222}
.cl{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:3px;background:#000;color:#fff;font-size:11px;font-weight:700;flex:none;line-height:1}
.ph{position:relative;border:1.6px solid var(--li);background:#fff;overflow:hidden}
.ph svg.x{position:absolute;inset:0;width:100%;height:100%}
.ph .phl{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;border:1.3px solid var(--li);padding:2px 8px;font-size:11.5px;white-space:nowrap}
.row{display:flex;align-items:center;gap:8px}
.col{display:flex;flex-direction:column}
.hr{height:0;border-top:1.3px solid var(--mid);margin:8px 0}
.tabsbar{display:flex;gap:0;padding:0 16px;border-bottom:2px solid var(--li);margin-top:6px}
.tab{display:flex;align-items:center;gap:6px;border:1.6px solid var(--li);border-bottom:none;background:var(--soft);padding:6px 14px;font-size:13px;margin-right:-1.6px;border-radius:4px 4px 0 0}
.tab.on{background:#fff;font-weight:700;position:relative;top:2px;padding-bottom:8px}
.triphead{padding:10px 16px 0;display:flex;align-items:flex-end;gap:12px}
.tt{font-size:20px;font-weight:700}
.bar{position:relative;height:9px;border:1.3px solid var(--li);border-radius:2px;background:#fff;overflow:hidden;display:flex}
.bar i{display:block;height:100%}
.bar i.y{background:#333}
.bar i.n{background:repeating-linear-gradient(45deg,#fff 0 2px,#777 2px 3.4px)}
.check{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;border:1.5px solid var(--li);border-radius:2px;flex:none}
.check.on{background:#222}
.radio{display:inline-flex;width:13px;height:13px;border:1.5px solid var(--li);border-radius:50%;flex:none;align-items:center;justify-content:center}
.radio.on::after{content:"";width:7px;height:7px;border-radius:50%;background:#222}
.num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1.6px solid var(--li);border-radius:50%;font-size:11px;font-weight:700;flex:none;background:#fff}
.num.f{background:#222;color:#fff;border-color:#222}
.seg{display:flex;border:1.6px solid var(--li);border-radius:5px;overflow:hidden}
.seg div{flex:1;text-align:center;padding:4px 4px;font-size:11.5px;border-left:1.3px solid var(--li)}
.seg div:first-child{border-left:none}
.seg .on{background:#222;color:#fff;font-weight:700}
.seg .dis{color:#a5a5a5}
.tile{border:1.6px solid var(--li);border-radius:6px;padding:8px 10px}
.tile .v{font-size:17px;font-weight:700;margin-top:3px}
.tile.hl{border-width:2.6px}
.note{font-size:11px;color:var(--mu)}
.modalbg{position:absolute;inset:0;background:rgba(0,0,0,.18)}
.modal{position:absolute;background:#fff;border:2px solid var(--li);border-radius:7px;padding:12px 14px;box-shadow:4px 4px 0 rgba(0,0,0,.25)}
/* telefonai */
.phone{position:relative;width:372px;height:712px;border:2.6px solid var(--li);border-radius:30px;padding:12px 6px;background:#fff}
.screen{position:relative;width:100%;height:100%;border:1.6px solid var(--li);border-radius:18px;overflow:hidden;background:#fff}
.status{height:22px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:10.5px;font-weight:700}
.appbar{display:flex;align-items:center;gap:8px;padding:6px 12px 8px;border-bottom:1.6px solid var(--li)}
.bnav{position:absolute;left:0;right:0;bottom:0;height:56px;border-top:1.6px solid var(--li);display:flex;background:#fff}
.bnav div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:9.5px;position:relative}
.bnav div.on{font-weight:700}
.bnav .ico{width:18px;height:18px;border:1.5px solid var(--li);border-radius:4px}
.bnav div.on .ico{background:#222}
.bnav .cnt{position:absolute;top:5px;left:50%;margin-left:4px}
.fab{position:absolute;right:14px;bottom:70px;width:50px;height:50px;border-radius:50%;background:#222;color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;box-shadow:2px 2px 0 rgba(0,0,0,.25)}
.cap{font-size:12.5px;font-weight:700;text-align:center;margin-top:8px}
"""

ICON = {
 'trash':'<svg width="13" height="13" viewBox="0 0 16 16"><path d="M2.5 4h11M6 4V2.3h4V4M4 4l.8 10h6.4L12 4M6.7 6.5v5M9.3 6.5v5" fill="none" stroke="#1b1b1b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
 'trash_g':'<svg width="13" height="13" viewBox="0 0 16 16"><path d="M2.5 4h11M6 4V2.3h4V4M4 4l.8 10h6.4L12 4M6.7 6.5v5M9.3 6.5v5" fill="none" stroke="#b0b0b0" stroke-width="1.5" stroke-linejoin="round"/></svg>',
 'pencil':'<svg width="13" height="13" viewBox="0 0 16 16"><path d="M2.5 13.5l.9-3.4 7.8-7.8 2.5 2.5-7.8 7.8zM9.8 3.7l2.5 2.5" fill="none" stroke="#1b1b1b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
 'bell':'<svg width="15" height="15" viewBox="0 0 16 16"><path d="M3.5 11.5V7.2a4.5 4.5 0 019 0v4.3l1.3 1.4H2.2zM6.4 13.8a1.7 1.7 0 003.2 0" fill="none" stroke="#1b1b1b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
 'copy':'<svg width="13" height="13" viewBox="0 0 16 16"><rect x="5" y="5" width="8.5" height="8.5" rx="1" fill="none" stroke="#1b1b1b" stroke-width="1.5"/><path d="M3 10.5V3h7.5" fill="none" stroke="#1b1b1b" stroke-width="1.5"/></svg>',
 'plus':'<svg width="12" height="12" viewBox="0 0 16 16"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="2"/></svg>',
 'drag':'<svg width="10" height="16" viewBox="0 0 10 16"><g fill="#1b1b1b"><circle cx="3" cy="3" r="1.3"/><circle cx="7" cy="3" r="1.3"/><circle cx="3" cy="8" r="1.3"/><circle cx="7" cy="8" r="1.3"/><circle cx="3" cy="13" r="1.3"/><circle cx="7" cy="13" r="1.3"/></g></svg>',
 'search':'<svg width="13" height="13" viewBox="0 0 16 16"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="#1b1b1b" stroke-width="1.6"/><path d="M10.3 10.3l3.8 3.8" stroke="#1b1b1b" stroke-width="1.8"/></svg>',
 'send':'<svg width="14" height="14" viewBox="0 0 16 16"><path d="M2 8l12-5.5L10.5 14l-2.2-4.6z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></svg>',
 'check':'<svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="#1b1b1b" stroke-width="2.2"/></svg>',
 'checkw':'<svg width="10" height="10" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="#fff" stroke-width="2.6"/></svg>',
 'info':'<svg width="15" height="15" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.3" fill="none" stroke="#1b1b1b" stroke-width="1.5"/><path d="M8 7v4.4M8 4.6v.1" stroke="#1b1b1b" stroke-width="1.8" stroke-linecap="round"/></svg>',
 'chev':'<svg width="10" height="10" viewBox="0 0 16 16"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="#1b1b1b" stroke-width="2"/></svg>',
 'back':'<svg width="12" height="12" viewBox="0 0 16 16"><path d="M10.5 2.5L5 8l5.5 5.5" fill="none" stroke="#1b1b1b" stroke-width="2"/></svg>',
 'close':'<svg width="12" height="12" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" stroke="#1b1b1b" stroke-width="2"/></svg>',
 'pin':'<svg width="12" height="14" viewBox="0 0 12 16"><path d="M6 15s-4.8-5.6-4.8-9A4.8 4.8 0 016 1.2 4.8 4.8 0 0110.8 6c0 3.4-4.8 9-4.8 9z" fill="none" stroke="#1b1b1b" stroke-width="1.5"/><circle cx="6" cy="6" r="1.7" fill="#1b1b1b"/></svg>',
 'link':'<svg width="13" height="13" viewBox="0 0 16 16"><path d="M6.5 9.5l3-3M5.2 7.6L3.6 9.2a2.5 2.5 0 003.5 3.5l1.6-1.6M10.8 8.4l1.6-1.6a2.5 2.5 0 00-3.5-3.5L7.3 4.9" fill="none" stroke="#1b1b1b" stroke-width="1.5"/></svg>',
}

XSVG = '<svg class="x" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="100" stroke="#ababab" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="100" y1="0" x2="0" y2="100" stroke="#ababab" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>'


def ph(w, h, label='', extra=''):
    lab = f'<div class="phl">{label}</div>' if label else ''
    ws = f'width:{w}px;' if isinstance(w, (int, float)) else f'width:{w};'
    return f'<div class="ph" style="{ws}height:{h}px;{extra}">{XSVG}{lab}</div>'


def cl(letter):
    return f'<span class="cl">{letter}</span>'


def av(ch, cls=''):
    return f'<span class="av {cls}">{ch}</span>'


def chrome(url):
    return ('<div class="chrome"><div class="dot"></div><div class="dot"></div><div class="dot"></div>'
            f'<div class="url">{url}</div></div>')


def topbar(admin=False, bell='3'):
    if admin:
        return ('<div class="topbar"><div class="logo">Bendrakeleivis</div>'
                '<div class="nav"><b>Administravimas</b> · Paskyros</div><div class="sp"></div>'
                '<div class="user"><span class="av">A</span>Administratorius ' + ICON['chev'] + '</div></div>')
    return ('<div class="topbar"><div class="logo">Bendrakeleivis</div><div class="nav">Mano kelionės</div>'
            '<div class="sp"></div>'
            f'<div class="bell">{ICON["bell"]}<span class="cnt">{bell}</span></div>'
            f'<div class="user"><span class="av">J</span>Jonas {ICON["chev"]}</div></div>')


TABS = [('Apžvalga', None), ('Pasiūlymai', '2'), ('Dienų planas', None), ('Išlaidos', '1'), ('Pokalbis', '2')]


def trip_header(active, read_chat=False):
    tabs = ''
    for name, c in TABS:
        on = ' on' if name == active else ''
        if name == 'Pokalbis' and read_chat:
            c = None
        cc = f'<span class="cnt">{c}</span>' if c else ''
        tabs += f'<div class="tab{on}">{name}{cc}</div>'
    head = ('<div class="triphead"><div><div class="row"><span class="tt">Kelionė į Romą</span>'
            '<span class="badge">Planuojama</span></div>'
            '<div class="mu s" style="margin-top:3px">Kryptis: Roma · datos renkamos (balsavo 3 iš 4) · 4 nariai</div></div>'
            '<div class="sp"></div>'
            '<div class="row" style="padding-bottom:2px"><span class="stack">' + av('J') + av('O') + av('T') + av('E') +
            '</span><span class="btn">' + ICON['plus'] + ' Pakviesti</span></div></div>')
    return head + f'<div class="tabsbar">{tabs}</div>'


def page(inner, width=1000, extra_css=''):
    return ('<!DOCTYPE html><html lang="lt"><head><meta charset="utf-8"><style>' + CSS + extra_css +
            '</style></head><body><div class="canvas" id="cv">' + inner + '</div></body></html>')
