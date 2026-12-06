"""Applies the language-model patch to app.js. Every anchor must match exactly once, or nothing is written.

Run from the repo root:  python -I -X utf8 scripts/patch-app.py
"""
import sys

PATH = "app.js"
s = open(PATH, encoding="utf-8").read()

EDITS = [
    # 1. Model state next to the other discovery state.
    ("let rejectedValue=[];",
     "let rejectedValue=[];let MODEL={input:null,items:null,reason:\"\"};"),
    # 2. The rules engine keeps working under a new name.
    ("const deriveValue=function deriveValue(raw,domainHint=\"\"){",
     "const deriveValueRules=function deriveValueRules(raw,domainHint=\"\"){"),
    # 3. deriveValue answers from the model when the model read this exact text, and from the rules otherwise.
    ("};const combineValue=",
     "};const modelFor=function modelFor(raw){return MODEL.items&&MODEL.input===String(raw||\"\")?MODEL:null};"
     "const deriveValue=function deriveValue(raw,domainHint=\"\"){const m=modelFor(raw);"
     "if(m)return m.items.map(x=>({...x,evidence:[...x.evidence]}));return deriveValueRules(raw,domainHint)};"
     "const combineValue="),
    # 4. When the model read the text, its judgement decides between results and the clarifying question.
    ("function discoveryRoute(raw){\n return !ownershipConcern(raw)&&deriveValue(raw).length?\"direct\":\"clarify\";",
     "function discoveryRoute(raw){\n const m=modelFor(raw);if(m)return m.items.length?\"direct\":\"clarify\";\n return !ownershipConcern(raw)&&deriveValue(raw).length?\"direct\":\"clarify\";"),
    # 5. The model call, with a waiting line and a silent fall back to the rules.
    ("function runDiscovery(){if(input.trim().length<12)return;",
     "async function askModel(text){p.replaceChildren();let w=el(\"div\",\"\",p,\"model-wait\");w.setAttribute(\"role\",\"status\");"
     "el(\"p\",\"קוראים את מה שכתבתם ומחפשים כיוונים. זה לוקח עד חצי דקה.\",w);"
     "const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),55000);"
     "try{const r=await fetch(\"/api/value\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({text}),signal:ctl.signal});"
     "if(!r.ok)return;const d=await r.json();"
     "if(d&&Array.isArray(d.items))MODEL={input:text,items:d.items,reason:typeof d.reason===\"string\"?d.reason:\"\"}}"
     "catch{}finally{clearTimeout(timer)}}"
     "async function runDiscovery(){if(input.trim().length<12||busy)return;"),
    ("skip=[];goal=\"\";J=null;rejectedValue=[];clarifySkipped=false;Object.assign(caseData,{before:\"\",action:\"\",after:\"\",buyer:\"\",own:\"\"});show(results)}",
     "skip=[];goal=\"\";J=null;rejectedValue=[];clarifySkipped=false;Object.assign(caseData,{before:\"\",action:\"\",after:\"\",buyer:\"\",own:\"\"});"
     "MODEL={input:null,items:null,reason:\"\"};if(kind!==\"example\"){busy=true;try{await askModel(input)}finally{busy=false}}show(results)}let busy=false;"),
    # 6. Honest privacy line under the box.
    ("el(\"p\",\"חינם, בלי הרשמה. התשובות נשארות בדפדפן.\",r,\"small\");",
     "el(\"p\",\"חינם, בלי הרשמה. התיאור נשלח למודל שפה כדי להציע כיוונים, ולא נשמר אצלנו. בלי שמות ופרטים מזהים.\",r,\"small\");"),
    # 7. The clarifying question says what the model found missing.
    ("el(\"p\",ownershipConcern(input)?",
     "el(\"p\",modelFor(input)?.reason?modelFor(input).reason:ownershipConcern(input)?"),
    # 8. The research basis names the model.
    ("fact(\"חילוץ ערך והצטלבות יכולות\",",
     "fact(\"מודל שפה\",\"את הכיוונים מציע Claude של Anthropic לפי הוראות קבועות. כל כיוון נשען על משפט מהתיאור שלכם, והקוד בודק שהמשפט אכן מופיע בו. כשהמודל לא זמין, הכיוונים מחולצים בדפדפן לפי כללים קבועים.\",d);"
     "fact(\"חילוץ ערך והצטלבות יכולות\","),
]

for old, new in EDITS:
    n = s.count(old)
    if n != 1:
        sys.exit(f"anchor found {n} times, nothing written: {old[:70]}")
for old, new in EDITS:
    s = s.replace(old, new)
open(PATH, "w", encoding="utf-8", newline="\n").write(s)
print(f"patched {len(EDITS)} places")
