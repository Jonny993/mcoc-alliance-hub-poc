"""Adds the "Cosmic Arena · Screens" page and its artboards to canvas.json."""
import json
from gen import ROOT
P=f"{ROOT}/canvas.json"
c=json.load(open(P))
c["pages"]=[{"id":"directions","name":"Directions"},{"id":"cosmic","name":"Cosmic Arena · Screens"}]
for b in c["boards"].values(): b.setdefault("page","directions")
for n in c["notes"].values(): n.setdefault("page","directions")
X={"phone":0,"tablet":470,"desktop":1384}; S={"phone":(390,844),"tablet":(834,1194),"desktop":(1440,900)}
rows=[("Theme · Cosmic Arena light",None),("Roster","Roster"),("War plan","War"),("Members & invites","Members"),("Stats","Stats"),("Champions","Champions"),("Champion detail","Champion"),("Relics","Relics")]
y=300
for i,(title,key) in enumerate(rows):
    c["notes"][f"r{i}"]={"x":0,"y":y-260,"text":title,"kind":"title1","maxW":2824,"page":"cosmic"}
    if key is None:
        for j,(f,t) in enumerate([("S-Light-Roster","Light · Roster"),("S-Light-War","Light · War plan")]):
            c["boards"][f+".dc.html"]={"x":j*470,"y":y,"w":390,"h":844,"title":t,"page":"cosmic"}; c["order"].append(f+".dc.html")
        c["notes"]["lightnote"]={"x":940,"y":y,"w":420,"page":"cosmic","fill":"purple","text":"Themes: Cosmic Arena (default), Command Center and Clean Ops, each with a dark and a light variant.\nCosmic Arena light: ground #F3F4FB, surface #FFFFFF, ink #12152E, violet #5B47E0 (darker than in dark mode, for 4.5:1 contrast). Class colours are darkened for text on light."}
        y+=844+120+260; continue
    for size in ("phone","tablet","desktop"):
        if key in ("Roster","War") and size=="phone":
            c["notes"][f"ph{i}"]={"x":0,"y":y,"w":390,"page":"cosmic","fill":"gray","text":"Phone version: see Cosmic Arena on the Directions page."}
            continue
        f=f"S-{key}-{size.capitalize()}.dc.html"; w,h=S[size]
        c["boards"][f]={"x":X[size],"y":y,"w":w,"h":h,"title":f"{title} · {size}","page":"cosmic"}; c["order"].append(f)
    y+=1194+120+260
json.dump(c,open(P,"w"),indent=1); print(len(c["boards"]), y)
