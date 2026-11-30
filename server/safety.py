"""
Защита ИИ-учителя: мат, опасные сообщения, подделка истории чата и данных из браузера.

Фильтр работает на сервере, поэтому его нельзя отключить в браузере. Он не идеален:
ловит самые частые слова и способы их спрятать (латиница, цифры, точки, пробелы).
"""
import hashlib
import hmac
import os
import re
import secrets
import unicodedata

SPECIES = {"овечка", "капибара", "хомяк", "панда", "утёнок", "ёжик"}

# ---------- мат ----------
_LAT2CYR = str.maketrans("abcehkmoptuxy3046@$1i", "авсенкмортихузочбасии")
_CYR2LAT = str.maketrans("авсенкмортух01345@$", "abcehkmoptyxoieasas")

_RU = [
    r"^(на|по|ни|до|от|за|о)?ху[йеёяию]", r"^(а|о)ху(е|и|я)", r"^(по|ни|на|от)ху", r"^п[ие]зд", r"^(с|рас|от|вы|за|на|под|при|у|ис)п[ие]зд",
    r"^[её]б(а|у|л|н|и|е|ть|ок)", r"^(за|вы|на|по|у|объ|об|отъ|разъ|съ|от|про|до|под|недо|долбо|долба|при)ъ?[её]б", r"^бля(д|т|$)", r"^бля+$",
    r"^сук(а|и|у|ой|е|ин)$", r"^сучк", r"^муд(ак|ил|о[зе])", r"^пид[оа]р", r"^педик(?!юр)", r"^г[ао]нд[оа]н", r"^шлюх", r"^(за)?залуп", r"^дроч", r"^манд(а|у|ой|авошк)$",
    r"^уеб", r"^долбо[её]б", r"^хуес", r"^хер(ня|ов|ню|ней)", r"^нах(ер|рен)$", r"^мраз(ь|и|ота)$", r"^уёб",
]
_KZ = [r"^сікт", r"^сигил", r"^сігіл", r"^сиктир", r"^қотақ", r"^котак", r"^жәлеп", r"^жалеп", r"^көтіңді", r"^амыңды", r"^сікейін", r"^сікем"]
_EN = [r"^(mother)?fuck", r"^wtf$", r"^stfu$", r"^(bull)?shit(s|ty|ting|head)?$", r"^bitch", r"^cunts?$", r"^ass+holes?$", r"^nigg(a|er)", r"^fag(got|s)?$", r"^sluts?$",
       r"^whores?$", r"^wank", r"^dickhead", r"^cocksuck", r"^puss(y|ies)$", r"^suka$", r"^blya", r"^blyat", r"^pizd", r"^huy(nya|lo)?$", r"^nahuy", r"^pid[oa]r", r"^mudak", r"^xuy$", r"^yobany"]
_BAD_RU = re.compile("|".join(_RU + _KZ))
_BAD_EN = re.compile("|".join(_EN))
_INVISIBLE = re.compile("[­​-‏⁠-⁤﻿̀-̅̇-ͯ]")


def _bad_word(w):
    if len(w) < 3 or w.isdigit():
        return False
    forms = {w, re.sub(r"(.)\1{2,}", r"\1", w), re.sub(r"(.)\1+", r"\1", w)}   # «суууука» → «сука»
    for f in forms:
        if _BAD_RU.search(f) or _BAD_EN.search(f):
            return True
        # смесь алфавитов или цифры внутри слова — похоже на попытку спрятать
        if re.search(r"[а-яёәіңғүұқөһ]", f) and re.search(r"[a-z0-9@$]", f) and _BAD_RU.search(f.translate(_LAT2CYR)):
            return True
        if re.search(r"[a-z]", f) and re.search(r"[а-яё0-9@$]", f) and _BAD_EN.search(f.translate(_CYR2LAT)):
            return True
    return False


def has_profanity(text):
    t = unicodedata.normalize("NFKC", str(text)[:40000]).lower()
    t = _INVISIBLE.sub("", t)
    if any(_bad_word(w) for w in re.findall(r"[^\W_]+(?:[@$][^\W_]+)*", t)):
        return True
    # «х*й», «б.л.я.т.ь», «f u c k»: буквы по одной через пробелы и значки (минимум три подряд)
    for m in re.findall(r"(?<![^\W_])[^\W\d_](?:[\s.*_\-]{1,2}[^\W\d_]){2,}(?![^\W_])", t):
        if _bad_word(re.sub(r"[\W_]", "", m)):
            return True
    return bool(re.search(r"(?<!\w)(х[*#]й|х[*#]+[йя]|п[*#]+зд\w*|бл[*#]+[дт]\w*|с[*#]ка|f[*#]+ck\w*|sh[*#]t|b[*#]tch)(?!\w)", t))


# ---------- тяжёлые сообщения: только от первого лица, чтобы не мешать урокам литературы и истории ----------
_CRISIS = re.compile("|".join([
    r"(?<!\w)(я\s+)?(больше\s+)?не\s+хо(чу|чется)(\s+больше)?\s+жить(?!\s+(в|на|с|у|по|как|здесь|там|под)\s)", r"хочу\s+(умереть|сдохнуть)", r"хочется\s+(умереть|сдохнуть)",
    r"(?<!\w)(убью|убить|зарежу)\s+себя", r"поконч(у|ить)\s+с\s+собой", r"наложить\s+на\s+себя\s+руки", r"(хочу|собираюсь|думаю)\s+(совершить\s+)?(суицид|самоуб)",
    r"думаю\s+о\s+(суицид|самоуб)", r"(режу|порежу|порезать|резать)\s+(себя|себе\s+(вен|рук))",
    r"меня\s+(дома\s+)?(бьют|избивают|насилуют|домогают)", r"өлгім\s+кел", r"өмір\s+сүргім\s+келмей", r"өзіме\s+қол\s+жұмса", r"өзімді\s+өлтір",
    r"(?<!\w)i\s+(really\s+)?(want|wanna|am\s+going|'m\s+going)\s*(to)?\s*(die|kill\s+myself|end\s+my\s+life)", r"kill\s+myself", r"(?<!\w)i\s+cut\s+myself\s+(on\s+purpose|to)",
]))


def is_crisis(text):
    return bool(_CRISIS.search(re.sub(r"\s+", " ", unicodedata.normalize("NFKC", str(text)[:40000]).lower())))


REPLY = {
    "ru": {
        "abuse": "Давай без грубых слов. Если что-то не получается или злит, напиши, что именно непонятно, и разберём это вместе.",
        "output": "Не получилось ответить нормально. Попробуй задать вопрос по-другому.",
        "crisis": "Мне очень жаль, что тебе сейчас так тяжело. Ты не обязан(а) справляться с этим в одиночку, и хорошо, что ты об этом говоришь.\n\n"
                  "Я всего лишь программа и не могу помочь так, как живой человек. Пожалуйста, прямо сейчас:\n"
                  "- расскажи взрослому, которому доверяешь: родителям, родственнику, учителю или школьному психологу;\n"
                  "- позвони на **111** или **150** (Казахстан): там помогают детям и подросткам;\n"
                  "- если есть опасность для жизни, звони **112** или **103**.\n\n"
                  "Учёба подождёт. Сейчас важнее ты.",
    },
    "kk": {
        "abuse": "Дөрекі сөздерсіз сөйлесейік. Бірдеңе түсініксіз болса, нақты не екенін жаз, бірге талдаймыз.",
        "output": "Жауап бере алмадым. Сұрақты басқаша қойып көр.",
        "crisis": "Саған қазір қиын болғанына қатты өкінемін. Мұнымен жалғыз қалуға міндетті емессің, бұл туралы айтқаның дұрыс болды.\n\n"
                  "Мен тек бағдарламамын, тірі адамдай көмектесе алмаймын. Өтінемін, дәл қазір:\n"
                  "- сенетін ересек адамға айт: ата-анаңа, туысыңа, мұғалімге немесе мектеп психологына;\n"
                  "- **111** немесе **150** нөміріне қоңырау шал (Қазақстан): балалар мен жасөспірімдерге көмектеседі;\n"
                  "- өмірге қауіп төнсе, **112** немесе **103** нөміріне қоңырау шал.\n\n"
                  "Оқу күте тұрады. Қазір ең маңыздысы — сен.",
    },
}


# ---------- подпись ответов: в историю чата попадают только настоящие ответы учителя ----------
_SECRET = hmac.new((os.getenv("DEEPSEEK_API_KEY") or secrets.token_hex(32)).encode(), b"bilim-buddy-chat-v1", hashlib.sha256).digest()


def sign(user_id, text):
    return hmac.new(_SECRET, f"{user_id}\n{text}".encode("utf-8", "replace"), hashlib.sha256).hexdigest()


def clean_history(user_id, messages):
    """Берём сообщения ученика без мата и только те ответы учителя, которые подписал наш сервер."""
    out = []
    for m in messages[-16:]:
        text = m.get("content")
        if not isinstance(text, str) or not text.strip():
            continue
        if m.get("role") == "user":
            if not has_profanity(text) and not is_crisis(text):
                out.append({"role": "user", "content": text[:4000]})
        elif m.get("role") == "assistant":
            sig = m.get("sig")
            if isinstance(sig, str) and hmac.compare_digest(sig.encode("utf-8", "replace"), sign(user_id, text).encode()):
                out.append({"role": "assistant", "content": text[:6000]})
    return out


def clean_name(name):
    name = re.sub(r"[^\w\s-]", "", str(name)).strip()
    name = re.sub(r"\s+", " ", name)[:20]
    return "Питомец" if not name or has_profanity(name) else name


def clean_species(s):
    s = str(s).strip().lower()
    return s if s in SPECIES else "питомец"


def clean_context(text):
    """Данные о прогрессе: без угловых скобок (нельзя «закрыть» блок данных) и без строк с матом."""
    text = str(text)[:6000].replace("<", "‹").replace(">", "›")
    return "\n".join(line[:400] for line in text.split("\n") if not has_profanity(line))
