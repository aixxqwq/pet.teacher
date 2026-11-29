"""
Проверка банка js/sat-hard.js:
  python tools/check_sat.py dump.json          — пересчитать всю математику
  python tools/check_sat.py dump.json --blind  — ИИ решает Reading and Writing, не видя ключа (нужен server/.env)
dump.json — SAT.Q из браузера: JSON.stringify(SAT.Q.filter(q => q.id.startsWith("h-")))
"""
import json
import math
import os
import random
import re
import sys
from fractions import Fraction as F

Q = {q["id"][2:]: q for q in json.load(open(sys.argv[1], encoding="utf-8"))}
key = lambda i: Q[i]["o"][Q[i]["a"]] if "o" in Q[i] else Q[i]["a"]
bad = []


def eq(i, val):
    k = key(i)
    m = re.match(r"^(\S+?)%?$", k.replace("−", "-"))
    v = F(m.group(1))
    if abs(float(v) - float(val)) > 1e-9:
        bad.append((i, k, float(val)))


def only(i, fn):
    """Среди вариантов ровно один удовлетворяет условию, и это ключ."""
    ok = [o for o in Q[i]["o"] if fn(o)]
    if ok != [key(i)]:
        bad.append((i, key(i), ok))


def num(expr, **v):
    """Численно считает запись варианта."""
    e = expr.replace("−", "-").replace("√", "sqrt").replace("²", "**2").replace("⁶", "**6").replace("⁴", "**4")
    e = re.sub(r"(\d|\))\s*(?=[a-z(])", r"\1*", e)
    e = re.sub(r"\b([a-z])(?=[a-z]\b)", r"\1*", e)
    e = re.sub(r"\bp\*?w\b", "p*w", e).replace("x**6y", "x**6*y")
    e = re.sub(r"sqrt(\d+)", r"sqrt(\1)", e).replace("*sqrt", "*sqrt")
    e = re.sub(r"(\d)sqrt", r"\1*sqrt", e)
    return eval(e, {"sqrt": math.sqrt, **v})


# --- алгебра
eq("alg1", next(F(k, 4) for k in range(-60, 60) if F(3, 4) * 15 - F(-5, 2) * F(k, 4) == 0))
eq("alg3", next(a + b for a in range(-30, 30) for b in range(-60, 60) if all(a * (3 * x - 4) + 7 == 15 * x - b for x in (0, 1, 5))))
eq("alg4", 4 + F(-1) / F(5, 2) * 1)
eq("alg6", next(x for x in range(0, 200) if abs(0.18 * 40 + 0.45 * x - 0.27 * (40 + x)) < 1e-9))
eq("alg7", max(n for n in range(200) if 180 + 45 * 2 * n + 70 * n <= 4600))
s = [x for x in range(-50, 50) if abs(4 * x - 10) + 3 == 17]
eq("alg8", s[0] * s[1])
eq("alg10", next(t for t in range(-60, 60) if t != -3 and F(-12, t + 3) == F(-3, 4)))
# --- продвинутая
eq("adv3", round((1 - 0.81 ** (3 / 6)) * 100, 9))
eq("adv4", next(k for k in range(-50, 50) if 2 * 27 + 9 * k - 33 - 12 == 0))
eq("adv6", next(b for b in range(1, 300) for r in range(1, 40) if 3 * r * r - b * r + 96 == 0 and 3 * 4 * r * r - 2 * b * r + 96 == 0))
eq("adv8", [x for x in range(-3, 100) if 3 * x + 10 >= 0 and math.isclose(math.sqrt(3 * x + 10), x - 6)][0])
only("adv9", lambda o: all(abs(num(o, x=x) - (4 / (x - 3) - 2 / (x + 5))) < 1e-9 for x in (4.0, 7.5)))
x = max(x for x in range(-50, 50) if 2 * x * x - 7 * x + 4 == x - 2)
eq("adv10", x * (x - 2))
eq("adv11", F(45) / F(405, 45) ** 1 / 3)
# --- данные
eq("data1", 100 - 100 * F(125, 100) * F(70, 100))
eq("data4", F(150 * 40, 100) / (F(150 * 40, 100) + F(90 * 4, 9)))
eq("data6", F(30 * 74 - 24 * 71, 6))
# --- геометрия
eq("geo3", [x for x in range(2, 20) if 2 * x + 13 < 90 and 0 < 5 * x - 7 < 90 and math.isclose(math.sin(math.radians(2 * x + 13)), math.cos(math.radians(5 * x - 7)))][0])
eq("geo4", 54 * F(5, 3) ** 3)
only("geo5", lambda o: abs(num(o) - 24 * 24 * math.sqrt(3) / 4) < 1e-6)
eq("geo6", math.hypot(15, 8) - 8)

# --- новые
eq("alg12", next(d for d in range(1, 200) if F(d, 12) + F(d, 20) == F(8, 3)))
eq("alg13", next(n for n in range(5000) if F(455, 100) * n - F(115, 100) * n - 340 >= 1700))
eq("alg14", next(c for c in range(-200, 200) if 15 + F(165 - 15, 100) * c == c))
eq("alg15", F(40, 5) * F(40, 4) / 2)
eq("adv12", max(x / 100 * (56 - 2 * x / 100) for x in range(0, 2801)))
eq("adv13", next(q for q in range(-50, 50) for p in range(-30, 30) if 1 + p + q == 25 + 5 * p + q and q - F(p * p, 4) == -2))
x = (5 + math.sqrt(21)) / 2
eq("adv14", round(x * x + 1 / x / x, 9))
eq("adv15", next(t for t in range(0, 200, 5) if 320 * F(1, 2) ** (t // 5) == F(5, 2)))
eq("data7", F(900) / (5 * F(480, 12)))
eq("geo7", F(36 * 10 * 3, 144))
eq("geo8", F(10 + 26, 2) * math.isqrt(17 * 17 - 8 * 8))

m = [i for i, q in Q.items() if q["s"] == "m"]
print("математика:", len(m), "ошибок:", bad, "| вручную (слова): data3, data5")
for i, q in Q.items():
    if "o" in q and (len(q["o"]) != 4 or len(set(q["o"])) != 4):
        print("ВАРИАНТЫ", i, q["o"])

if "--blind" in sys.argv:
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    sys.path.insert(0, os.path.join(ROOT, "server"))
    for line in open(os.path.join(ROOT, "server", ".env"), encoding="utf-8"):
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("\"'"))
    import tutor
    wrong = 0
    rng = random.Random(7)
    ids = [i for i, q in Q.items() if q["s"] == "rw"]
    for i in ids:
        q = Q[i]
        o = q["o"][:]
        rng.shuffle(o)
        task = f"{q['p']}\n\n{q['q']}\n" + "\n".join(f"{l}) {t}" for l, t in zip("ABCD", o))
        raw, _ = tutor._call([{"role": "system", "content": "You are an expert SAT tutor. Think briefly, then return JSON {\"reason\": \"one or two sentences\", \"answer\": \"A|B|C|D\", \"ambiguous\": true|false}. ambiguous=true only if a second choice is equally defensible."},
                              {"role": "user", "content": task}], max_tokens=500, json_mode=True)
        try:
            r = json.loads(raw)
            got = o["ABCD".index(str(r["answer"]).strip()[0])]
        except Exception as e:
            print(i, "не разобрано", e)
            continue
        if got != key(i) or r.get("ambiguous"):
            wrong += 1
            print("!!", i, "ИИ:", got[:90], "| ключ:", key(i)[:60], "| неоднозначно:", r.get("ambiguous"), "|", r.get("reason", "")[:260])
    print("вслепую:", len(ids), "расхождений:", wrong)
