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
eq("nalg1", next(k for k in range(28) if 18 * k + 14 * (27 - k) == 430))
eq("nalg2", next(F(k, 4) for k in range(-200, 200) if 2 * F(k, 4) - 1 == F(k, 4) + 6))
k = F(-4 - 11, 7 - 2)
eq("nalg3", 2 - F(11) / k)
xs = [F(k, 8) for k in range(-80, 81)]
only("nalg4", lambda o: all((-5 < 3 - 2 * x <= 9) == eval(o.replace("−", "-").replace("≤", "<="), {"x": x}) for x in xs))
eq("nalg5", next(4 * b for b in range(1, 60) if 4 * b + 6 == 2 * (b + 6) + 2))
eq("nalg6", next(t for t in range(46) if 120 + 8 * t == 2 * (540 - 12 * t)))
eq("nalg7", next(x * x - y * y for x in range(-30, 30) for y in range(-30, 30) if 5 * x + 2 * y == 31 and 3 * x - 2 * y == 9))
# --- продвинутая
eq("nadv1", next(n + 2 for n in range(1, 400, 2) if n * (n + 2) == 323))
f = lambda x: x * x - 4 * x
only("nadv2", lambda o: all(abs(num(o, a=a) - (f(a + 2) - f(a))) < 1e-9 for a in (1.5, 4.0, -3.0)))
eq("nadv3", next(x for x in range(-20, 20) if F(9) ** x * F(3) ** (x - 4) == 3 ** 11))
only("nadv4", lambda o: all(abs(num(o, x=x) - (x * x - x - 20) / (x * x - 25)) < 1e-9 for x in (1.0, 2.5, 8.0)))
eq("nadv5", max(x for x in range(-50, 50) if x ** 3 - 4 * x * x - 7 * x + 10 == 0))
eq("nadv6", next(t for t in range(1, 60) if -5 * t * t + 30 * t + 35 == 0))
only("nadv7", lambda o: abs(num(o) - 1 / (math.sqrt(7) - math.sqrt(5))) < 1e-9)
# --- данные
eq("ndata1", F(144, 10) * 25000 / 100000)
d = [v for v, c in zip(range(5), (4, 7, 9, 5, 5)) for _ in range(c)]
assert len(d) == 30 and F(sum(d), 30) == F(d[14] + d[15], 2)
eq("ndata3", F(5, 12) * F(4, 11))
eq("ndata4", F(448) / (F(80, 100) * F(112, 100)))
# --- геометрия
eq("ngeo1", math.isqrt(9 * 16))
eq("ngeo2", F(360, 180 - 156))
only("ngeo3", lambda o: F(int(o[:-1]), 360) * 144 == 24)
eq("ngeo4", math.isqrt(6 * 6 + 6 * 6 + 7 * 7))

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
print("математика:", len(m), "ошибок:", bad, "| вручную (слова): ndata2, ndata5")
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
        raw, _ = tutor._call([{"role": "system", "content": "You are an expert English tutor. Think briefly, then return JSON {\"reason\": \"one or two sentences\", \"answer\": \"A|B|C|D\", \"ambiguous\": true|false}. ambiguous=true only if a second choice is equally defensible."},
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
