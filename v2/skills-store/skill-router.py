#!/usr/bin/env python3
"""Skill Router: knows when each skill should be used. Selects/composes, never loads all 3440.
By Anonymous of Peace. Free forever."""
import json,sys,re
from pathlib import Path
def route(task="build premium accessible dashboard website",budget=12):
    reg=json.load(open(Path(__file__).parent/"registry.json"))
    words=[w for w in re.findall(r"[a-z]{3,}",task.lower())]
    def score(r):
        hay=(r["name"]+" "+r["category"]+" "+r["when_activate"]+" "+" ".join(r["packages"])).lower()
        return sum(hay.count(w) for w in words)
    ranked=sorted(reg,key=lambda r:(-score(r),r["slug"]))
    sel=[r for r in ranked if score(r)>0][:budget]
    for lib in ("technical","ux","mission"):
        if not any(r["library"]==lib for r in sel):
            cand=next((r for r in ranked if r["library"]==lib),None)
            if cand: sel.append(cand)
    return {"task":task,"context_budget":budget,"registry_size":len(reg),
      "selected":[{"slug":r["slug"],"library":r["library"],"why":r["when_activate"],"state":r["state"]} for r in sel],
      "libraries":sorted(set(r["library"] for r in sel)),
      "rule":"select by task; never load all 3440 into a conversation; compose, check conflicts, verify by tests"}
if __name__=="__main__":
    print(json.dumps(route(" ".join(sys.argv[1:]) or "build premium accessible dashboard website"),indent=1))
