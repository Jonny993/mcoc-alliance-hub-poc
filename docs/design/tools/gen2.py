import json, sys
sys.path.insert(0, "/home/claude/design")
from gen import CLS, CLS_DARK, ROOT
from gen import icon as _icon

EXTRA = {
 "map": '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
 "video": '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
 "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',
 "chart": '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 "star": '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
 "gem": '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 18 3-18"/>',
}
def icon(name, color, size=22):
    if name in EXTRA:
        return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{EXTRA[name]}</svg>'
    return _icon(name, color, size)

T = {
 "dark": dict(fonts="family=Oxanium:wght@600;700&family=Inter:wght@400;500;600", fh="Oxanium", fb="Inter",
   bg="#0A0E24", surface="#121838", surface2="#1A2150", line="#2C356B", text="#EEF0FF", muted="#A9B0D6",
   accent="#8B7BFF", on_accent="#0A0E24", soft="rgba(139,123,255,0.18)", accent_ink="#A89CFF", r="14px", cls=CLS),
 "light": dict(fonts="family=Oxanium:wght@600;700&family=Inter:wght@400;500;600", fh="Oxanium", fb="Inter",
   bg="#F3F4FB", surface="#FFFFFF", surface2="#ECEEF9", line="#D5D9EE", text="#12152E", muted="#525A7E",
   accent="#5B47E0", on_accent="#FFFFFF", soft="rgba(91,71,224,0.10)", accent_ink="#4B37CC", r="14px", cls=CLS_DARK),
}
SIZES = {"phone": (390, 844), "tablet": (834, 1194), "desktop": (1440, 900)}

NAV = [("War", [("map", "War plan", "War"), ("shield", "Defense", "Defense"), ("target", "Counters", "Counters"), ("video", "Fight videos", "Videos")]),
       ("Alliance", [("roster", "Roster", "Roster"), ("users", "Members & invites", "Members"), ("chart", "Stats", "Stats")]),
       ("Database", [("star", "Champions", "Champions"), ("gem", "Relics", "Relics")])]

def doc_head(t, title):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{t["fonts"]}&display=swap">
<style>
body{{margin:0}}
a{{color:{t["accent_ink"]}}}a:hover{{color:{t["text"]}}}
button,input,select{{font:inherit}}
</style>
</helmet>
'''

def doc_tail(w, h):
    return f'''</x-dc>
<script type="text/x-dc" data-dc-script data-props='{json.dumps({"$preview":{"width":w,"height":h}})}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''

def H(t, text, size):
    return f'<h1 style="margin:0;font-family:\'{t["fh"]}\',sans-serif;font-size:{size}px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:{t["text"]}">{text}</h1>'

def h2(t, text):
    return f'<h2 style="margin:0;font-family:\'{t["fh"]}\',sans-serif;font-size:15px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:{t["text"]}">{text}</h2>'

def chip(t, label, on=False, extra=""):
    return f'<button style="min-height:36px;padding:0 12px;border-radius:999px;border:1px solid {t["accent"] if on else t["line"]};background:{t["soft"] if on else "transparent"};color:{t["accent_ink"] if on else t["muted"]};font-size:13px;font-weight:600;white-space:nowrap">{label}{extra}</button>'

def card(t, inner, pad="14px", extra=""):
    return f'<section style="border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};padding:{pad};display:flex;flex-direction:column;gap:10px;min-width:0;{extra}">{inner}</section>'

def portrait(t, name, cls, size=64, fs=24):
    col = CLS[cls]; ink = t["cls"][cls]
    ini = "".join(w[0] for w in name.replace("(", "").split()[:2]).upper()
    return f'<div aria-hidden="true" style="width:{size}px;height:{size}px;flex:none;border-radius:12px;background:linear-gradient(180deg,{col}40,{col}12);border-bottom:2px solid {col};display:flex;align-items:center;justify-content:center;font-family:\'{t["fh"]}\',sans-serif;font-weight:700;font-size:{fs}px;color:{ink}">{ini}</div>'

def search(t, ph, w="100%"):
    return f'<label style="flex:1;max-width:{w};display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};color:{t["muted"]};font-size:14px">{icon("search",t["muted"],18)}<input aria-label="{ph}" placeholder="{ph}" style="border:0;outline:0;background:transparent;color:{t["text"]};width:100%"></label>'

def shell(t, size, active, ctx, body, title):
    w, h = SIZES[size]
    out = [doc_head(t, title)]
    root = f'position:relative;width:{w}px;height:{h}px;overflow:hidden;background:{t["bg"]};color:{t["text"]};font-family:\'{t["fb"]}\',sans-serif'
    if size == "phone":
        out.append(f'<div style="{root}">')
        out.append(f'<header style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px"><div style="display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;color:{t["muted"]};font-weight:500">[ZA] Zanark Abes</span><span style="font-size:13px;font-weight:600">{ctx}</span></div><button aria-label="Profile menu" style="width:40px;height:40px;border-radius:999px;border:1px solid {t["line"]};background:{t["surface2"]};color:{t["text"]};font-weight:600;font-size:13px">IJ</button></header>')
        out.append(f'<main style="padding:4px 16px 96px;display:flex;flex-direction:column;gap:14px">{body}</main>')
        items = [("map", "War"), ("shield", "Defense"), ("roster", "Roster"), ("target", "Counters"), ("more", "More")]
        act = active if active in ("War", "Defense", "Roster", "Counters") else "More"
        nav = "".join(f'<a href="#" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-decoration:none;color:{t["accent_ink"] if l==act else t["muted"]};font-size:11px;font-weight:{600 if l==act else 500}">{icon(i, t["accent_ink"] if l==act else t["muted"])}<span>{l}</span></a>' for i, l in items)
        out.append(f'<nav aria-label="Main" style="position:absolute;left:0;right:0;bottom:0;height:76px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-top:1px solid {t["line"]};background:{t["surface"]};padding-bottom:10px;box-sizing:border-box">{nav}</nav>')
        out.append('</div>')
    else:
        side_w = 96 if size == "tablet" else 252
        out.append(f'<div style="{root};display:flex">')
        s = [f'<aside aria-label="Main" style="width:{side_w}px;flex:none;box-sizing:border-box;border-right:1px solid {t["line"]};background:{t["surface"]};display:flex;flex-direction:column;gap:{6 if size=="tablet" else 14}px;padding:{"16px 8px" if size=="tablet" else "20px 14px"}">']
        if size == "desktop":
            s.append(f'<div style="display:flex;align-items:center;gap:10px;padding:0 6px 6px"><div aria-hidden="true" style="width:36px;height:36px;border-radius:10px;background:{t["accent"]};color:{t["on_accent"]};display:flex;align-items:center;justify-content:center;font-family:\'{t["fh"]}\',sans-serif;font-weight:700">AH</div><div style="display:flex;flex-direction:column"><span style="font-family:\'{t["fh"]}\',sans-serif;font-weight:700;letter-spacing:0.05em">ALLIANCE HUB</span><span style="font-size:12px;color:{t["muted"]}">[ZA] Zanark Abes</span></div></div>')
        for sec, items in NAV:
            if size == "desktop":
                s.append(f'<div style="display:flex;flex-direction:column;gap:2px"><span style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:{t["muted"]};padding:6px 10px">{sec}</span>')
            for ic, label, short in items:
                on = label == active
                col = t["accent_ink"] if on else t["muted"]
                if size == "desktop":
                    s.append(f'<a href="#" aria-current="{"page" if on else "false"}" style="display:flex;align-items:center;gap:10px;min-height:40px;padding:0 10px;border-radius:10px;text-decoration:none;font-size:14px;font-weight:{600 if on else 500};color:{t["text"] if on else t["muted"]};background:{t["soft"] if on else "transparent"}">{icon(ic,col,20)}{label}</a>')
                else:
                    s.append(f'<a href="#" aria-current="{"page" if on else "false"}" style="display:flex;flex-direction:column;align-items:center;gap:3px;min-height:58px;justify-content:center;border-radius:12px;text-decoration:none;font-size:11px;font-weight:{600 if on else 500};color:{col};background:{t["soft"] if on else "transparent"}">{icon(ic,col,22)}{short}</a>')
            if size == "desktop":
                s.append('</div>')
        if size == "desktop":
            s.append(f'<div style="margin-top:auto;display:flex;align-items:center;gap:10px;padding:10px;border-radius:12px;border:1px solid {t["line"]}"><span style="width:36px;height:36px;border-radius:999px;background:{t["surface2"]};display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px">IJ</span><span style="display:flex;flex-direction:column;font-size:13px"><b>IlJoo</b><span style="color:{t["muted"]};font-size:12px">Player · BG1</span></span></div>')
        s.append('</aside>')
        out.append("".join(s))
        pad = "20px 24px" if size == "tablet" else "24px 32px"
        topbar = f'<header style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px {24 if size=="tablet" else 32}px;border-bottom:1px solid {t["line"]}"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px"><span style="padding:4px 10px;border-radius:999px;background:{t["soft"]};color:{t["accent_ink"]};font-weight:700;font-size:11px;letter-spacing:0.05em;text-transform:uppercase">Off season</span><b>Season 72</b><span style="color:{t["muted"]}">{ctx}</span></div><div style="display:flex;align-items:center;gap:10px">{search(t,"Search champion","260px") if size=="desktop" else ""}<button aria-label="Profile menu" style="width:40px;height:40px;border-radius:999px;border:1px solid {t["line"]};background:{t["surface2"]};color:{t["text"]};font-weight:600;font-size:13px">IJ</button></div></header>'
        out.append(f'<div style="flex:1;min-width:0;display:flex;flex-direction:column">{topbar}<main style="padding:{pad};display:flex;flex-direction:column;gap:18px;overflow:hidden">{body}</main></div>')
        out.append('</div>')
    out.append(doc_tail(w, h))
    return "".join(out)

# ---------- data
MEMBERS = [("Xawhi", "Leader", "BG1", "Planner BG1–3", 79), ("EasyAsdrubale", "Officer", "BG1", "Planner BG1", 51),
           ("Betabrain", "Player", "BG1", "", 50), ("IlJoo", "Player", "BG1", "", 53), ("PowerKrys", "Player", "BG1", "", 43),
           ("Mumbleee", "Player", "BG2", "Planner BG2", 108), ("Bittlejuice", "Player", "BG2", "", 113),
           ("Dark Evil", "Player", "BG2", "", 65), ("Marco1986", "Player", "BG2", "Planner BG2", 58),
           ("Dr Unbelieveble", "Player", "BG2", "", 63), ("Bryanfury", "Player", "BG1", "", 60)]
CAT = [("Abomination", "Science"), ("Abomination (Immortal)", "Science"), ("Adam Warlock", "Cosmic"), ("Aegon", "Skill"),
       ("Agatha Harkness", "Mystic"), ("Agent Venom", "Skill"), ("Air-Walker", "Cosmic"), ("Bishop", "Mutant"),
       ("High Evolutionary", "Science"), ("America Chavez", "Skill"), ("Angela", "Cosmic"), ("Annihilus", "Cosmic"),
       ("Ant-Man", "Science"), ("Apocalypse", "Mutant"), ("Archangel", "Mutant"), ("Arnim Zola", "Tech"),
       ("Attuma", "Cosmic"), ("Beast", "Mutant")]
RELICS = [("Black Panther", "Battlecast", 6), ("Captain America", "Battlecast", 6), ("Ant-Man", "Battlecast", 6),
          ("Gambit", "Battlecast", 6), ("Gamora", "Battlecast", 6), ("Goblin", "Battlecast", 6), ("Ghost Rider", "Battlecast", 6),
          ("Hulk", "Battlecast", 6), ("Hulkbuster", "Battlecast", 6), ("Ms. Marvel", "Battlecast", 6), ("Cosmic Egg", "Battlecast", 7),
          ("Wolverine", "Battlecast", 7)]
ROSTER = [("Mojo", "Mystic", 7, 5, 1, 200), ("Serpent", "Mystic", 7, 5, 1, 200), ("Jean Grey", "Mutant", 7, 5, 1, 200),
          ("Nico Minoru", "Mystic", 7, 5, 2, 200), ("Photon", "Cosmic", 7, 4, 2, 120), ("Vision", "Tech", 7, 4, 2, 80),
          ("Maestro", "Science", 7, 4, 1, 60), ("Iceman", "Mutant", 7, 4, 0, 40), ("Sandman", "Science", 6, 5, 2, 200),
          ("Bishop", "Mutant", 6, 5, 0, 140), ("Attuma", "Cosmic", 6, 5, 1, 200), ("Dani Moonstar", "Mutant", 6, 4, 0, 20),
          ("Gentle", "Mutant", 6, 4, 1, 60), ("Lizard", "Science", 6, 4, 0, 20), ("Okoye", "Skill", 6, 4, 1, 40),
          ("Korg", "Cosmic", 6, 4, 0, 0), ("Dazzler", "Mutant", 6, 4, 2, 100), ("Shocker", "Science", 6, 4, 0, 20)]

def cols(size, phone, tablet, desktop):
    return {"phone": phone, "tablet": tablet, "desktop": desktop}[size]

# ---------- screens
def roster_card(t, c):
    name, cls, st, rk, asc, sig = c
    col = CLS[cls]
    asc_b = f'<span style="position:absolute;bottom:6px;right:6px;font-size:10px;font-weight:700;padding:1px 5px;border-radius:5px;background:{col};color:#0B0B0B">A{asc}</span>' if asc else ""
    ini = "".join(w[0] for w in name.split()[:2]).upper()
    return f'<article style="border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};overflow:hidden"><div style="position:relative;height:88px;background:linear-gradient(180deg,{col}33,{col}0D);display:flex;align-items:center;justify-content:center;border-bottom:2px solid {col}"><span aria-hidden="true" style="font-family:\'{t["fh"]}\',sans-serif;font-size:28px;font-weight:700;color:{t["cls"][cls]}">{ini}</span><span style="position:absolute;top:6px;left:6px;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;background:{t["bg"]};color:{t["accent_ink"]}">{st}★</span><span style="position:absolute;top:6px;right:6px;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;background:{t["bg"]};color:{t["text"]}">R{rk}</span>{asc_b}</div><div style="padding:7px 8px 9px;display:flex;flex-direction:column;gap:2px"><span style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{name}</span><span style="font-size:11px;color:{t["muted"]}">{cls} · Sig {sig}</span></div></article>'

def filters_row(t):
    f = "".join(chip(t, x, x == "7★") for x in ["7★", "6★", "R5", "R4", "A2", "A1"])
    c = "".join(f'<span style="display:inline-flex;align-items:center;gap:5px;min-height:36px;padding:0 6px;font-size:12px;color:{t["muted"]}"><i style="width:9px;height:9px;border-radius:2px;background:{v};display:inline-block"></i>{k}</span>' for k, v in CLS.items())
    return f'<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">{f}<span style="width:8px"></span>{c}</div>'

def scr_roster(t, size):
    n = cols(size, 3, 4, 6)
    count = cols(size, 9, 16, 18)
    grid = "".join(roster_card(t, c) for c in ROSTER[:count])
    members = [("IlJoo", 53, True), ("Bittlejuice", 113, False), ("Mumbleee", 108, False), ("Xawhi", 79, False), ("Dark Evil", 65, False), ("Dr Unbelieveble", 63, False), ("Bryanfury", 60, False), ("Marco1986", 58, False)]
    head = f'<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">{H(t,"Roster",30)}<span style="font-size:13px;color:{t["muted"]}"><b style="color:{t["text"]};font-size:16px">53</b> champions · IlJoo</span></div>'
    if size == "desktop":
        mlist = "".join(f'<a href="#" style="display:flex;justify-content:space-between;align-items:center;min-height:40px;padding:0 10px;border-radius:10px;text-decoration:none;font-size:14px;color:{t["text"]};background:{t["soft"] if on else "transparent"};font-weight:{600 if on else 500}">{nm}<span style="font-size:12px;color:{t["muted"]}">{cnt}</span></a>' for nm, cnt, on in members)
        body = head + f'<div style="display:flex;gap:20px;min-height:0">' + card(t, h2(t, "Members") + mlist, "12px", "width:230px;flex:none") + f'<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:14px"><div style="display:flex;gap:10px">{search(t,"Search in roster")}</div>{filters_row(t)}<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:12px">{grid}</div></div></div>'
    else:
        mchips = "".join(chip(t, f'{nm} <span style="opacity:.7;font-weight:500">{cnt}</span>', on) for nm, cnt, on in members[:6])
        body = head + f'<div style="display:flex;gap:8px;flex-wrap:wrap">{mchips}</div><div style="display:flex;gap:10px">{search(t,"Search in roster")}</div>{filters_row(t)}<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:12px">{grid}</div>'
    return shell(t, size, "Roster", "Season 72 · Off season" if size=="phone" else "Roster", body, "Roster")

MINE = {7: "Attuma", 16: "Lizard", 23: "Dust", 32: "Rhino"}
SECTIONS = [("Boss", [50]), ("Diamonds", [48, 49, 46, 47]), ("Islands", [43, 44, 45, 40, 41, 42, 37, 38, 39]), ("Step 2", list(range(19, 37))), ("Step 1", list(range(1, 19)))]
PATHS = [("Betabrain", "9/8", 8), ("Coachouse Sugar", "3/3", 5), ("EasyAsdrubale", "6/7", 5), ("IlJoo", "7/5", 4), ("Leobread", "1/9", 6), ("PowerKrys", "2/2", 5), ("Urapro", "4/4", 5), ("Xawhi", "5/6", 6), ("Bryanfury", "8/J", 3), ("Marcopomp", "J/1", 3)]

def nodes_map(t, size):
    nsz = cols(size, 30, 42, 44)
    out = []
    for name, nodes in SECTIONS:
        btns = []
        for n in nodes:
            m = n in MINE
            w = nsz * 2 + 6 if n == 50 else nsz
            btns.append(f'<button aria-label="Node {n}{" (yours)" if m else ""}" style="width:{w}px;height:{nsz}px;border-radius:9px;border:1px solid {t["accent"] if m else t["line"]};background:{t["accent"] if m else t["surface2"]};color:{t["on_accent"] if m else t["text"]};font-size:{11 if size=="phone" else 13}px;font-weight:{700 if m else 500};padding:0">{n}</button>')
        out.append(f'<div style="display:flex;gap:12px;align-items:flex-start"><span style="width:{64 if size=="phone" else 84}px;flex:none;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:{t["muted"]};padding-top:{nsz//2-7}px">{name}</span><div style="display:flex;flex-wrap:wrap;gap:{5 if size=="phone" else 8}px;flex:1">{"".join(btns)}</div></div>')
    return f'<div style="display:flex;flex-direction:column;gap:{8 if size=="phone" else 12}px">{"".join(out)}</div>'

def bans(t):
    ch = "".join(f'<span style="display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 10px 0 8px;border-radius:999px;border:1px solid {t["line"]};background:{t["surface"]};font-size:13px;font-weight:600"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E5484D" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg><i style="width:8px;height:8px;border-radius:2px;background:{t["cls"][c]};display:inline-block"></i>{b}</span>' for b, c in [("Hercules", "Cosmic"), ("Kate Bishop", "Skill"), ("Onslaught", "Mutant")])
    return f'<div style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;justify-content:space-between"><span style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:{t["muted"]}">Bans</span><span style="font-size:11px;color:{t["muted"]}">All battlegroups</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">{ch}</div></div>'

def bg_tabs(t):
    b = "".join(f'<button role="tab" aria-selected="{str(on).lower()}" style="min-height:44px;border:0;border-radius:10px;background:{t["accent"] if on else "transparent"};color:{t["on_accent"] if on else t["text"]};display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font-size:14px;font-weight:700">{n}</span><span style="font-size:11px;opacity:.8">{c}</span></button>' for n, c, on in [("BG1", "50/50", True), ("BG2", "50/50", False), ("BG3", "0/50", False)])
    return f'<div role="tablist" aria-label="Battlegroup" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:4px;border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]}">{b}</div>'

def my_fights(t):
    tiles = "".join(f'<div style="border-radius:9px;background:{t["soft"]};border:1px solid {t["accent"]};padding:6px 4px;text-align:center"><div style="font-size:15px;font-weight:700;color:{t["accent_ink"]}">N{n}</div><div style="font-size:11px">{d}</div></div>' for n, d in MINE.items())
    return card(t, f'<div style="display:flex;justify-content:space-between"><b style="font-size:14px">My fights · Path 7/5</b><span style="font-size:12px;color:{t["muted"]}">4 nodes</span></div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">{tiles}</div>', "12px")

def scr_war(t, size):
    head = f'<div style="display:flex;align-items:center;justify-content:space-between;gap:12px">{H(t,"War plan",28)}<button aria-label="Choose war, current War 1" style="min-height:44px;padding:0 14px;border-radius:{t["r"]};border:1px solid {t["line"]};background:{t["surface"]};color:{t["text"]};font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px">War 1 {icon("down",t["muted"],16)}</button></div>'
    plist = "".join(f'<div style="display:flex;justify-content:space-between;align-items:center;min-height:40px;border-bottom:1px solid {t["line"]};font-size:13px"><span style="font-weight:600">{p}</span><span style="color:{t["muted"]}">Path {pa} · {f} fights</span></div>' for p, pa, f in PATHS)
    players = card(t, h2(t, "BG1 players") + f'<span style="font-size:12px;color:{t["muted"]}">2 to assign</span>' + plist, "14px")
    if size == "desktop":
        body = head + f'<div style="display:flex;gap:20px">' + f'<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px">{bans(t)}{bg_tabs(t)}{card(t, nodes_map(t,size), "18px")}</div>' + f'<div style="width:340px;flex:none;display:flex;flex-direction:column;gap:16px">{my_fights(t)}{players}</div></div>'
    elif size == "tablet":
        body = head + bans(t) + bg_tabs(t) + my_fights(t) + card(t, nodes_map(t, size), "18px") + players
    return shell(t, size, "War plan", "War 1 · Classic map", body, "War plan")

def stat_tile(t, label, value, sub):
    return card(t, f'<span style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:{t["muted"]}">{label}</span><span style="font-family:\'{t["fh"]}\',sans-serif;font-size:28px;font-weight:700">{value}</span><span style="font-size:12px;color:{t["muted"]}">{sub}</span>', "14px", "gap:4px")

def scr_members(t, size):
    tiles_n = cols(size, 1, 3, 3)
    tiles = "".join([stat_tile(t, "Members", "20 / 30", "10 slots free"), stat_tile(t, "Planners", "3 / 3 BG", "All covered"), stat_tile(t, "To link", "1", "No account yet")])
    bgs = "".join(card(t, f'<div style="display:flex;justify-content:space-between"><b>{b}</b><span style="font-size:12px;color:{t["muted"]}">{c}/10</span></div><div style="height:6px;border-radius:99px;background:{t["surface2"]}"><div style="width:{c*10}%;height:6px;border-radius:99px;background:{t["accent"]}"></div></div><span style="font-size:12px;color:{t["muted"]}">Planner: {p}</span>', "12px") for b, c, p in [("BG1", 10, "Xawhi, EasyAsdrubale"), ("BG2", 10, "Mumbleee, Marco1986"), ("BG3", 0, "Xawhi")])
    tabs = "".join(chip(t, l, on) for l, on in [("All 20", True), ("BG1 10", False), ("BG2 10", False), ("BG3 0", False), ("Planners 5", False), ("To link 1", False)])
    rows = []
    shown = cols(size, 6, 9, 11)
    for nm, role, bg, plan, ch in MEMBERS[:shown]:
        ini = "".join(w[0] for w in nm.split()[:2]).upper()[:2]
        badges = f'<span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid {t["accent"] if role!="Player" else t["line"]};color:{t["accent_ink"] if role!="Player" else t["muted"]}">{role}</span><span style="font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:{t["surface2"]}">{bg}</span>' + (f'<span style="font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:{t["soft"]};color:{t["accent_ink"]}">{plan}</span>' if plan else "")
        actions = "" if size == "phone" else f'<div style="display:flex;gap:8px"><button style="min-height:40px;padding:0 12px;border-radius:10px;border:1px solid {t["line"]};background:transparent;color:{t["text"]};font-size:13px;font-weight:600">Edit roster</button><button style="min-height:40px;padding:0 12px;border-radius:10px;border:0;background:{t["accent"]};color:{t["on_accent"]};font-size:13px;font-weight:600">Manage</button></div>'
        rows.append(f'<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid {t["line"]}"><span aria-hidden="true" style="width:40px;height:40px;flex:none;border-radius:12px;background:{t["surface2"]};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px">{ini}</span><div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px"><b style="font-size:14px">{nm}</b><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">{badges}<span style="font-size:12px;color:{t["muted"]}">{ch} champions</span></div></div>{actions if actions else icon("chev",t["muted"],18)}</div>')
    head = f'<div style="display:flex;align-items:center;justify-content:space-between;gap:12px">{H(t,"Members & invites",cols(size,24,28,30))}<button style="min-height:44px;padding:0 16px;border-radius:{t["r"]};border:0;background:{t["accent"]};color:{t["on_accent"]};font-size:14px;font-weight:700">+ Invite</button></div>'
    seg = f'<div role="tablist" style="display:flex;gap:4px;padding:4px;border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};align-self:flex-start"><button role="tab" aria-selected="true" style="min-height:40px;padding:0 16px;border:0;border-radius:10px;background:{t["accent"]};color:{t["on_accent"]};font-weight:700">Members 20</button><button role="tab" aria-selected="false" style="min-height:40px;padding:0 16px;border:0;border-radius:10px;background:transparent;color:{t["text"]};font-weight:600">Invites 1</button></div>'
    if size == "phone":
        body = head + seg + f'<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + "".join(card(t, f'<span style="font-size:10px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:{t["muted"]}">{l}</span><b style="font-size:18px">{v}</b>', "10px", "gap:2px") for l, v in [("Members", "20/30"), ("Planners", "3/3"), ("To link", "1")]) + '</div>' + f'<div style="display:flex;gap:6px;overflow:hidden">{tabs}</div>' + f'<div>{"".join(rows)}</div>'
    else:
        body = head + seg + f'<div style="display:grid;grid-template-columns:repeat({tiles_n},minmax(0,1fr));gap:12px">{tiles}</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">{bgs}</div><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">{search(t,"Search member","280px")}{tabs}</div>' + card(t, "".join(rows), "4px 16px", "gap:0")
    return shell(t, size, "Members & invites", "Alliance", body, "Members & invites")

CLASS_SPLIT = [("Cosmic", 238), ("Tech", 201), ("Mutant", 264), ("Skill", 189), ("Science", 215), ("Mystic", 238)]
TOP = [("Mojo", "Mystic", 14), ("Jean Grey", "Mutant", 13), ("Photon", "Cosmic", 12), ("Serpent", "Mystic", 11), ("Onslaught", "Mutant", 11), ("Vision", "Tech", 10)]

def scr_stats(t, size):
    tabs = "".join(chip(t, l, on) for l, on in [("Overview", True), ("Classes", False), ("Top champions", False), ("War & groups", False), ("Members", False)])
    tiles = [stat_tile(t, "Members", "20 / 30", "1 Leader · 1 Officer"), stat_tile(t, "Champions", "1,345", "67.2 per member"), stat_tile(t, "7★ champions", "1,344", "100% of rosters"), stat_tile(t, "Nodes assigned", "100 / 150", "67% · War 1")]
    mx = max(v for _, v in CLASS_SPLIT)
    bars = "".join(f'<div style="display:flex;align-items:center;gap:10px;font-size:13px"><span style="width:64px;flex:none;color:{t["muted"]}">{c}</span><div style="flex:1;height:12px;border-radius:99px;background:{t["surface2"]}"><div style="width:{v*100//mx}%;height:12px;border-radius:99px;background:{CLS[c]}"></div></div><b style="width:36px;text-align:right">{v}</b></div>' for c, v in CLASS_SPLIT)
    classes = card(t, h2(t, "Class distribution") + bars, "16px", "gap:12px")
    top = card(t, h2(t, "Most owned") + "".join(f'<div style="display:flex;align-items:center;gap:10px;min-height:44px">{portrait(t,n,c,36,14)}<span style="flex:1;font-weight:600;font-size:14px">{n}</span><span style="font-size:12px;color:{t["muted"]}">{k} members</span></div>' for n, c, k in TOP[:cols(size,4,6,6)]), "16px", "gap:4px")
    head = H(t, "Alliance stats", cols(size, 24, 28, 30))
    tn = cols(size, 2, 2, 4)
    body = head + f'<div style="display:flex;gap:6px;{"overflow:hidden" if size=="phone" else "flex-wrap:wrap"}">{tabs}</div><div style="display:grid;grid-template-columns:repeat({tn},minmax(0,1fr));gap:12px">{"".join(tiles)}</div>'
    if size == "desktop":
        body += f'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">{classes}{top}</div>'
    else:
        body += classes + top
    body += f'<span style="font-size:11px;color:{t["muted"]}">Class split and ownership counts are sample data.</span>'
    return shell(t, size, "Stats", "Alliance", body, "Alliance stats")

def cls_filters(t):
    return '<div style="display:flex;gap:6px;flex-wrap:wrap">' + chip(t, "All", True) + "".join(chip(t, f'<i style="width:9px;height:9px;border-radius:2px;background:{v};display:inline-block;margin-right:6px"></i>{k}') for k, v in CLS.items()) + '</div>'

def scr_champions(t, size):
    n = cols(size, 3, 5, 7)
    count = cols(size, 12, 15, 21)
    items = (CAT * 2)[:count]
    grid = "".join(f'<a href="#" style="text-decoration:none;color:{t["text"]};border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};overflow:hidden;display:flex;flex-direction:column"><div style="height:{cols(size,92,104,110)}px;background:linear-gradient(180deg,{CLS[c]}40,{CLS[c]}10);border-bottom:2px solid {CLS[c]};display:flex;align-items:center;justify-content:center"><span aria-hidden="true" style="font-family:\'{t["fh"]}\',sans-serif;font-size:28px;font-weight:700;color:{t["cls"][c]}">{"".join(w[0] for w in nm.replace("(","").split()[:2]).upper()}</span></div><div style="padding:8px 9px 10px;display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{nm}</span><span style="font-size:11px;color:{t["muted"]}">{c}</span></div></a>' for nm, c in items)
    head = f'<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">{H(t,"Champions",cols(size,24,28,30))}<span style="font-size:13px;color:{t["muted"]}"><b style="color:{t["text"]};font-size:16px">334</b> in the game</span></div>'
    body = head + f'<div style="display:flex;gap:10px">{search(t,"Search by name")}</div>' + cls_filters(t) + f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:12px">{grid}</div>'
    return shell(t, size, "Champions", "Database", body, "Champions")

def scr_detail(t, size):
    nm, c = "Jean Grey", "Mutant"
    hero = f'<div style="display:flex;gap:16px;align-items:center">{portrait(t,nm,c,cols(size,84,112,120),cols(size,30,40,44))}<div style="display:flex;flex-direction:column;gap:6px"><a href="#" style="font-size:13px;text-decoration:none">← Champions</a>{H(t,nm,cols(size,26,32,34))}<div style="display:flex;gap:6px;flex-wrap:wrap"><span style="font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:{CLS[c]};color:#0B0B0B">{c}</span><span style="font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid {t["line"]};color:{t["muted"]}">[Tag]</span><span style="font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid {t["line"]};color:{t["muted"]}">[Tag]</span></div></div></div>'
    tabs = '<div style="display:flex;gap:6px;flex-wrap:wrap">' + "".join(chip(t, l, on) for l, on in [("Overview", True), ("Abilities", False), ("Synergies", False), ("Counters", False), ("Videos 6", False)]) + '</div>'
    abil = card(t, h2(t, "Abilities") + "".join(f'<div style="display:flex;gap:10px;font-size:14px;line-height:1.45"><span style="width:6px;height:6px;margin-top:8px;border-radius:99px;background:{CLS[c]};flex:none"></span><span style="color:{t["muted"]}">[{x} from the game data]</span></div>' for x in ["Signature ability", "Passive", "Special 1", "Special 2", "Special 3"]), "16px")
    imm = card(t, h2(t, "Immunities & effects") + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + "".join(f'<span style="font-size:12px;padding:4px 10px;border-radius:999px;background:{t["surface2"]};color:{t["muted"]}">[Effect]</span>' for _ in range(5)) + '</div>', "16px")
    owners = [("Mumbleee", 7, 5, 2), ("IlJoo", 7, 5, 1), ("Bittlejuice", 7, 4, 1), ("Xawhi", 6, 5, 0), ("Dark Evil", 6, 4, 0)]
    own = card(t, h2(t, "In your alliance") + f'<span style="font-size:12px;color:{t["muted"]}">13 members own this champion</span>' + "".join(f'<div style="display:flex;justify-content:space-between;align-items:center;min-height:40px;border-bottom:1px solid {t["line"]};font-size:14px"><b>{m}</b><span style="display:flex;gap:6px;font-size:12px"><span style="color:{t["accent_ink"]};font-weight:700">{s}★</span><span>R{r}</span>{f"<span>A{a}</span>" if a else ""}</span></div>' for m, s, r, a in owners), "16px", "gap:6px")
    counters = card(t, h2(t, "Alliance counters") + "".join(f'<div style="display:flex;align-items:center;gap:10px;min-height:44px">{portrait(t,n,k,32,12)}<span style="flex:1;font-weight:600;font-size:14px">{n}</span><span style="font-size:12px;color:{t["muted"]}">Node {nd}</span></div>' for n, k, nd in [("Doctor Doom", "Mystic", 41), ("Photon", "Cosmic", 23), ("Mojo", "Mystic", 48)]), "16px", "gap:4px")
    note = f'<span style="font-size:11px;color:{t["muted"]}">Text in [brackets] comes from the game data pipeline (M3). Owners and counters are sample data.</span>'
    if size == "desktop":
        body = hero + tabs + f'<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px"><div style="display:flex;flex-direction:column;gap:16px">{abil}{imm}</div>{own}{counters}</div>' + note
    elif size == "tablet":
        body = hero + tabs + f'<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">{abil}{own}{imm}{counters}</div>' + note
    else:
        body = hero + tabs + own + abil + note
    return shell(t, size, "Champions", "Database", body, "Jean Grey")

def scr_relics(t, size):
    n = cols(size, 3, 5, 7)
    count = cols(size, 12, 15, 21)
    items = (RELICS * 2)[:count]
    sel = lambda label: f'<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:{t["muted"]};min-width:0;flex:1"><span>{label}</span><select aria-label="{label}" style="height:44px;border-radius:{t["r"]};border:1px solid {t["line"]};background:{t["surface"]};color:{t["text"]};padding:0 10px"><option>All</option></select></label>'
    filters = f'<div style="display:grid;grid-template-columns:repeat({cols(size,2,4,4)},minmax(0,1fr));gap:10px">{sel("Class")}{sel("Type")}{sel("Primary rune")}{sel("Secondary rune")}</div>'
    grid = "".join(f'<a href="#" style="text-decoration:none;color:{t["text"]};border-radius:{t["r"]};background:{t["surface"]};border:1px solid {t["line"]};overflow:hidden;display:flex;flex-direction:column"><div style="position:relative;height:{cols(size,96,108,116)}px;background:radial-gradient(circle at 50% 60%,{t["soft"]},transparent 70%),{t["surface2"]};display:flex;align-items:center;justify-content:center"><svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="{t["accent_ink"]}" stroke-width="1.5"><path d="M12 2l7 4v6c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 7v10M8 11h8"/></svg><span style="position:absolute;top:6px;left:6px;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;background:{t["bg"]};color:{t["accent_ink"]}">{st}★</span></div><div style="padding:8px 9px 10px;display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{nm}</span><span style="font-size:11px;color:{t["muted"]}">{ty}</span></div></a>' for nm, ty, st in items)
    head = f'<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px">{H(t,"Relics",cols(size,24,28,30))}<span style="font-size:13px;color:{t["muted"]}"><b style="color:{t["text"]};font-size:16px">145</b> relics</span></div>'
    body = head + f'<div style="display:flex;gap:10px">{search(t,"Search relic")}</div>' + filters + f'<div style="display:grid;grid-template-columns:repeat({n},minmax(0,1fr));gap:12px">{grid}</div>'
    return shell(t, size, "Relics", "Database", body, "Relics")

def light_roster():
    t = T["light"]
    return scr_roster(t, "phone")

def light_war():
    t = T["light"]
    head = f'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">{H(t,"War plan",26)}<button aria-label="Choose war, current War 1" style="min-height:44px;padding:0 12px;border-radius:{t["r"]};border:1px solid {t["line"]};background:{t["surface"]};color:{t["text"]};font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px">War 1 {icon("down",t["muted"],16)}</button></div>'
    body = head + bans(t) + bg_tabs(t) + my_fights(t) + nodes_map(t, "phone")
    return shell(t, "phone", "War", "Season 72 · Off season", body, "War plan")

SCREENS = {
 "S-Light-Roster": ("light", "phone", lambda: light_roster()),
 "S-Light-War": ("light", "phone", lambda: light_war()),
}
for key, fn in [("Roster", scr_roster), ("War", scr_war), ("Members", scr_members), ("Stats", scr_stats), ("Champions", scr_champions), ("Champion", scr_detail), ("Relics", scr_relics)]:
    for size in ("phone", "tablet", "desktop"):
        if key in ("Roster", "War") and size == "phone":
            continue
        SCREENS[f"S-{key}-{size.capitalize()}"] = ("dark", size, (lambda fn=fn, size=size: fn(T["dark"], size)))

if __name__ == "__main__":
    name = sys.argv[1]
    html = SCREENS[name][2]()
    open(f"{ROOT}/{name}.dc.html", "w").write(html)
    print(name, len(html))
