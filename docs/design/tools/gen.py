import json, sys, os
ROOT = os.environ.get("DESIGN_CANVAS_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "canvas"))
os.makedirs(ROOT, exist_ok=True)

THEMES = {
 "a": dict(name="Command Center", font_h="Space Grotesk", font_b="Inter",
   fonts="family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600",
   bg="#0D1117", surface="#161B22", surface2="#1F2630", line="#2A3340", text="#E6EDF3", muted="#9DA7B3",
   accent="#FFB020", on_accent="#14100A", accent_soft="rgba(255,176,32,0.14)", radius="10px", hcase="none", hspace="-0.01em"),
 "b": dict(name="Cosmic Arena", font_h="Oxanium", font_b="Inter",
   fonts="family=Oxanium:wght@600;700&family=Inter:wght@400;500;600",
   bg="#0A0E24", surface="#121838", surface2="#1A2150", line="#2C356B", text="#EEF0FF", muted="#A9B0D6",
   accent="#8B7BFF", on_accent="#0A0E24", accent_soft="rgba(139,123,255,0.18)", radius="14px", hcase="uppercase", hspace="0.04em"),
 "c": dict(name="Clean Ops", font_h="Inter Tight", font_b="Inter",
   fonts="family=Inter+Tight:wght@600;700&family=Inter:wght@400;500;600",
   bg="#F5F6F8", surface="#FFFFFF", surface2="#EEF0F4", line="#DADFE7", text="#111827", muted="#5B6473",
   accent="#2F5BFF", on_accent="#FFFFFF", accent_soft="rgba(47,91,255,0.10)", radius="12px", hcase="none", hspace="-0.02em"),
}
# MCOC class colours (cosmic, tech, mutant, skill, science, mystic)
CLS = {"Cosmic":"#22B8CF","Tech":"#4C7DFF","Mutant":"#F2C230","Skill":"#E5484D","Science":"#3DBE6B","Mystic":"#A970FF"}

CLS_DARK = {"Cosmic":"#0B6E7F","Tech":"#2148C0","Mutant":"#7A5A00","Skill":"#B4232A","Science":"#1E7140","Mystic":"#6A3BC8"}

CHAMPS = [("Mojo","Mystic",7,5,1,200),("Serpent","Mystic",7,5,1,200),("Jean Grey","Mutant",7,5,1,200),
          ("Nico Minoru","Mystic",7,5,2,200),("Photon","Cosmic",7,4,2,120),("Vision","Tech",7,4,2,80),
          ("Maestro","Science",7,4,1,60),("Iceman","Mutant",7,4,0,40),("Sandman","Science",6,5,2,200),
          ("Bishop","Mutant",6,5,0,140),("Attuma","Cosmic",6,5,1,200),("Dani Moonstar","Mutant",6,4,0,20)]

def head(t, title):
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{t["fonts"]}&display=swap">
<style>
body{{margin:0}}
a{{color:{t["accent"]}}}a:hover{{color:{t["text"]}}}
button{{font:inherit;cursor:pointer}}
</style>
</helmet>
'''

def icon(name, color, size=22):
    paths = {
     "plan": '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="17" r="3"/>',
     "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
     "roster": '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
     "target": '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
     "more": '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
     "filter": '<path d="M4 5h16l-6 8v5l-4 2v-7z"/>',
     "search": '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
     "chev": '<path d="M9 6l6 6-6 6"/>',
     "down": '<path d="M6 9l6 6 6-6"/>',
    }[name]
    return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{paths}</svg>'

def topbar(t, ctx):
    return f'''<header style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;gap:12px">
<div style="display:flex;flex-direction:column;gap:2px;min-width:0">
<span style="font-size:12px;color:{t["muted"]};font-weight:500">[ZA] Zanark Abes</span>
<span style="font-size:13px;color:{t["text"]};font-weight:600">{ctx}</span>
</div>
<button aria-label="Profile menu" style="width:40px;height:40px;border-radius:999px;border:1px solid {t["line"]};background:{t["surface2"]};color:{t["text"]};font-weight:600;font-size:13px">IJ</button>
</header>'''

def bottomnav(t, active):
    items=[("plan","War"),("shield","Defense"),("roster","Roster"),("target","Counters"),("more","More")]
    out=[f'<nav aria-label="Main" style="position:absolute;left:0;right:0;bottom:0;height:76px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-top:1px solid {t["line"]};background:{t["surface"]};padding-bottom:10px;box-sizing:border-box">']
    for ic,label in items:
        on = label==active
        col = t["accent"] if on else t["muted"]
        out.append(f'<a href="#" aria-current="{"page" if on else "false"}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-decoration:none;color:{col};font-size:11px;font-weight:{600 if on else 500}">{icon(ic,col)}<span>{label}</span></a>')
    out.append('</nav>')
    return "".join(out)

def tail(props):
    return f'''</x-dc>
<script type="text/x-dc" data-dc-script data-props='{json.dumps(props)}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''

def h1(t, text, size=28):
    return f'<h1 style="margin:0;font-family:\'{t["font_h"]}\',sans-serif;font-size:{size}px;font-weight:700;letter-spacing:{t["hspace"]};text-transform:{t["hcase"]};color:{t["text"]}">{text}</h1>'

def roster(key):
    t=THEMES[key]; r=t["radius"]
    s=[head(t, f"Roster – {t['name']}")]
    s.append(f'<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{t["bg"]};color:{t["text"]};font-family:\'{t["font_b"]}\',sans-serif">')
    s.append(topbar(t,"Season 72 · Off season"))
    s.append(f'<main style="padding:4px 16px 96px;display:flex;flex-direction:column;gap:14px">')
    s.append(f'<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px">{h1(t,"Roster")}<span style="font-size:13px;color:{t["muted"]};padding-bottom:4px"><b style="color:{t["text"]};font-size:16px">53</b> champions</span></div>')
    # member chips
    s.append(f'<div role="tablist" aria-label="Member" style="display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px">')
    for name,n,on in [("IlJoo",53,True),("Bittlejuice",113,False),("Dark Evil",65,False),("Mumbleee",108,False)]:
        bg = t["accent"] if on else t["surface"]; fg = t["on_accent"] if on else t["text"]; bd = t["accent"] if on else t["line"]
        s.append(f'<button role="tab" aria-selected="{str(on).lower()}" style="flex:none;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid {bd};background:{bg};color:{fg};font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px">{name}<span style="font-size:12px;font-weight:500;opacity:0.8">{n}</span></button>')
    s.append('</div>')
    # search + filter
    s.append(f'<div style="display:flex;gap:8px"><label style="flex:1;display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border-radius:{r};background:{t["surface"]};border:1px solid {t["line"]};color:{t["muted"]};font-size:14px">{icon("search",t["muted"],18)}<input aria-label="Search champion" placeholder="Search champion" style="border:0;outline:0;background:transparent;color:{t["text"]};font:inherit;width:100%"></label><button aria-label="Filters" style="width:44px;height:44px;border-radius:{r};border:1px solid {t["line"]};background:{t["surface"]};display:flex;align-items:center;justify-content:center">{icon("filter",t["text"],18)}</button></div>')
    # quick filters
    s.append('<div style="display:flex;gap:6px;flex-wrap:wrap">')
    for f,on in [("7★",True),("6★",False),("R5",False),("R4",False),("A2",False)]:
        s.append(f'<button style="min-height:32px;padding:0 12px;border-radius:999px;border:1px solid {t["accent"] if on else t["line"]};background:{t["accent_soft"] if on else "transparent"};color:{t["accent"] if on else t["muted"]};font-size:13px;font-weight:600">{f}</button>')
    for c,col in CLS.items():
        s.append(f'<span title="{c}" style="display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:0 8px;font-size:12px;color:{t["muted"]}"><i style="width:8px;height:8px;border-radius:2px;background:{col};display:inline-block"></i>{c}</span>')
    s.append('</div>')
    # grid
    s.append('<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">')
    for name,cls,st,rk,asc,sig in CHAMPS[:9]:
        col=CLS[cls]; ini="".join(w[0] for w in name.split()[:2]).upper()
        ink = CLS_DARK[cls] if key=="c" else col
        s.append(f'''<article style="border-radius:{r};background:{t["surface"]};border:1px solid {t["line"]};overflow:hidden;display:flex;flex-direction:column">
<div style="position:relative;height:92px;background:linear-gradient(180deg,{col}33,{col}0D);display:flex;align-items:center;justify-content:center;border-bottom:2px solid {col}">
<span aria-hidden="true" style="font-family:'{t["font_h"]}',sans-serif;font-size:30px;font-weight:700;color:{ink}">{ini}</span>
<span style="position:absolute;top:6px;left:6px;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;background:{t["bg"]};color:{t["accent"]}">{st}★</span>
<span style="position:absolute;top:6px;right:6px;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;background:{t["bg"]};color:{t["text"]}">R{rk}</span>
{f'<span style="position:absolute;bottom:6px;right:6px;font-size:10px;font-weight:700;padding:1px 5px;border-radius:5px;background:{col};color:#0B0B0B">A{asc}</span>' if asc else ''}
</div>
<div style="padding:7px 8px 9px;display:flex;flex-direction:column;gap:2px;min-width:0">
<span style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{name}</span>
<span style="font-size:11px;color:{t["muted"]}">{cls} · Sig {sig}</span>
</div>
</article>''')
    s.append('</div></main>')
    s.append(bottomnav(t,"Roster"))
    s.append('</div>')
    s.append(tail({"$preview":{"width":390,"height":844}}))
    return "".join(s)

def warmap(key):
    t=THEMES[key]; r=t["radius"]
    mine={7:"Attuma",16:"Lizard",23:"Dust",32:"Rhino"}
    filled=set(range(1,51))
    s=[head(t, f"War map – {t['name']}")]
    s.append(f'<div style="position:relative;width:390px;height:844px;overflow:hidden;background:{t["bg"]};color:{t["text"]};font-family:\'{t["font_b"]}\',sans-serif">')
    s.append(topbar(t,"Season 72 · Classic map"))
    s.append('<main style="padding:4px 16px 96px;display:flex;flex-direction:column;gap:12px">')
    s.append(f'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">{h1(t,"War plan",26)}<div style="display:flex;align-items:center;gap:8px"><span style="font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;padding:4px 8px;border-radius:999px;background:{t["accent_soft"]};color:{t["accent"] if key!="c" else "#2148C0"}">Off season</span><button aria-label="Choose war, current War 1" style="min-height:44px;padding:0 12px;border-radius:{r};border:1px solid {t["line"]};background:{t["surface"]};color:{t["text"]};font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px">War 1 {icon("down",t["muted"],16)}</button></div></div>')
    # war-wide bans (same for every battlegroup)
    s.append(f'<section aria-label="Bans for this war" style="display:flex;flex-direction:column;gap:6px"><div style="display:flex;align-items:baseline;justify-content:space-between"><span style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:{t["muted"]}">Bans</span><span style="font-size:11px;color:{t["muted"]}">All battlegroups</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">')
    for bn,bc in [("Hercules","Cosmic"),("Kate Bishop","Skill"),("Onslaught","Mutant")]:
        dot = CLS_DARK[bc] if key=="c" else CLS[bc]
        s.append(f'<span style="display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 10px 0 8px;border-radius:999px;border:1px solid {t["line"]};background:{t["surface"]};font-size:13px;font-weight:600;color:{t["text"]}"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E5484D" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg><i style="width:8px;height:8px;border-radius:2px;background:{dot};display:inline-block"></i>{bn}</span>')
    s.append('</div></section>')
    # BG tabs
    s.append(f'<div role="tablist" aria-label="Battlegroup" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:4px;border-radius:{r};background:{t["surface"]};border:1px solid {t["line"]}">')
    for bg,cnt,on in [("BG1","50/50",True),("BG2","50/50",False),("BG3","0/50",False)]:
        s.append(f'<button role="tab" aria-selected="{str(on).lower()}" style="min-height:44px;border:0;border-radius:calc({r} - 4px);background:{t["accent"] if on else "transparent"};color:{t["on_accent"] if on else t["text"]};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px"><span style="font-size:14px;font-weight:700">{bg}</span><span style="font-size:11px;opacity:0.8">{cnt}</span></button>')
    s.append('</div>')
    # my fights
    s.append(f'<section aria-label="My fights" style="border-radius:{r};background:{t["surface"]};border:1px solid {t["line"]};padding:12px;display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:14px;font-weight:700">My fights · Path 7/5</span><span style="font-size:12px;color:{t["muted"]}">4 nodes</span></div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">')
    for n,d in mine.items():
        s.append(f'<div style="border-radius:8px;background:{t["accent_soft"]};border:1px solid {t["accent"]};padding:6px 4px;text-align:center"><div style="font-size:15px;font-weight:700;color:{t["accent"]}">N{n}</div><div style="font-size:11px;color:{t["text"]};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{d}</div></div>')
    s.append('</div></section>')
    # map sections
    sections=[("Boss",[50]),("Diamonds",[48,49,46,47]),("Islands",[43,44,45,40,41,42,37,38,39]),("Step 2",list(range(19,37))),("Step 1",list(range(1,19)))]
    s.append(f'<section aria-label="Map" style="display:flex;flex-direction:column;gap:8px">')
    for name,nodes in sections:
        s.append(f'<div style="display:flex;gap:10px;align-items:flex-start"><span style="width:64px;flex:none;font-size:11px;font-weight:600;color:{t["muted"]};text-transform:uppercase;letter-spacing:0.06em;padding-top:9px">{name}</span><div style="display:flex;flex-wrap:wrap;gap:5px;flex:1">')
        for n in nodes:
            m = n in mine; boss = n==50
            bgc = t["accent"] if m else (t["surface2"] if n in filled else "transparent")
            fg = t["on_accent"] if m else t["text"]
            bd = t["accent"] if m else t["line"]
            w = "64px" if boss else "30px"
            s.append(f'<button aria-label="Node {n}{" (yours)" if m else ""}" style="width:{w};height:30px;border-radius:8px;border:1px solid {bd};background:{bgc};color:{fg};font-size:11px;font-weight:{700 if m else 500};padding:0">{n}</button>')
        s.append('</div></div>')
    s.append('</section></main>')
    s.append(bottomnav(t,"War"))
    s.append('</div>')
    s.append(tail({"$preview":{"width":390,"height":844}}))
    return "".join(s)

def canvas():
    boards={}; order=[]; notes={}
    rows=[("a",300),("b",1590),("c",2880)]
    first=True
    for key,y in rows:
        t=THEMES[key]
        for i,(kind,fn) in enumerate([("Roster",roster),("War map",warmap)]):
            path = "Main.dc.html" if first else f"{key.upper()}-{kind.replace(' ','')}.dc.html"
            first=False
            boards[path]={"x":i*470,"y":y,"w":390,"h":844,"title":f"{t['name']} · {kind}"}
            order.append(path)
        notes[f"t{key}"]={"x":0,"y":y-260,"text":f"{key.upper()} · {t['name']}","kind":"title1","maxW":860}
    notes["sa"]={"x":940,"y":300,"w":360,"text":"A · Command Center\nTactical HUD feel. Graphite ground, amber accent.\nHeadings: Space Grotesk · Body: Inter\nRadius 10 px, dense layout.","fill":"orange"}
    notes["sb"]={"x":940,"y":1590,"w":360,"text":"B · Cosmic Arena\nCloser to the game's mood. Deep navy, violet accent, uppercase headings.\nHeadings: Oxanium · Body: Inter\nRadius 14 px.","fill":"purple"}
    notes["sc"]={"x":940,"y":2880,"w":360,"text":"C · Clean Ops\nLight productivity tool. Neutral ground, cobalt accent.\nHeadings: Inter Tight · Body: Inter\nRadius 12 px.","fill":"blue"}
    notes["cls"]={"x":940,"y":620,"w":360,"text":"Class colours are shared by every direction: Cosmic cyan, Tech blue, Mutant yellow, Skill red, Science green, Mystic purple. Champion portraits are placeholders (initials on the class colour).","fill":"gray"}
    return {"v":3,"createdOnFiles":{"v":1,"at":"2026-12-17T18:35:00Z"},"title":"MCOC Alliance Hub – visual directions","launch":{"view":"canvas"},"pages":[],"boards":boards,"order":order,"notes":notes,"designSystems":[]}, order

if __name__=="__main__":
    what=sys.argv[1]
    c,order=canvas()
    if what=="canvas":
        open(f"{ROOT}/canvas.json","w").write(json.dumps(c,indent=1)); print("canvas.json", order)
    else:
        key,kind=what.split(":")
        fn = roster if kind=="roster" else warmap
        idx = ["a","b","c"].index(key)*2 + (0 if kind=="roster" else 1)
        path=order[idx]
        open(f"{ROOT}/{path}","w").write(fn(key)); print(path, len(fn(key)))
