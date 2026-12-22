/*
  Интерфейс сайта: страницы, кнопки, анимации.
  Страницы переключаются по адресу после «#»:  #/  #/learn  #/quiz  #/focus  #/my  #/new
*/
(() => {

  // ---------- иконки (простые линии, цвет берут от текста) ----------
  const ico = (d, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    food: ico('<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="14.5" cy="13" r="1" fill="currentColor"/><circle cx="10" cy="15.5" r="1" fill="currentColor"/>'),
    fun: ico('<path d="M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.7-7 10-7 10z"/>'),
    energy: ico('<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'),
    paw: ico('<ellipse cx="12" cy="16" rx="5" ry="4"/><circle cx="6" cy="10" r="1.8"/><circle cx="10" cy="6.5" r="1.8"/><circle cx="14" cy="6.5" r="1.8"/><circle cx="18" cy="10" r="1.8"/>', 22),
    arrow: ico('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
    play: ico('<path d="M7 5v14l12-7z" fill="currentColor"/>', 18),
    pause: ico('<path d="M8 5v14M16 5v14" stroke-width="3"/>', 18),
    reset: ico('<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>'),
    skip: ico('<path d="M6 5l9 7-9 7zM18 5v14"/>'),
    trash: ico('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 18),
    down: ico('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', 18),
    up: ico('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>', 18),
    plus: ico('<path d="M12 5v14M5 12h14"/>', 18),
    book: ico('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5"/>'),
    music: ico('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
    moon: ico('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
    expand: ico('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  };

  // ---------- состояние ----------
  const view = document.getElementById("view");
  let pet = Game.loadPet();
  if (pet) { Game.applyTimePassed(pet); Game.savePet(pet); }
  let learn = { topic: pet ? pet.topic : "Английский", level: pet ? pet.level : "A1" };
  let quiz = null;
  let pick = { animal: "capybara", name: "" };
  let cleanup = [];            // что выключить при уходе со страницы

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };

  // ---------- питомец на странице ----------
  // Картинки питомцев (img/pets3d). Не для всех поз есть своя: где нет — берём ту, что анфас.
  const PET3D = {
    capybara: { front: "capybara", joy: "capybara-joy", side: "capybara-side", desk: "capybara-desk", back: "capybara-back" },
    hamster: { front: "hamster", side: "hamster-side", back: "hamster-asleep" },
    panda: { front: "panda", side: "panda-side", back: "panda-asleep" },
  };
  const POSE3D = { happy: "joy", proud: "joy", play: "joy", eat: "joy", read: "side", focus: "desk", asleep: "back" };
  function pic(pose, animal = pet ? pet.animal : pick.animal, wear = Pets.worn(animal)) {
    const set = PET3D[animal] || PET3D.capybara;
    return Wear.picture(set[POSE3D[pose]] || set.front, wear);
  }
  /** Большой питомец для новых страниц. Картинка стоит «на полу» блока. */
  function petPic(pose, cls = "", id = "") {
    const hat = Pets.worn(pet ? pet.animal : pick.animal).hat;
    if (hat) cls += ` hat hat-${hat}`;
    return `<div class="pet-box pic ${cls}" ${id ? `id="${id}"` : ""} data-base="${pose}" data-pose="${pose}">${pic(pose)}</div>`;
  }
  /** Сменить позу. Если указан ms — через это время вернуть обычную позу. */
  function setPose(box, pose, ms, animal) {
    if (!box) return;
    clearTimeout(box._t);
    if (box.dataset.pose !== pose) {
      const html = pic(pose, animal || pet.animal);
      if (box.innerHTML !== html) box.innerHTML = html;
      box.dataset.pose = pose;
      box.classList.remove("swap"); void box.offsetWidth; box.classList.add("swap");
    }
    if (ms) box._t = setTimeout(() => setPose(box, box.dataset.base, 0, animal), ms);
  }
  function bump(box, cls) {
    if (!box) return;
    box.classList.remove(cls); void box.offsetWidth; box.classList.add(cls);
  }

  // ---------- уведомления и конфетти ----------
  function toast(text, icon = "✓") {
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<span class="tico">${icon}</span><span>${text}</span>`;
    document.getElementById("toasts").append(t);
    setTimeout(() => { t.classList.add("hide"); setTimeout(() => t.remove(), 400); }, 2800);
  }
  function confetti() {
    const box = document.createElement("div");
    box.className = "confetti";
    const colors = ["#B04A26", "#DCC4A9", "#B8956F", "#3E2F27", "#EFE1CF"];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement("i");
      c.style.left = Math.random() * 100 + "%";
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 1.8 + Math.random() * 1.6 + "s";
      c.style.animationDelay = Math.random() * 0.4 + "s";
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.append(c);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 4000);
  }

  // ---------- шапка ----------
  function updateHeader(route) {
    $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === route));
    const dueN = Cards.due().length;   // сколько карточек ждут повторения
    $("#dueBadge").textContent = dueN || "";
    $("#dueBadge").classList.toggle("on", dueN > 0);
    if ($("#coinBadge")) $("#coinBadge").textContent = pet ? (pet.coins || 0) : "";
    $("#nav").style.visibility = pet ? "" : "hidden";
    // полоска сверху на телефоне: название раздела и аватарка питомца
    const cur = $(`#nav a[data-route="${route}"]`);
    $("#mtopTitle").textContent = cur ? cur.querySelector(".lbl").textContent : ({ setup: "Цели", account: "Аккаунт", rest: "Отдых", admin: "Админка", privacy: "Конфиденциальность", shop: "Магазин" }[route] || "Bilim Buddy");
    $("#mtopPet").innerHTML = pet ? pic("idle") : "";
    $$("#mbar a").forEach((a) => { const on = a.dataset.route === route || (a.dataset.route === "exam" && (route === "sat" || route === "ielts")); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $("#mbarExam").href = satOnly() ? "#/sat" : "#/ielts";
    const acc = $("#accChip");
    if (acc) {
      const a = Api.auth();
      acc.classList.toggle("active", route === "account");
      acc.innerHTML = a ? `<span class="acc-dot">${esc(a.username[0].toUpperCase())}</span>` : "Войти";
      acc.title = a ? `Аккаунт: ${a.username}` : "Войти в аккаунт";
      acc.classList.toggle("in", !!a);
      // кнопки «Войти» и «Регистрация» сразу открывают нужную вкладку
      const reg = $("#regChip");
      reg.style.display = a ? "none" : "";
      document.body.classList.toggle("guest", !a);
      acc.onclick = (e) => { if (!Api.auth()) { e.preventDefault(); accMode = "login"; go("#/account"); } };
      reg.onclick = (e) => { e.preventDefault(); startRegister(); };
    }
    // строка сверху (компьютер): дата, колокольчик с карточками, питомец
    const now = new Date();
    $("#dtopDate").textContent = `${now.getDate()} ${MONTHS_GEN[now.getMonth()]}, ${now.getFullYear()}`;
    $("#dtopBell").textContent = dueN || "";
    $("#dtop").classList.toggle("nopet", !pet);
    if (pet) {
      $("#dtopAva").innerHTML = pic("idle");
      $("#dtopName").textContent = pet.name;
      $("#dtopSub").textContent = `Уровень ${Game.level(pet)} · ${pet.coins || 0} ${plural(pet.coins || 0, "монета", "монеты", "монет")}`;
    }
    const chip = $("#lvlChip");
    if (!pet) { chip.style.display = "none"; return; }
    chip.style.display = "";
    chip.innerHTML = `<span class="ava">${pic("idle")}</span>
      <span class="ln"><b>${esc(pet.name)}</b> · ур. ${Game.level(pet)}</span>
      <span class="mini-xp"><span style="width:${(Game.xpInLevel(pet) / Game.XP_PER_LEVEL) * 100}%"></span></span>`;
  }

  // ---------- боковое меню: свернуть на компьютере, выдвинуть на телефоне ----------
  const SIDE_KEY = "petTeacher.sideMini";
  // по умолчанию меню узкое (только иконки, как в макете); кнопка разворачивает его, выбор запоминается
  try { document.body.classList.toggle("side-mini", localStorage.getItem(SIDE_KEY) !== "0"); } catch (e) { document.body.classList.add("side-mini"); }
  $("#sideToggle").title = document.body.classList.contains("side-mini") ? "Развернуть меню" : "Свернуть меню";
  $("#sideToggle").onclick = () => {
    const mini = document.body.classList.toggle("side-mini");
    $("#sideToggle").title = mini ? "Развернуть меню" : "Свернуть меню";
    try { localStorage.setItem(SIDE_KEY, mini ? "1" : "0"); } catch (e) {}
  };
  const closeMenu = () => document.body.classList.remove("menu-open");
  $("#menuOpen").onclick = () => document.body.classList.add("menu-open");
  $("#menuClose").onclick = closeMenu;
  $("#sideDim").onclick = closeMenu;
  $$("#side a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  // ---------- поля для эссе и ответов растут вместе с текстом (не нужно листать внутри поля) ----------
  const GROW = "textarea.essay, textarea.w-text, textarea.sp-text, textarea.notes";
  function autoGrow(t) {
    if (!t.offsetParent) return;      // скрытое поле — размер посчитаем, когда покажется
    const y = window.scrollY;
    t.style.height = "auto";
    t.style.height = t.scrollHeight + 2 + "px";
    window.scrollTo(0, y);            // страница не прыгает, пока поле меняет высоту
  }
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches(GROW)) autoGrow(e.target); });
  // когда открывается страница с уже сохранённым черновиком — сразу показываем его целиком
  new MutationObserver(() => $$(GROW).forEach(autoGrow)).observe($("#view"), { childList: true });
  window.addEventListener("resize", () => $$(GROW).forEach(autoGrow));

  // пункт плана с предметом сразу открывает учёбу на этом предмете
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-topic]");
    if (!a) return;
    const topic = a.dataset.topic;
    if (!Game.TOPICS[topic] || learn.topic === topic) return;
    const lv = topic === "Английский" && pet.placement && Game.TOPICS[topic].includes(pet.placement.level) ? pet.placement.level : Game.TOPICS[topic][0];
    learn = { topic, level: lv };
  });

  // ============================================================
  //  Главная: питомец, шкалы, действия
  // ============================================================
  const STATS = [
    { key: "food", name: "Сытость", hint: "Растёт за верные ответы" },
    { key: "fun", name: "Настроение", hint: "Перерывы и серии ответов" },
    { key: "energy", name: "Энергия", hint: "Восстанавливается во сне" },
  ];
  const ARROW = '<span class="go-dot" aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg></span>';
  const FLAME = '<svg class="flame" viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 1.500c.8 4.500 7 7 7 13a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500 0 2.200 1 3.500 2.200 3.500C11.500 8 10.500 5 12 1.500z"/></svg>';
  const TICK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  /** Заголовок новой страницы. */
  const pageTop = (title, sub) => `<header class="ptop reveal"><h1 style="--i:0">${title}</h1><p style="--i:1">${sub}</p></header>`;
  const bar = (pct) => `<span class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></span>`;

  /** Полоска под питомцем: план и самочувствие. */
  function petStrip() {
    const plan = Game.dailyPlan(), n = plan.filter((p) => p.done).length;
    return `<div title="Пункты плана на сегодня"><b class="num">${n}/${plan.length}</b><span>План</span>${bar((n / plan.length) * 100)}</div>` +
      STATS.map((s) => `<div class="${pet[s.key] <= 3 ? "low" : ""}" title="${s.hint}"><b class="num">${pet[s.key] * 10}%</b><span>${s.name}</span>${bar(pet[s.key] * 10)}</div>`).join("");
  }
  function weekAccuracy() {
    const all = Game.allStats(), d = new Date();
    let a = 0, c = 0;
    for (let i = 0; i < 7; i++) { const x = all[Game.isoDay(d)]; if (x) { a += x.answers || 0; c += x.correct || 0; } d.setDate(d.getDate() - 1); }
    return a ? Math.round((c / a) * 100) : 0;
  }
  /** Линия «верные ответы за 7 дней». Числа настоящие, из статистики; пока ответов нет — приглашение вместо пустой линии. */
  function weekChart() {
    const all = Game.allStats(), d = new Date(), days = [];
    d.setDate(d.getDate() - 6);
    for (let i = 0; i < 7; i++) { days.push({ n: (all[Game.isoDay(d)] || {}).correct || 0, w: WD[(d.getDay() + 6) % 7] }); d.setDate(d.getDate() + 1); }
    const sum = days.reduce((s, x) => s + x.n, 0);
    if (!sum) return `<div class="wk-empty"><p>За неделю ответов пока нет. Ответь на первый вопрос, и здесь появится линия.</p><a class="btn btn-soft btn-sm" href="#/learn">К урокам</a></div>`;
    const max = Math.max(...days.map((x) => x.n)), X = (i) => 24 + i * 68, Y = (n) => 92 - (n / max) * 62;
    let p = `M${X(0)} ${Y(days[0].n).toFixed(1)}`;
    for (let i = 1; i < 7; i++) p += `C${X(i) - 34} ${Y(days[i - 1].n).toFixed(1)} ${X(i) - 34} ${Y(days[i].n).toFixed(1)} ${X(i)} ${Y(days[i].n).toFixed(1)}`;
    return `<svg class="wk" viewBox="0 0 456 128" role="img" aria-label="Верные ответы за 7 дней">
      <path class="g" d="M24 92H432M24 61H432M24 30H432"/><path class="l" d="${p}"/>
      ${days.map((x, i) => `<g class="pt ${i === 6 ? "now" : ""}"><rect x="${X(i) - 33}" y="0" width="66" height="128"/><circle cx="${X(i)}" cy="${Y(x.n).toFixed(1)}" r="${i === 6 ? 6.5 : 4.5}"/>
        <text class="v" x="${X(i)}" y="${(Y(x.n) - 13).toFixed(1)}">${x.n}</text><text class="d" x="${X(i)}" y="122">${x.w}</text></g>`).join("")}</svg>`;
  }
  /** Готовится к SAT, но не к IELTS: на телефоне кнопка «Экзамены» ведёт на SAT. */
  const satOnly = () => { const p = Game.loadProfile(); return !!p && p.goals.includes("sat") && !p.goals.includes("ielts"); };

  // ---------- календарь занятий ----------
  const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const MONTHS_NOM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const WD = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
  const WEEKDAYS = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];

  function dayText(iso, d) {
    const [, m, dd] = iso.split("-").map(Number);
    const head = `${dd} ${MONTHS_GEN[m - 1]}${iso === Game.isoDay() ? " · сегодня" : ""}`;
    if (!Game.activityLevel(d)) return `<b>${head}</b><span>Занятий не было</span>`;
    const parts = [];
    if (d.answers) parts.push(`${d.answers} ${plural(d.answers, "ответ", "ответа", "ответов")} (${d.correct || 0} верных)`);
    if (d.sat) parts.push(`${d.sat} SAT®`);
    if (d.ielts) parts.push(`${d.ielts} IELTS®`);
    if (d.minutes) parts.push(`${d.minutes} мин фокуса`);
    if (d.cards) parts.push(`${d.cards} ${plural(d.cards, "карточка", "карточки", "карточек")}`);
    if (d.xp) parts.push(`+${d.xp} XP`);
    return `<b>${head}</b><span>${parts.join(" · ")}</span>`;
  }
  let calShift = 0;   // 0 — этот месяц, -1 — прошлый и так далее
  function monthCalendar() {
    const stats = Game.allStats(), now = new Date(), todayIso = Game.isoDay(now);
    const first = new Date(now.getFullYear(), now.getMonth() + calShift, 1);
    const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), gap = (first.getDay() + 6) % 7;
    let cells = WD.map((w) => `<span class="wd">${w}</span>`).join("") + "<span></span>".repeat(gap), active = 0;
    for (let n = 1; n <= total; n++) {
      const iso = Game.isoDay(new Date(first.getFullYear(), first.getMonth(), n)), on = iso <= todayIso && Game.activityLevel(stats[iso]) > 0;
      if (on) active++;
      cells += iso > todayIso ? `<span class="d off">${n}</span>` : `<button type="button" class="d ${on ? "on" : ""} ${iso === todayIso ? "now" : ""}" data-day="${iso}">${n}</button>`;
    }
    const year = first.getFullYear() === now.getFullYear() ? "" : " " + first.getFullYear();
    return `<div class="t-head"><h2>Дни занятий</h2><span class="mc-nav"><button type="button" data-mc="-1" aria-label="Прошлый месяц">‹</button><span>${MONTHS_NOM[first.getMonth()]}${year}</span><button type="button" data-mc="1" aria-label="Следующий месяц" ${calShift >= 0 ? "disabled" : ""}>›</button></span></div>
      <div class="mc" id="calGrid">${cells}</div>
      <div class="mc-info" id="calInfo">${calShift ? `<b>${active} ${plural(active, "день", "дня", "дней")}</b><span>занятий за месяц</span>` : dayText(todayIso, stats[todayIso])}</div>`;
  }
  /** Нажала на день — внизу видно, что было в этот день. Стрелки листают месяцы. */
  function bindCalendar() {
    const box = $("#calendar");
    if (!box) return;
    box.onclick = (e) => {
      const nav = e.target.closest("[data-mc]"), cell = e.target.closest("[data-day]");
      if (nav) { calShift = Math.min(0, calShift + +nav.dataset.mc); box.innerHTML = monthCalendar(); }
      if (cell) {
        $$(".sel", box).forEach((x) => x.classList.remove("sel"));
        cell.classList.add("sel");
        $("#calInfo").innerHTML = dayText(cell.dataset.day, Game.allStats()[cell.dataset.day]);
      }
    };
  }

  // ---------- план на день ----------
  function planCard() {
    const plan = Game.dailyPlan();
    const streak = Game.dayStreak();
    const doneN = plan.filter((p) => p.done).length;
    const all = doneN === plan.length;
    const claimed = Game.dayStats().planClaimed;
    const risk = streak > 0 && !Game.todayCounts();
    const note = all ? (claimed ? `План выполнен! Награда получена: +${Game.PLAN_REWARD.xp} XP и ${Game.PLAN_REWARD.coins} монет.` : "План выполнен!")
      : risk ? `Сделай хотя бы один пункт, чтобы не потерять серию в ${streak} ${plural(streak, "день", "дня", "дней")}.`
      : doneN ? "Серия на сегодня засчитана. Выполни весь план — получишь награду." : `Выполни весь план и получи +${Game.PLAN_REWARD.xp} XP и ${Game.PLAN_REWARD.coins} монет.`;
    const prof = Game.loadProfile();
    const goalLine = prof && prof.goal
      ? `<div class="plan-goal"><span>Цель: ${esc(prof.goals.map((g) => Game.GOALS[g].title).join(", "))}${prof.subjects && prof.subjects.length ? " · " + esc(prof.subjects.slice(0, 3).join(", ")) + (prof.subjects.length > 3 ? "…" : "") : ""} · ${Game.PACE[prof.pace || "normal"].title} в день</span><a href="#/setup">Изменить</a></div>`
      : `<a class="plan-ask" href="#/setup"><b>К чему готовишься?</b><span>Экзамены SAT® и IELTS® или школьные предметы — ответь на пару вопросов, и план подстроится под тебя</span><i>${I.arrow}</i></a>`;
    return `<div class="t-head"><h2>План на сегодня</h2><span class="soft">${doneN} из ${plan.length}</span></div>
      <p class="soft plan-note">${note}</p>
      <div class="rows">${plan.map((p) => `<a class="row-item plan-item ${p.done ? "done" : ""}" href="${p.href}" data-id="${p.id}"${p.topic ? ` data-topic="${esc(p.topic)}"` : ""}>
        <span class="tick">${p.done ? TICK : ""}</span>
        <span class="ri-t"><span>${p.title}</span>${p.tag ? `<small>${p.tag}</small>` : ""}</span>
        <span class="soft ri-n">${p.got}/${p.goal}</span></a>`).join("")}</div>${goalLine}`;
  }
  /** Весь план выполнен — праздник и награда (срабатывает из Game.track). */
  window.addEventListener("plan-complete", () => {
    if (!pet) return;
    const r = Game.claimPlan(pet);
    if (!r) return;
    confetti();
    toast(`План на день выполнен! +${r.xp} XP и ${r.coins} монет`, "★");
    updateHeader(currentRoute());
    if ($("#planBox")) $("#planBox").innerHTML = planCard();
  });

  /** Четыре предмета на главной: сначала выбранные в целях, потом тот, который учили последним. */
  function homeTopics() {
    const prof = Game.loadProfile(), questions = Game.loadQuestions();
    const list = [...new Set([pet.topic, ...((prof && prof.subjects) || []), ...Object.keys(Game.TOPICS)])].filter((t) => Game.TOPICS[t]).slice(0, 4);
    return list.map((t) => {
      const pr = Game.sectionProgress(pet, t, Game.ALL, questions), pct = pr.total ? Math.round((pr.solved / pr.total) * 100) : 0;
      return `<a class="t white s3 topic-tile" href="#/learn" data-topic="${esc(t)}"><b>${esc(t)}</b><span class="soft">${esc(Game.TOPIC_META[t].about)}</span>${bar(pct)}<span class="soft">${pct}% пройдено</span></a>`;
    }).join("");
  }

  /** Погладить питомца: за курсором летят сердечки, после нескольких движений питомец радуется. */
  function bindStroke(zone, layer, onJoy) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = null, n = 0;
    zone.addEventListener("pointerleave", () => { last = null; });
    zone.addEventListener("pointermove", (e) => {
      const r = layer.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (last && Math.hypot(x - last[0], y - last[1]) < 34) return;
      const first = !last; last = [x, y];
      if (first) return;
      if (++n % 8 === 0) onJoy();
      if (calm) return;
      const s = document.createElement("span"), size = 24 + (n * 7) % 14;
      s.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${n % 2 ? "#B04A26" : "#FFF8EC"}"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>`;
      s.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px`;
      layer.append(s);
      s.animate([{ transform: "scale(.4)", opacity: 0 }, { transform: "translateY(-18px) scale(1)", opacity: 1, offset: .3 }, { transform: `translate(${n % 2 ? 16 : -16}px,-74px) scale(.9)`, opacity: 0 }], { duration: 1100, easing: "ease-out" }).onfinish = () => s.remove();
    });
  }

  function home() {
    calShift = 0;
    const user = Api.auth() ? Api.auth().username : "";   // имя из аккаунта; у гостя — просто «Привет!»
    const now = new Date(), plan = Game.dailyPlan(), next = plan.find((p) => !p.done), left = plan.filter((p) => !p.done).length;
    const rs = Game.restState(pet), asleep = rs && rs.kind === "sleep";
    const base = asleep ? "asleep" : Game.feeling(pet) === "sleep" ? "idle" : Game.feeling(pet);
    const title = asleep ? `Тсс, ${esc(pet.name)} спит` : rs ? `${esc(pet.name)} отдыхает`
      : next ? `${left === plan.length ? "На сегодня" : "Осталось"} ${left} ${plural(left, "дело", "дела", "дел")}` : "План на сегодня выполнен";
    const cta = rs ? `<a class="btn" href="#/rest">${asleep ? "Открыть сон" : "Открыть перерыв"}</a>`
      : `<a class="btn plan-go" href="${next ? next.href : "#/learn"}"${next && next.topic ? ` data-topic="${esc(next.topic)}"` : ""}>${next ? (left === plan.length ? "Начать" : "Продолжить") : "Учиться дальше"}</a>`;
    const due = Cards.due().length, streak = Game.dayStreak(), xp = Game.xpInLevel(pet), acc = weekAccuracy();
    view.innerHTML = `
      ${pageTop(user ? `Привет, ${esc(user)}!` : "Привет!", `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS_GEN[now.getMonth()]}`)}
      <div class="bento">
        <section class="t s8 hero3 tall ${asleep ? "night" : ""}">
          <div class="glow" aria-hidden="true"></div>
          <div class="pet-win">${petPic(base, "breathe", "heroPet")}</div>
          ${rs ? "" : `<button type="button" class="stroke" id="stroke" title="Погладь питомца" aria-label="Погладь питомца"></button>`}
          <div class="hearts" id="hearts" aria-hidden="true"></div>
          <div class="h3-text">
            <span class="kicker" id="mood">${asleep ? "Учёба откроется после сна" : rs ? "Скоро вернёмся к учёбе" : Game.mood(pet)}</span>
            <h2 class="big">${title}</h2>
            ${cta}
            ${rs ? "" : `<div class="pms"><button type="button" class="pm" id="actPlay" title="2 минуты отдыха: настроение растёт, тратится энергия">Перерыв</button><button type="button" class="pm" id="actSleep" title="5 минут сна: энергия растёт, учёба закрыта">Уложить спать</button></div>`}
          </div>
          <div class="strip" id="statCards">${petStrip()}</div>
        </section>
        <section class="t white s4 cal-tile" id="calendar">${monthCalendar()}</section>

        <section class="t pale s3 fact"><div class="t-head"><h2>Серия</h2>${FLAME}</div><b class="num huge">${streak}</b><span>${plural(streak, "день", "дня", "дней")} подряд</span></section>
        <a class="t latte s3 fact" href="#/cards"><div class="t-head"><h2>Карточки</h2>${ARROW}</div><b class="num huge">${due}</b><span>${due ? "пора повторить" : "всё повторено"}</span></a>
        <section class="t white s6 wk-tile"><div class="t-head"><h2>Верные ответы</h2><span class="soft">за 7 дней${acc ? ` · точность ${acc}%` : ""}</span></div>${weekChart()}</section>

        <section class="t white s7" id="planBox">${planCard()}</section>
        <div class="s5 stack">
          <section class="t pale lvl"><div><h2>Уровень питомца</h2><p>${xp} из ${Game.XP_PER_LEVEL} XP до следующего уровня</p>${bar((xp / Game.XP_PER_LEVEL) * 100)}</div><b class="num huge">${Game.level(pet)}</b></section>
          <a class="t white ask" href="#/tutor"><div><h2>Спросить учителя</h2><p class="soft">Подскажет следующий шаг, а решаешь ты</p></div>${ARROW}</a>
        </div>
        ${homeTopics()}
        ${Api.auth() ? "" : `<section class="t latte s12 save3"><div><h2>Не потеряй прогресс</h2><p>Сейчас всё хранится только в этом браузере. Создай аккаунт, и питомец, серия и карточки откроются на любом устройстве.</p></div>
          <div class="row"><a class="btn" href="#/account" id="saveReg">Создать аккаунт</a><a class="btn btn-soft" href="#/new">Новый питомец</a></div></section>`}
      </div>`;

    bindCalendar();
    const say = (text) => { $("#mood").textContent = text; };
    if (!rs) {
      const joy = () => { setPose($("#heroPet"), "happy", 2200); say("Мне нравится, когда ты рядом."); };
      bindStroke($("#stroke"), $("#hearts"), joy);
      $("#stroke").onclick = () => { joy(); bump($("#heroPet"), "jump"); };
      $("#actPlay").onclick = () => {
        const r = Game.play(pet);
        if (!r.ok) { bump($("#heroPet"), "shake"); say(r.text); toast(r.text, "!"); return; }
        toast(r.text, "♪");
        go("#/rest");
      };
      $("#actSleep").onclick = () => {
        const r = Game.sleep(pet);
        if (!r.ok) { say(r.text); toast(r.text, "!"); return; }
        toast(r.text, "☾");
        go("#/rest");
      };
    }
    if ($("#saveReg")) $("#saveReg").onclick = (e) => { e.preventDefault(); accMode = "register"; go("#/account"); };
  }

  // ============================================================
  //  Учёба: выбор темы и уровня
  // ============================================================
  let topicTab = "all";
  function learnPage(jump) {
    const questions = Game.loadQuestions();
    const topics = Game.allTopics(questions);
    if (!topics.includes(learn.topic)) learn.topic = topics[0];
    const levels = Game.levelsFor(learn.topic, questions).concat(Game.ALL);
    if (!levels.includes(learn.level)) learn.level = levels[0];
    const progress = (t) => t === Game.MISTAKES ? null : Game.sectionProgress(pet, t, Game.ALL, questions);
    const cur = progress(learn.topic), cnt = Game.countFor(learn.topic, questions);
    const shown = topics.filter((t) => { const pr = progress(t); return topicTab === "all" || (topicTab === "started" ? pr && pr.solved > 0 : pr && !pr.solved); });

    view.innerHTML = `
      ${pageTop("Что учим сегодня?", "Выбери предмет и уровень")}
      <div class="bento">
        <section class="t s8 hero3 plain" id="learnHero">
          <div class="pet-win">${petPic("read", "breathe")}</div>
          <div class="h3-text wide">
            <span class="kicker">${cur && cur.solved ? "Продолжи предмет" : "Выбран предмет"}</span>
            <h2 class="big">${esc(learn.topic)}</h2>
            <div class="lvls" id="levels" role="group" aria-label="Уровень">
              ${levels.map((l) => {
                const pr = learn.topic === Game.MISTAKES ? null : Game.sectionProgress(pet, learn.topic, l, questions);
                return `<button type="button" class="tab ${l === learn.level ? "on" : ""}" aria-pressed="${l === learn.level}" data-level="${esc(l)}"><span>${esc(l)}</span>${pr && pr.done ? ` ${TICK}` : ""}</button>`;
              }).join("")}
            </div>
            <button class="btn" id="go">${cur && cur.solved ? "Продолжить" : "Начать"}</button>
            <span class="kicker">${cur ? `${cur.solved} из ${cur.total} вопросов решено` : `${cnt} ${plural(cnt, "вопрос", "вопроса", "вопросов")} ждут повторения`}</span>
          </div>
        </section>
        <section class="t pale s4 lvl-test"><h2>${pet.placement ? "Твой уровень английского" : "Не знаешь уровень английского?"}</h2>
          <p>${pet.placement ? "Можно пройти тест ещё раз." : "Пройди тест на 5–7 минут, и сайт подскажет, с какого уровня начать."}</p>
          <div class="lt-foot"><div><b class="num">${pet.placement ? esc(pet.placement.level) : 20}</b><span>${pet.placement ? "по тесту" : "вопросов"}</span></div><a class="btn" href="#/test">${pet.placement ? "Пройти снова" : "Пройти тест"}</a></div></section>

        <div class="s12 tabs" role="group" aria-label="Предметы">${[["all", "Все"], ["started", "Начатые"], ["fresh", "Новые"]].map(([k, n]) => `<button type="button" class="tab ${k === topicTab ? "on" : ""}" aria-pressed="${k === topicTab}" data-tab="${k}">${n}</button>`).join("")}</div>

        ${shown.map((t) => {
          const meta = Game.TOPIC_META[t] || { about: "Твоя тема" }, pr = progress(t), n = Game.countFor(t, questions);
          const pct = pr && pr.total ? Math.round((pr.solved / pr.total) * 100) : 0;
          return `<button type="button" class="t s4 subj ${t === learn.topic ? "latte" : pr && pr.solved ? "pale" : "white"}" data-topic="${esc(t)}" aria-pressed="${t === learn.topic}">
            <span class="t-head"><span>${esc(meta.about)}</span>${ARROW}</span><b>${esc(t)}</b>
            <span class="subj-n"><span class="num">${pr ? pct + "%" : n}</span><span>${pr ? `${pr.solved} из ${pr.total}` : plural(n, "вопрос", "вопроса", "вопросов")}</span></span>${pr ? bar(pct) : ""}</button>`;
        }).join("") || `<p class="s12 soft">Здесь пока пусто.</p>`}
        <a class="t white ${["s12", "s8", "s4"][shown.length % 3]} ask" href="#/my"><div><h2>Свой предмет</h2><p class="soft">Добавь свои вопросы, и питомец будет спрашивать их вместе с остальными</p></div>${ARROW}</a>
        <p class="s12 soft fine">Опыт дают только за новые вопросы, повторять можно сколько угодно.${learn.topic === "Математика" ? " «Тренажёр» — бесконечные примеры на счёт, за каждый +3 XP." : ""}</p>
      </div>`;

    $$(".subj").forEach((b) => b.onclick = () => { learn.topic = b.dataset.topic; learnPage(true); });
    $$("[data-tab]").forEach((b) => b.onclick = () => { topicTab = b.dataset.tab; learnPage(); });
    $$("[data-level]").forEach((b) => b.onclick = () => { learn.level = b.dataset.level; learnPage(); });
    if (jump === true) { window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); $("#go").focus({ preventScroll: true }); }
    $("#go").onclick = () => {
      pet.topic = learn.topic; pet.level = learn.level; Game.savePet(pet);
      quiz = null;
      go("#/quiz");
    };
  }

  // ============================================================
  //  Вопрос
  // ============================================================
  function quizPage() {
    if (!quiz) quiz = { recent: [], n: 0, right: 0, q: null, answered: false };
    view.innerHTML = `
      <div class="run"><a class="btn btn-soft btn-sm" href="#/learn">Выйти</a><span class="bar"><i id="secBar"></i></span><b class="num" id="secProg"></b></div>
      <div class="bento">
        <section class="t white s8 qz">
          <div class="qz-top"><span class="tag">${esc(learn.topic)}</span><span class="tag lite">${esc(learn.level)}</span><span class="sp"></span>
            ${Game.TOPICS[learn.topic] && learn.level !== Game.TRAINER && learn.level !== Game.ALL ? `<button class="btn btn-soft btn-sm" id="aiMore" title="ИИ составит 10 новых вопросов этой темы и уровня">Новые от ИИ</button>` : ""}</div>
          <div id="qBody"></div>
        </section>
        <aside class="t s4 coach" id="coach">
          <h2 class="big" id="coachT" aria-live="polite">Не спеши</h2>
          <p id="quizSay">Прочитай вопрос ещё раз и подумай.</p>
          <b class="num coach-xp" id="coachXp"></b>
          ${petPic("read", "breathe", "quizPet")}
          <div class="coach-n"><span><b id="sRight">0</b> верно</span><span><b id="sStreak">${pet.streak}</b> подряд</span></div>
        </aside>
      </div>`;
    nextQuestion();
    if ($("#aiMore")) $("#aiMore").onclick = () => moreFromAI($("#aiMore"));

    const onKey = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (quiz.answered && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); nextQuestion(); return; }
      const idx = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3, ф: 0, и: 1, с: 2, в: 3 }[e.key.toLowerCase()];
      const btn = $$(".opt")[idx];
      if (btn && !quiz.answered) btn.click();
    };
    document.addEventListener("keydown", onKey);
    cleanup.push(() => document.removeEventListener("keydown", onKey));
  }

  function nextQuestion() {
    const questions = Game.loadQuestions();
    const q = Game.randomQuestion(questions, learn.topic, learn.level, quiz.recent, pet);
    drawSectionProgress(questions);
    quiz.q = q;
    quiz.answered = false;
    const body = $("#qBody");
    coach("", "Не спеши", ["Прочитай вопрос ещё раз и подумай.", "Сначала убери варианты, которые точно не подходят.", "Ошибаться можно: покажу правильный ответ."][quiz.n % 3]);
    if (!q) {
      if (learn.topic === Game.MISTAKES) {
        body.innerHTML = `<div class="nothing"><h2 class="q-text">Все ошибки исправлены!</h2><a class="btn" href="#/learn">Выбрать предмет</a></div>`;
        coach("ok", "Чисто!", "Ни одной ошибки в списке.");
        setPose($("#quizPet"), "proud");
        return;
      }
      body.innerHTML = `<div class="nothing"><h2 class="q-text">Здесь пока нет вопросов</h2><div class="row"><a class="btn" href="#/my">Добавить свои</a><a class="btn btn-soft" href="#/learn">Другой предмет</a></div></div>`;
      return;
    }
    quiz.n += 1;
    quiz.recent = quiz.recent.concat(q.question).slice(-12);
    setPose($("#quizPet"), "read");
    body.innerHTML = `
      <div class="q-in">
        <div class="q-num">Вопрос ${quiz.n}${q.topic !== Game.MISTAKES && !q.generated && Game.sectionProgress(pet, learn.topic, learn.level, questions)?.done ? " · повторение, без опыта" : ""}</div>
        <h2 class="q-text">${esc(q.question)}</h2>
        ${q.figure ? `<div class="q-fig">${q.figure}</div>` : ""}
      </div>
      ${q.options
        ? `<div class="opts">${q.options.map((o, i) => `<button class="opt" style="--i:${i}" data-v="${esc(o)}"><span class="l">${"ABCD"[i]}</span><span>${esc(o)}</span></button>`).join("")}</div>
           <div class="kbd fine">Можно отвечать клавишами <kbd>1</kbd>–<kbd>4</kbd>, дальше — <kbd>Enter</kbd></div>`
        : `<form class="typed" id="typed"><input class="input" id="typedIn" placeholder="Напиши ответ…" autocomplete="off">
             <button class="btn">Проверить</button></form>
           <div class="kbd">Регистр и точка в конце не важны</div>`}
      <div class="feedback" id="fb"></div>`;

    if (q.options) {
      $$(".opt").forEach((b) => b.onclick = () => {
        if (quiz.answered) return;
        const ok = b.dataset.v === q.answer;
        quiz.chosen = b.dataset.v;
        $$(".opt").forEach((x) => {
          x.disabled = true;
          if (x.dataset.v === q.answer) x.classList.add("right");
          else if (x !== b) x.classList.add("dim");
        });
        if (!ok) b.classList.add("wrong");
        onAnswer(ok);
      });
    } else {
      const inp = $("#typedIn");
      inp.focus();
      $("#typed").onsubmit = (e) => {
        e.preventDefault();
        if (quiz.answered) { nextQuestion(); return; }
        if (!inp.value.trim()) { bump(inp, "wrong"); return; }
        const ok = Game.checkTyped(q, inp.value);
        quiz.chosen = inp.value.trim();
        inp.classList.add(ok ? "right" : "wrong");
        inp.readOnly = true;
        onAnswer(ok);
      };
    }
  }

  /** Плашка справа от вопроса: настроение (пусто, ok, bad), заголовок, текст и опыт. */
  function coach(mood, title, text, xp = "") {
    $("#coach").className = "t s4 coach " + mood;
    $("#coachT").textContent = title;
    $("#quizSay").textContent = text;
    $("#coachXp").textContent = xp;
  }

  function onAnswer(ok) {
    quiz.answered = true;
    const q = quiz.q;
    if (ok) Game.removeMistake(q); else Game.addMistake(q);   // неверные ответы попадут в «Работу над ошибками»
    const lvl = q.fromLevel || (learn.level === Game.ALL ? q.level : learn.level);
    const res = Game.answer(pet, ok, Game.difficulty(q.from || learn.topic, lvl), q);
    const box = $("#quizPet");
    if (ok) {
      quiz.right += 1;
      setPose(box, "proud");
      bump(box, "jump");
      coach("ok", res.bonus ? `Серия ${pet.streak}!` : "Верно!", res.repeat ? "Это мы уже знаем — хорошо закрепили!" : ["Ням! Вкусный ответ.", "Ещё такой же?", "Отличный ход мысли."][quiz.n % 3], res.repeat ? "" : `+${res.gained} XP`);
    } else {
      setPose(box, "sad");
      bump(box, "shake");
      coach("bad", "Почти!", "Ничего, в следующий раз получится.");
    }
    if (res.levelUp) {
      confetti();
      toast(`Новый уровень ${Game.level(pet)}: ${Game.stage(pet)}!`, "★");
    }
    $("#sRight").textContent = `${quiz.right}/${quiz.n}`;
    $("#sStreak").textContent = pet.streak;
    updateHeader("learn");

    $("#fb").innerHTML = `<div class="fb ${ok ? "good" : "bad"}">
        <span class="ic">${ok ? "✓" : "✕"}</span>
        <span class="sp">${ok
          ? res.repeat ? `<b>Верно.</b> Этот вопрос уже решён раньше — опыт не начисляется, сытость +1`
            : q.generated ? `<b>Верно.</b> +3 XP за пример из тренажёра`
            : `<b>Верно.</b> +${res.gained} XP, сытость +3`
          : `<b>Неверно.</b> Правильный ответ: <b>${esc(q.answer)}</b>`}</span>
        ${ok ? "" : `<button class="btn btn-ghost btn-sm" id="whyBtn">Почему?</button>`}
        <button class="btn btn-sm ${ok ? "" : "btn-white"}" id="nextQ">Дальше <span class="arr">${I.arrow}</span></button>
      </div>
      <div id="whyBox"></div>`;
    $("#nextQ").onclick = nextQuestion;
    $("#nextQ").focus({ preventScroll: true });
    const whyBtn = $("#whyBtn");
    if (whyBtn) whyBtn.onclick = () => explainMistake(q, quiz.chosen, whyBtn);
    drawSectionProgress(Game.loadQuestions());
    if (res.sectionDone) sectionComplete(q);
  }

  /** «Почему?» после ошибки: готовое объяснение (у вопросов от ИИ) или короткий ответ ИИ-учителя. */
  async function explainMistake(q, chosen, btn) {
    const box = $("#whyBox");
    const more = `<button class="btn btn-ghost btn-sm" id="askT">Спросить учителя подробнее</button>`;
    const show = (html) => {
      box.innerHTML = `<div class="why card">${html}<div class="row">${more}</div></div>`;
      $("#askT").onclick = () => askTutor(`Объясни, пожалуйста, вопрос: «${q.question}». Правильный ответ — «${q.answer}». Почему именно так? Как это запомнить?`);
    };
    btn.disabled = true;
    if (q.explain) { show(`<p>${esc(q.explain)}</p>`); return; }
    if (!Api.auth()) { show(`<p>Объяснения от ИИ доступны после входа в аккаунт. <a href="#/account">Войти</a></p>`); return; }
    box.innerHTML = `<div class="why card"><p class="muted">Учитель думает…</p></div>`;
    try {
      const r = await Api.req("POST", "/api/ai/explain", { question: q.question, answer: q.answer, chosen: chosen || "" });
      show(md(r.text));
    } catch (e) { show(`<p>${esc(e.message)}</p>`); btn.disabled = false; }
  }

  /** «Новые от ИИ»: 10 новых вопросов текущей темы и уровня. */
  async function moreFromAI(btn) {
    if (!Api.auth()) { toast("Задания от ИИ доступны после входа в аккаунт", "!"); go("#/account"); return; }
    const all = Game.loadQuestions().filter((q) => q.topic === learn.topic && q.level === learn.level);
    btn.disabled = true;
    btn.textContent = "ИИ составляет вопросы…";
    try {
      const r = await Api.req("POST", "/api/ai/questions", {
        topic: learn.topic, level: learn.level, count: 10,
        examples: all.filter((q) => !q.ai).slice(0, 6).map((q) => [q.question, q.answer]),
        avoid: all.map((q) => q.question).slice(-80),
      });
      Game.addAIQuestions(r.questions.map((q) => ({ topic: learn.topic, level: learn.level, ...q })));
      toast(`Добавлено ${r.questions.length} новых вопросов от ИИ`, "✦");
      drawSectionProgress(Game.loadQuestions());
      if (quiz && quiz.answered) nextQuestion();
    } catch (e) { toast(esc(e.message), "!"); }
    btn.disabled = false;
    btn.textContent = btn.id === "aiMore2" ? "Ещё 10 от ИИ" : "Новые от ИИ";
  }

  /** Счётчик «решено 12/25» в шапке вопроса. */
  function drawSectionProgress(questions) {
    const el = $("#secProg");
    if (!el) return;
    const pr = learn.topic === Game.MISTAKES ? null : Game.sectionProgress(pet, learn.topic, learn.level, questions);
    // у ошибок и тренажёра нет конца секции — там полоса показывает опыт до следующего уровня
    const xp = Game.xpInLevel(pet);
    el.textContent = pr ? `${pr.solved}/${pr.total}` : `${xp}/${Game.XP_PER_LEVEL} XP`;
    $("#secBar").style.width = (pr ? (pr.total ? pr.solved / pr.total : 0) : xp / Game.XP_PER_LEVEL) * 100 + "%";
  }

  /** Секция решена целиком: поздравляем и предлагаем следующий уровень. */
  function sectionComplete(q) {
    const topic = q.from || q.topic, lvl = q.fromLevel || q.level;
    const levels = Game.TOPICS[topic] || [];
    const next = levels[levels.indexOf(lvl) + 1];
    confetti();
    setPose($("#quizPet"), "proud", 3500);
    toast(`Секция «${esc(topic)} · ${esc(lvl)}» решена полностью!`, "★");
    const box = document.createElement("div");
    box.className = "fb good section-done";
    box.innerHTML = `<span class="ic">★</span><span class="sp"><b>Секция пройдена!</b> Все вопросы «${esc(topic)} · ${esc(lvl)}» решены.
        ${next && next !== Game.TRAINER ? `Пора на следующий уровень: <b>${esc(next)}</b>.` : "Это был самый сложный уровень — ты молодец!"}</span>
      ${next && next !== Game.TRAINER ? `<button class="btn btn-sun btn-sm" id="nextLevel">Уровень ${esc(next)} <span class="arr">${I.arrow}</span></button>` : ""}
      <button class="btn btn-ghost btn-sm" id="aiMore2">Ещё 10 от ИИ</button>`;
    $("#fb").append(box);
    $("#aiMore2").onclick = () => moreFromAI($("#aiMore2"));
    const nl = $("#nextLevel");
    if (nl) nl.onclick = () => {
      learn = { topic, level: next };
      pet.topic = topic; pet.level = next; Game.savePet(pet);
      quiz = null;
      quizPage();
    };
  }

  // ============================================================
  //  Фокус-таймер
  // ============================================================
  const R = 180, C = 2 * Math.PI * R;

  function focusPage() {
    const st = Timer.state();
    const today = Game.dayStats();
    const stat = (id, n, name) => `<div class="row-item fstat"><span class="ri-t">${name}</span><b class="num" id="${id}">${n}</b></div>`;
    view.innerHTML = `
      ${pageTop("Фокус", "Один таймер, одно дело, никаких отвлечений")}
      <div class="bento focus3">
        <section class="t latte s8 ftile ${st.mode === "focus" ? "" : "break"}" id="fPanel">
          <div class="tabs" id="modes">
            ${Object.entries(Timer.MODES).map(([k, m]) => `<button class="tab ${k === st.mode ? "on" : ""}" data-mode="${k}">${m.label}</button>`).join("")}
          </div>
          <div class="fring">
            <svg viewBox="0 0 400 400" aria-hidden="true"><circle class="track" cx="200" cy="200" r="${R}"/><circle class="bar3" id="ringBar" cx="200" cy="200" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0" transform="rotate(-90 200 200)"/></svg>
            <div class="fring-in"><span id="tLabel"></span><span class="num" id="tTime">00:00</span><span id="tRound"></span></div>
          </div>
          <div class="row fbtns">
            <button class="btn" id="tMain"></button>
            <button class="btn btn-soft" id="tReset">Сбросить</button>
            <button class="btn btn-soft" id="tSkip">Пропустить</button>
          </div>
          <div class="tabs" id="presets"></div>
          <div class="field ftask"><label for="tTask">Над чем работаешь</label><input class="input" id="tTask" maxlength="80" placeholder="Например: глава 3 по физике" value="${esc(st.task)}"></div>
        </section>
        <div class="s4 stack">
          <section class="t white desk fpet"><h2 id="focusSay" aria-live="polite"></h2>${petPic("idle", "", "focusPet")}</section>
          <section class="t pale"><h2>Сегодня</h2><div class="rows">${stat("dSessions", today.sessions, "Сессии")}${stat("dMinutes", today.minutes, "Минуты фокуса")}${stat("dDistr", today.distractions, "Отвлечения")}</div></section>
          <section class="t white fset">
            <label class="toggle">Звук в конце <input type="checkbox" id="tSound" ${st.sound ? "checked" : ""}><span class="sw"></span></label>
            <label class="toggle">Режим «без отвлечений» <input type="checkbox" id="tZen" ${document.body.classList.contains("zen") ? "checked" : ""}><span class="sw"></span></label>
          </section>
        </div>
        <section class="t white s12 how3"><h2>Как это работает</h2>
          <div class="how3-g">
            <div><b>Выбери время</b><span class="soft">и нажми «Старт». Питомец сядет за ноутбук вместе с тобой.</span></div>
            <div><b>Не уходи со вкладки</b><span class="soft">Если переключишься на другую, питомец заметит и загрустит.</span></div>
            <div><b>Получи опыт</b><span class="soft">25 минут дают +20 XP. После четырёх сессий будет длинный перерыв.</span></div>
          </div></section>
      </div>`;

    $$("#modes button").forEach((b) => b.onclick = () => {
      if (Timer.state().running && !confirm("Таймер идёт. Переключить режим и сбросить время?")) return;
      Timer.setMode(b.dataset.mode);
      focusPage();
    });
    $("#tMain").onclick = () => (Timer.state().running ? Timer.pause() : Timer.start());
    $("#tReset").onclick = () => Timer.reset();
    $("#tSkip").onclick = () => Timer.skip();
    $("#tTask").oninput = (e) => Timer.setTask(e.target.value);
    $("#tSound").onchange = (e) => Timer.setSound(e.target.checked);
    $("#tZen").onchange = (e) => {
      document.body.classList.toggle("zen", e.target.checked);
      if (e.target.checked && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      if (!e.target.checked && document.fullscreenElement) document.exitFullscreen();
    };
    drawPresets();
    drawFocus(true);
    cleanup.push(() => {
      document.body.classList.remove("zen");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    });
  }

  function drawPresets() {
    const st = Timer.state();
    $("#presets").innerHTML = Timer.MODES[st.mode].presets
      .map((m) => `<button data-min="${m}" class="tab ${st.minutes[st.mode] === m ? "on" : ""}" ${st.running ? "disabled" : ""}>${m} мин</button>`).join("");
    $$("#presets button").forEach((b) => b.onclick = () => { Timer.setMinutes(+b.dataset.min); drawPresets(); });
  }

  let lastFocusPose = "";
  let distracted = false;
  function focusPose() {
    const st = Timer.state();
    if (distracted) return "sad";
    if (!st.running) return st.mode === "focus" ? "idle" : "sleep";
    return st.mode === "focus" ? "focus" : "boba";
  }
  function focusText() {
    const st = Timer.state();
    if (distracted) return "Эй, ты отвлекаешься! Возвращаемся к задаче.";
    if (!st.running && st.left === Timer.total()) {
      return st.mode === "focus" ? "Готов поработать вместе? Жми «Старт»." : "Сессия закончена! Время отдохнуть.";
    }
    if (!st.running) return "Пауза. Я подожду тебя.";
    if (st.mode === "focus") return st.task ? `Работаем: «${esc(st.task)}». Я рядом.` : "Тсс… мы сосредоточены.";
    return "Перерыв! Попей воды и разомнись.";
  }

  function drawFocus(force) {
    const time = $("#tTime");
    if (!time) return;
    const st = Timer.state();
    const left = Timer.remaining(), total = Timer.total();
    time.textContent = Timer.fmt(left);
    $("#ringBar").style.strokeDashoffset = C * (1 - left / total);
    $("#tLabel").textContent = Timer.MODES[st.mode].label;
    $("#tRound").textContent = st.mode === "focus" ? `сессия ${(st.done % 4) + 1} из 4` : "отдых";
    $("#tMain").innerHTML = st.running ? `${I.pause} Пауза` : `${I.play} ${st.left < total ? "Продолжить" : "Старт"}`;
    $("#fPanel").classList.toggle("break", st.mode !== "focus");
    const pose = focusPose();
    if (force || pose !== lastFocusPose) {
      lastFocusPose = pose;
      setPose($("#focusPet"), pose);
      $("#focusSay").innerHTML = focusText();
    }
  }

  function updateTimerChip() {
    const st = Timer.state();
    const chip = $("#timerChip");
    const on = st.running || st.left < Timer.total();
    chip.classList.toggle("on", on && !!pet);
    chip.querySelector("span").textContent = Timer.fmt(Timer.remaining());
    document.title = st.running ? `${Timer.fmt(Timer.remaining())} · ${Timer.MODES[st.mode].label} — Bilim Buddy` : "Bilim Buddy — учись вместе с питомцем";
  }

  Timer.on((type, data) => {
    updateTimerChip();
    if (type === "tick") { drawFocus(false); return; }
    if (type === "complete" && pet) {
      Timer.chime();
      if (data.mode === "focus" && !data.skipped) {
        const r = Game.focusDone(pet, data.minutes);
        confetti();
        toast(`Сессия фокуса завершена! +${r.gained} XP`, "★");
        if (r.levelUp) toast(`Новый уровень ${Game.level(pet)}!`, "★");
        updateHeader(currentRoute());
      } else if (data.mode !== "focus" && !data.skipped) {
        Game.breakDone(pet);
        toast("Перерыв окончен. Настроение и энергия +2", "♪");
      }
      const t = Game.dayStats();
      if ($("#dSessions")) {
        $("#dSessions").textContent = t.sessions;
        $("#dMinutes").textContent = t.minutes;
      }
    }
    if ($("#tTime")) {
      if (type === "mode" || type === "complete") { focusPage(); return; }
      drawPresets();
      drawFocus(true);
    }
  });

  // если во время фокуса уйти со вкладки — это отвлечение
  document.addEventListener("visibilitychange", () => {
    const st = Timer.state();
    if (!pet || !st.running || st.mode !== "focus") return;
    if (document.hidden) {
      Game.addDistraction();
      distracted = true;
    } else if (distracted) {
      toast(`${esc(pet.name)} заметил отвлечение. Возвращаемся!`, "!");
      if ($("#dDistr")) $("#dDistr").textContent = Game.dayStats().distractions;
      drawFocus(true);
      setTimeout(() => { distracted = false; drawFocus(true); }, 3500);
    }
  });
  window.addEventListener("beforeunload", (e) => {
    const st = Timer.state();
    if (st.running && st.mode === "focus") { e.preventDefault(); e.returnValue = ""; }
  });

  // ============================================================
  //  Мои вопросы
  // ============================================================
  function myPage() {
    const mine = Game.loadMyQuestions();
    const topics = Game.allTopics(Game.loadQuestions());
    view.innerHTML = `
      ${pageTop("Свой предмет", "Добавь вопросы по любой теме, и питомец будет их спрашивать")}
      <div class="bento">
        <form class="t white s7 my3" id="myForm" autocomplete="off">
          <h2>Новый вопрос</h2>
          <div class="field"><label for="fTopic">Тема</label>
            <input class="input" id="fTopic" list="topicList" placeholder="Например: История" required value="${esc(localStorage.getItem("petTeacher.lastTopic") || "")}">
            <datalist id="topicList">${topics.map((t) => `<option value="${esc(t)}">`).join("")}</datalist></div>
          <div class="field"><label for="fQ">Вопрос</label>
            <textarea class="input" id="fQ" rows="2" placeholder="В каком году началась Вторая мировая война?" required></textarea></div>
          <div class="field"><label for="fA">Правильный ответ</label>
            <input class="input" id="fA" placeholder="1939" required></div>
          <div class="field"><label>Неверные варианты <span class="soft">(можно не заполнять)</span></label>
            <div class="wrong3">
              <input class="input fW" aria-label="Вариант 1" placeholder="Вариант 1"><input class="input fW" aria-label="Вариант 2" placeholder="Вариант 2"><input class="input fW" aria-label="Вариант 3" placeholder="Вариант 3">
            </div></div>
          <p class="soft fine">Есть варианты — будет выбор из кнопок. Нет — ответ нужно будет напечатать.</p>
          <div class="row"><button class="btn">Сохранить вопрос</button></div>
        </form>
        <section class="t latte s5 desk my-pet"><h2 class="big">Можно всё: от химии до правил дороги</h2>${petPic("idle")}</section>
        <section class="t white s12 my-list">
          <div class="t-head"><h2>Сохранено: ${mine.length}</h2>${mine.length ? `<button class="btn btn-sm" id="learnMine">Учить мои вопросы</button>` : ""}</div>
          ${mine.length ? `<div class="rows">${mine.slice().reverse().map((q) => `
            <div class="row-item q-item" data-id="${esc(q.id)}">
              <div class="ri-t" data-noi18n><b>${esc(q.question)}</b>
                <span class="my-tags"><span class="tag">${esc(q.topic)}</span><span class="tag good">${esc(q.answer)}</span>${q.wrong.map((w) => `<span class="tag lite">${esc(w)}</span>`).join("")}</span>
              </div>
              <button class="del" title="Удалить" aria-label="Удалить">${I.trash}</button>
            </div>`).join("")}</div>` : `<p class="soft">Пока пусто. Здесь появятся твои вопросы.</p>`}
        </section>
      </div>`;

    $("#myForm").onsubmit = (e) => {
      e.preventDefault();
      const topic = $("#fTopic").value.trim(), q = $("#fQ").value.trim(), a = $("#fA").value.trim();
      if (!topic || !q || !a) return;
      Game.addMyQuestion(topic, q, a, $$(".fW").map((x) => x.value));
      localStorage.setItem("petTeacher.lastTopic", topic);
      toast("Вопрос сохранён");
      myPage();
      $("#fQ").focus();
    };
    $$(".q-item .del").forEach((b) => b.onclick = () => {
      const item = b.closest(".q-item");
      item.classList.add("out");
      setTimeout(() => { Game.deleteMyQuestion(item.dataset.id); myPage(); }, 330);
    });
    const lm = $("#learnMine");
    if (lm) lm.onclick = () => {
      learn = { topic: mine[mine.length - 1].topic, level: Game.MY_LEVEL };
      quiz = null;
      go("#/quiz");
    };
  }

  // ============================================================
  //  Карточки (интервальное повторение)
  // ============================================================
  let review = null;          // текущая сессия повторения: {deck, queue, done, good}
  let openDeck = null;        // какая колода раскрыта в списке

  function cardsPage() {
    const cards = Cards.load();
    const decks = Cards.decks(cards);
    const dueAll = Cards.due(null, cards).length;
    const starters = Object.keys(Cards.STARTER).filter((d) => !decks.includes(d));
    if (openDeck && !decks.includes(openDeck)) openDeck = null;
    const next = cards.slice().sort((a, b) => a.due - b.due)[0];

    view.innerHTML = `
      ${pageTop("Карточки", "Повторяй маленькими шагами каждый день")}
      <div class="bento">
        <section class="t s8 hero3 plain">
          <div class="pet-win">${petPic("idle", "breathe")}</div>
          <div class="h3-text">
            <span class="kicker">${dueAll ? "На сегодня" : cards.length ? "На сегодня всё" : "Начни с первой колоды"}</span>
            <h2 class="big">${dueAll ? `${dueAll} ${plural(dueAll, "карточка ждёт", "карточки ждут", "карточек ждут")} повтора` : cards.length ? "Всё повторено" : "Запоминай надолго"}</h2>
            ${dueAll ? `<button class="btn" id="revAll">Повторить</button>` : ""}
            <span class="kicker">${dueAll ? `Около ${Math.max(1, Math.round(dueAll / 4))} мин` : next ? `Следующий повтор: ${Cards.whenText(next)}` : "Карточка возвращается, когда начинает забываться"}</span>
          </div>
        </section>
        <form class="t white s4 new-card" id="cardForm" autocomplete="off">
          <h2>Новая карточка</h2>
          <div class="field"><label for="cDeck">Колода</label>
            <input class="input" id="cDeck" list="deckList" placeholder="Например: Английские слова" required value="${esc(localStorage.getItem("petTeacher.lastDeck") || "")}">
            <datalist id="deckList">${decks.map((d) => `<option value="${esc(d)}">`).join("")}</datalist></div>
          <div class="field"><label for="cFront">Вопрос или слово</label>
            <input class="input" id="cFront" placeholder="photosynthesis" required></div>
          <div class="field"><label for="cBack">Ответ</label>
            <input class="input" id="cBack" placeholder="фотосинтез" required></div>
          <button class="btn">Добавить карточку</button>
        </form>
        ${decks.map((d) => deckCard(d, cards)).join("")}
        ${starters.map((d) => `<button type="button" class="t s4 deck3 dashed" data-starter="${esc(d)}"><span class="soft">Готовая колода</span><b>${esc(d)}</b><span class="soft">${Cards.STARTER[d].length} ${plural(Cards.STARTER[d].length, "карточка", "карточки", "карточек")}</span><span class="add">Добавить</span></button>`).join("")}
        ${openDeck ? deckList(openDeck, cards) : ""}
      </div>`;

    $("#cardForm").onsubmit = (e) => {
      e.preventDefault();
      const deck = $("#cDeck").value.trim(), front = $("#cFront").value.trim(), back = $("#cBack").value.trim();
      if (!deck || !front || !back) return;
      Cards.add(deck, front, back);
      localStorage.setItem("petTeacher.lastDeck", deck);
      toast("Карточка добавлена");
      cardsPage();
      updateHeader("cards");
      $("#cFront").focus();
    };
    const ra = $("#revAll");
    if (ra) ra.onclick = () => startReview(null);
    $$("[data-review]").forEach((b) => b.onclick = () => startReview(b.dataset.review));
    $$("[data-open]").forEach((b) => b.onclick = () => { openDeck = openDeck === b.dataset.open ? null : b.dataset.open; cardsPage(); if (openDeck) $("#deckList3").scrollIntoView({ block: "nearest" }); });
    $$("[data-starter]").forEach((b) => b.onclick = () => {
      Cards.addStarter(b.dataset.starter);
      toast(`Колода «${esc(b.dataset.starter)}» добавлена`);
      cardsPage();
      updateHeader("cards");
    });
    $$("[data-del]").forEach((b) => b.onclick = () => {
      Cards.remove(b.dataset.del);
      cardsPage();
      updateHeader("cards");
    });
  }

  function deckCard(d, cards) {
    const list = cards.filter((c) => c.deck === d);
    const due = list.filter((c) => c.due <= Date.now()).length;
    const learned = list.filter((c) => c.interval >= 21).length;   // 3+ недели — считаем выученной
    const open = openDeck === d;
    return `<section class="t s4 deck3 ${due ? "latte" : "white"}">
      <b>${esc(d)}</b><span>${list.length} ${plural(list.length, "карточка", "карточки", "карточек")}${learned ? ` · выучено ${learned}` : ""}</span>
      <span class="num">${due}</span><span>${due ? "на сегодня" : "всё повторено"}</span>
      <div class="row"><button class="btn btn-sm ${due ? "" : "btn-soft"}" data-review="${esc(d)}" ${due ? "" : "disabled"}>Повторить</button><button class="btn btn-soft btn-sm" data-open="${esc(d)}" aria-expanded="${open}">${open ? "Скрыть" : "Список"}</button></div>
    </section>`;
  }

  /** Список карточек выбранной колоды: под всеми плитками, чтобы ряды не рвались. */
  function deckList(d, cards) {
    const list = cards.filter((c) => c.deck === d);
    return `<section class="t white s12 deck-list3" id="deckList3"><div class="t-head"><h2>${esc(d)}</h2><button class="btn btn-soft btn-sm" data-open="${esc(d)}">Скрыть</button></div><div class="rows">${list.map((c) => `
        <div class="row-item dc3"><b data-noi18n>${esc(c.front)}</b><span data-noi18n>${esc(c.back)}</span><span class="soft">${Cards.whenText(c)}</span><button class="del" data-del="${esc(c.id)}" title="Удалить" aria-label="Удалить">${I.trash}</button></div>`).join("")}</div></section>`;
  }

  function startReview(deck) {
    const ids = Cards.due(deck).map((c) => c.id).sort(() => Math.random() - 0.5);
    if (!ids.length) return;
    review = { deck, queue: ids, total: ids.length, done: 0, good: 0 };
    location.hash = "#/review";
  }

  // ---------- сессия повторения ----------
  function reviewPage() {
    if (!review) { location.hash = "#/cards"; return; }
    view.innerHTML = `
      <div class="run"><a class="btn btn-soft btn-sm" href="#/cards">К колодам</a><span class="bar"><i id="rLine"></i></span><b class="num" id="rLeft"></b></div>
      <div id="rBody"></div>`;
    showCard();
    const onKey = (e) => {
      if (!review || !$("#flash")) return;
      if ((e.key === " " || e.key === "Enter") && !$("#flash").classList.contains("flipped")) { e.preventDefault(); flip(); return; }
      const g = { "1": 0, "2": 1, "3": 2, "4": 3 }[e.key];
      const b = g !== undefined && $$(".grades3 button")[g];
      if (b && !b.disabled) b.click();
    };
    document.addEventListener("keydown", onKey);
    cleanup.push(() => document.removeEventListener("keydown", onKey));
  }

  const GRADES = [
    { name: "Не помню", cls: "g0" }, { name: "Трудно", cls: "g1" },
    { name: "Помню", cls: "g2" }, { name: "Легко", cls: "g3" },
  ];

  function showCard() {
    if (!review || !$("#rBody")) return;
    const left = review.queue.length;
    $("#rLeft").textContent = `${review.done}/${review.done + left}`;
    $("#rLine").style.width = (review.done / (review.done + left)) * 100 + "%";
    if (!left) { finishReview(); return; }
    const c = Cards.load().find((x) => x.id === review.queue[0]);
    if (!c) { review.queue.shift(); showCard(); return; }
    $("#rBody").innerHTML = `
      <div class="stack3"><i aria-hidden="true"></i><i aria-hidden="true"></i>
        <div class="drag3" id="drag"><span class="yes" aria-hidden="true">Помню</span><span class="no" aria-hidden="true">Не помню</span>
        <button type="button" class="t white card3" id="flash" aria-live="polite">
          <span class="c3-deck">${esc(c.deck)}</span>
          <span class="c3-mid"><span class="num c3-word" data-noi18n>${esc(c.front)}</span><span class="c3-back" id="c3Back" data-noi18n></span></span>
          <span class="c3-tip" id="c3Tip">Нажми, чтобы увидеть ответ</span>
        </button></div></div>
      <div class="grades3" id="rate">${GRADES.map((g, i) => `<button type="button" class="${g.cls}" data-g="${i}" disabled><b>${g.name}</b><span>${Cards.human(Cards.schedule(c, i).wait)}</span></button>`).join("")}</div>
      <p class="soft fine keys">Пробел — показать ответ, клавиши 1–4 — оценка</p>`;
    $("#flash").onclick = () => { if (!$("#flash")._drag) flip(); };
    bindSwipe($("#drag"), c);
  }

  function flip() {
    const f = $("#flash");
    if (!f || f.classList.contains("flipped")) return;
    const c = Cards.load().find((x) => x.id === review.queue[0]);
    f.classList.add("flipped");
    $("#c3Back").textContent = c.back;
    $("#c3Tip").textContent = "Помнишь? Смахни вправо. Нет — влево";
    $$("#rate button").forEach((b) => { b.disabled = false; b.onclick = () => rateCard(c, +b.dataset.g); });
  }

  /** После ответа карточку можно смахнуть: вправо — «Помню», влево — «Не помню». */
  function bindSwipe(box, c) {
    const card = $("#flash");
    let x0 = null, dx = 0;
    const done = () => {
      if (x0 === null) return;
      x0 = null; card._drag = Math.abs(dx) > 8;
      setTimeout(() => { card._drag = false; }, 0);
      box.classList.remove("move", "r", "l");
      if (Math.abs(dx) > 110) { box.style.transform = `translateX(${dx > 0 ? 120 : -120}%) rotate(${dx > 0 ? 12 : -12}deg)`; rateCard(c, dx > 0 ? 2 : 0); }
      else box.style.transform = "";
      dx = 0;
    };
    box.addEventListener("pointerdown", (e) => { if (!e.button && card.classList.contains("flipped")) { x0 = e.clientX; dx = 0; } });
    box.addEventListener("pointermove", (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) < 8) return;
      if (!box.classList.contains("move")) { box.classList.add("move"); box.setPointerCapture(e.pointerId); }
      box.classList.toggle("r", dx > 40); box.classList.toggle("l", dx < -40);
      box.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
    });
    box.addEventListener("pointerup", done);
    box.addEventListener("pointercancel", done);
  }

  function rateCard(c, g) {
    if (!review || review.queue[0] !== c.id || review.busy) return;
    review.busy = true;                          // второе нажатие по той же карточке не считаем
    Cards.rate(c.id, g);
    const res = Game.cardReviewed(pet, g);
    review.queue.shift();
    review.done += 1;
    if (g === 0) review.queue.push(c.id);       // не вспомнилось — покажем ещё раз в конце
    else review.good += 1;
    if (res.levelUp) { confetti(); toast(`Новый уровень ${Game.level(pet)}!`, "★"); }
    updateHeader("cards");
    setTimeout(() => { if (review) { review.busy = false; showCard(); } }, 260);
  }

  function finishReview() {
    const next = Cards.load().filter((c) => !review.deck || c.deck === review.deck).sort((a, b) => a.due - b.due)[0];
    $("#rBody").innerHTML = `<section class="t hero3 plain fin">
        <div class="pet-win">${petPic("proud", "breathe")}</div>
        <div class="h3-text"><span class="kicker">Готово</span><h2 class="big">Повторено: ${review.done}</h2>
          <a class="btn" href="#/cards">К колодам</a>
          <span class="kicker">Сразу вспомнилось: ${review.good}${next ? `. Следующий повтор: ${Cards.whenText(next)}` : ""}</span></div>
      </section>`;
    confetti();
    review = null;
  }

  // ============================================================
  //  IELTS: Speaking и Writing
  // ============================================================
  const KEY_IELTS = "petTeacher.ielts";
  const ieltsData = () => Object.assign({ essays: [], done: [] }, Game.readJSON(KEY_IELTS, {}));
  const ieltsSave = (d) => Game.writeJSON(KEY_IELTS, d);
  const rndIdx = (arr, not) => { let i; do { i = Math.floor(Math.random() * arr.length); } while (arr.length > 1 && i === not); return i; };
  const wordCount = (t) => (t.trim().match(/[A-Za-zА-Яа-яЁё0-9'’-]+/g) || []).length;
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  let ielts = { tab: "listening", part: 1, p1: 0, p2: 0, q: 0, wkind: "t2", widx: 0, lpart: 1, lrate: 1, laccent: "", rpass: 1, mkind: "writing" };
  ielts.p1 = rndIdx(IELTS.PART1);
  ielts.p2 = rndIdx(IELTS.PART2);
  ielts.widx = rndIdx(IELTS.TASK2);

  /** Опыт за задание — один раз за каждое (как и в обычных вопросах). */
  function ieltsReward(id, xp, text) {
    const d = ieltsData();
    if (d.done.includes(id)) {
      Game.track({ ielts: 1 });          // повтор тоже считается в план на день, но без опыта
      toast("Это задание уже засчитано — опыт не начисляется, но в план на день оно идёт", "✓");
      return;
    }
    d.done.push(id);
    ieltsSave(d);
    const old = Game.level(pet);
    pet.xp += xp;
    pet.coins = (pet.coins || 0) + 5;
    pet.fun = Math.min(10, pet.fun + 1);
    Game.savePet(pet);
    Game.track({ ielts: 1, xp });
    toast(`${text} +${xp} XP и 5 монет`, "★");
    if (Game.level(pet) > old) { confetti(); toast(`Новый уровень ${Game.level(pet)}!`, "★"); }
    updateHeader("ielts");
  }

  /** Верх страницы экзамена: переключатель SAT®/IELTS®, питомец и примерный балл. */
  function examTop(kind, title, go, score) {
    return `${pageTop("Экзамены", "Тренировка в формате экзамена")}
      <div class="bento exam3">
        <section class="t hero3 s8">
          <div class="pet-win">${petPic("read", "breathe", kind === "sat" ? "satPet" : "")}</div>
          <div class="h3-text">
            <div class="pms"><a class="pm ${kind === "sat" ? "on" : ""}" href="#/sat">SAT®</a><a class="pm ${kind === "ielts" ? "on" : ""}" href="#/ielts">IELTS®</a></div>
            <h2 class="big">${title}</h2>
            <button class="btn" id="exGo">${go}</button>
          </div>
        </section>
        <section class="t pale s4 score3">${score}</section>
      </div>`;
  }
  const toWork = (id) => window.scrollTo({ top: $(id).getBoundingClientRect().top + window.scrollY - (window.innerWidth < 761 ? 84 : 24), behavior: "smooth" });

  const ieltsScore = (best) => `${best ? `<b class="num huge">${best.overall}</b><div class="parts3"><span>L <b>${best.l}</b></span><span>R <b>${best.r}</b></span>${best.w ? `<span>W <b>${best.w}</b></span>` : ""}${best.s ? `<span>S <b>${best.s}</b></span>` : ""}</div>` : `<p class="soft">Появится после пробного экзамена. Он идёт около 2,5 часов.</p>`}`;
  function ieltsPage() {
    const d = ieltsData(), best = d.mock;
    const n = (...p) => d.done.filter((x) => p.some((y) => x.startsWith(y))).length;
    const skills = [["listening", "Listening", "Аудио и вопросы", n("L")], ["reading", "Reading", "Тексты и вопросы", n("R")], ["writing", "Writing", "Эссе и письма", n("w:")], ["speaking", "Speaking", "Ответы голосом", n("s1:", "s2:", "s3:", "sai:")]];
    view.innerHTML = `
      ${examTop("ielts", "Тренировка к&nbsp;IELTS®", "Решать", `<h2>Примерный балл</h2>
          <div class="stack-s" id="ieltsScore">${ieltsScore(best)}</div>
          <button class="btn btn-soft" data-tab="mock">Пробный экзамен</button>`)}
      <div class="bento skills3">${skills.map(([k, name, text, c]) => `<button type="button" class="t s3 skill ${ielts.tab === k ? "latte" : "white"}" data-tab="${k}" aria-pressed="${ielts.tab === k}">
          <b data-noi18n>${name}</b><span class="soft">${text}</span><span class="subj-n"><b class="num">${c}</b><span>выполнено</span></span></button>`).join("")}</div>
      <div class="tabs work-tabs" id="ieltsTabs"><button class="tab ${ielts.tab === "mock" ? "on" : ""}" data-tab="mock">Пробный экзамен</button><button class="tab ${ielts.tab === "models" ? "on" : ""}" data-tab="models">Образцы ответов</button></div>
      <div class="bento work3">
        <section class="t white s8 work" id="ieltsMain"></section>
        <aside class="s4 stack work-side">${ieltsSide()}</aside>
      </div>`;
    $$("[data-tab]").forEach((b) => b.onclick = () => { ielts.tab = b.dataset.tab; const y = window.scrollY; ieltsPage(); window.scrollTo(0, y); toWork(".work3"); });
    $("#exGo").onclick = () => { if (ielts.tab === "mock" || ielts.tab === "models") { ielts.tab = "listening"; ieltsPage(); } toWork(".work3"); };
    ({ listening: listeningView, reading: readingView, speaking: speakingView, writing: writingView, models: modelsView, mock: mockView })[ielts.tab]();
  }

  /** Правая колонка IELTS: критерии и советы для текущей вкладки. */
  function ieltsSide() {
    const official = `<div class="t white"><h2>Об этих заданиях</h2>
      <p class="soft fine">Это собственные тренировочные задания Bilim Buddy в формате, похожем на экзамен IELTS®. Настоящих экзаменационных вопросов здесь нет, поэтому результат — примерный.</p></div>`;
    if (ielts.tab === "mock") return `
          <div class="t pale"><h2>Советы на экзамен</h2>
            <ul class="side-list">
              <li>Перед каждой частью Listening быстро прочитай вопросы и подчеркни ключевые слова.</li>
              <li>В Reading не застревай на одном вопросе: пропусти и вернись в конце.</li>
              <li>Следи за лимитом слов в пропусках: «ONE WORD» — значит одно слово.</li>
              <li>В Writing оставь 5 минут, чтобы перечитать эссе и исправить ошибки.</li>
            </ul></div>${official}`;
    if (ielts.tab === "speaking" || ielts.tab === "writing") return `
          <div class="t pale"><h2>Как оценивают ${ielts.tab === "speaking" ? "Speaking" : "Writing"}</h2>
            <div class="crit">${IELTS.CRITERIA[ielts.tab].map(([n, t]) => `<label><input type="checkbox"><span><b>${n}</b>${t}</span></label>`).join("")}</div>
            <p class="soft fine">Отмечай, что получилось — это самопроверка. Оценивают по шкале band 0–9.</p>
          </div>
          <div class="t white"><h2>Проверка ИИ-учителем</h2>
            <p class="soft fine">${ielts.tab === "writing" ? "Под текстом есть кнопка «Проверить ИИ»: ИИ примерно оценит работу по 4 критериям и покажет ошибки."
              : "Есть вопрос по ответу или лексике? Спроси на странице «ИИ-учитель»."}</p>
          </div>`;
    if (ielts.tab === "listening") return `
          <div class="t pale"><h2>Как устроен Listening</h2>
            <ul class="side-list">
              <li>4 части, 40 вопросов, около 30 минут.</li>
              <li><b>Part 1–2</b> — бытовые темы, <b>Part 3–4</b> — учёба и лекция.</li>
              <li>Запись звучит <b>один раз</b>. Читай вопросы заранее.</li>
              <li>Следи за лимитом слов: «ONE WORD AND/OR A NUMBER».</li>
              <li>Орфография важна: ошибка в слове = неверный ответ.</li>
            </ul>
            <p class="soft fine">Записи озвучены синтезированными голосами: темп и формат близки к экзамену.</p>
          </div>${official}`;
    if (ielts.tab === "reading") return `
          <div class="t pale"><h2>Как устроен Reading</h2>
            <ul class="side-list">
              <li>3 текста, 40 вопросов, 60 минут — по 20 минут на текст.</li>
              <li>Сначала пробеги текст глазами за 2–3 минуты, потом читай вопросы.</li>
              <li><b>TRUE / FALSE / NOT GIVEN</b> — про факты, <b>YES / NO / NOT GIVEN</b> — про мнение автора.</li>
              <li>Ответы на вопросы одного типа обычно идут по порядку текста.</li>
            </ul>
          </div>${official}`;
    return `
          <div class="t pale"><h2>Как пользоваться образцами</h2>
            <ul class="side-list">
              <li>Сначала напиши или скажи свой ответ, потом сравни с образцом.</li>
              <li>Выпиши 5–10 фраз, которых у тебя не было, и используй их в следующих ответах.</li>
              <li>Обрати внимание на структуру абзацев — её можно повторять в любой теме.</li>
            </ul>
          </div>${official}`;
  }

  // ---------- Listening, Reading, образцы: общие части ----------
  const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
  const YNG = ["YES", "NO", "NOT GIVEN"];
  const norm = (s) => String(s).toLowerCase().replace(/[£%.,!?"'’]/g, "").replace(/\s+/g, " ").trim();

  /** Вопросы одной части: группы с инструкциями, как в бланке экзамена. */
  function renderGroups(groups, start = 0) {
    let n = start;
    return groups.map((g) => `
      <div class="lr-group">
        <p class="lr-instr">${esc(g.instr)}</p>
        ${g.list && g.kind === "pick" && g.list.length > 3 ? `<div class="lr-list">${g.list.map(([k, t]) => `<span><b>${esc(k)}</b> ${esc(t)}</span>`).join("")}</div>` : ""}
        ${g.example ? `<p class="muted lr-ex">${esc(g.example)}</p>` : ""}
        ${g.title ? `<h4 class="lr-title">${esc(g.title)}</h4>` : ""}
        ${g.qs.map((q) => {
          n += 1;
          const id = `q${n}`;
          let input = "";
          if (q.type === "gap") {
            const [a, b] = q.text.split("___");
            input = `<span class="lr-gap">${esc(a)}<input class="input lr-in" data-q="${n}" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(b || "")}</span>`;
            return `<div class="lr-q" data-n="${n}"><span class="lr-n">${n}</span>${input}<span class="lr-res"></span></div>`;
          }
          if (q.type === "mc") {
            input = q.options.map((o, i) => { const L = "ABC"[i]; return `<label class="lr-opt"><input type="radio" name="${id}" value="${L}" data-q="${n}"><b>${L}</b> ${esc(o)}</label>`; }).join("");
            return `<div class="lr-q" data-n="${n}"><span class="lr-n">${n}</span><div class="lr-body"><p>${esc(q.text)}</p>${input}</div><span class="lr-res"></span></div>`;
          }
          const opts = q.type === "tfng" ? (g.kind === "yng" ? YNG : TFNG) : g.list.map(([k]) => k);
          input = `<div class="lr-seg">${opts.map((o) => `<label><input type="radio" name="${id}" value="${esc(o)}" data-q="${n}"><span>${esc(o)}</span></label>`).join("")}</div>`;
          return `<div class="lr-q" data-n="${n}"><span class="lr-n">${n}</span><div class="lr-body"><p>${esc(q.text)}</p>${input}</div><span class="lr-res"></span></div>`;
        }).join("")}
      </div>`).join("");
  }

  /** Проверить ответы: подсветить верные и неверные, показать правильный ответ. */
  function checkGroups(groups, start = 0) {
    const all = groups.flatMap((g) => g.qs);
    let ok = 0;
    all.forEach((q, i) => {
      const n = start + i + 1;
      const row = $(`.lr-q[data-n="${n}"]`);
      let given = "";
      if (q.type === "gap") given = $(`#q${n}`).value;
      else { const r = $(`input[name="q${n}"]:checked`); given = r ? r.value : ""; }
      const good = q.type === "gap" ? q.answer.some((a) => norm(a).replace(/\s/g, "") === norm(given).replace(/\s/g, "")) : given === q.answer;
      if (good) ok++;
      row.classList.remove("good", "bad");
      row.classList.add(good ? "good" : "bad");
      row.querySelector(".lr-res").innerHTML = good ? "✓" : `✗ <b>${esc(q.type === "gap" ? q.answer[0] : q.answer)}</b>`;
    });
    return { ok, total: all.length };
  }

  function resultBox(ok, total, extra = "") {
    const b = IELTS_LR.band(ok, total);
    return `<div class="card lr-score">
      <div><b>${ok} / ${total}</b><span>верных ответов</span></div>
      <div><b>≈ ${b}</b><span>примерный band, если бы так прошёл весь тест из 40 вопросов</span></div>
      ${extra}</div>`;
  }

  function saveLR(id, ok, total) {
    const d = ieltsData();
    d.lr = d.lr || {};
    const prev = d.lr[id];
    if (!prev || ok > prev.ok) d.lr[id] = { ok, total, date: Date.now() };
    ieltsSave(d);
    ieltsReward(id, 10, `${id.startsWith("L") ? "Listening" : "Reading"}: ${ok}/${total}.`);
  }
  const bestLR = (id) => ((ieltsData().lr || {})[id]);

  // ---------- Listening ----------
  // Если для части есть готовые аудиофайлы (IELTS_LR.AUDIO), играем их в обычном плеере.
  // Если файлов нет — текст озвучивает браузер — по предложениям, чтобы пауза и бегунок работали.
  const FEMALE = /female|zira|hazel|susan|libby|sonia|serena|samantha|karen|moira|tessa|kate|fiona|victoria|emma|amy|olivia|natasha|aria|jenny|sara|martha|catherine|ava|michelle|ana|clara|molly|maisie|abbi|bella|hollie/i;
  const MALE = /(^|\W)male|david|george|ryan|daniel|arthur|oliver|thomas|mark|guy|alex|fred|james|william|brian|eric|christopher|liam|rishi|andrew|roger|steffan|ethan|noah|elliot|alfie/i;
  const ACCENT = { GB: "британский", US: "американский", CA: "канадский", IE: "ирландский", NZ: "новозеландский", IN: "индийский", ZA: "южноафриканский" };
  const accentOf = (v) => ACCENT[(v.lang.split(/[-_]/)[1] || "").toUpperCase()] || v.lang;
  /** Насколько голос живой: «Natural»/«Online» (Edge) и Google звучат намного лучше старых системных. */
  const voiceScore = (v) => (/natural|neural/i.test(v.name) ? 40 : 0) + (/online/i.test(v.name) ? 20 : 0) + (/google/i.test(v.name) ? 15 : 0) + (/GB/i.test(v.lang) ? 5 : 0) - (v.localService ? 2 : 0);
  const enVoices = () => ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).filter((v) => /^en[-_]/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a));

  /** Голоса для ролей. accent — код страны ("GB", "AU", …) или "" (лучшие голоса любого акцента). */
  function pickVoices(accent) {
    let all = enVoices();
    if (accent) { const a = all.filter((v) => (v.lang.split(/[-_]/)[1] || "").toUpperCase() === accent); if (a.length) all = a; }
    const f = all.filter((v) => FEMALE.test(v.name)), m = all.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));
    return {
      female: { v: f[0] || all[0], pitch: f[0] ? 1 : 1.2 },
      female2: { v: f[1] || f[0] || all[1] || all[0], pitch: f[1] ? 1 : 1.35 },
      male: { v: m[0] || all[1] || all[0], pitch: m[0] ? 1 : 0.8 },
    };
  }

  let lrPlaying = false, lrToken = 0, lrAudio = null;
  function stopSpeech() {
    lrPlaying = false; lrToken++;
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (lrAudio) { lrAudio.pause(); lrAudio = null; }
  }
  /** Запись по предложениям: [[роль, предложение], …] */
  const scriptLines = (test) => test.script.flatMap(([who, text]) => text.split(/(?<=[.!?])\s+/).map((t) => [who, t]));

  function listeningView() {
    stopIeltsTimer();
    stopSpeech();
    const box = $("#ieltsMain");
    const t = IELTS_LR.LISTENING[ielts.lpart - 1] || IELTS_LR.LISTENING[0];
    const best = bestLR(t.id);
    const files = (IELTS_LR.AUDIO || {})[t.id] || null;     // {"GB": "audio/…mp3", "US": …}
    const canSpeak = "speechSynthesis" in window;
    if (canSpeak) speechSynthesis.getVoices();               // Chrome загружает голоса не сразу
    const lines = scriptLines(t);

    box.innerHTML = `
      <div class="pills" id="lparts">${IELTS_LR.LISTENING.map((x, i) => `<button class="pill ${ielts.lpart === i + 1 ? "sel" : ""}" data-p="${i + 1}">${x.set > 1 ? "Ещё · " : ""}Part ${x.part}${bestLR(x.id) ? " ✓" : ""}</button>`).join("")}</div>
      <div class="q-in" style="margin-top:22px">
        <div class="q-num">Listening · Part ${t.part} · ${esc(t.title)}${best ? ` · лучший результат ${best.ok}/${best.total}` : ""}</div>
        <p class="muted">${esc(t.about)}</p>
      </div>
      <div class="card lp">
        <div class="lp-row">
          <button class="lp-btn" id="lPlay" aria-label="Слушать" ${files || canSpeak ? "" : "disabled"}>▶</button>
          <input type="range" class="lp-seek" id="lSeek" min="0" max="${files ? 1000 : lines.length - 1}" value="0" step="1" aria-label="Перемотка">
          <span class="lp-time" id="lTime"></span>
        </div>
        <div class="lp-row lp-opts">
          <label>Акцент <select id="lAccent"></select></label>
          <label>Скорость <select id="lRate">${[0.75, 0.85, 1, 1.15].map((r) => `<option value="${r}" ${ielts.lrate === r ? "selected" : ""}>${r === 1 ? "как на экзамене" : r + "×"}</option>`).join("")}</select></label>
        </div>
        <p class="hint" id="lHint">${files || canSpeak ? "Сначала прочитай вопросы, потом нажми ▶. Пауза — та же кнопка, бегунок перематывает." : "Этот браузер не умеет озвучивать текст. Попробуй Chrome, Edge или Safari."}</p>
      </div>
      <form id="lrForm" autocomplete="off">${renderGroups(t.groups)}</form>
      <div class="row" style="margin-top:18px">
        <button class="btn btn-sun" id="lCheck">Проверить ответы</button>
        <button class="btn btn-ghost" id="lReset">Сбросить</button>
      </div>
      <div id="lrOut"></div>`;

    $$("#lparts .pill").forEach((b) => b.onclick = () => { ielts.lpart = +b.dataset.p; listeningView(); });
    const play = $("#lPlay"), seek = $("#lSeek"), time = $("#lTime"), acc = $("#lAccent"), rateSel = $("#lRate");
    const setBtn = (on) => { play.textContent = on ? "❚❚" : "▶"; play.setAttribute("aria-label", on ? "Пауза" : "Слушать"); };

    // ----- вариант 1: готовые аудиофайлы -----
    if (files) {
      const keys = Object.keys(files);
      if (!keys.includes(ielts.laccent)) ielts.laccent = keys[0];
      acc.innerHTML = keys.map((k) => `<option value="${k}" ${k === ielts.laccent ? "selected" : ""}>${ACCENT[k] || k}</option>`).join("");
      const audio = new Audio(files[ielts.laccent]);
      audio.preload = "metadata";
      lrAudio = audio;
      const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      const upd = () => {
        if (audio.duration) { seek.value = Math.round((audio.currentTime / audio.duration) * 1000); time.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`; }
      };
      audio.playbackRate = ielts.lrate;
      audio.onloadedmetadata = upd;
      audio.ontimeupdate = upd;
      audio.onended = () => { setBtn(false); $("#lHint").textContent = "Запись закончилась. Проверь ответы и нажми «Проверить»."; };
      audio.onerror = () => { $("#lHint").textContent = "Не получилось загрузить запись. Проверь интернет и попробуй ещё раз."; };
      play.onclick = () => { if (audio.paused) { audio.play(); setBtn(true); } else { audio.pause(); setBtn(false); } };
      seek.oninput = () => { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; };
      rateSel.onchange = () => { ielts.lrate = +rateSel.value; audio.playbackRate = ielts.lrate; };
      acc.onchange = () => {
        const frac = audio.duration ? audio.currentTime / audio.duration : 0, was = !audio.paused;
        ielts.laccent = acc.value;
        audio.src = files[acc.value];
        audio.playbackRate = ielts.lrate;
        audio.onloadedmetadata = () => { audio.currentTime = frac * (audio.duration || 0); upd(); if (was) audio.play(); };
      };
      time.textContent = "0:00";
    } else {
      // ----- вариант 2: озвучка браузером -----
      let pos = 0;
      const fillAccents = () => {
        const have = [...new Set(enVoices().map((v) => (v.lang.split(/[-_]/)[1] || "").toUpperCase()))].filter((k) => ACCENT[k]);
        if (ielts.laccent && !have.includes(ielts.laccent)) ielts.laccent = "";
        acc.innerHTML = `<option value="">лучшие голоса</option>` + have.map((k) => `<option value="${k}" ${k === ielts.laccent ? "selected" : ""}>${ACCENT[k]}</option>`).join("");
      };
      fillAccents();
      if (canSpeak) speechSynthesis.onvoiceschanged = fillAccents;
      cleanup.push(() => { if (canSpeak) speechSynthesis.onvoiceschanged = null; });
      const show = () => {
        seek.value = pos;
        time.textContent = `${Math.min(pos + 1, lines.length)} / ${lines.length}`;
      };
      const speakFrom = (i) => {
        if (window.speechSynthesis) speechSynthesis.cancel();
        const my = ++lrToken;
        lrPlaying = true; setBtn(true);
        const voices = pickVoices(ielts.laccent);
        const say = (k) => {
          if (my !== lrToken) return;
          if (k >= lines.length) {
            lrPlaying = false; pos = 0; setBtn(false); show();
            $("#lHint").textContent = "Запись закончилась. Проверь ответы и нажми «Проверить».";
            return;
          }
          pos = k; show();
          const [who, text] = lines[k];
          const u = new SpeechSynthesisUtterance(text);
          const kind = voices[t.voices[who]] || voices.female;
          if (kind.v) { u.voice = kind.v; u.lang = kind.v.lang; } else u.lang = "en-GB";
          u.pitch = kind.pitch;
          u.rate = ielts.lrate;
          u.onend = () => { if (my === lrToken) setTimeout(() => say(k + 1), lines[k + 1] && lines[k + 1][0] !== who ? 350 : 120); };
          speechSynthesis.speak(u);
        };
        say(i);
      };
      play.onclick = () => {
        if (lrPlaying) { lrToken++; lrPlaying = false; speechSynthesis.cancel(); setBtn(false); return; }   // пауза: запоминаем место
        if (!enVoices().length) {
          $("#lHint").innerHTML = "В этом браузере нет английского голоса для озвучки. Открой сайт в Chrome, Edge или Safari (на телефоне тоже работает).";
          return;
        }
        const v = pickVoices(ielts.laccent).female.v;
        $("#lHint").textContent = v && !/natural|neural|online|google/i.test(v.name)
          ? "Голос в этом браузере простой и звучит неестественно. Лучше звучит в Edge или Chrome."
          : "Идёт запись… Отвечай прямо во время прослушивания.";
        speakFrom(pos);
      };
      seek.oninput = () => { pos = +seek.value; show(); if (lrPlaying) speakFrom(pos); };
      rateSel.onchange = () => { ielts.lrate = +rateSel.value; if (lrPlaying) speakFrom(pos); };
      acc.onchange = () => { ielts.laccent = acc.value; if (lrPlaying) speakFrom(pos); };
      show();
    }

    cleanup.push(stopSpeech);
    $("#lrForm").onsubmit = (e) => e.preventDefault();
    $("#lReset").onclick = () => listeningView();
    $("#lCheck").onclick = () => {
      if (lrAudio) { lrAudio.pause(); } else { lrToken++; lrPlaying = false; if (window.speechSynthesis) speechSynthesis.cancel(); }
      setBtn(false);
      const { ok, total } = checkGroups(t.groups);
      saveLR(t.id, ok, total);
      $("#lrOut").innerHTML = resultBox(ok, total, `<p class="lr-tip"><b>Совет:</b> ${esc(t.tips)}</p>`) + `
        <details class="lr-script"><summary>Показать текст записи (transcript)</summary>
          ${t.script.map(([who, text]) => `<p><b>${esc(who)}:</b> ${esc(text)}</p>`).join("")}
        </details>`;
      $("#lrOut").scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }

  // ---------- Пробный экзамен: Listening (40) → Reading (40) → Writing Task 2 ----------
  let mock = null;
  const roundBand = (x) => Math.round(x * 2) / 2;
  function mockView() {
    stopIeltsTimer();
    stopSpeech();
    const box = $("#ieltsMain");
    if (!mock) {
      const best = ieltsData().mock;
      box.innerHTML = `
        <div class="q-in"><div class="q-num">Тренировочный тест к экзамену IELTS®</div>
          <h2 class="big">Как настоящий экзамен — от начала до конца</h2></div>
        <ol class="mock-steps">
          <li><b>Listening · ~30 минут.</b> Все 4 части подряд, 40 вопросов. Запись звучит один раз, паузы нет.</li>
          <li><b>Reading · 60 минут.</b> Три текста, 40 вопросов. Когда время кончится, ответы сдадутся сами.</li>
          <li><b>Writing · 40 минут.</b> Эссе Task 2 (от 250 слов). ИИ поставит примерный band${Api.auth() ? "" : " (нужно войти в аккаунт)"}.</li>
          <li><b>Speaking · ~12 минут.</b> Part 1 — 4 вопроса о себе, Part 2 — монолог по карточке, Part 3 — обсуждение. Отвечаешь голосом (или текстом), ИИ оценит беглость, лексику и грамматику.</li>
        </ol>
        <p class="hint">Не закрывай страницу до конца: прогресс экзамена не сохраняется. Нужно около 2,5 часов, наушники и микрофон.</p>
        ${best ? `<p class="muted">Прошлый результат: overall <b>${best.overall}</b> (L ${best.l} · R ${best.r}${best.w ? ` · W ${best.w}` : ""}${best.s ? ` · S ${best.s}` : ""}), ${new Date(best.date).toLocaleDateString("ru-RU")}.</p>` : ""}
        <div class="row" style="margin-top:16px"><button class="btn btn-sun" id="mStart">Начать экзамен <span class="arr">${I.arrow}</span></button></div>`;
      $("#mStart").onclick = () => {
        const acc = ["GB", "US", "GB", "US"];
        mock = { stage: "listening", accents: acc, l: 0, r: 0, w: null };
        mockView();
      };
      return;
    }
    if (mock.stage === "listening") return mockListening(box);
    if (mock.stage === "reading") return mockReading(box);
    if (mock.stage === "writing") return mockWriting(box);
    if (mock.stage === "speaking") return mockSpeaking(box);
    return mockResult(box);
  }

  function mockListening(box) {
    const parts = IELTS_LR.LISTENING.filter((t) => !t.set || t.set === 1);
    let start = 0;
    const html = parts.map((t) => { const h = `<h3 class="mock-part">Part ${t.part} · вопросы ${start + 1}–${start + 10}</h3>${renderGroups(t.groups, start)}`; start += 10; return h; }).join("");
    box.innerHTML = `
      <div class="q-num">Пробный экзамен · Listening · 40 вопросов</div>
      <div class="card lp"><div class="lp-row">
        <button class="lp-btn" id="mPlay" aria-label="Начать">▶</button>
        <span id="mNow" class="muted">Прочитай вопросы Part 1 и нажми ▶. Дальше части пойдут подряд без остановки.</span>
      </div></div>
      <form id="lrForm" autocomplete="off">${html}</form>
      <div class="row" style="margin-top:18px"><button class="btn btn-sun" id="mNext">Сдать Listening и перейти к Reading</button></div>`;
    let k = 0;
    const audio = new Audio();
    lrAudio = audio;
    const playPart = () => {
      if (k >= parts.length) { $("#mNow").textContent = "Запись закончилась. Проверь ответы и нажми «Сдать Listening»."; return; }
      const files = (IELTS_LR.AUDIO || {})[parts[k].id];
      if (!files) { $("#mNow").textContent = "Аудио не найдено."; return; }
      audio.src = files[mock.accents[k]] || Object.values(files)[0];
      audio.play();
      $("#mNow").textContent = `Сейчас звучит Part ${k + 1} из 4…`;
    };
    audio.onended = () => { k++; setTimeout(playPart, 2500); };
    $("#mPlay").onclick = () => { $("#mPlay").disabled = true; playPart(); };
    cleanup.push(() => audio.pause());
    $("#mNext").onclick = () => {
      if (k < parts.length && !confirm("Запись ещё не закончилась. Всё равно сдать Listening?")) return;
      audio.pause();
      mock.l = checkGroups(parts.flatMap((t) => t.groups)).ok;
      mock.stage = "reading";
      mockView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
  }

  function mockReading(box) {
    const ps = IELTS_LR.READING.filter((t) => !t.set || t.set === 1);
    let start = 0;
    const html = ps.map((r, i) => {
      const h = `<h3 class="mock-part">Passage ${i + 1} · вопросы ${start + 1}–${start + 10}</h3>
        <article class="lr-passage"><h2>${esc(r.title)}</h2>${r.paras.map(([k, t]) => `<p><b class="lr-para">${esc(k)}</b>${esc(t)}</p>`).join("")}</article>
        ${renderGroups(r.groups, start)}`;
      start += 10;
      return h;
    }).join("");
    const total = start;
    box.innerHTML = `
      <div class="q-num">Пробный экзамен · Reading · ${total} вопросов</div>
      <div class="w-bar mock-timer"><span class="chip" id="mT">${mmss(60 * 60)}</span><span class="muted">Время идёт. Совет: ~20 минут на текст.</span></div>
      <form id="lrForm" autocomplete="off">${html}</form>
      <div class="row" style="margin-top:18px"><button class="btn btn-sun" id="mNext">Сдать Reading и перейти к Writing</button></div>`;
    let left = mock.rLeft || 60 * 60;
    const finish = () => {
      stopIeltsTimer();
      mock.r = checkGroups(ps.flatMap((r) => r.groups)).ok;
      mock.rTotal = total;
      mock.stage = "writing";
      mockView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    ieltsTimer = setInterval(() => {
      left -= 1;
      mock.rLeft = left;
      const t = $("#mT");
      if (!t) return stopIeltsTimer();
      t.textContent = mmss(Math.max(0, left));
      t.className = "chip " + (left <= 300 ? "bad" : "");
      if (left <= 0) { Timer.chime(); toast("Время Reading вышло — ответы сданы", "!"); finish(); }
    }, 1000);
    cleanup.push(stopIeltsTimer);
    $("#mNext").onclick = () => { if (confirm("Сдать Reading? Вернуться к нему будет нельзя.")) finish(); };
  }

  function mockWriting(box) {
    if (!mock.task) mock.task = IELTS.TASK2[Math.floor(Math.random() * IELTS.TASK2.length)];
    const task = mock.task;
    box.innerHTML = `
      <div class="q-num">Пробный экзамен · Writing Task 2 · 40 минут · от 250 слов</div>
      <div class="cue"><b>${esc(task.type)}</b><p>${esc(task.text)}</p></div>
      <div class="w-bar mock-timer"><span class="chip" id="mT">${mmss(40 * 60)}</span><span class="chip" id="mWc">0 слов</span></div>
      <textarea class="input w-text" id="mText" rows="16" placeholder="Write your essay here...">${esc(mock.text || "")}</textarea>
      <div class="row" style="margin-top:14px"><button class="btn btn-sun" id="mNext">Сдать Writing и перейти к Speaking</button></div>`;
    const ta = $("#mText");
    const wc = () => { const n = (ta.value.trim().match(/\S+/g) || []).length; $("#mWc").textContent = `${n} слов`; mock.text = ta.value; return n; };
    ta.oninput = wc; wc();
    let left = mock.wLeft || 40 * 60;
    const finish = () => { stopIeltsTimer(); mock.stage = "speaking"; mockView(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    ieltsTimer = setInterval(() => {
      left -= 1;
      mock.wLeft = left;
      const t = $("#mT");
      if (!t) return stopIeltsTimer();
      t.textContent = mmss(Math.max(0, left));
      t.className = "chip " + (left <= 300 ? "bad" : "");
      if (left <= 0) { Timer.chime(); toast("40 минут прошло — работа сдана", "!"); finish(); }
    }, 1000);
    cleanup.push(stopIeltsTimer);
    $("#mNext").onclick = () => {
      if (wc() < 150 && !confirm("В эссе меньше 150 слов — на экзамене за это сильно снижают оценку. Всё равно сдать?")) return;
      finish();
    };
  }

  /** Записать один устный ответ: голосом (с расшифровкой) или текстом. cb({text, seconds, pauses}). */
  function captureAnswer(el, cb, maxSec = 0) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const choose = () => {
      el.innerHTML = `<div class="row">${SR ? `<button class="btn btn-sun" id="cGo">Ответить голосом</button>` : ""}
        <button class="btn ${SR ? "btn-ghost" : "btn-sun"}" id="cType">Написать ответ</button></div>`;
      if ($("#cGo")) $("#cGo").onclick = listen;
      $("#cType").onclick = () => review("", 0, 0, true);
    };
    const listen = () => {
      let finalText = "", t0 = Date.now(), last = Date.now(), pauses = 0, active = true, timer = null;
      el.innerHTML = `<div class="sp-head"><b>Говори по-английски…</b><span class="muted" id="cTime">0:00</span></div>
        <div class="sp-live" id="cLive"><span class="muted">Начни говорить — текст появится здесь.</span></div>
        <div class="row"><button class="btn btn-sun" id="cStop">■ Закончить ответ</button></div>`;
      const r = new SR();
      spRec = r;
      r.lang = ielts.spLang || "en-GB"; r.continuous = true; r.interimResults = true;
      const stop = () => { active = false; clearInterval(timer); stopRecognition(); review(finalText.trim(), Math.round((Date.now() - t0) / 1000), pauses, false); };
      r.onresult = (e) => {
        const now = Date.now();
        if (now - last > 3000 && finalText) pauses++;
        last = now;
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finalText += e.results[i][0].transcript.trim() + " ";
          else interim += e.results[i][0].transcript;
        }
        if ($("#cLive")) $("#cLive").innerHTML = `${esc(finalText)}<span class="muted">${esc(interim)}</span>`;
      };
      r.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("Нет доступа к микрофону. Разреши его в настройках браузера.", "!");
        else toast("Распознавание речи сейчас не работает в этом браузере. Напиши ответ текстом или открой сайт в Chrome.", "!");
        active = false; clearInterval(timer); stopRecognition(); review(finalText.trim(), Math.round((Date.now() - t0) / 1000), pauses, !finalText.trim());
      };
      r.onend = () => { if (active && spRec === r) { try { r.start(); } catch (e) { /* перезапуск */ } } };
      try { r.start(); } catch (e) { toast("Не получилось включить микрофон", "!"); choose(); return; }
      timer = setInterval(() => {
        const t = $("#cTime");
        if (!t) return clearInterval(timer);
        const sec = Math.round((Date.now() - t0) / 1000);
        t.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
        if (maxSec && sec >= maxSec) { Timer.chime(); toast("Время вышло — экзаменатор остановил бы тебя здесь", "!"); stop(); }
      }, 500);
      cleanup.push(() => { active = false; clearInterval(timer); stopRecognition(); });
      $("#cStop").onclick = stop;
    };
    const review = (text, seconds, pauses, typed) => {
      el.innerHTML = `${typed ? `<p class="hint">Напиши ответ так, как сказал(а) бы его вслух.</p>` : `<p class="hint">Проверь, что распознал сайт: поправь слова, которые распознаны неправильно.</p>`}
        <textarea class="input sp-text" id="cText" rows="5" placeholder="I'd say that…">${esc(text)}</textarea>
        <div class="row"><button class="btn btn-sun" id="cNext">Ответ готов <span class="arr">${I.arrow}</span></button>${SR ? `<button class="btn btn-ghost" id="cAgain">Заново</button>` : ""}</div>`;
      if ($("#cAgain")) $("#cAgain").onclick = listen;
      $("#cNext").onclick = () => {
        const t = $("#cText").value.trim();
        if (!t && !confirm("Ответ пустой. Пропустить этот вопрос?")) return;
        cb({ text: t, seconds: typed ? 0 : seconds, pauses: typed ? 0 : pauses });
      };
    };
    choose();
  }

  function mockSpeaking(box) {
    if (!mock.sp) {
      const t = IELTS.PART1[Math.floor(Math.random() * IELTS.PART1.length)];
      const c = IELTS.PART2[Math.floor(Math.random() * IELTS.PART2.length)];
      mock.sp = { i: 0, answers: [], card: c,
        steps: t.q.slice(0, 4).map((q) => ({ part: 1, q, label: `Part 1 · ${t.topic}` }))
          .concat([{ part: 2, q: c.card, say: c.say, label: "Part 2 · карточка" }])
          .concat(c.part3.slice(0, 3).map((q) => ({ part: 3, q, label: "Part 3 · обсуждение" }))) };
    }
    const sp = mock.sp;
    if (sp.i >= sp.steps.length) { mock.stage = "result"; return mockView(); }
    const st = sp.steps[sp.i];
    const next = (ans) => { sp.answers.push({ ...st, ...ans }); sp.i++; mockView(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    box.innerHTML = `
      <div class="q-num">Пробный экзамен · Speaking · ${sp.i + 1} из ${sp.steps.length}</div>
      <div class="progress-line"><span style="width:${(sp.i / sp.steps.length) * 100}%"></span></div>
      <div class="q-in" style="margin-top:18px"><div class="q-num">${esc(st.label)}</div>
        <h2 class="q-text">${esc(st.q)}</h2>
        ${st.say ? `<p class="muted" style="margin-bottom:6px">You should say:</p><ul>${st.say.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        <p class="muted">${st.part === 1 ? "Ответь 2–3 предложениями, примерно 20–30 секунд." : st.part === 2 ? "Минута на подготовку, потом говори до 2 минут. Раскрой все пункты карточки." : "Ответь развёрнуто, 40–60 секунд: мнение, объяснение, пример."}</p></div>
      ${st.part === 2 ? `<div class="talk-timer" id="talk"><span class="tt-label" id="ttLabel">Подготовка: продумай план</span><span class="tt-time" id="ttTime">01:00</span></div>
        <textarea class="input notes" id="notes" placeholder="Заметки на время подготовки (ключевые слова)…"></textarea>
        <div class="row" style="margin-top:12px"><button class="btn btn-sun" id="prepDone">Готов(а) говорить</button></div>` : ""}
      <div class="sp-ai card" id="mAns"></div>
      <p class="hint" style="margin-top:12px">Если распознавание путает слова, выбери другой акцент во вкладке «Speaking» или напиши ответ текстом.</p>`;
    if (st.part !== 2) { captureAnswer($("#mAns"), next); return; }
    $("#mAns").style.display = "none";
    let left = 60;
    const go = () => { stopIeltsTimer(); $("#talk").remove(); $("#prepDone").parentElement.remove(); $("#mAns").style.display = ""; captureAnswer($("#mAns"), next, 120); };
    ieltsTimer = setInterval(() => { left--; if ($("#ttTime")) $("#ttTime").textContent = mmss(Math.max(0, left)); if (left <= 0) { Timer.chime(); go(); } }, 1000);
    cleanup.push(stopIeltsTimer);
    $("#prepDone").onclick = go;
  }

  async function mockResult(box) {
    const L = IELTS_LR.band(mock.l, 40), R = IELTS_LR.band(mock.r, mock.rTotal || 30);
    const show = () => {
      const bands = [L, R].concat(typeof mock.w === "number" ? [mock.w] : [], typeof mock.s === "number" ? [mock.s] : []);
      const overall = roundBand(bands.reduce((a, b) => a + b, 0) / bands.length);
      box.innerHTML = `
        <div class="q-num">Пробный экзамен · результат</div>
        <div class="mock-res">
          <div class="mock-band big"><span>Overall</span><b>${overall.toFixed(1)}</b></div>
          <div class="mock-band"><span>Listening</span><b>${Number(L).toFixed(1)}</b><em>${mock.l}/40</em></div>
          <div class="mock-band"><span>Reading</span><b>${Number(R).toFixed(1)}</b><em>${mock.r}/${mock.rTotal || 30}</em></div>
          <div class="mock-band"><span>Writing</span><b>${typeof mock.w === "number" ? mock.w.toFixed(1) : "—"}</b><em>${mock.wNote || ""}</em></div>
          <div class="mock-band"><span>Speaking</span><b>${typeof mock.s === "number" ? mock.s.toFixed(1) : "—"}</b><em>${mock.sNote || ""}</em></div>
        </div>
        <p class="hint">Это примерная оценка на заданиях Bilim Buddy, а не официальный результат. Speaking оценён по тексту ответов, без произношения.</p>
        <div id="mAi"></div>
        <div class="row" style="margin-top:16px"><button class="btn btn-sun" id="mAgain">Пройти ещё раз</button></div>`;
      $("#mAgain").onclick = () => { mock = null; mockView(); };
      return overall;
    };
    if (mock.w === null && !mock.wTried) {
      mock.wTried = true;
      const words = ((mock.text || "").trim().match(/\S+/g) || []).length;
      if (!Api.auth()) { mock.wNote = "войди, чтобы ИИ оценил эссе"; }
      else if (words < 40) { mock.wNote = "эссе слишком короткое"; }
      else {
        box.innerHTML = `<div class="ai-wait"><span class="msg assistant typing"><span></span><span></span><span></span></span> Экзаменатор проверяет эссе… (до минуты)</div>`;
        try {
          const r = await Api.req("POST", "/api/tutor/essay", { kind: "Task 2 · эссе", prompt: mock.task.text, text: mock.text });
          mock.w = typeof r.overall === "number" ? r.overall : null;
          mock.ai = r;
          mock.wNote = `${words} слов`;
        } catch (e) { mock.wNote = "ИИ не ответил"; }
      }
    }
    if (mock.s === undefined && mock.sp) {
      mock.s = null;
      const ans = mock.sp.answers.filter((a) => a.text);
      const words = ans.reduce((n, a) => n + (a.text.match(/\S+/g) || []).length, 0);
      if (!Api.auth()) mock.sNote = "войди, чтобы ИИ оценил ответы";
      else if (words < 20) mock.sNote = "ответы слишком короткие";
      else {
        box.innerHTML = `<div class="ai-wait"><span class="msg assistant typing"><span></span><span></span><span></span></span> Экзаменатор оценивает Speaking… (до минуты)</div>`;
        try {
          const r = await Api.req("POST", "/api/tutor/speaking", {
            part: 0,
            question: mock.sp.steps.map((st, i) => `${i + 1}. Part ${st.part}: ${st.q}`).join("\n"),
            transcript: mock.sp.answers.map((a, i) => `[${i + 1}. Part ${a.part}] ${a.text || "(no answer)"}`).join("\n"),
            seconds: mock.sp.answers.reduce((n, a) => n + (a.seconds || 0), 0),
            pauses: mock.sp.answers.reduce((n, a) => n + (a.pauses || 0), 0),
          });
          mock.s = typeof r.overall === "number" ? r.overall : null;
          mock.sAi = r;
          mock.sNote = `${words} слов`;
        } catch (e) { mock.sNote = "ИИ не ответил"; }
      }
    }
    const overall = show();
    const aiBox = (title, r) => `<details class="lr-script"><summary>${title}</summary>
      ${(r.criteria || []).map((c) => `<p><b>${esc(c.name)} — ${esc(String(c.band))}.</b> ${esc(c.comment)}</p>`).join("")}
      ${(r.improve || []).length ? `<p><b>Что улучшить:</b></p><ul>${r.improve.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${(r.corrections || []).length ? `<p><b>Исправления:</b></p><ul>${r.corrections.map((c) => `<li><s>${esc(c.wrong)}</s> → <b>${esc(c.right)}</b></li>`).join("")}</ul>` : ""}</details>`;
    $("#mAi").innerHTML = (mock.ai ? aiBox("Разбор эссе от ИИ", mock.ai) : "") + (mock.sAi ? aiBox("Разбор Speaking от ИИ", mock.sAi) : "");
    if (!mock.saved) {
      mock.saved = true;
      const d = ieltsData();
      d.mock = { overall: overall.toFixed(1), l: L, r: R, w: typeof mock.w === "number" ? mock.w : null, s: typeof mock.s === "number" ? mock.s : null, date: Date.now() };
      ieltsSave(d);
      pet.xp += 40; pet.coins = (pet.coins || 0) + 20; Game.savePet(pet);
      Game.track({ ielts: 1, xp: 40 });
      confetti();
      toast("Пробный экзамен пройден! +40 XP и 20 монет", "★");
      updateHeader("ielts");
      if ($("#ieltsScore")) $("#ieltsScore").innerHTML = ieltsScore(d.mock);
    }
  }

  // ---------- Reading ----------
  function readingView() {
    stopIeltsTimer();
    stopSpeech();
    const box = $("#ieltsMain");
    const r = IELTS_LR.READING[ielts.rpass - 1];
    const best = bestLR(r.id);
    box.innerHTML = `
      <div class="pills" id="rparts">${IELTS_LR.READING.map((x, i) => `<button class="pill ${ielts.rpass === i + 1 ? "sel" : ""}" data-p="${i + 1}">${x.set > 1 ? "Ещё · " : ""}Passage ${x.set > 1 ? i - 2 : i + 1}${bestLR(x.id) ? " ✓" : ""}</button>`).join("")}</div>
      <div class="q-num" style="margin-top:22px">Reading · ${esc(r.level)} · 10 вопросов · 20 минут${best ? ` · лучший результат ${best.ok}/${best.total}` : ""}</div>
      <div class="w-bar" style="margin-top:10px">
        <span class="chip" id="rt">${mmss(20 * 60)}</span>
        <button class="btn btn-ghost btn-sm" id="rStart">Старт таймера</button>
      </div>
      <article class="lr-passage">
        <h2>${esc(r.title)}</h2>
        ${r.paras.map(([k, t]) => `<p><b class="lr-para">${esc(k)}</b>${esc(t)}</p>`).join("")}
      </article>
      <form id="lrForm" autocomplete="off">${renderGroups(r.groups)}</form>
      <div class="row" style="margin-top:18px">
        <button class="btn btn-sun" id="rCheck">Проверить ответы</button>
        <button class="btn btn-ghost" id="rReset">Сбросить</button>
      </div>
      <div id="lrOut"></div>`;
    $$("#rparts .pill").forEach((b) => b.onclick = () => { ielts.rpass = +b.dataset.p; readingView(); });
    $("#lrForm").onsubmit = (e) => e.preventDefault();
    $("#rReset").onclick = () => readingView();
    $("#rStart").onclick = () => {
      if (ieltsTimer) { stopIeltsTimer(); $("#rStart").textContent = "Продолжить"; return; }
      let left = ielts.rLeft && ielts.rLeftId === r.id ? ielts.rLeft : 20 * 60;
      $("#rStart").textContent = "Пауза";
      ieltsTimer = setInterval(() => {
        left -= 1;
        ielts.rLeft = left; ielts.rLeftId = r.id;
        $("#rt").textContent = mmss(Math.max(0, left));
        $("#rt").className = "chip " + (left <= 180 ? "bad" : "");
        if (left <= 0) { stopIeltsTimer(); Timer.chime(); toast("20 минут прошло! На экзамене пора переходить к следующему тексту.", "!"); }
      }, 1000);
      cleanup.push(stopIeltsTimer);
    };
    $("#rCheck").onclick = () => {
      stopIeltsTimer();
      ielts.rLeft = null;
      const { ok, total } = checkGroups(r.groups);
      saveLR(r.id, ok, total);
      $("#lrOut").innerHTML = resultBox(ok, total, `<p class="lr-tip"><b>Совет:</b> NOT GIVEN — когда в тексте об этом просто ничего не сказано. FALSE — когда текст говорит обратное. Не додумывай за автора.</p>`);
      $("#lrOut").scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }

  // ---------- Образцы ответов ----------
  function modelsView() {
    stopIeltsTimer();
    stopSpeech();
    const box = $("#ieltsMain");
    const list = ielts.mkind === "writing" ? IELTS_MODELS.WRITING : IELTS_MODELS.SPEAKING;
    box.innerHTML = `
      <div class="pills" id="mkinds">
        <button class="pill ${ielts.mkind === "writing" ? "sel" : ""}" data-k="writing">Эссе и письма</button>
        <button class="pill ${ielts.mkind === "speaking" ? "sel" : ""}" data-k="speaking">Ответы Speaking</button>
      </div>
      <p class="muted" style="margin-top:16px">Ответы уровня band 8–9 на задания с этого сайта. Не заучивай их: экзаменаторы сразу узнают выученный текст.
        Смотри, <b>как</b> они построены, и бери приёмы и фразы в свои ответы.</p>
      <div class="models">${list.map((m, i) => `
        <details class="model" ${i === 0 ? "open" : ""}>
          <summary><span class="chip good">band ${esc(m.band)}</span><b>${esc(m.kind)}</b></summary>
          ${m.prompt ? `<p class="model-prompt">${esc(m.prompt)}</p>` : ""}
          ${m.text ? `<div class="model-text">${m.text.split(/\n\n+/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}</div><span class="hint">${wordCount(m.text)} слов</span>` : ""}
          ${m.items ? m.items.map(([q, a]) => `<div class="model-qa"><p class="model-q">${esc(q)}</p><div class="model-text">${a.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</div></div>`).join("") : ""}
          <div class="model-why"><b>Почему это высокий балл</b><ul>${m.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>
        </details>`).join("")}</div>`;
    $$("#mkinds .pill").forEach((b) => b.onclick = () => { ielts.mkind = b.dataset.k; modelsView(); });
  }

  // ---------- Speaking ----------
  let ieltsTimer = null;
  function stopIeltsTimer() { clearInterval(ieltsTimer); ieltsTimer = null; }

  function speakingView() {
    stopIeltsTimer();
    const box = $("#ieltsMain");
    const parts = `<div class="pills" id="parts">${[1, 2, 3].map((p) => `<button class="pill ${ielts.part === p ? "sel" : ""}" data-p="${p}">Part ${p}</button>`).join("")}</div>`;
    const rec = `<div class="sp-ai card" id="spAi"></div>
      <div class="rec" id="rec"><button class="btn btn-ghost btn-sm" id="recBtn">● Записать себя</button><span class="hint" id="recHint">Только послушать себя — запись остаётся в браузере.</span></div>`;
    if (ielts.part === 1) {
      const t = IELTS.PART1[ielts.p1];
      const q = t.q[ielts.q];
      box.innerHTML = `${parts}
        <div class="q-in" style="margin-top:26px">
          <div class="q-num">Part 1 · ${esc(t.topic)} · вопрос ${ielts.q + 1} из ${t.q.length}</div>
          <h2 class="q-text">${esc(q)}</h2>
          <p class="muted">Отвечай 2–3 предложениями: ответ + причина + пример. Примерно 20–30 секунд.</p>
        </div>
        ${rec}
        <div class="row" style="margin-top:22px">
          ${ielts.q < t.q.length - 1 ? `<button class="btn" id="nextQ1">Следующий вопрос <span class="arr">${I.arrow}</span></button>`
            : `<button class="btn btn-sun" id="doneP1">Тема пройдена</button>`}
          <button class="btn btn-ghost" id="newTopic">Другая тема</button>
        </div>`;
      const n = $("#nextQ1");
      if (n) n.onclick = () => { ielts.q += 1; speakingView(); };
      const dn = $("#doneP1");
      if (dn) dn.onclick = () => { ieltsReward("s1:" + t.topic, 5, "Part 1 пройден."); ielts.p1 = rndIdx(IELTS.PART1, ielts.p1); ielts.q = 0; speakingView(); };
      $("#newTopic").onclick = () => { ielts.p1 = rndIdx(IELTS.PART1, ielts.p1); ielts.q = 0; speakingView(); };
      speakAI(1, q);
    } else if (ielts.part === 2) {
      const c = IELTS.PART2[ielts.p2];
      box.innerHTML = `${parts}
        <div class="cue q-in">
          <div class="q-num">Part 2 · карточка</div>
          <h2 class="q-text" style="margin-bottom:14px">${esc(c.card)}</h2>
          <p class="muted" style="margin-bottom:6px">You should say:</p>
          <ul>${c.say.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
        </div>
        <div class="talk-timer" id="talk"><span class="tt-label" id="ttLabel">1 минута на подготовку, потом до 2 минут речи</span><span class="tt-time" id="ttTime">01:00</span></div>
        <textarea class="input notes" id="notes" placeholder="Заметки на время подготовки (ключевые слова)…"></textarea>
        ${rec}
        <div class="row" style="margin-top:18px">
          <button class="btn btn-sun" id="startTalk">Начать подготовку</button>
          <button class="btn btn-ghost" id="toP3">Вопросы Part 3 <span class="arr">${I.arrow}</span></button>
          <button class="btn btn-ghost" id="newCard">Другая карточка</button>
        </div>`;
      $("#startTalk").onclick = () => runTalk(c);
      $("#toP3").onclick = () => { ielts.part = 3; ielts.q = 0; speakingView(); };
      $("#newCard").onclick = () => { ielts.p2 = rndIdx(IELTS.PART2, ielts.p2); speakingView(); };
      speakAI(2, `${c.card}\nYou should say: ${c.say.join("; ")}`);
    } else {
      const c = IELTS.PART2[ielts.p2];
      box.innerHTML = `${parts}
        <div class="q-in" style="margin-top:26px">
          <div class="q-num">Part 3 · обсуждение к теме «${esc(c.card)}»</div>
          ${c.part3.map((q, i) => `<h2 class="q-text p3">${i + 1}. ${esc(q)}</h2>`).join("")}
          <p class="muted">Отвечай развёрнуто, 40–60 секунд: мнение, объяснение, пример, иногда — другая точка зрения.
            Полезные фразы: <i>It depends on…, On the one hand…, A good example of this is…</i></p>
        </div>
        ${rec}
        <div class="row" style="margin-top:22px">
          <button class="btn btn-sun" id="doneP3">Готово, ответы даны</button>
          <button class="btn btn-ghost" id="newCard">Другая тема</button>
        </div>`;
      $("#doneP3").onclick = () => { ieltsReward("s3:" + ielts.p2, 5, "Part 3 пройден."); ielts.p2 = rndIdx(IELTS.PART2, ielts.p2); speakingView(); };
      $("#newCard").onclick = () => { ielts.p2 = rndIdx(IELTS.PART2, ielts.p2); speakingView(); };
      speakAI(3, c.part3.map((q, i) => `${i + 1}. ${q}`).join("\n"));
    }
    $$("#parts .pill").forEach((b) => b.onclick = () => { ielts.part = +b.dataset.p; ielts.q = 0; speakingView(); });
    setupRecorder();
  }

  /**
   * Ответ голосом → браузер превращает речь в текст → ИИ-экзаменатор оценивает.
   * Если речь распознана неточно, текст можно поправить. Если браузер не умеет распознавать — можно напечатать ответ.
   */
  let spRec = null;
  function stopRecognition() { if (spRec) { spRec.onend = null; try { spRec.stop(); } catch (e) { /* уже */ } spRec = null; } }
  function speakAI(part, question) {
    const box = $("#spAi");
    if (!box) return;
    stopRecognition();
    cleanup.push(stopRecognition);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const start = () => {
      box.innerHTML = `<div class="sp-head"><b>Ответь — ИИ примерно оценит</b>
          <span class="muted">Беглость, словарный запас и грамматика по критериям IELTS®. Произношение по тексту не оценивается.</span></div>
        <div class="row">
          ${SR ? `<button class="btn btn-sun" id="spGo">Ответить голосом</button>` : ""}
          <button class="btn ${SR ? "btn-ghost" : "btn-sun"}" id="spType">Написать ответ</button>
          ${SR ? `<select class="input sp-accent" id="spLang" title="Какой английский лучше понимает распознавание"><option value="en-GB">British</option><option value="en-US">American</option><option value="en-IN">Indian</option><option value="en-AU">Australian</option></select>` : ""}
        </div>
        ${SR ? "" : `<p class="hint">Этот браузер не умеет превращать речь в текст. Открой сайт в Chrome или Edge — или напиши ответ, как сказал бы его вслух.</p>`}`;
      if ($("#spLang")) { $("#spLang").value = ielts.spLang || "en-GB"; $("#spLang").onchange = () => { ielts.spLang = $("#spLang").value; }; }
      if ($("#spGo")) $("#spGo").onclick = listen;
      $("#spType").onclick = () => edit("", 0, 0, true);
    };
    // слушаем: текст появляется прямо во время речи
    const listen = () => {
      let finalText = "", t0 = Date.now(), last = Date.now(), pauses = 0, active = true;
      box.innerHTML = `<div class="sp-head"><b>Говори по-английски…</b><span class="muted" id="spTime">0:00</span></div>
        <div class="sp-live" id="spLive"><span class="muted">Начни говорить — текст появится здесь.</span></div>
        <div class="row"><button class="btn btn-sun" id="spStop">■ Закончить ответ</button><button class="btn btn-ghost" id="spCancel">Отмена</button></div>`;
      const r = new SR();
      spRec = r;
      r.lang = ielts.spLang || "en-GB";
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        const now = Date.now();
        if (now - last > 3000 && finalText) pauses++;
        last = now;
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finalText += e.results[i][0].transcript.trim() + " ";
          else interim += e.results[i][0].transcript;
        }
        const live = $("#spLive");
        if (live) live.innerHTML = `${esc(finalText)}<span class="muted">${esc(interim)}</span>`;
      };
      r.onerror = (e) => {
        if (e.error === "no-speech" || e.error === "aborted") return;          // просто тишина — слушаем дальше
        active = false;
        clearInterval(timer);
        stopRecognition();
        if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("Нет доступа к микрофону. Разреши его в настройках браузера.", "!");
        else toast("Распознавание речи сейчас не работает в этом браузере. Напиши ответ текстом или открой сайт в Chrome.", "!");
        edit(finalText.trim(), Math.round((Date.now() - t0) / 1000), pauses, !finalText.trim());
      };
      r.onend = () => { if (active && spRec === r) { try { r.start(); } catch (e) { /* перезапуск после тишины */ } } };   // Chrome останавливается после тишины — продолжаем
      let timer = null;
      try { r.start(); } catch (e) { toast("Не получилось включить микрофон", "!"); start(); return; }
      timer = setInterval(() => { const el = $("#spTime"); if (!el) return clearInterval(timer); const sec = Math.round((Date.now() - t0) / 1000); el.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; }, 500);
      $("#spStop").onclick = () => { active = false; clearInterval(timer); stopRecognition(); edit(finalText.trim(), Math.round((Date.now() - t0) / 1000), pauses, false); };
      $("#spCancel").onclick = () => { active = false; clearInterval(timer); stopRecognition(); start(); };
    };
    // проверить и поправить расшифровку, потом отправить
    const edit = (text, seconds, pauses, typed) => {
      const words = (text.match(/\S+/g) || []).length;
      box.innerHTML = `<div class="sp-head"><b>${typed ? "Напиши ответ так, как сказал(а) бы его вслух" : "Проверь, что распознал сайт"}</b>
          ${typed ? "" : `<span class="muted">${words} слов · ${seconds} сек · ${seconds ? Math.round(words / seconds * 60) : 0} слов/мин${pauses ? ` · долгих пауз: ${pauses}` : ""}</span>`}</div>
        ${typed ? "" : `<p class="hint">${words ? "Если какое-то слово распознано неправильно — поправь его. Если неправильно распознано много слов, это подсказка: их стоит произносить чётче и медленнее." : "Сайт ничего не расслышал. Проверь микрофон, говори чуть громче — или напиши ответ текстом."}</p>`}
        <textarea class="input sp-text" id="spText" rows="6" placeholder="I'd say that…">${esc(text)}</textarea>
        <div class="row"><button class="btn btn-sun" id="spCheck">Оценить ответ</button>${SR ? `<button class="btn btn-ghost" id="spAgain">Ответить заново</button>` : ""}</div>
        <div id="spOut"></div>`;
      if ($("#spAgain")) $("#spAgain").onclick = listen;
      $("#spCheck").onclick = async () => {
        const t = $("#spText").value.trim();
        if ((t.match(/\S+/g) || []).length < 5) { toast("Ответ слишком короткий — скажи хотя бы пару предложений", "!"); return; }
        if (!Api.auth()) { $("#spOut").innerHTML = `<p class="hint">Оценка ИИ доступна после входа в аккаунт. <a href="#/account">Войти</a></p>`; return; }
        const out = $("#spOut");
        out.innerHTML = `<div class="ai-wait"><span class="msg assistant typing"><span></span><span></span><span></span></span> Экзаменатор слушает твой ответ…</div>`;
        $("#spCheck").disabled = true;
        try {
          const r = await Api.req("POST", "/api/tutor/speaking", { part, question, transcript: t, seconds: typed ? 0 : seconds, pauses: typed ? 0 : pauses });
          const band = (v) => (typeof v === "number" ? v.toFixed(1) : esc(v));
          out.innerHTML = `<div class="ai-result">
              <div class="ai-overall"><span>Примерный band (без произношения)</span><b>${band(r.overall)}</b></div>
              <div class="ai-crit">${(r.criteria || []).map((c) => `<div><span class="chip grad">${band(c.band)}</span><b>${esc(c.name)}</b><p>${esc(c.comment)}</p></div>`).join("")}</div>
              ${(r.strengths || []).length ? `<h4>Что получилось</h4><ul>${r.strengths.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
              ${(r.improve || []).length ? `<h4>Что улучшить</h4><ul>${r.improve.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
              ${(r.corrections || []).length ? `<h4>Исправления</h4><div class="ai-fix">${r.corrections.map((c) => `<div><s>${esc(c.wrong)}</s> → <b>${esc(c.right)}</b><span>${esc(c.why)}</span></div>`).join("")}</div>` : ""}
              ${r.better ? `<h4>Как можно было ответить</h4><p class="sp-better">${esc(r.better)}</p>` : ""}
              <span class="hint">Это примерная оценка ИИ по тексту ответа, а не официальный результат IELTS®. Произношение не оценивалось.</span>
            </div>`;
          if (!ieltsData().done.includes("sai:" + part + ":" + question.slice(0, 40))) ieltsReward("sai:" + part + ":" + question.slice(0, 40), 10, "Speaking оценён.");
        } catch (e) { out.innerHTML = `<p class="hint">${esc(e.message)}</p>`; }
        if ($("#spCheck")) $("#spCheck").disabled = false;
      };
    };
    start();
  }

  /** Part 2: минута подготовки, затем 2 минуты речи. */
  function runTalk(c) {
    stopIeltsTimer();
    let phase = "prep", left = 60;
    const btn = $("#startTalk");
    btn.textContent = "Начать говорить сейчас";
    const tick = () => {
      $("#ttTime").textContent = mmss(left);
      $("#ttLabel").textContent = phase === "prep" ? "Подготовка: продумай план и запиши ключевые слова" : "Говори! Раскрой все пункты карточки";
      $("#talk").classList.toggle("speaking", phase === "talk");
      if (left <= 0) {
        if (phase === "prep") { phase = "talk"; left = 120; Timer.chime(); return; }
        stopIeltsTimer();
        Timer.chime();
        $("#ttLabel").textContent = "Время вышло! Экзаменатор остановил бы тебя здесь.";
        btn.textContent = "Ещё раз";
        btn.onclick = () => runTalk(c);
        ieltsReward("s2:" + c.card, 5, "Part 2 пройден.");
        return;
      }
      left -= 1;
    };
    btn.onclick = () => { if (phase === "prep") { phase = "talk"; left = 120; btn.textContent = "Закончить"; } else { left = 0; } };
    tick();
    ieltsTimer = setInterval(tick, 1000);
    cleanup.push(stopIeltsTimer);
  }

  /** Запись своего голоса через микрофон (MediaRecorder). Ничего не отправляется — только прослушать. */
  function setupRecorder() {
    const btn = $("#recBtn");
    if (!btn) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) { btn.disabled = true; $("#recHint").textContent = "Браузер не поддерживает запись."; return; }
    let rec = null, chunks = [], stream = null;
    btn.onclick = async () => {
      if (rec && rec.state === "recording") { rec.stop(); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) { $("#recHint").textContent = "Нет доступа к микрофону. Разреши его в настройках браузера."; return; }
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
        btn.textContent = "● Записать заново";
        btn.classList.remove("recording");
        $("#recHint").innerHTML = `<audio controls src="${url}"></audio> Послушай себя: паузы, «эээ», произношение.`;
      };
      rec.start();
      btn.textContent = "■ Остановить запись";
      btn.classList.add("recording");
      $("#recHint").textContent = "Идёт запись…";
      cleanup.push(() => { if (rec && rec.state === "recording") rec.stop(); });
    };
  }

  // ---------- Writing ----------
  const WKINDS = {
    t2: { name: "Task 2 · эссе", list: () => IELTS.TASK2, min: 250, time: 40 },
    t1: { name: "Task 1 · график (Academic)", list: () => IELTS.TASK1, min: 150, time: 20 },
    gt: { name: "Task 1 · письмо (General)", list: () => IELTS.LETTERS, min: 150, time: 20 },
  };

  function writingView() {
    stopIeltsTimer();
    const k = WKINDS[ielts.wkind];
    const list = k.list();
    if (ielts.widx >= list.length) ielts.widx = 0;
    const task = list[ielts.widx];
    const id = `w:${ielts.wkind}:${ielts.widx}`;
    const d = ieltsData();
    const draft = (d.essays.find((e) => e.id === id && !e.submitted) || {}).text || "";
    const box = $("#ieltsMain");
    box.innerHTML = `
      <div class="pills" id="wkinds">${Object.entries(WKINDS).map(([key, v]) => `<button class="pill ${ielts.wkind === key ? "sel" : ""}" data-k="${key}">${v.name}</button>`).join("")}</div>
      <div class="q-in" style="margin-top:24px">
        <div class="q-num">${k.name}${task.type ? " · " + esc(task.type) : ""} · минимум ${k.min} слов · ${k.time} минут</div>
        <p class="w-prompt">${esc(task.text)}</p>
        ${task.chart ? `<div class="w-chart">${IELTS.chartSVG(task.chart)}</div>` : ""}
      </div>
      <div class="w-bar">
        <span class="chip" id="wc">0 / ${k.min} слов</span>
        <span class="chip" id="wt">${mmss(k.time * 60)}</span>
        <button class="btn btn-ghost btn-sm" id="wStart">Старт таймера</button>
        <span class="sp"></span>
        <button class="btn btn-ghost btn-sm" id="wNew">Другое задание</button>
      </div>
      <textarea class="input essay" id="essay" placeholder="Write your answer here…" spellcheck="false">${esc(draft)}</textarea>
      <div class="row" style="margin-top:14px">
        <button class="btn btn-sun" id="wSubmit">Сдать работу</button>
        <button class="btn btn-ghost" id="wDraft">Сохранить черновик</button>
        <button class="btn btn-ghost" id="wAI">Проверить ИИ</button>
      </div>
      <div id="aiOut"></div>
      ${d.essays.length ? `<div class="essays"><b>Мои работы</b>${d.essays.slice().reverse().map((e) => `
        <div class="essay-row">
          <span class="chip ${e.submitted ? "good" : ""}">${e.submitted ? "сдано" : "черновик"}</span>
          <span class="et">${esc(WKINDS[e.kind].name)} · ${e.words} слов · ${new Date(e.date).toLocaleDateString("ru-RU")}</span>
          <button class="btn btn-ghost btn-sm" data-open="${esc(e.id)}|${e.date}">Открыть</button>
          <button class="del" data-del="${e.date}" title="Удалить">${I.trash}</button>
        </div>`).join("")}</div>` : ""}`;

    const ta = $("#essay");
    const upd = () => {
      const n = wordCount(ta.value);
      $("#wc").textContent = `${n} / ${k.min} слов`;
      $("#wc").className = "chip " + (n >= k.min ? "good" : "");
    };
    ta.oninput = upd;
    upd();
    $$("#wkinds .pill").forEach((b) => b.onclick = () => { ielts.wkind = b.dataset.k; ielts.widx = rndIdx(WKINDS[b.dataset.k].list()); writingView(); });
    $("#wNew").onclick = () => { ielts.widx = rndIdx(list, ielts.widx); writingView(); };
    $("#wStart").onclick = () => {
      if (ieltsTimer) { stopIeltsTimer(); $("#wStart").textContent = "Продолжить"; return; }
      let left = ielts.wLeft && ielts.wLeftId === id ? ielts.wLeft : k.time * 60;
      $("#wStart").textContent = "Пауза";
      ieltsTimer = setInterval(() => {
        left -= 1;
        ielts.wLeft = left; ielts.wLeftId = id;
        $("#wt").textContent = mmss(Math.max(0, left));
        $("#wt").className = "chip " + (left <= 300 ? "bad" : "");
        if (left <= 0) { stopIeltsTimer(); Timer.chime(); toast("Время вышло! На экзамене пришлось бы сдать работу.", "!"); }
      }, 1000);
      cleanup.push(stopIeltsTimer);
    };
    const save = (submitted) => {
      const dd = ieltsData();
      const words = wordCount(ta.value);
      dd.essays = dd.essays.filter((e) => !(e.id === id && !e.submitted));
      dd.essays.push({ id, kind: ielts.wkind, prompt: task.text, text: ta.value, words, date: Date.now(), submitted });
      ieltsSave(dd);
      return words;
    };
    $("#wDraft").onclick = () => { save(false); toast("Черновик сохранён"); writingView(); };
    $("#wAI").onclick = () => {
      if (wordCount(ta.value) < 50) { toast("Напиши хотя бы 50 слов, чтобы было что проверять", "!"); return; }
      save(false);
      checkEssayAI(k.name, task, ta.value, $("#aiOut"));
      $("#aiOut").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("#wSubmit").onclick = () => {
      const words = wordCount(ta.value);
      if (words < k.min && !confirm(`Сейчас ${words} слов, а нужно минимум ${k.min}. На экзамене за это снижают балл. Всё равно сдать?`)) return;
      save(true);
      stopIeltsTimer();
      if (words >= k.min) ieltsReward(id, 15, "Работа сдана.");
      else toast("Работа сохранена. Опыт даётся, если слов не меньше минимума.", "!");
      ielts.widx = rndIdx(list, ielts.widx);
      writingView();
    };
    $$("[data-open]").forEach((b) => b.onclick = () => {
      const [eid, date] = b.dataset.open.split("|");
      const e = ieltsData().essays.find((x) => String(x.date) === date);
      if (!e) return;
      const [, kind, idx] = eid.split(":");
      ielts.wkind = kind; ielts.widx = +idx;
      writingView();
      $("#essay").value = e.text;
      $("#essay").dispatchEvent(new Event("input"));
      $("#essay").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    $$(".essay-row [data-del]").forEach((b) => b.onclick = () => {
      const dd = ieltsData();
      dd.essays = dd.essays.filter((x) => String(x.date) !== b.dataset.del);
      ieltsSave(dd);
      writingView();
    });
  }

  // ============================================================
  //  Аккаунт
  // ============================================================
  let accMode = "login";

  function serverMissing(what) {
    // на настоящем сайте и в приложении сервер пропадает только вместе с интернетом
    if (location.protocol !== "file:" && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      return `<div class="t white notice3"><h2 class="big">${what} работают через сервер</h2><p class="soft">Нет связи с сервером. Проверь интернет и попробуй ещё раз.</p></div>`;
    }
    return `<div class="t white notice3">
      <h2 class="big">${what} работают через сервер</h2>
      <p class="soft">Сейчас сайт открыт без сервера (адрес <code>${esc(location.host || "файл на компьютере")}</code>).
        Если сервер уже запущен, просто открой <a href="http://localhost:8000">http://localhost:8000</a>. Если нет:</p>
      <ol class="steps">
        <li>Открой папку <code>pet-teacher</code> и дважды кликни <code>run.bat</code>.</li>
        <li>Сайт откроется по адресу <code>http://localhost:8000</code> — пользуйся им.</li>
        <li>Для ИИ-учителя положи ключ ИИ в файл <code>server/.env</code> (образец — <code>server/.env.example</code>).</li>
      </ol>
    </div>`;
  }

  /** Регистрация: новичок проходит её вместе с выбором питомца, а у кого питомец уже есть — на странице аккаунта. */
  function startRegister() {
    accMode = "register";
    if (pet) { if (currentRoute() === "account") accountPage(); else go("#/account"); return; }
    if (wiz.step > 1) wiz.step = 1;
    if (onPick()) choosePage(); else go("#/new");
  }

  async function accountPage() {
    if (accMode === "register" && !pet && !Api.auth()) accMode = "login";
    const reg = accMode === "register";
    view.innerHTML = `
      ${pageTop(Api.auth() ? "Твой аккаунт" : reg ? "Регистрация" : "Вход", "Питомец, карточки и прогресс откроются на любом устройстве")}
      <div class="bento acc3">
        <section class="t hero3 s5 acc-pet"><div class="glow"></div><h2 class="big">${Api.auth() ? "Всё сохранено" : pet ? `${esc(pet.name)} ждёт тебя` : "С возвращением"}</h2>${petPic(Api.auth() ? "happy" : "idle", "breathe")}</section>
        <div class="s7 stack" id="accBody"></div>
        <div class="s12" id="instBox"></div>
      </div>`;
    Install.mount($("#instBox"));
    const h = Api.health() || await Api.checkServer();
    const body = $("#accBody");
    if (!body) return;
    if (!h.ok) { body.innerHTML = serverMissing("Аккаунты"); return; }
    const a = Api.auth();
    if (a) {
      let left = "", admin = false;
      try { const me = await Api.req("GET", "/api/me"); left = me.ai_left; admin = me.is_admin; } catch (e) { /* сессия устарела */ }
      if (!$("#accBody")) return;
      if (!Api.auth()) { accountPage(); return; }
      body.innerHTML = `<section class="t white acc-me">
          <div class="acc-ava">${esc(a.username[0].toUpperCase())}</div>
          <div><h2 class="big" data-noi18n>${esc(a.username)}</h2>
            <p class="soft">Прогресс сохраняется на сервере автоматически каждые 10 секунд.
              ${Api.lastSync() ? `Последняя синхронизация: ${new Date(Api.lastSync()).toLocaleTimeString("ru-RU")}.` : ""}</p></div>
        </section>
        <section class="t pale"><h2>ИИ-учитель</h2><p class="rest-p">${h.ai ? `Сегодня осталось вопросов: <b>${left}</b>` : "Пока не подключён"}</p></section>
        <section class="t white"><div class="row acc-btns"><button class="btn" id="syncNow">Сохранить сейчас</button>${admin ? `<a class="btn btn-soft" href="#/admin">Статистика сайта</a>` : ""}<a class="btn btn-soft" href="#/setup">Мои цели</a><a class="btn btn-soft" href="#/new">Новый питомец</a><button class="btn btn-soft" id="logout">Выйти</button></div></section>
        <details class="t white danger3"><summary>Удалить аккаунт</summary>
          <p class="soft">Аккаунт и весь прогресс на сервере будут стёрты навсегда. Отменить это нельзя.</p>
          <form class="row" id="delForm"><input type="text" name="username" autocomplete="username" value="${esc(a.username)}" hidden>
            <input class="input" type="password" id="delPass" aria-label="Пароль для подтверждения" placeholder="Пароль для подтверждения" autocomplete="off" required>
            <button class="btn btn-danger" id="delBtn">Удалить навсегда</button>
            <button class="btn btn-ghost" type="button" id="delNo" hidden>Отмена</button></form>
          <p class="auth-err" id="delErr" role="alert"></p>
        </details>`;
      // подтверждение прямо на странице: окно confirm() некоторые браузеры не показывают
      let sure = false;
      const ask = (on) => {
        sure = on;
        $("#delBtn").textContent = on ? "Да, удалить" : "Удалить навсегда";
        $("#delNo").hidden = !on;
        $("#delErr").textContent = on ? "Точно удалить аккаунт и весь прогресс? Это нельзя отменить." : "";
      };
      $("#delNo").onclick = () => ask(false);
      $("#delPass").oninput = () => { if (sure || $("#delErr").textContent) ask(false); };
      $("#delForm").onsubmit = async (e) => {
        e.preventDefault();
        if (!sure) { ask(true); return; }
        $("#delBtn").disabled = true;
        try {
          await Api.deleteAccount($("#delPass").value);
          location.hash = "#/";
          location.reload();
        } catch (err) {
          if (!$("#delErr")) return;
          if (!Api.auth()) { toast("Сессия закончилась. Войди ещё раз.", "!"); accMode = "login"; accountPage(); return; }
          ask(false);
          $("#delBtn").disabled = false;
          $("#delErr").textContent = err.message;
        }
      };
      $("#syncNow").onclick = async () => { try { await Api.push(true); toast("Прогресс сохранён на сервере"); accountPage(); } catch (e) { toast(esc(e.message), "!"); } };
      $("#logout").onclick = async () => {
        if (!confirm("Выйти? Прогресс останется в аккаунте, а с этого компьютера будет удалён.")) return;
        await Api.logout();
        location.hash = "#/account";
        location.reload();
      };
      return;
    }
    body.innerHTML = `<form class="t white auth3" id="authForm" autocomplete="on">
        <div class="seg3" id="accTabs">
          <button type="button" data-m="login" class="${reg ? "" : "on"}">Вход</button>
          <button type="button" data-m="register" class="${reg ? "on" : ""}">Регистрация</button>
        </div>
        <div class="field"><label for="aUser">Логин</label><input class="input" id="aUser" autocomplete="username" required minlength="3" maxlength="24"></div>
        <div class="field"><label for="aPass">Пароль</label><input class="input" id="aPass" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required minlength="6" placeholder="минимум 6 символов"></div>
        ${reg ? `<label class="age-ok"><input type="checkbox" id="aAge" required><span>Мне есть 18 лет или родитель (опекун) разрешил мне пользоваться сайтом и ИИ-учителем.</span></label>
          <a class="age-link" href="#/privacy">Конфиденциальность</a>` : ""}
        <div class="auth-err" id="aErr" role="alert"></div>
        <button class="btn">${reg ? "Создать аккаунт" : "Войти"}</button>
        <p class="soft fine">${reg ? "Текущий прогресс в этом браузере перенесётся в новый аккаунт." : "Если в аккаунте уже есть прогресс, он загрузится на этот компьютер."}
          Пароль хранится на сервере только в зашифрованном виде.</p>
      </form>`;
    $$("#accTabs button").forEach((b) => b.onclick = () => { if (b.dataset.m === "register" && !pet) return startRegister(); accMode = b.dataset.m; accountPage(); });
    $("#authForm").onsubmit = async (e) => {
      e.preventDefault();
      $("#aErr").textContent = "";
      try {
        const how = await Api.login($("#aUser").value.trim(), $("#aPass").value, accMode === "register");
        toast(how === "pulled" ? "Вход выполнен, прогресс загружен" : "Готово! Прогресс сохранён в аккаунте");
        location.hash = pet && !Game.loadProfile() ? "#/setup" : "#/";      // без анкеты план не составить
        location.reload();
      } catch (err) {
        $("#aErr").textContent = err.message;
      }
    };
  }

  // ============================================================
  //  ИИ-учитель (чат)
  // ============================================================
  const KEY_CHAT = "petTeacher.chat";
  let tutorPending = null;       // вопрос, который надо отправить сразу (например, из «Спросить учителя»)
  let tutorBusy = false;

  /** Короткая сводка прогресса — её получает учитель, чтобы давать советы. */
  function progressContext() {
    const sp = Pets.SPECIES[pet.animal];
    const qs = Game.loadQuestions();
    const lines = [
      `Питомец-учитель (это ты, не ученик): ${pet.name} (${sp.title}), уровень ${Game.level(pet)} (${Game.stage(pet)}), сытость ${pet.food}/10, настроение ${pet.fun}/10, энергия ${pet.energy}/10.`,
      `Ответы: верных ${pet.correct}, ошибок ${pet.wrong}, лучшая серия ${pet.best_streak}. Сейчас выбрана тема: ${pet.topic} · ${pet.level}.`,
      profileLine(),
      "Прогресс по секциям (решено/всего):",
    ];
    Object.entries(Game.TOPICS).forEach(([t, levels]) => {
      const parts = levels.filter((l) => l !== Game.TRAINER).map((l) => {
        const p = Game.sectionProgress(pet, t, l, qs);
        return p ? `${l} ${p.solved}/${p.total}` : "";
      }).filter(Boolean);
      lines.push(`- ${t}: ${parts.join(", ")}`);
    });
    const mist = Game.loadMistakes().slice(-10);
    if (mist.length) {
      lines.push("Последние ошибки (тема — вопрос — правильный ответ):");
      mist.forEach((m) => lines.push(`- ${m.from}${m.fromLevel ? " · " + m.fromLevel : ""} — ${m.question} — ${m.answer}`));
    }
    const cards = Cards.load();
    Cards.decks(cards).forEach((d) => {
      const l = cards.filter((c) => c.deck === d);
      lines.push(`Карточки «${d}»: всего ${l.length}, к повторению ${l.filter((c) => c.due <= Date.now()).length}, выучено ${l.filter((c) => c.interval >= 21).length}.`);
    });
    const t = Game.dayStats();
    lines.push(`Фокус: всего ${Game.totalFocusMinutes()} мин; сегодня ${t.sessions} сессий, ${t.minutes} мин, отвлечений ${t.distractions}.`);
    const ie = ieltsData();
    lines.push(`IELTS®: выполнено заданий ${ie.done.length}, работ по Writing ${ie.essays.length}.`);
    lines.push(`Дата: ${new Date().toLocaleDateString("ru-RU")}.`);
    return lines.join("\n");
  }

  /** Мини-Markdown для ответов учителя: **жирный**, *курсив*, `код`, списки, заголовки. Сначала экранируем HTML. */
  function md(text) {
    const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>");
    let html = "", list = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    text.split("\n").forEach((raw) => {
      const line = raw.trimEnd();
      let m;
      if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { close(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[1])}</li>`; }
      else if ((m = line.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h4>${inline(m[1])}</h4>`; }
      else if (!line.trim()) { close(); }
      else { close(); html += `<p>${inline(line)}</p>`; }
    });
    close();
    return html;
  }

  const QUICK = [
    "Проанализируй мой прогресс: что у меня хорошо, а что подтянуть?",
    "Составь мне план занятий на неделю",
    "Объясни мои последние ошибки",
    "Как мне готовиться к экзамену IELTS® на band 7?",
    "Как не отвлекаться и не выгорать во время учёбы?",
  ];

  async function tutorPage() {
    const chat = Game.readJSON(KEY_CHAT, []);
    view.innerHTML = `
      ${pageTop("Учитель", "Подсказывает шаг, а решаешь ты")}
      <div class="bento tutor3">
        <div class="s4 stack">
          <section class="t latte desk"><h2 class="big" id="tutorSay" aria-live="polite">Спроси об учёбе</h2>${petPic("focus", "", "tutorPet")}</section>
          <section class="t white quick3"><h2>С чего начать</h2><div class="rows">${QUICK.map((q) => `<button type="button" class="row-item quick-q" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div></section>
        </div>
        <section class="t white s8 chat3">
          <div class="t-head"><span class="soft" id="aiLeft"></span>${chat.length ? `<button class="btn btn-soft btn-sm" id="clearChat">Новый разговор</button>` : ""}</div>
          <div class="chat" id="chat"></div>
          <form class="chat-input" id="chatForm">
            <textarea class="input" id="chatIn" rows="1" aria-label="Сообщение учителю" placeholder="Напиши вопрос" title="Enter — отправить, Shift+Enter — новая строка"></textarea>
            <button class="btn" id="chatSend">Отправить</button>
          </form>
          <p class="soft fine ai-note">Отвечает ИИ, он может ошибаться: важное проверяй. Не пиши личные данные. Если тебе нет 18, занимайся с разрешения родителей.</p>
        </section>
      </div>`;
    const h = Api.health() || await Api.checkServer();
    if (!$("#chat")) return;
    if (!h.ok) { $("#chat").innerHTML = serverMissing("Аккаунты и ИИ-учитель"); disableChat(); return; }
    if (!Api.auth()) { $("#chat").innerHTML = `<div class="empty">Чтобы спрашивать учителя, <a href="#/account" style="color:var(--violet);font-weight:600">войди в аккаунт</a>.</div>`; disableChat(); return; }
    if (!h.ai) { $("#chat").innerHTML = `<div class="empty">Учитель пока не подключён. Загляни позже.</div>`; disableChat(); return; }
    renderChat(chat);
    $("#chatForm").onsubmit = (e) => { e.preventDefault(); sendTutor($("#chatIn").value); };
    $("#chatIn").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendTutor($("#chatIn").value); } };
    $("#chatIn").oninput = (e) => { e.target.style.height = "auto"; e.target.style.height = Math.min(160, e.target.scrollHeight) + "px"; };
    $$(".quick-q").forEach((b) => b.onclick = () => sendTutor(b.dataset.q));
    const cc = $("#clearChat");
    if (cc) cc.onclick = () => { Game.writeJSON(KEY_CHAT, []); tutorPage(); };
    if (tutorPending) { const q = tutorPending; tutorPending = null; sendTutor(q); }
  }

  function disableChat() {
    $("#chatIn").disabled = true;
    $("#chatSend").disabled = true;
    $$(".quick-q").forEach((b) => (b.disabled = true));
  }

  function renderChat(chat) {
    const box = $("#chat");
    if (!box) return;
    box.innerHTML = chat.length ? chat.map((m) => `<div class="msg ${m.role}">${m.role === "user" ? `<p>${esc(m.content).replace(/\n/g, "<br>")}</p>` : md(m.content)}</div>`).join("")
      : `<div class="msg assistant" data-hello><p>Привет! Я ${esc(pet.name)}, твой учитель. Спроси меня о любой теме, попроси объяснить ошибку или составить план.</p></div>`;
    box.scrollTop = box.scrollHeight;
  }

  async function sendTutor(text) {
    text = (text || "").trim();
    if (!text || tutorBusy || !$("#chat")) return;
    tutorBusy = true;
    const chat = Game.readJSON(KEY_CHAT, []);
    chat.push({ role: "user", content: text });
    Game.writeJSON(KEY_CHAT, chat.slice(-40));
    $("#chatIn").value = "";
    renderChat(chat);
    $("#chat").insertAdjacentHTML("beforeend", `<div class="msg assistant typing" id="typing"><span></span><span></span><span></span></div>`);
    $("#chat").scrollTop = $("#chat").scrollHeight;
    setPose($("#tutorPet"), "focus");
    $("#tutorSay").textContent = "Думаю…";
    try {
      const sp = Pets.SPECIES[pet.animal];
      const r = await Api.req("POST", "/api/tutor/chat", { messages: chat.slice(-16), context: progressContext(), pet_name: pet.name, species: sp.title });
      chat.push({ role: "assistant", content: r.reply, sig: r.sig });
      Game.writeJSON(KEY_CHAT, chat.slice(-40));
      if (r.kind === "ai" || !r.kind) Game.track({ tutor: 1 });   // пункт плана «Задать вопрос ИИ-учителю»
      if ($("#aiLeft")) $("#aiLeft").textContent = `осталось сегодня: ${r.ai_left}`;
      const calm = r.kind === "crisis" || r.kind === "abuse";     // грубость или тяжёлое сообщение: питомец не радуется
      setPose($("#tutorPet"), calm ? "idle" : "happy", 2500);
      if ($("#tutorSay")) $("#tutorSay").textContent = r.kind === "crisis" ? "Я рядом" : calm ? "Продолжим спокойно" : "Спрашивай ещё";
    } catch (e) {
      chat.push({ role: "assistant", content: "⚠ " + e.message });
      setPose($("#tutorPet"), "sad", 2500);
      if ($("#tutorSay")) $("#tutorSay").textContent = "Что-то сломалось";
    }
    tutorBusy = false;
    renderChat(chat);
  }

  /** Открыть учителя с готовым вопросом (кнопка «Спросить учителя» после ошибки). */
  function askTutor(question) {
    tutorPending = question;
    go("#/tutor");
  }

  // ---------- проверка эссе IELTS ----------
  async function checkEssayAI(kindName, task, text, out) {
    const h = Api.health() || await Api.checkServer();
    if (!h.ok) { out.innerHTML = serverMissing("Проверка эссе"); return; }
    if (!Api.auth()) { out.innerHTML = `<div class="empty">Чтобы ИИ проверил работу, <a href="#/account" style="color:var(--violet);font-weight:600">войди в аккаунт</a>.</div>`; return; }
    if (!h.ai) { out.innerHTML = `<div class="empty">Проверка ИИ пока не подключена. Загляни позже.</div>`; return; }
    out.innerHTML = `<div class="ai-wait"><span class="msg assistant typing"><span></span><span></span><span></span></span> Экзаменатор читает твою работу… (до минуты)</div>`;
    const prompt = task.chart ? `${task.text}\nДанные графика: ${JSON.stringify(task.chart)}` : task.text;
    try {
      const r = await Api.req("POST", "/api/tutor/essay", { kind: kindName, prompt, text });
      const band = (v) => (typeof v === "number" ? v.toFixed(1) : esc(v));
      out.innerHTML = `<div class="ai-result">
          <div class="ai-overall"><span>Примерный band</span><b>${band(r.overall)}</b></div>
          <div class="ai-crit">${(r.criteria || []).map((c) => `<div><span class="chip grad">${band(c.band)}</span><b>${esc(c.name)}</b><p>${esc(c.comment)}</p></div>`).join("")}</div>
          ${(r.strengths || []).length ? `<h4>Что получилось</h4><ul>${r.strengths.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
          ${(r.improve || []).length ? `<h4>Что улучшить</h4><ul>${r.improve.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
          ${(r.corrections || []).length ? `<h4>Исправления</h4><div class="ai-fix">${r.corrections.map((c) => `<div><s>${esc(c.wrong)}</s> → <b>${esc(c.right)}</b><span>${esc(c.why)}</span></div>`).join("")}</div>` : ""}
          <span class="hint">Это примерная оценка ИИ, а не официальный результат IELTS®.</span>
        </div>`;
      const d = ieltsData();
      d.lastFeedback = { date: Date.now(), overall: r.overall };
      ieltsSave(d);
    } catch (e) {
      out.innerHTML = `<div class="fb bad"><span class="ic">!</span><span class="sp">${esc(e.message)}</span></div>`;
    }
  }

  // ============================================================
  //  Админ: статистика сайта (видна только логинам из ADMIN_USERS в server/.env)
  // ============================================================
  const ROUTE_NAMES = { home: "Питомец", learn: "Учёба", quiz: "Вопросы", cards: "Карточки", review: "Повторение карточек",
    ielts: "IELTS®", tutor: "ИИ-учитель", focus: "Фокус", my: "Мои вопросы", new: "Выбор питомца", account: "Аккаунт", admin: "Админ" };

  async function adminPage() {
    view.innerHTML = `${pageTop("Статистика", "Кто зарегистрировался, кто возвращается и какими разделами пользуются. Видно только тебе")}
      <div id="adm"><div class="t white">Загружаю…</div></div>`;
    const h = Api.health() || await Api.checkServer();
    const box = $("#adm");
    if (!h.ok) { box.innerHTML = serverMissing("Статистика"); return; }
    if (!Api.auth()) { box.innerHTML = `<div class="t white"><a href="#/account">Войди в аккаунт</a> админа.</div>`; return; }
    let d;
    try { d = await Api.req("GET", "/api/admin/stats"); } catch (e) {
      box.innerHTML = `<div class="t white notice3"><h2 class="big">Нет доступа</h2><p class="soft">${esc(e.message)}. Чтобы стать админом, добавь в <code>server/.env</code> строку
        <code>ADMIN_USERS=${esc(Api.auth().username)}</code> и перезапусти сервер.</p></div>`;
      return;
    }
    if (!$("#adm")) return;
    const s = d.summary;
    const tile = (n, label, hint = "") => `<div class="t pale s3 adm-n"><b class="num huge">${n}</b><span>${label}</span><span class="soft">${hint}</span></div>`;
    const maxDay = Math.max(1, ...d.daily.map((x) => Math.max(x.active, x.new, x.ai)));
    const maxRoute = Math.max(1, ...d.routes.map((r) => r.count));
    const fmtDay = (iso) => { const [, m, dd] = iso.split("-"); return `${dd}.${m}`; };
    const ago = (iso) => {
      if (!iso) return "—";
      const diff = Math.round((new Date(new Date().toISOString().slice(0, 10)) - new Date(iso)) / 86400000);
      return diff <= 0 ? "сегодня" : diff === 1 ? "вчера" : `${diff} ${plural(diff, "день", "дня", "дней")} назад`;
    };
    box.innerHTML = `
      <div class="bento">
        ${tile(s.users, "всего аккаунтов", `+${s.new_week} за неделю`)}
        ${tile(s.active_today, "заходили сегодня")}
        ${tile(s.active_week, "активны за 7 дней", s.users ? Math.round((s.active_week / s.users) * 100) + "% от всех" : "")}
        ${tile(s.ai_week, "вопросов ИИ за неделю", `${s.ai_today} сегодня · ${(s.tokens_week / 1000).toFixed(1)}k токенов`)}
      
      <div class="t white s12">
        <div class="t-head"><h2>Последние 14 дней</h2>
          <div class="adm-legend"><span><i style="background:var(--brick)"></i>активные</span><span><i style="background:var(--mid)"></i>новые</span><span><i style="background:var(--adm3)"></i>вопросы ИИ</span></div></div>
        <div class="adm-chart">${d.daily.map((x) => `
          <div class="adm-day" title="${fmtDay(x.day)}: активных ${x.active}, новых ${x.new}, вопросов ИИ ${x.ai}">
            <div class="adm-bars">
              <i style="height:${(x.active / maxDay) * 100}%;background:var(--brick)"></i>
              <i style="height:${(x.new / maxDay) * 100}%;background:var(--mid)"></i>
              <i style="height:${(x.ai / maxDay) * 100}%;background:var(--adm3)"></i>
            </div><span>${fmtDay(x.day)}</span></div>`).join("")}</div>
      </div>
        <div class="t white s7">
          <h2>Популярные разделы за 7 дней</h2>
          ${d.routes.length ? d.routes.map((r) => `<div class="adm-route"><span>${esc(ROUTE_NAMES[r.route] || r.route)}</span>
            <div class="adm-rbar"><i style="width:${(r.count / maxRoute) * 100}%"></i></div><b>${r.count}</b></div>`).join("")
            : `<p class="muted">Пока нет данных.</p>`}
        </div>
        <div class="t pale s5">
          <h2>Как читать</h2>
          <ul class="adm-help">
            <li><b>Активны за 7 дней</b> — главный показатель интереса. Если люди возвращаются сами, сайт им нужен.</li>
            <li><b>Дней активности</b> у пользователя: 1 — зашёл и ушёл, 5+ — постоянный ученик.</li>
            <li><b>Вопросы ИИ</b> стоят денег. Точную сумму смотри в кабинете сервиса ИИ → Usage.</li>
            <li>Разделы считаются без имён: только сколько раз их открыли.</li>
          </ul>
        </div>

      <div class="t white s12">
        <div class="t-head"><h2>Пользователи</h2><span class="soft">${d.users.length}</span></div>
        <div class="adm-table">
          <div class="adm-row adm-th"><span>Логин</span><span>Питомец</span><span>Регистрация</span><span>Последний вход</span><span>Дней</span><span>Верных</span><span>ИИ</span></div>
          ${d.users.map((u) => `<div class="adm-row">
            <span><b>${esc(u.username)}</b></span>
            <span>${u.pet.name ? `${esc(u.pet.name)} <i>${esc((Pets.SPECIES[u.pet.animal] || {}).title || "")}</i>` : "—"}</span>
            <span>${new Date(u.created * 1000).toLocaleDateString("ru-RU")}</span>
            <span>${ago(u.last)}</span>
            <span>${u.days_active}</span>
            <span>${u.pet.correct || 0}</span>
            <span>${u.ai}</span></div>`).join("") || `<p class="muted">Ещё никто не зарегистрировался.</p>`}
        </div>
      </div>
      </div>
      <div class="row adm-go"><button class="btn btn-soft" id="admReload">Обновить</button></div>`;
    $("#admReload").onclick = adminPage;
  }

  // ============================================================
  //  Выбор питомца
  // ============================================================
  // черновик регистрации (пароль сюда не сохраняем)
  let wiz = { step: 1, s: null, user: "" };
  /** Новичок сейчас на шагах регистрации: питомец → цели → предметы → аккаунт (адрес #/new). */
  const onPick = () => !pet && location.hash === "#/new";

  /** Лендинг: его видит новичок по любому адресу, кроме регистрации, входа и конфиденциальности. */
  function landPage() {
    document.body.classList.add("on-land");
    document.body.classList.remove("np");
    Landing.mount(view, {
      auth: !!Api.auth(), animal: pick.animal,
      onPet: (id) => (pick.animal = id),
      onStart: (id) => { pick.animal = id; go("#/new"); },
      onLogin: () => { accMode = "login"; go("#/account"); },
    });
  }

  /** Верх шагов регистрации: сколько шагов пройдено, заголовок и пояснение. */
  function wizTop(step, title, sub, total = Api.auth() || (Api.health() && !Api.health().ok) ? 3 : 4) {
    return pageTop(title, sub).replace("<h1", `<div class="wiz3" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${step}" aria-label="Шаг ${step} из ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < step ? "on" : ""}"></i>`).join("")}</div><h1`);
  }

  /** Шаги регистрации после выбора питомца: цели → предметы → аккаунт. */
  async function wizardPage() {
    if (!wiz.s) wiz.s = newSurvey();
    const s = wiz.s;
    const h = Api.health() || await Api.checkServer();
    const needAcc = h.ok && !Api.auth();
    const total = needAcc ? 4 : 3;
    if (wiz.step > total) wiz.step = total;
    if (!onPick()) return;
    const last = wiz.step === total;
    const acc = `<form class="t white auth3" id="wizForm" autocomplete="on">
        <div class="field"><label for="aUser">Логин</label><input class="input" id="aUser" autocomplete="username" required minlength="3" maxlength="24" value="${esc(wiz.user)}"></div>
        <div class="field"><label for="aPass">Пароль</label><input class="input" id="aPass" type="password" autocomplete="new-password" required minlength="6" placeholder="минимум 6 символов"></div>
        <label class="age-ok"><input type="checkbox" id="aAge" required><span>Мне есть 18 лет или родитель (опекун) разрешил мне пользоваться сайтом и ИИ-учителем.</span></label>
        <a class="age-link" href="#/privacy">Конфиденциальность</a>
        <div class="auth-err" id="aErr" role="alert"></div>
      </form>`;
    const [title, text] = { 2: ["К чему готовимся?", "По твоим ответам питомец составит план на день"],
      3: ["Что тебе интересно?", "Выбери сколько хочешь. Если пока не знаешь, можно оставить пустым"],
      4: ["Последний шаг", "Придумай логин и пароль, чтобы прогресс открылся на другом устройстве"] }[wiz.step];
    view.innerHTML = `
      ${wizTop(wiz.step, title, text, total)}
      <div class="bento acc3">
        <section class="t hero3 s5 acc-pet"><div class="glow"></div><h2 class="big">Привет! Я ${esc(pick.name.trim())}</h2>${petPic(wiz.step === 4 ? "happy" : wiz.step === 3 ? "read" : "idle", "breathe")}</section>
        <div class="s7 stack">
          ${wiz.step === 2 ? surveyGoals(s) : wiz.step === 3 ? surveySubjects(s) : acc}
          <div class="setup-go">
            <button class="btn" id="wizNext" ${wiz.step === 4 ? `form="wizForm"` : `type="button"`}>${wiz.step === 4 ? "Создать аккаунт" : last ? "Завести питомца" : "Дальше"}</button>
            <button class="btn btn-soft" id="wizBack" type="button">Назад</button>
            ${wiz.step === 4 ? `<button class="btn btn-soft" id="wizGuest" type="button">Пока без аккаунта</button>` : ""}
            <span class="soft" id="setupHint" hidden>Выбери цель, чтобы продолжить.</span>
          </div>
        </div>
      </div>`;
    window.scrollTo(0, 0);
    const check = () => { if (wiz.step !== 2) return; $("#wizNext").disabled = !s.goals.length; $("#setupHint").hidden = !!s.goals.length; };
    if (wiz.step < 4) bindSurvey(s, check);
    check();
    $("#wizBack").onclick = () => { wiz.step -= 1; choosePage(); };
    /** Питомец и анкета — в хранилище браузера (при регистрации они сразу уйдут в аккаунт). */
    const create = () => { const p = Game.newPet(pick.name.trim(), pick.animal); saveSurvey(s); p.topic = learn.topic; p.level = learn.level; Game.savePet(p); return p; };
    const finish = (p) => {
      pet = p;
      const name = pick.name.trim();
      pick = { animal: pick.animal, name: "" };
      wiz = { step: 1, s: null, user: "" };
      confetti();
      go("#/");
      toast(`Привет, ${esc(name)}!`, "♥");
    };
    if (wiz.step === 4) {
      $("#aUser").oninput = (e) => (wiz.user = e.target.value);
      $("#wizGuest").onclick = () => finish(create());
      $("#wizForm").onsubmit = async (e) => {
        e.preventDefault();
        if ($("#wizNext").disabled) return;
        $("#aErr").textContent = "";
        $("#wizNext").disabled = true;
        const user = $("#aUser").value.trim(), pass = $("#aPass").value;
        const p = create();
        try {
          await Api.login(user, pass, true);
        } catch (err) {
          if (!Api.auth()) {          // аккаунт не создан — остаёмся на этом шаге
            localStorage.removeItem("petTeacher.pet");
            localStorage.removeItem("petTeacher.profile");
            if ($("#aErr")) { $("#aErr").textContent = err.message; $("#wizNext").disabled = false; }
            return;
          }                           // аккаунт создан, но прогресс не успел уйти — отправится сам через 10 секунд
        }
        finish(p);
      };
    } else {
      $("#wizNext").onclick = () => {
        if (wiz.step === 2 && !s.goals.length) return;
        if (last) return finish(create());
        wiz.step += 1;
        wizardPage();
      };
    }
  }

  function choosePage() {
    if (!pet && !onPick()) { landPage(); return; }
    if (!pet && wiz.step > 1) { if (pick.name.trim()) { wizardPage(); return; } wiz.step = 1; }
    if (pet && !pick.name) pick = { animal: pet.animal, name: "" };
    const swap = !!(pet && pet.swap);      // питомца этого вида больше нет: меняем только его, прогресс остаётся
    if (swap && !pick.name) pick.name = pet.name;
    view.innerHTML = `
      ${swap ? pageTop("Выбери нового друга", "Овечка, утёнок и ёжик ушли с сайта. Имя, уровень, монеты и одежда останутся") : pet ? pageTop("Новый питомец", "Выбери друга и дай ему имя") : wizTop(1, "С кем будешь учиться?", "Он будет расти вместе с твоими знаниями")}
      <div class="bento picks3">${Object.entries(Pets.SPECIES).map(([k, s]) => `
        <button type="button" class="t s4 pick3 ${k === pick.animal ? "latte" : "white"}" data-animal="${k}" aria-pressed="${k === pick.animal}">
          <b>${s.title}</b><span class="soft">${s.about}</span><div class="pet-box pic">${pic("idle", k, {})}</div></button>`).join("")}</div>
      <form class="t pale name3" id="nameForm">
        <div class="field"><label for="petName">Как его зовут</label><input class="input" id="petName" maxlength="20" placeholder="Например: Зефирка" value="${esc(pick.name)}" required></div>
        <button class="btn">${swap ? "Продолжить" : pet ? "Завести питомца" : "Дальше"}</button>
        ${pet && !swap ? `<a class="btn btn-soft" href="#/">Отмена</a>` : ""}
      </form>
      ${!pet && !Api.auth() ? `<p class="soft have3">Уже есть аккаунт? <a href="#/account">Войти</a></p>` : ""}`;

    $$(".pick3").forEach((b) => b.onclick = () => {
      pick.animal = b.dataset.animal;
      $$(".pick3").forEach((x) => { const on = x === b; x.classList.toggle("latte", on); x.classList.toggle("white", !on); x.setAttribute("aria-pressed", on); });
      bump(b.querySelector(".pet-box"), "hop");
    });
    $("#petName").oninput = (e) => (pick.name = e.target.value);
    $("#nameForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#petName").value.trim();
      if (!name) return;
      if (!pet) { pick.name = name; wiz.step = 2; wizardPage(); return; }     // новичок: дальше анкета и регистрация
      if (swap) {
        Object.assign(pet, { animal: pick.animal, name });
        delete pet.swap;
        Game.savePet(pet);
        pick = { animal: pick.animal, name: "" };
        confetti();
        go("#/");
        return;
      }
      if (!confirm(`Текущий питомец ${pet.name} будет заменён. Продолжить?`)) return;
      pet = Game.newPet(name, pick.animal);
      Game.savePet(pet);
      learn = { topic: pet.topic, level: pet.level };
      pick = { animal: pick.animal, name: "" };
      confetti();
      setup = null;
      go(Game.loadProfile() ? "#/" : "#/setup");      // новый ученик — сначала короткий опрос о целях
      toast(`Привет, ${esc(name)}!`, "♥");
    };
  }

  // ============================================================
  //  Тест уровня английского: по 4 вопроса A1…C1
  // ============================================================
  const TEST_LEVELS = ["A1", "A2", "B1", "B2", "C1"];
  let ltest = null;
  function testPage() {
    if (!ltest) {
      const bank = (window.QUESTIONS || []).filter((q) => q.topic === "Английский" && q.wrong.length === 3);
      const qs = TEST_LEVELS.flatMap((l) => bank.filter((q) => q.level === l).sort(() => Math.random() - 0.5).slice(0, 4));
      ltest = { qs, i: 0, right: {} };
    }
    const t = ltest;
    if (t.i >= t.qs.length) return testResult();
    const q = t.qs[t.i];
    const opts = [q.answer, ...q.wrong].sort(() => Math.random() - 0.5);
    view.innerHTML = `
      <div class="run"><span class="soft">Тест уровня</span>${bar((t.i / t.qs.length) * 100)}<b class="num">${t.i + 1}/${t.qs.length}</b></div>
      <div class="bento"><section class="t white s8 qz">
        <h1 class="q-text">${esc(q.question)}</h1>
        <div class="opts">${opts.map((o, i) => `<button class="opt" data-v="${esc(o)}"><span class="l">${"ABCD"[i]}</span><span>${esc(o)}</span></button>`).join("")}</div>
        <div class="row test-skip"><button class="btn btn-soft" id="tSkip">Не знаю</button></div>
      </section>
      <aside class="t s4 coach"><h2 class="big">Не угадывай</h2><p>Вопросы постепенно усложняются. Если не знаешь, нажми «Не знаю».</p>${petPic("read")}</aside></div>`;
    const next = (ok) => { if (ok) t.right[q.level] = (t.right[q.level] || 0) + 1; t.i++; testPage(); };
    $$(".opt").forEach((b) => b.onclick = () => next(b.dataset.v === q.answer));
    $("#tSkip").onclick = () => next(false);
  }
  function testResult() {
    const t = ltest;
    // уровень — последний, на котором 3 из 4 верно, и все уровни ниже тоже сданы
    let level = "A1", passed = 0;
    for (const l of TEST_LEVELS) { if ((t.right[l] || 0) >= 3) { level = l; passed++; } else break; }
    const nextL = passed === 0 ? "A1" : TEST_LEVELS[Math.min(passed, TEST_LEVELS.length - 1)];
    const first = !pet.placement;
    pet.placement = { level: passed ? level : "ниже A1", date: Date.now(), right: t.right };
    if (first) pet.coins = (pet.coins || 0) + 10;
    Game.savePet(pet);
    view.innerHTML = `
      ${pageTop("Тест уровня", "Английский, от A1 до C1")}
      <div class="bento">
        <section class="t hero3 plain s7"><div class="pet-win">${petPic("happy", "breathe")}</div><div class="h3-text">
          <h2 class="big">${passed ? `Твой уровень: ${level}` : "Начнём с основ"}</h2>
          <p>${passed ? `Советую заниматься на уровне <b>${nextL}</b>, там будет чему поучиться.` : "Сейчас лучше всего начать с уровня A1: там самые базовые слова и грамматика."}${first ? " За первый тест 10 монет." : ""}</p>
          <div class="pms"><button class="btn" id="tGo">Учить ${nextL}</button><button class="btn btn-soft" id="tAgain">Пройти ещё раз</button></div></div></section>
        <section class="t white s5"><h2>Верных ответов</h2><div class="rows">${TEST_LEVELS.map((l) => `<div class="row-item lv3"><b class="num">${l}</b>${bar(((t.right[l] || 0) / 4) * 100)}<span class="num">${t.right[l] || 0}/4</span></div>`).join("")}</div></section>
      </div>`;
    if (passed >= 2) confetti();
    $("#tGo").onclick = () => { learn = { topic: "Английский", level: nextL }; pet.topic = "Английский"; pet.level = nextL; Game.savePet(pet); quiz = null; ltest = null; go("#/quiz"); };
    $("#tAgain").onclick = () => { ltest = null; testPage(); };
    ltest = null;
    updateHeader("learn");
  }

  // ============================================================
  //  Классы: ученик вступает по коду, учитель видит прогресс
  // ============================================================
  let openClass = null;
  async function classPage() {
    view.innerHTML = `
      ${pageTop("Учимся вместе", "Учитель видит прогресс класса, ученики вступают по коду")}
      <div id="clBody"><div class="t white">Загружаю…</div></div>`;
    const body = $("#clBody");
    if (!Api.auth()) {
      body.innerHTML = `<div class="bento"><section class="t hero3 plain s12"><div class="pet-win">${petPic("happy", "breathe")}</div><div class="h3-text wide"><h2 class="big">Сначала войди в аккаунт</h2><p>Классы работают через сервер, поэтому нужен логин.</p>
        <a class="btn" href="#/account">Войти</a></div></section></div>`;
      return;
    }
    let data;
    try { data = await Api.req("GET", "/api/classes"); } catch (e) { body.innerHTML = `<div class="t white">${esc(e.message)}</div>`; return; }
    if (!$("#clBody")) return;
    body.innerHTML = `
      <div class="bento class3">
        <form class="t pale s6" id="joinForm"><h2 class="big">Я ученик</h2><p>Введи код, который дал учитель.</p>
          <div class="cl-form3"><div class="field"><label for="joinCode">Код класса</label><input class="input" id="joinCode" maxlength="10" placeholder="Например: K7PX2M" autocomplete="off" required></div><button class="btn">Вступить</button></div></form>
        <form class="t pale s6" id="newClass"><h2 class="big">Я учитель</h2><p>Создай класс и раздай ученикам код.</p>
          <div class="cl-form3"><div class="field"><label for="className">Название класса</label><input class="input" id="className" maxlength="40" placeholder="Например: 9 «А», английский" required></div><button class="btn">Создать</button></div></form>
        ${data.joined.map((c) => `<section class="t white s12" data-board="${c.id}">
          <div class="t-head"><div><h2 data-noi18n>${esc(c.name)}</h2><span class="soft">Учитель: ${esc(c.teacher)}</span></div>
            <button class="btn btn-soft btn-sm" data-leave="${c.id}">Выйти из класса</button></div>
          <div class="cl-board" id="board${c.id}"><span class="soft">Загружаю рейтинг…</span></div></section>`).join("")}
        ${data.teaching.map((c) => `<section class="t white s12">
          <div class="t-head cl-head3"><div><h2 data-noi18n>${esc(c.name)}</h2><span class="soft">Учеников: ${c.count}</span></div>
            <button type="button" class="code3" data-copy="${esc(c.code)}" title="Скопировать код"><span class="soft">Код</span><b class="num" data-noi18n>${esc(c.code)}</b></button>
            <button class="btn btn-sm ${openClass === c.id ? "btn-soft" : ""}" data-open="${c.id}">${openClass === c.id ? "Скрыть" : "Ученики"}</button></div>
          <div id="cl${c.id}"></div></section>`).join("")}
      </div>`;
    $("#joinForm").onsubmit = async (e) => {
      e.preventDefault();
      try { const r = await Api.req("POST", "/api/classes/join", { code: $("#joinCode").value }); toast(`Ты в классе «${esc(r.name)}»!`, "♥"); classPage(); }
      catch (err) { toast(esc(err.message), "!"); }
    };
    $("#newClass").onsubmit = async (e) => {
      e.preventDefault();
      try { const r = await Api.req("POST", "/api/classes", { name: $("#className").value }); openClass = r.id; toast(`Класс создан. Код: ${esc(r.code)}`, "★"); classPage(); }
      catch (err) { toast(esc(err.message), "!"); }
    };
    $$("[data-leave]").forEach((b) => b.onclick = async () => {
      if (!confirm("Выйти из класса?")) return;
      await Api.req("POST", `/api/classes/${b.dataset.leave}/leave`); classPage();
    });
    $$("[data-copy]").forEach((b) => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.copy); toast("Код скопирован", "✓"); });
    $$("[data-open]").forEach((b) => b.onclick = () => { openClass = openClass === +b.dataset.open ? null : +b.dataset.open; classPage(); });
    data.joined.forEach(async (c) => {
      try {
        const r = await Api.req("GET", `/api/classes/${c.id}/board`);
        const el = $(`#board${c.id}`);
        if (!el) return;
        const top = Math.max(1, ...r.board.map((x) => x.week_xp));
        el.innerHTML = `<p class="soft">Рейтинг недели, опыт за 7 дней</p><div class="rows">${r.board.map((x, i) => `<div class="row-item rank3 ${x.me ? "me" : ""}">
          <b class="num">${i + 1}</b><span class="ava">${x.animal && Pets.SPECIES[x.animal] ? pic("idle", x.animal, {}) : ""}</span>
          <span class="ri-t"><span><b data-noi18n>${esc(x.username)}</b>${x.me ? " <span>(ты)</span>" : ""}</span>${x.streak ? `<small>серия ${x.streak} ${plural(x.streak, "день", "дня", "дней")}</small>` : ""}</span>
          ${bar((x.week_xp / top) * 100)}<b class="rank-xp">${x.week_xp} XP</b></div>`).join("") || `<span class="soft">Пока никого.</span>`}</div>`;
      } catch (e) { /* класс удалён */ }
    });
    if (openClass && $(`#cl${openClass}`)) classDetail(openClass);
  }

  async function classDetail(id) {
    const box = $(`#cl${id}`);
    box.innerHTML = `<p class="muted">Загружаю учеников…</p>`;
    let d;
    try { d = await Api.req("GET", `/api/classes/${id}`); } catch (e) { box.innerHTML = `<p>${esc(e.message)}</p>`; return; }
    const ago = (day) => { if (!day) return "давно"; const n = Math.round((new Date(Game.isoDay()) - new Date(day)) / 86400000); return n <= 0 ? "сегодня" : n === 1 ? "вчера" : `${n} дн. назад`; };
    box.innerHTML = d.students.length ? `
      <div class="cl-table-wrap"><table class="cl-table">
        <thead><tr><th>Ученик</th><th>Питомец</th><th>За неделю</th><th>Точность</th><th>Дней из 7</th><th>Серия</th><th>Заходил</th><th>IELTS®</th><th>Тест</th><th></th></tr></thead>
        <tbody>${d.students.sort((a, b) => b.week_xp - a.week_xp).map((s) => `<tr>
          <td><b>${esc(s.username)}</b></td>
          <td>${s.pet ? `${esc(s.pet)} · ур. ${s.level}` : "—"}</td>
          <td>${s.week_xp} XP · ${s.week_answers} отв.</td>
          <td>${s.week_answers ? Math.round((s.week_correct / s.week_answers) * 100) + "%" : "—"}</td>
          <td><span class="cl-days">${s.week_days}/7</span></td>
          <td>${s.streak || "—"}</td>
          <td class="${s.last && ago(s.last) !== "сегодня" && ago(s.last) !== "вчера" ? "cl-warn" : ""}">${ago(s.last)}</td>
          <td>${s.ielts_done} зад.${s.mock ? ` · пробный ${esc(s.mock)}` : ""}</td>
          <td>${s.placement ? esc(s.placement) : "—"}</td>
          <td><button class="btn btn-ghost btn-sm" data-rm="${s.id}" title="Убрать из класса">✕</button></td></tr>`).join("")}</tbody>
      </table></div>
      <div class="row" style="margin-top:12px"><button class="btn btn-ghost btn-sm" id="delClass${id}">Удалить класс</button></div>`
      : `<p class="muted">Пока никто не вступил. Дай ученикам код <b>${esc(d.code)}</b> — пусть откроют раздел «Класс» и введут его.</p>
         <div class="row"><button class="btn btn-ghost btn-sm" id="delClass${id}">Удалить класс</button></div>`;
    $$("[data-rm]", box).forEach((b) => b.onclick = async () => {
      if (!confirm("Убрать ученика из класса?")) return;
      await Api.req("POST", `/api/classes/${id}/remove/${b.dataset.rm}`); classDetail(id);
    });
    $(`#delClass${id}`).onclick = async () => {
      if (!confirm(`Удалить класс «${d.name}»? Ученики останутся, но класс исчезнет.`)) return;
      await Api.req("POST", `/api/classes/${id}/delete`); openClass = null; classPage();
    };
  }

  // ============================================================
  //  Магазин: одёжки за монеты
  // ============================================================
  let tryOn = null;      // что примеряем (ещё не куплено)
  function shopPage() {
    const owned = pet.owned || [], wear = pet.wear || {}, coins = pet.coins || 0;
    const preview = Object.assign({}, wear, tryOn ? { [Pets.ITEMS[tryOn].slot]: tryOn } : {});
    const look = (pose, w) => pic(pose, pet.animal, w);
    const ti = tryOn && Pets.ITEMS[tryOn];
    view.innerHTML = `
      ${pageTop("Гардероб", "Нажми на вещь, чтобы примерить. На компьютере её можно перетащить")}
      <div class="bento shop3">
        <section class="t s5 stage3" id="stage">
          <div class="stage-top"><span class="coins3"><b class="num">${coins}</b> ${plural(coins, "монета", "монеты", "монет")}</span></div>
          <div class="pet-box pic stage-pet" id="shopPet">${look("idle", preview)}</div>
          ${ti ? `<div class="stage-buy"><span><b>${ti.title}</b><small>примерка</small></span><button class="btn btn-sm" data-buy="${tryOn}">Купить за ${ti.price}</button></div>` : ""}
        </section>
        <div class="s7 bento things">${Object.entries(Pets.ITEMS).map(([id, it]) => {
          const has = owned.includes(id), on = wear[it.slot] === id;
          return `<div class="t white s4 thing3 ${tryOn === id ? "try" : ""}" data-id="${id}">
            <button type="button" class="thing-pic" aria-label="Примерить: ${it.title}">${Wear.thumb(id)}</button>
            <div class="thing-n"><b>${it.title}</b><span class="soft">${has ? (on ? "надето" : "куплено") : it.price + " " + plural(it.price, "монета", "монеты", "монет")}</span></div>
            ${has ? `<button class="tab ${on ? "on" : ""}" data-wear="${id}">${on ? "Снять" : "Надеть"}</button>`
              : `<button class="tab buy" data-buy="${id}" ${coins < it.price ? "data-poor" : ""}>Купить</button>`}
          </div>`; }).join("")}
          <div class="t pale s4 thing3 earn"><h2>Где взять монеты</h2><p>Новый верный ответ +2. Задание IELTS® +5. Весь план на день +20.</p></div>
        </div>
      </div>`;
    const hop = () => bump($("#shopPet"), "hop");
    const tryIt = (id) => {
      if ((pet.owned || []).includes(id)) { if ((pet.wear || {})[Pets.ITEMS[id].slot] !== id) wearIt(id); return; }
      tryOn = tryOn === id ? null : id;
      shopPage(); hop();
      const r = $("#stage").getBoundingClientRect();
      if (r.bottom < 120 || r.top < 0) $("#stage").scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const wearIt = (id) => {
      Game.wearItem(pet, id);
      tryOn = null;
      Pets.setWear(pet.animal, pet.wear);
      shopPage(); hop();
      updateHeader("shop");
    };
    $$("[data-buy]").forEach((b) => b.onclick = () => {
      const r = Game.buyItem(pet, b.dataset.buy);
      if (!r.ok) { toast(r.text, "!"); return; }
      tryOn = null;
      Pets.setWear(pet.animal, pet.wear);
      confetti();
      toast(r.text, "✓");
      shopPage(); hop();
      updateHeader("shop");
    });
    $$("[data-wear]").forEach((b) => b.onclick = () => wearIt(b.dataset.wear));
    // вещь можно нажать или перетащить мышкой на питомца
    $$(".thing-pic").forEach((b) => {
      const id = b.parentElement.dataset.id, svg = b.firstElementChild;
      let from = null, moved = false;
      const over = (e) => { const r = $("#stage").getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
      const stop = () => { from = null; svg.style.transform = ""; b.parentElement.classList.remove("drag"); $("#stage").classList.remove("aim", "hit"); };
      b.onpointerdown = (e) => { moved = false; if (e.pointerType !== "mouse" || e.button) return; from = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); };
      b.onpointermove = (e) => {
        if (!from) return;
        const x = e.clientX - from[0], y = e.clientY - from[1];
        if (!moved && Math.hypot(x, y) < 6) return;
        moved = true;
        b.parentElement.classList.add("drag");
        svg.style.transform = `translate(${x}px, ${y}px) scale(1.2)`;
        $("#stage").classList.add("aim");
        $("#stage").classList.toggle("hit", over(e));
      };
      b.onpointerup = (e) => { const hit = moved && over(e); if (from) stop(); if (hit && tryOn !== id) tryIt(id); };
      b.onpointercancel = stop;
      b.ondragstart = () => false;
      b.onclick = () => { if (!moved) tryIt(id); };
    });
  }

  // ============================================================
  //  Конфиденциальность: что хранится и куда уходит
  // ============================================================
  function privacyPage() {
    const tile = (cls, title, body) => `<section class="t ${cls}"><h2 class="big">${title}</h2>${body}</section>`;
    view.innerHTML = `
      ${pageTop("Конфиденциальность", "Какие данные есть у Bilim Buddy, где они лежат и кто их видит")}
      <div class="bento priv3">
        ${tile("latte s4", "Без аккаунта", `<p>Весь прогресс (питомец, ответы, карточки, эссе) хранится только в твоём браузере и никуда не отправляется.
          Если очистить данные браузера, прогресс пропадёт — поэтому лучше завести аккаунт.</p>`)}
        ${tile("latte s4", "Чего не спрашиваем", `<p>Мы <b>не спрашиваем</b> почту, телефон, настоящее имя и возраст. Данные хранятся в облачной базе PostgreSQL (Neon), соединение защищено (HTTPS).</p>`)}
        ${tile("latte s4", "Удаление", `<p>В разделе <a href="#/account">«Аккаунт»</a> есть кнопка «Удалить аккаунт»: аккаунт и весь прогресс на сервере стираются сразу и навсегда.</p>`)}
        ${tile("white s12", "С аккаунтом", `<ul>
          <li><b>Логин и пароль.</b> Пароль хранится не сам, а в виде зашифрованного отпечатка (PBKDF2), узнать его по базе нельзя.</li>
          <li><b>Ответы анкеты</b>: цели, любимые предметы, что хочешь изучать и сколько времени в день. По ним составляется план, их видит и ИИ-учитель.</li>
          <li><b>Прогресс сайта</b> — чтобы он был одинаковым на телефоне и компьютере.</li>
          <li><b>Счётчики</b>: сколько вопросов задано ИИ за день и в какие дни ты заходил(а). Это нужно для лимитов и календаря.</li>
        </ul>`)}
        ${tile("white s6", "ИИ-учитель", `<p>Когда ты пишешь учителю или отправляешь эссе на проверку, текст вопроса, эссе и короткая сводка прогресса
          отправляются внешнему сервису ИИ (нейросети), чтобы он мог ответить. Не пиши учителю личные данные: адрес, телефон, пароли.</p>`)}
        ${tile("pale s6", "Если тебе нет 18 лет", `<p>Покажи эту страницу родителям или опекуну и пользуйся сайтом и ИИ-учителем с их разрешения. Если разрешения нет, не создавай аккаунт и не пиши учителю.</p>
        <p>Ответы ИИ могут быть неверными или неуместными. Если что-то смутило или напугало, закрой чат и расскажи взрослому.</p>`)}
        ${tile("white s6", "Где обрабатываются данные", `<p>Сайт, база данных и сервис ИИ работают на серверах за пределами Казахстана. Когда ты отвечаешь голосом, речь в текст превращает браузер: некоторые браузеры отправляют звук на серверы своего разработчика.</p>`)}
        ${tile("white s6", "Защита входа", `<p>После нескольких неверных паролей вход временно блокируется. Вход в аккаунт автоматически истекает через 60 дней.</p>`)}
      </div>`;
  }

  // ============================================================
  //  Сон (5 минут) и перерыв (2 минуты)
  // ============================================================
  const restFmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const BREAK_IDEAS = [
    { id: "breath", title: "Подышать", text: "Спокойное дыхание по квадрату: вдох, пауза, выдох." },
    { id: "stretch", title: "Разминка", text: "Шесть простых движений для шеи, плеч и глаз." },
    { id: "pairs", title: "Найди пару", text: "Мини-игра: соедини английские слова с переводом." },
    { id: "pet", title: "Погладить питомца", text: "Нажимай на питомца — ему приятно, а тебе весело." },
  ];
  const STRETCH = [
    ["Плечи", "Подними плечи к ушам, задержи на 3 секунды и опусти. Повтори 5 раз."],
    ["Шея", "Медленно наклони голову к правому плечу, потом к левому. По 3 раза."],
    ["Глаза", "Посмотри вдаль, в окно, на 20 секунд. Потом поморгай."],
    ["Спина", "Сцепи руки в замок и потянись вверх, как будто ты выше на 5 см."],
    ["Кисти", "Покрути кистями рук в одну и в другую сторону по 10 раз."],
    ["Вода", "Выпей пару глотков воды. Мозгу нужна вода, чтобы хорошо работать."],
  ];
  const PAIR_WORDS = [["apple", "яблоко"], ["window", "окно"], ["tired", "уставший"], ["journey", "поездка"], ["neighbour", "сосед"],
    ["early", "рано"], ["kitchen", "кухня"], ["borrow", "одалживать"], ["weather", "погода"], ["reliable", "надёжный"], ["achieve", "достигать"], ["despite", "несмотря на"]];
  let restIdea = "breath";

  /** Каждую секунду: проверяем, не закончился ли отдых. */
  function restTick() {
    const st = Game.restState(pet);
    const chip = $("#restChip");
    if (chip) {
      chip.classList.toggle("on", !!st);
      if (st) chip.querySelector("span").textContent = (st.kind === "sleep" ? "☾ " : "♪ ") + restFmt(st.left);
    }
    if (!st) return;
    if (st.left <= 0) {
      const r = Game.finishRest(pet);
      Timer.chime();
      toast(r.text, r.kind === "sleep" ? "☀" : "♪");
      if (currentRoute() === "rest") go("#/");
      else if (currentRoute() === "home") render();
      else updateHeader(currentRoute());
      return;
    }
    if ($("#restLeft")) {
      $("#restLeft").textContent = restFmt(st.left);
      $("#restBar").style.width = st.part * 100 + "%";
    }
  }
  setInterval(restTick, 1000);

  function restPage() {
    const st = Game.restState(pet);
    if (!st) { location.replace("#/"); return; }
    const sleep = st.kind === "sleep";
    view.innerHTML = `
      ${pageTop("Отдых", sleep ? "Питомец тоже устаёт" : "Две минуты без учёбы")}
      <div class="bento rest3">
        <section class="t ${sleep ? "pale s7" : "latte s5"} rest-tile">
          <div class="t-head"><div><span class="soft">${sleep ? "Тихий час" : "Перерыв"}</span><h2 class="big">${sleep ? `Тсс, ${esc(pet.name)} спит` : `${esc(pet.name)} отдыхает`}</h2></div><b class="num" id="restLeft">${restFmt(st.left)}</b></div>
          <span class="bar"><i id="restBar" style="width:${st.part * 100}%"></i></span>
          ${petPic(sleep ? "asleep" : "idle", "breathe", "restPet")}
          <button class="btn" id="restStop">${sleep ? "Разбудить" : "Закончить перерыв"}</button>
        </section>
        ${sleep ? `<div class="s5 stack">
          <section class="t white"><h2>Пока питомец спит</h2><p class="soft rest-p">Раздел «Учёба» закрыт. Когда сон закончится, энергия вырастет на 4. Можно разбудить раньше, но тогда сил прибавится меньше.</p></section>
          <section class="t white"><h2>А пока можно</h2><div class="rows rest-go">
            <a class="row-item" href="#/cards"><span class="ri-t">Повторить карточки</span>${ARROW}</a>
            <a class="row-item" href="#/ielts"><span class="ri-t">Позаниматься IELTS®</span>${ARROW}</a>
            <a class="row-item" href="#/focus"><span class="ri-t">Поставить фокус-таймер</span>${ARROW}</a></div></section>
        </div>` : `<section class="t white s7 ideas3"><h2>Чем заняться в перерыве</h2>
          <div class="tabs" id="ideaTabs">${BREAK_IDEAS.map((x) => `<button class="tab ${x.id === restIdea ? "on" : ""}" data-id="${x.id}">${x.title}</button>`).join("")}</div>
          <div class="idea-box" id="ideaBox"></div></section>
        <section class="t pale s12 dice3">
          <div><h2 class="big">Кубик перерыва</h2><p id="diceTxt" aria-live="polite">Не знаешь, чем заняться? Пусть решит кубик.</p><button class="btn" id="diceGo">Бросить кубик</button></div>
          <div class="cube-box" id="cubeBox" aria-hidden="true"><div class="cube-tilt"><div class="cube" id="cube">${DICE.map(([t], i) => `<span class="f f${i}">${t}</span>`).join("")}</div></div></div>
        </section>`}
      </div>`;

    $("#restStop").onclick = () => {
      const r = Game.finishRest(pet);
      if (r) toast(r.text, sleep ? "☀" : "♪");
      go("#/");
    };
    $("#restPet").onclick = () => petLove();
    if (!sleep) {
      $$("#ideaTabs button").forEach((b) => (b.onclick = () => { restIdea = b.dataset.id; $$("#ideaTabs button").forEach((x) => x.classList.toggle("on", x === b)); drawIdea(); }));
      drawIdea();
      bindDice();
    }
  }

  // Кубик перерыва: идея из Fancy Components (github.com/danielpetho/fancy), MIT License, © 2024 Daniel Petho
  const DICE = [["Потянись", "Потянись вверх, как будто достаёшь до потолка."], ["Вода", "Выпей стакан воды."], ["Окно", "Посмотри в окно вдаль."],
    ["Пройдись", "Пройдись по комнате."], ["Воздух", "Открой окно и подыши."], ["Обними", "Погладь питомца: он ждёт."]];
  function bindDice() {
    const box = $("#cubeBox"), cube = $("#cube"), F = [[0, 0], [0, -90], [0, 180], [0, 90], [-90, 0], [90, 0]];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rx = 0, ry = 0, last = -1, g = null, t = 0;
    const put = () => (cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`);
    const roll = () => {
      let k = Math.floor(Math.random() * 6);
      if (k === last) k = (k + 1) % 6;
      last = k;
      const turn = calm ? 0 : 2;
      cube.style.transition = calm ? "none" : "transform 1.4s cubic-bezier(.15,.75,.2,1)";
      rx = (Math.round(rx / 360) + turn) * 360 + F[k][0];
      ry = (Math.round(ry / 360) + turn) * 360 + F[k][1];
      put();
      $("#diceTxt").textContent = "Кубик крутится…";
      clearTimeout(t);
      t = setTimeout(() => { if ($("#diceTxt")) $("#diceTxt").textContent = DICE[k][1]; }, calm ? 0 : 1300);
    };
    $("#diceGo").onclick = roll;
    box.onpointerdown = (e) => { g = { x: e.clientX, y: e.clientY, rx, ry }; box.setPointerCapture(e.pointerId); cube.style.transition = "none"; };
    box.onpointermove = (e) => { if (!g) return; ry = g.ry + (e.clientX - g.x) * 0.7; rx = g.rx - (e.clientY - g.y) * 0.7; put(); };
    box.onpointerup = box.onpointercancel = () => { if (g) { g = null; roll(); } };
    cleanup.push(() => clearTimeout(t));
  }

  function petLove() {
    const box = $("#restPet");
    if (!box) return;
    bump(box, "jump");
    const h = document.createElement("span");
    h.className = "love";
    h.textContent = "♥";
    h.style.left = 30 + Math.random() * 40 + "%";
    box.appendChild(h);
    setTimeout(() => h.remove(), 1200);
    const c = $("#loveCount");
    if (c) c.textContent = +c.textContent + 1;
  }

  function drawIdea() {
    const box = $("#ideaBox");
    if (!box) return;
    clearInterval(box._t);
    if (restIdea === "breath") {
      box.innerHTML = `<div class="breath"><div class="breath-ball" id="breathBall"></div><p id="breathTxt">Вдох…</p>
        <p class="muted">4 секунды вдох · 4 секунды пауза · 4 секунды выдох · 4 секунды пауза</p></div>`;
      const steps = ["Вдох…", "Задержи дыхание", "Выдох…", "Пауза"];
      let i = 0;
      const step = () => { const t = $("#breathTxt"); if (!t) return clearInterval(box._t); t.textContent = steps[i % 4]; $("#breathBall").className = "breath-ball s" + (i % 4); i++; };
      step();
      box._t = setInterval(step, 4000);
    } else if (restIdea === "stretch") {
      let i = 0;
      const draw = () => {
        const [t, d] = STRETCH[i];
        box.innerHTML = `<div class="stretch"><span class="chip">${i + 1} из ${STRETCH.length}</span><h3>${t}</h3><p>${d}</p>
          <button class="btn btn-sm" id="stretchNext">${i < STRETCH.length - 1 ? "Готово, дальше" : "Начать сначала"}</button></div>`;
        $("#stretchNext").onclick = () => { i = (i + 1) % STRETCH.length; draw(); };
      };
      draw();
    } else if (restIdea === "pairs") {
      const words = PAIR_WORDS.slice().sort(() => Math.random() - 0.5).slice(0, 6);
      const cards = words.flatMap(([en, ru], k) => [{ k, t: en }, { k, t: ru }]).sort(() => Math.random() - 0.5);
      box.innerHTML = `<div class="pairs">${cards.map((c, i) => `<button class="pair" data-i="${i}">${esc(c.t)}</button>`).join("")}</div>
        <p class="muted" id="pairsMsg">Нажми на слово, а потом на его перевод.</p>`;
      let first = null, found = 0;
      $$(".pair", box).forEach((b) => (b.onclick = () => {
        if (b.classList.contains("ok") || b === first) return;
        if (!first) { first = b; b.classList.add("sel"); return; }
        const a = cards[first.dataset.i], c = cards[b.dataset.i];
        if (a.k === c.k) {
          first.classList.replace("sel", "ok"); b.classList.add("ok"); found++;
          if (found === words.length) { $("#pairsMsg").innerHTML = `Все пары найдены! <button class="btn btn-sm btn-ghost" id="pairsAgain">Ещё раз</button>`; $("#pairsAgain").onclick = drawIdea; }
        } else {
          const f = first; b.classList.add("bad"); f.classList.add("bad");
          setTimeout(() => { b.classList.remove("bad"); f.classList.remove("bad", "sel"); }, 600);
        }
        first = null;
      }));
    } else {
      box.innerHTML = `<div class="stretch"><h3>Погладь питомца</h3><p>Нажимай на ${esc(pet.name)} вверху страницы — будут сердечки.</p>
        <p class="love-total">♥ <b id="loveCount">0</b></p><button class="btn btn-sm" id="loveBtn">Погладить</button></div>`;
      $("#loveBtn").onclick = () => { petLove(); $("#restPet").scrollIntoView({ behavior: "smooth", block: "center" }); };
    }
  }

  // ============================================================
  //  Опрос: к чему готовится ученик → свой план на день
  // ============================================================
  const IELTS_SKILLS = ["Listening", "Reading", "Writing", "Speaking"];
  const BRAIN_FOCUS = [["school", "Подтянуть оценки в школе"], ["olymp", "Олимпиады"], ["fun", "Просто интересно"]];
  let setup = null;

  /** Строка для ИИ-учителя: к чему готовится ученик. */
  function profileLine() {
    const p = Game.loadProfile();
    if (!p || !p.goal) return "Цель ученика пока не указана.";
    const parts = [`Цели ученика: ${p.goals.map((g) => Game.GOALS[g].title).join(", ")}`];
    if (p.fav.length) parts.push(`любимые предметы: ${p.fav.join(", ")}`);
    if (p.want.length) parts.push(`хочет изучать: ${p.want.join(", ")}`);
    if (p.goals.includes("sat") && p.focus && p.focus.sat) parts.push(`в SAT® упор на: ${Game.SAT_FOCUS[p.focus.sat] || "оба раздела"}`);
    if (p.goals.includes("ielts") && p.focus && p.focus.ielts && p.focus.ielts.length) parts.push(`в IELTS® подтянуть: ${p.focus.ielts.join(", ")}`);
    if (p.goals.includes("brain") && p.focus && p.focus.brain) parts.push(`зачем: ${(BRAIN_FOCUS.find((b) => b[0] === p.focus.brain) || [, ""])[1]}`);
    parts.push(`время в день: ${Game.PACE[p.pace || "normal"].title}`);
    return parts.join("; ") + ".";
  }

  const newSurvey = (p = {}) => ({ goals: (p.goals || []).slice(), fav: (p.fav || []).slice(), want: (p.want || []).slice(),
    focus: Object.assign({ sat: "both", ielts: [], brain: "" }, p.focus), pace: p.pace || "normal", fresh: !(p.goals || []).length });
  const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : list.concat(x));

  function surveyFocus(s) {
    const tabs = (id, list, on) => `<div class="tabs" id="${id}">${list.map(([k, n]) => `<button type="button" class="tab ${on(k) ? "sel" : ""}" data-v="${k}">${n}</button>`).join("")}</div>`;
    return `${s.goals.includes("sat") ? `<section class="t white ask3"><h2>На что упор в SAT®</h2>${tabs("satFocus", [["rw", "Reading and Writing"], ["m", "Math"], ["both", "Поровну"]], (k) => s.focus.sat === k)}</section>` : ""}
      ${s.goals.includes("ielts") ? `<section class="t white ask3"><h2>Что подтянуть в IELTS®</h2>${tabs("ieltsFocus", IELTS_SKILLS.map((k) => [k, k]), (k) => s.focus.ielts.includes(k))}</section>` : ""}
      ${s.goals.includes("brain") ? `<section class="t white ask3"><h2>Зачем учишься</h2>${tabs("brainFocus", BRAIN_FOCUS, (k) => s.focus.brain === k)}</section>` : ""}`;
  }
  function surveyGoals(s) {
    return `<div class="goals3">
        ${Object.entries(Game.GOALS).map(([k, g]) => `<button type="button" class="t goal ${s.goals.includes(k) ? "sel" : ""}" data-goal="${k}" aria-pressed="${s.goals.includes(k)}">
          <span class="tick">${TICK}</span><b>${g.title}</b><span class="soft">${g.about}</span></button>`).join("")}
      </div>
      <p class="soft fine">Можно выбрать несколько. От этого зависит план на день.</p>
      <div id="focusBox" class="stack">${surveyFocus(s)}</div>`;
  }
  function surveySubjects(s) {
    const chips = (id, list) => `<div class="tabs" id="${id}">
        ${Object.keys(Game.TOPICS).map((x) => `<button type="button" class="tab ${list.includes(x) ? "sel" : ""}" data-subj="${esc(x)}" aria-pressed="${list.includes(x)}">${esc(x)}</button>`).join("")}</div>`;
    return `<section class="t white ask3"><h2>Любимые предметы</h2><p class="soft">Они будут в плане по очереди, каждый день следующий.</p>${chips("favPick", s.fav)}</section>
      <section class="t white ask3"><h2>Что хочется изучать</h2><p class="soft">Предметы, которые хочется подтянуть или начать с нуля.</p>${chips("wantPick", s.want)}</section>
      <section class="t white ask3"><h2>Сколько времени в день</h2><p class="soft">От этого зависит, сколько заданий будет в плане.</p>
      <div class="tabs" id="pacePick">
        ${Object.entries(Game.PACE).map(([k, p]) => `<button type="button" data-v="${k}" class="tab ${s.pace === k ? "sel" : ""}">${p.title}</button>`).join("")}
      </div></section>
      <p class="soft fine">Это только для плана на день: все остальные разделы всегда открыты.</p>`;
  }
  /** Нажатия в анкете. onGoals — вызвать, когда изменились цели (включить или выключить кнопку «Дальше»). */
  function bindSurvey(s, onGoals) {
    const one = (box, set) => $$(`${box} [data-v]`).forEach((b) => b.onclick = () => { set(b.dataset.v); $$(`${box} [data-v]`).forEach((x) => x.classList.toggle("sel", x === b)); });
    const many = (box, key, get, set) => $$(`${box} [data-${key}]`).forEach((b) => b.onclick = () => {
      set(toggle(get(), b.dataset[key]));
      b.classList.toggle("sel", get().includes(b.dataset[key]));
      b.setAttribute("aria-pressed", get().includes(b.dataset[key]));
    });
    const focus = () => {
      one("#satFocus", (v) => (s.focus.sat = v));
      many("#ieltsFocus", "v", () => s.focus.ielts, (l) => (s.focus.ielts = l));
      one("#brainFocus", (v) => (s.focus.brain = v));
    };
    $$(".goal").forEach((b) => b.onclick = () => {
      s.goals = Object.keys(Game.GOALS).filter((g) => toggle(s.goals, b.dataset.goal).includes(g));
      b.classList.toggle("sel", s.goals.includes(b.dataset.goal));
      b.setAttribute("aria-pressed", s.goals.includes(b.dataset.goal));
      $("#focusBox").innerHTML = surveyFocus(s);
      focus();
      if (onGoals) onGoals();
    });
    focus();
    many("#favPick", "subj", () => s.fav, (l) => (s.fav = l));
    many("#wantPick", "subj", () => s.want, (l) => (s.want = l));
    one("#pacePick", (v) => (s.pace = v));
  }
  /** Сохранить анкету и открыть учёбу на нужном предмете. */
  function saveSurvey(s) {
    Game.saveProfile({ goals: s.goals, fav: s.fav, want: s.want, focus: s.focus, pace: s.pace, at: Date.now() });
    const topic = s.goals.includes("sat") || s.goals.includes("ielts") ? "Английский" : s.fav[0] || s.want[0];
    if (topic && Game.TOPICS[topic]) learn = { topic, level: Game.TOPICS[topic][0] };
    if (s.goals.includes("sat")) sat.tab = s.focus.sat === "m" ? "m" : "rw";
  }

  function setupPage() {
    if (!setup) setup = newSurvey(Game.loadProfile() || {});
    const s = setup;
    view.innerHTML = `
      ${pageTop("К чему готовимся?", "План на день подстроится под ответы. Поменять их можно в любой момент")}
      <div class="bento acc3">
        <section class="t hero3 s5 acc-pet"><div class="glow"></div><h2 class="big">Составим план вместе</h2>${petPic("read", "breathe")}</section>
        <div class="s7 stack">
          ${surveyGoals(s)}
          ${surveySubjects(s)}
          <div class="setup-go">
            <button class="btn" id="setupSave">${s.fresh ? "Составить план" : "Сохранить"}</button>
            ${s.fresh ? `<button class="btn btn-soft" id="setupSkip">Пропустить</button>` : ""}
            <span class="soft" id="setupHint">Выбери цель, чтобы продолжить.</span>
          </div>
        </div>
      </div>`;
    const check = () => { $("#setupSave").disabled = !s.goals.length; $("#setupHint").hidden = !!s.goals.length; };
    bindSurvey(s, check);
    check();
    $("#setupSave").onclick = () => {
      if (!s.goals.length) return;
      saveSurvey(s);
      const fresh = s.fresh;
      setup = null;
      go("#/");
      toast(fresh ? "План на день составлен под твою цель!" : "Цели сохранены, план обновлён", "✓");
    };
    if ($("#setupSkip")) $("#setupSkip").onclick = () => { setup = null; go("#/"); };
  }

  // ============================================================
  //  Мини-подготовка к SAT: тренировка по темам и мини-пробник
  // ============================================================
  let sat = { tab: "rw", domain: "all", warm: false, cur: null, answered: false, mock: null };
  const LETTERS = ["A", "B", "C", "D"];

  /** Все задания SAT: наши + те, что составил ИИ. */
  function satPool() {
    const ai = Game.loadSat().ai || [];
    return (window.SAT ? window.SAT.Q : []).concat(ai);
  }
  function satProgress(section, domain, warm) {
    const s = Game.loadSat();
    const list = satPool().filter((q) => q.s === section && (!domain || domain === "all" || q.d === domain) && (warm === undefined || !!q.warm === warm));
    return { solved: list.filter((q) => s.solved[q.id]).length, total: list.length };
  }
  /** Перемешать варианты (чтобы правильный не стоял всегда на одном месте). Числа — по возрастанию, как на SAT. */
  function satShuffle(q) {
    if (!Array.isArray(q.o)) return q;
    const num = (s) => parseFloat(String(s).replace(/[$,%°\s]/g, "").replace("−", "-"));
    let idx = [0, 1, 2, 3];
    if (q.o.every((x) => /^[\s$−\-\d.,%°]+$/.test(x) && !isNaN(num(x)))) idx.sort((i, j) => num(q.o[i]) - num(q.o[j]));
    else for (let j = 3; j > 0; j--) { const k = Math.floor(Math.random() * (j + 1)); [idx[j], idx[k]] = [idx[k], idx[j]]; }
    return Object.assign({}, q, { o: idx.map((i) => q.o[i]), a: idx.indexOf(q.a) });
  }
  function pickSatQuestion() { const q = pickSatRaw(); return q ? satShuffle(q) : q; }
  function pickSatRaw() {
    const s = Game.loadSat();
    const list = satPool().filter((q) => q.s === sat.tab && (sat.domain === "all" || q.d === sat.domain) && !!q.warm === sat.warm);
    const fresh = list.filter((q) => !s.solved[q.id] && (!sat.cur || q.id !== sat.cur.id));
    const from = fresh.length ? fresh : list.filter((q) => !sat.cur || q.id !== sat.cur.id);
    return from.length ? from[Math.floor(Math.random() * from.length)] : list[0];
  }
  const satText = (t) => esc(t).replace(/&lt;(\/?)u&gt;/g, "<$1u>").replace(/\n/g, "<br>");
  const satAnswerOk = (q, v) => {
    if (Array.isArray(q.o)) return v === q.a;
    const t = String(v).trim().replace("−", "-").replace(",", ".").replace(/\s+/g, "");
    const fr = t.match(/^(-?\d+)\/(\d+)$/);            // дробь 3/4 — тоже число
    if (fr && +fr[2]) return (q.acc || [q.a]).some((x) => Math.abs(+x - fr[1] / fr[2]) < 1e-9);
    return (q.acc || [q.a]).some((x) => x === t || (!isNaN(+x) && !isNaN(+t) && t !== "" && Math.abs(+x - +t) < 1e-9));
  };

  function satPage() {
    const p = Game.loadProfile();
    if (!sat.cur && p && p.focus && p.focus.sat === "m" && !sat.touched) sat.tab = "m";
    const D = window.SAT.DOMAINS, sec = sat.tab === "mock" ? "" : sat.tab;
    const last = (Game.loadSat().mocks || []).slice(-1)[0];
    view.innerHTML = `
      ${examTop("sat", "Тренировка к&nbsp;SAT®", "Решать", `<h2>Примерный балл</h2>
          ${last ? `<b class="num huge">${last.total}</b><div class="parts3"><span>Math <b>${last.m}</b></span><span>R&amp;W <b>${last.rw}</b></span></div>` : `<p class="soft">Появится после мини-пробника. Он короче настоящего экзамена.</p>`}
          <button class="btn btn-soft" data-tab="mock">Пробный экзамен</button>`)}
      <div class="tabs work-tabs" id="satTabs">${[["rw", "Reading and Writing"], ["m", "Math"], ["mock", "Пробный экзамен"]].map(([k, n]) => `<button data-tab="${k}" class="tab ${sat.tab === k ? "on" : ""}">${n}</button>`).join("")}</div>
      ${sec ? `<div class="bento skills3" id="satDomains"></div>` : ""}
      <div class="bento work3">
        <section class="t white s8 work" id="satMain"></section>
        <aside class="s4 stack work-side">
          ${sec ? `<div class="t pale"><h2>Подсказка</h2><p>${sec === "rw" ? "На экзамене к каждому короткому тексту — один вопрос. Читай вопрос первым, потом текст." : "Часть задач — с вводом ответа: дроби можно писать как 3/4 или 0.75."}</p></div>`
          : `<div class="t pale"><h2>Как устроен экзамен SAT®</h2>
            <ul class="side-list">
              <li>Reading and Writing: 54 вопроса, 64 минуты.</li>
              <li>Math: 44 вопроса, 70 минут, калькулятор разрешён.</li>
              <li>Каждая часть — из двух модулей; второй модуль сложнее или легче в зависимости от первого.</li>
              <li>Итог — от 400 до 1600 баллов (по 200–800 за часть).</li>
            </ul></div>`}
          <div class="t white"><h2>Об этих заданиях</h2>
            <p class="soft">Все задания написаны для Bilim Buddy, вопросов College Board здесь нет. Балл примерный. Официальная подготовка — в приложении Bluebook и на Khan Academy.</p></div>
        </aside>
      </div>`;
    $$("[data-tab]").forEach((b) => b.onclick = () => {
      if (sat.mock && sat.mock.phase === "run" && !confirm("Выйти из пробника? Ответы не сохранятся.")) return;
      sat.tab = b.dataset.tab; sat.touched = true; sat.domain = "all"; sat.cur = null; sat.mock = null;
      const y = window.scrollY; satPage(); window.scrollTo(0, y); toWork(sat.tab === "mock" ? ".work3" : "#satTabs");
    });
    $("#exGo").onclick = () => { if (sat.tab === "mock" && !sat.mock) { sat.tab = "rw"; sat.cur = null; satPage(); } toWork(".work3"); };
    if (sat.tab === "mock") satMockView(); else satPracticeView();
  }

  function satQuestionHTML(q, i, opts = {}) {
    const passage = q.p ? `<div class="sat-passage">${satText(q.p)}</div>` : "";
    const body = Array.isArray(q.o)
      ? `<div class="sat-opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}" style="--i:${k}" ${opts.disabled ? "disabled" : ""}><span class="l">${LETTERS[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>`
      : `<div class="sat-grid"><input class="input sat-in" id="satIn${i}" inputmode="decimal" autocomplete="off" placeholder="Твой ответ" value="${esc(opts.value || "")}" ${opts.disabled ? "disabled" : ""}>
          ${opts.noCheck ? "" : `<button class="btn btn-sm" id="satCheck">Проверить</button>`}</div>`;
    return `${passage}<div class="sat-q">${esc(q.q)}</div>${body}`;
  }

  /** Плитки тем раздела: сколько решено. Нажатие выбирает тему, повторное — возвращает все. */
  function satDomains() {
    const box = $("#satDomains");
    if (!box) return;
    box.innerHTML = Object.entries(window.SAT.DOMAINS[sat.tab]).map(([k, d]) => {
      const pr = satProgress(sat.tab, k), pct = pr.total ? Math.round((pr.solved / pr.total) * 100) : 0, on = sat.domain === k;
      return `<button type="button" class="t s3 skill ${on ? "latte" : "white"}" data-d="${k}" aria-pressed="${on}"><b data-noi18n>${d.title}</b><span class="soft">${d.ru}</span>
        <span class="subj-n"><b class="num">${pct}%</b><span>${pr.solved} из ${pr.total}</span></span>${bar(pct)}</button>`;
    }).join("");
    $$("[data-d]", box).forEach((b) => b.onclick = () => { sat.domain = sat.domain === b.dataset.d ? "all" : b.dataset.d; sat.cur = null; satPracticeView(); toWork(".work3"); });
  }

  function satPracticeView() {
    const D = window.SAT.DOMAINS[sat.tab];
    if (!sat.cur || sat.cur.s !== sat.tab) { sat.cur = pickSatQuestion(); sat.answered = false; }
    const q = sat.cur;
    satDomains();
    $("#satMain").innerHTML = `
      <div class="qz-top">
        <div class="seg3" id="satLevel"><button data-w="0" class="${sat.warm ? "" : "on"}">Уровень экзамена</button><button data-w="1" class="${sat.warm ? "on" : ""}">Разминка</button></div>
        <span class="sp"></span>
        ${sat.domain === "all" ? "" : `<button class="btn btn-soft btn-sm" id="satAll">Все темы</button>`}
      </div>
      <div class="qz-top"><span class="tag" data-noi18n>${esc(D[q.d].title)}</span><span class="tag lite">${["Легко", "Средне", "Сложно"][(q.diff || 1) - 1] || "Средне"}</span>${q.ai ? `<span class="tag lite">от ИИ</span>` : ""}</div>
      <div class="sat-body">${satQuestionHTML(q, 0)}</div>
      <div id="fb"></div>
      <div class="row sat-actions">
        <button class="btn btn-soft btn-sm" id="satSkip">Другой вопрос</button>
        <button class="btn btn-soft btn-sm" id="satAI">Ещё задания от ИИ</button>
      </div>`;
    $$("#satLevel button").forEach((b) => b.onclick = () => { sat.warm = b.dataset.w === "1"; sat.cur = null; satPracticeView(); });
    if ($("#satAll")) $("#satAll").onclick = () => { sat.domain = "all"; sat.cur = null; satPracticeView(); };
    $("#satSkip").onclick = () => { sat.cur = pickSatQuestion(); sat.answered = false; satPracticeView(); };
    $("#satAI").onclick = () => satMoreAI($("#satAI"));
    const done = (ok, chosen) => { satShowResult(q, ok, chosen); satDomains(); };
    if (Array.isArray(q.o)) $$(".sat-opts .opt").forEach((b) => b.onclick = () => { if (!sat.answered) done(+b.dataset.k === q.a, +b.dataset.k); });
    else {
      const check = () => { const v = $("#satIn0").value; if (!v.trim()) { $("#satIn0").focus(); return; } if (!sat.answered) done(satAnswerOk(q, v), v); };
      $("#satCheck").onclick = check;
      $("#satIn0").onkeydown = (e) => { if (e.key === "Enter") check(); };
    }
  }

  function satShowResult(q, ok, chosen) {
    sat.answered = true;
    const res = Game.satAnswer(pet, q, ok);
    if (Array.isArray(q.o)) $$(".sat-opts .opt").forEach((b) => {
      const k = +b.dataset.k;
      b.disabled = true;
      b.classList.add(k === q.a ? "right" : k === chosen ? "wrong" : "dim");
    });
    else { $("#satIn0").disabled = true; $("#satCheck").disabled = true; }
    const right = Array.isArray(q.o) ? `${LETTERS[q.a]}) ${q.o[q.a]}` : q.a;
    $("#fb").innerHTML = `<div class="fb ${ok ? "good" : "bad"}">
        <span class="ic">${ok ? "✓" : "✗"}</span>
        <span class="sp"><b>${ok ? (res.gained ? `Верно! +${res.gained} XP · +${res.coins} ${plural(res.coins, "монета", "монеты", "монет")}` : "Верно! (уже решено раньше)") : `Правильный ответ: ${esc(right)}`}</b><br>${esc(q.e || "")}</span>
        <button class="btn btn-sm" id="satNext">Дальше <span class="arr">${I.arrow}</span></button>
        ${ok ? "" : `<button class="btn btn-ghost btn-sm" id="satAsk">Спросить учителя</button>`}
      </div>`;
    setPose($("#satPet"), ok ? "happy" : "sad", 2500);
    if (res.levelUp) { confetti(); toast(`${esc(pet.name)} достиг уровня ${Game.level(pet)}!`, "★"); }
    $("#satNext").onclick = () => { sat.cur = pickSatQuestion(); sat.answered = false; satPracticeView(); window.scrollTo({ top: $("#satMain").offsetTop - 80, behavior: "smooth" }); };
    if ($("#satAsk")) $("#satAsk").onclick = () => askTutor(`Задание к экзамену SAT®${q.p ? ` (текст: «${q.p}»)` : ""}: «${q.q}». Правильный ответ — «${right}», я ответил(а) «${Array.isArray(q.o) ? q.o[chosen] : chosen}». Объясни, почему так, и как решать такие задания быстрее.`);
    updateHeader("sat");
  }

  async function satMoreAI(btn) {
    if (!Api.auth()) { toast("Задания от ИИ доступны после входа в аккаунт", "!"); go("#/account"); return; }
    const D = window.SAT.DOMAINS[sat.tab];
    const dom = sat.domain === "all" ? Object.keys(D)[Math.floor(Math.random() * 4)] : sat.domain;
    btn.disabled = true;
    btn.textContent = "ИИ составляет задания…";
    try {
      const have = satPool().filter((q) => q.s === sat.tab);
      const r = await Api.req("POST", "/api/ai/sat", {
        section: sat.tab === "rw" ? "Reading and Writing" : "Math", domain: D[dom].title, count: 5,
        avoid: have.map((q) => q.p || q.q).slice(-60),
      });
      const s = Game.loadSat();
      const t = Date.now();
      const items = r.questions.map((x, i) => {
        const o = [x.answer, ...x.wrong];
        for (let j = o.length - 1; j > 0; j--) { const k = Math.floor(Math.random() * (j + 1)); [o[j], o[k]] = [o[k], o[j]]; }
        return { id: `ai-${t}-${i}`, s: sat.tab, d: dom, diff: 2, p: x.passage || "", q: x.question, o, a: o.indexOf(x.answer), e: x.explain, ai: true };
      });
      s.ai = (s.ai || []).concat(items).slice(-200);
      Game.saveSat(s);
      toast(`Добавлено ${items.length} новых заданий от ИИ`, "✦");
      sat.domain = dom; sat.warm = false; sat.cur = items[0]; sat.answered = false;
      satPracticeView();
    } catch (e) { toast(esc(e.message), "!"); btn.disabled = false; btn.textContent = "Ещё задания от ИИ"; }
  }

  // ---------- мини-пробник: как на экзамене, каждый раздел — два модуля, сложность второго зависит от первого ----------
  const SAT_PARTS = ["rw1", "rw2", "m1", "m2"];
  const SAT_MOCK = {       // доли тем и время на вопрос — как в Digital SAT
    rw: { n: { cs: 3, ii: 3, sec: 2, ei: 2 }, count: 10, min: 12, title: "Reading and Writing" },
    m: { n: { alg: 3, adv: 3, data: 1, geo: 1 }, count: 8, min: 13, title: "Math" },
  };
  const satSec = (part) => part.slice(0, -1);
  /** level: "mix" — первый модуль, "hard" / "easy" — второй. */
  function satBuildModule(section, level, used = []) {
    const pool = window.SAT.Q.filter((q) => q.s === section && !used.includes(q.id));
    const want = { mix: [2, 3, 1], hard: [3, 2, 1], easy: [1, 2, 3] }[level];
    const out = [];
    Object.entries(SAT_MOCK[section].n).forEach(([d, n]) => {
      const by = (k) => pool.filter((q) => q.d === d && q.diff === k).sort(() => Math.random() - 0.5);
      const order = level === "mix" ? [by(2)[0], by(3)[0], by(1)[0]].concat(by(2).slice(1)) : want.flatMap(by);
      const got = [];
      order.forEach((q) => {
        if (!q || got.length >= n || got.includes(q)) return;
        if (section === "m" && !q.o && out.concat(got).filter((x) => !x.o).length >= 2) return;
        got.push(q);
      });
      const rest = pool.filter((q) => q.d === d && !got.includes(q)).sort((x, y) => !x.o - !y.o || (level === "hard" ? y.diff - x.diff : x.diff - y.diff));
      while (got.length < n && rest.length) got.push(rest.shift());
      // в Math около четверти ответов нужно вписать самому
      out.push(...got.sort((x, y) => x.diff - y.diff).map(satShuffle));
    });
    return section === "m" ? out.sort((x, y) => x.diff - y.diff) : out;      // R&W — по темам, Math — от простого к сложному
  }
  const satRight = (qs, ans) => qs.filter((q, i) => satAnswerOk(q, ans[i])).length;
  /** Примерный балл раздела. Как на SAT, после лёгкого второго модуля высокий балл получить нельзя. */
  function satScore(m, sec) {
    const qs = m.qs[sec + "1"].concat(m.qs[sec + "2"]);
    const right = satRight(m.qs[sec + "1"], m.ans[sec + "1"]) + satRight(m.qs[sec + "2"], m.ans[sec + "2"]);
    const p = right / qs.length;
    const score = m.level[sec] === "hard" ? 300 + 500 * p : 200 + 400 * p;
    return { right, total: qs.length, score: Math.round(score / 10) * 10, level: m.level[sec] };
  }

  function satMockView() {
    const box = $("#satMain");
    const m = sat.mock;
    if (!m) {
      const last = Game.loadSat().mocks.slice(-3).reverse();
      box.innerHTML = `
        <h2 class="lr-title">Мини-пробник</h2>
        <p class="muted">Уровень настоящего экзамена: два раздела по два модуля. Если хорошо решишь первый модуль, второй будет сложнее — и балл выше. Вернуться в законченный модуль нельзя.</p>
        <div class="mock-parts">
          <div class="card white"><b>1. Reading and Writing</b><span class="muted">2 модуля: по ${SAT_MOCK.rw.count} вопросов и ${SAT_MOCK.rw.min} минут</span></div>
          <div class="card white"><b>2. Math</b><span class="muted">2 модуля: по ${SAT_MOCK.m.count} вопросов и ${SAT_MOCK.m.min} минут, калькулятор можно</span></div>
        </div>
        <button class="btn btn-sun" id="mockStart" style="margin-top:18px">Начать пробник <span class="arr">${I.arrow}</span></button>
        ${last.length ? `<div class="sat-last"><b>Прошлые попытки</b>${last.map((x) => `<div class="essay-row"><span class="et">${new Date(x.at).toLocaleDateString("ru-RU")}</span><b>${x.total}</b><span class="muted">R&amp;W ${x.rw} · Math ${x.m}</span></div>`).join("")}</div>` : ""}`;
      $("#mockStart").onclick = () => {
        sat.mock = { phase: "run", part: "rw1", i: 0, qs: { rw1: satBuildModule("rw", "mix"), m1: satBuildModule("m", "mix") }, ans: { rw1: [], rw2: [], m1: [], m2: [] }, level: {}, end: Date.now() + SAT_MOCK.rw.min * 60000 };
        satMockView();
      };
      return;
    }
    if (m.phase === "done") return satMockResult();
    const qs = m.qs[m.part], q = qs[m.i], a = m.ans[m.part][m.i];
    box.innerHTML = `
      <div class="quiz-top">
        <span class="chip">${SAT_MOCK[satSec(m.part)].title}</span><span class="chip">Модуль ${m.part.slice(-1)} из 2</span>
        <span class="chip">Вопрос ${m.i + 1} из ${qs.length}</span>
        <span class="sp"></span>
        <span class="chip sat-timer" id="satTimer">--:--</span>
      </div>
      <div class="sat-body">${satQuestionHTML(q, 1, { value: a != null && !Array.isArray(q.o) ? a : "", noCheck: true })}</div>
      <div class="sat-dots">${qs.map((x, k) => `<button class="${k === m.i ? "cur" : ""} ${m.ans[m.part][k] != null && m.ans[m.part][k] !== "" ? "on" : ""}" data-k="${k}">${k + 1}</button>`).join("")}</div>
      <div class="row sat-actions">
        <button class="btn btn-ghost btn-sm" id="mPrev" ${m.i ? "" : "disabled"}>← Назад</button>
        ${m.i < qs.length - 1 ? `<button class="btn btn-sm" id="mNext">Дальше <span class="arr">${I.arrow}</span></button>`
          : `<button class="btn btn-sun btn-sm" id="mFinish">${m.part === "m2" ? "Завершить пробник" : "Закончить модуль"}</button>`}
      </div>`;
    if (Array.isArray(q.o)) {
      $$(".sat-opts .opt").forEach((b) => {
        if (+b.dataset.k === a) b.classList.add("picked");
        b.onclick = () => { m.ans[m.part][m.i] = +b.dataset.k; $$(".sat-opts .opt").forEach((x) => x.classList.toggle("picked", x === b)); $(`.sat-dots [data-k="${m.i}"]`).classList.add("on"); };
      });
    } else $("#satIn1").oninput = (e) => { m.ans[m.part][m.i] = e.target.value; $(`.sat-dots [data-k="${m.i}"]`).classList.toggle("on", !!e.target.value.trim()); };
    $$(".sat-dots button").forEach((b) => b.onclick = () => { m.i = +b.dataset.k; satMockView(); });
    if ($("#mPrev")) $("#mPrev").onclick = () => { m.i--; satMockView(); };
    if ($("#mNext")) $("#mNext").onclick = () => { m.i++; satMockView(); };
    if ($("#mFinish")) $("#mFinish").onclick = () => {
      const empty = qs.filter((x, k) => m.ans[m.part][k] == null || m.ans[m.part][k] === "").length;
      if (empty && !confirm(`Без ответа: ${empty}. Всё равно закончить модуль?`)) return;
      satMockNextPart();
    };
    clearInterval(m.timer);
    const tick = () => {
      const left = Math.max(0, m.end - Date.now());
      const el = $("#satTimer");
      if (el) { el.textContent = `${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`; el.classList.toggle("low", left < 60000); }
      if (!left) { toast("Время модуля вышло", "⏱"); satMockNextPart(); }
    };
    tick();
    m.timer = setInterval(tick, 1000);
    cleanup.push(() => clearInterval(m.timer));
  }

  function satMockNextPart() {
    const m = sat.mock;
    clearInterval(m.timer);
    const next = SAT_PARTS[SAT_PARTS.indexOf(m.part) + 1];
    if (next) {
      const sec = satSec(next);
      if (next.endsWith("2")) {           // второй модуль подбираем по результату первого
        const first = m.qs[sec + "1"];
        m.level[sec] = satRight(first, m.ans[sec + "1"]) / first.length >= 0.6 ? "hard" : "easy";
        m.qs[next] = satBuildModule(sec, m.level[sec], first.map((q) => q.id));
      }
      m.part = next; m.i = 0; m.end = Date.now() + SAT_MOCK[sec].min * 60000;
      satMockView();
      window.scrollTo({ top: $("#satMain").offsetTop - 80, behavior: "smooth" });
      return;
    }
    m.phase = "done";
    const rw = satScore(m, "rw"), mm = satScore(m, "m");
    m.result = { rw, m: mm, total: rw.score + mm.score };
    const s = Game.loadSat();
    s.mocks = (s.mocks || []).concat({ at: Date.now(), rw: rw.score, m: mm.score, total: m.result.total }).slice(-20);
    Game.saveSat(s);
    const answered = Object.values(m.ans).flat().filter((x) => x != null && x !== "").length;
    pet.xp += 40; pet.fun = Math.min(10, pet.fun + 1); Game.savePet(pet);
    Game.track({ sat: answered, xp: 40 });
    confetti();
    satPage();
    toWork(".work3");
    updateHeader("sat");
  }

  const SAT_LVL = { hard: "модуль 2: сложный", easy: "модуль 2: обычный" };
  function satMockResult() {
    const m = sat.mock, r = m.result;
    const review = (part) => m.qs[part].map((q, i) => {
      const a = m.ans[part][i], ok = satAnswerOk(q, a);
      const yours = a == null || a === "" ? "нет ответа" : Array.isArray(q.o) ? `${LETTERS[a]}) ${q.o[a]}` : a;
      const right = Array.isArray(q.o) ? `${LETTERS[q.a]}) ${q.o[q.a]}` : q.a;
      return `<details class="sat-rev ${ok ? "good" : "bad"}"><summary><span>${ok ? "✓" : "✗"}</span> ${i + 1}. ${esc(q.q.slice(0, 90))}${q.q.length > 90 ? "…" : ""}</summary>
        ${q.p ? `<div class="sat-passage">${satText(q.p)}</div>` : ""}
        <p>Твой ответ: <b>${esc(String(yours))}</b>${ok ? "" : ` · Правильно: <b>${esc(right)}</b>`}</p><p class="muted">${esc(q.e || "")}</p></details>`;
    }).join("");
    $("#satMain").innerHTML = `
      <h2 class="lr-title">Результат пробника</h2>
      <div class="mock-res">
        <div class="mock-band big"><span>Итог (примерно)</span><b>${r.total}</b><small>из 1600</small></div>
        <div class="mock-band"><span>Reading and Writing</span><b>${r.rw.score}</b><small>${r.rw.right}/${r.rw.total} верно</small><small>${SAT_LVL[r.rw.level]}</small></div>
        <div class="mock-band"><span>Math</span><b>${r.m.score}</b><small>${r.m.right}/${r.m.total} верно</small><small>${SAT_LVL[r.m.level]}</small></div>
      </div>
      <p class="hint" style="margin-top:12px">Это грубая оценка: настоящий экзамен почти втрое длиннее, а официальная шкала закрыта. Смотри на рост баллов от попытки к попытке. +40 XP за пробник.</p>
      <h3 class="lr-title" style="margin-top:22px">Разбор: Reading and Writing</h3>${review("rw1")}${review("rw2")}
      <h3 class="lr-title" style="margin-top:22px">Разбор: Math</h3>${review("m1")}${review("m2")}
      <div class="row" style="margin-top:18px"><button class="btn btn-sun" id="mockAgain">Пройти ещё раз</button></div>`;
    $("#mockAgain").onclick = () => { sat.mock = null; satMockView(); };
  }

  // ============================================================
  //  Переключение страниц
  // ============================================================
  const ROUTES = { "": home, sat: satPage, setup: setupPage, rest: restPage, privacy: privacyPage, shop: shopPage, test: testPage, class: classPage, learn: learnPage, quiz: quizPage, cards: cardsPage, review: reviewPage, ielts: ieltsPage, account: accountPage, tutor: tutorPage, admin: adminPage, focus: focusPage, my: myPage, new: choosePage };
  const NAV = { "": "home", sat: "sat", setup: "setup", rest: "rest", privacy: "privacy", shop: "shop", test: "learn", class: "class", learn: "learn", quiz: "learn", cards: "cards", review: "cards", ielts: "ielts", account: "account", tutor: "tutor", admin: "admin", focus: "focus", my: "my", new: "" };
    const currentRoute = () => NAV[location.hash.replace(/^#\/?/, "")] || "home";

  function render() {
    cleanup.forEach((fn) => fn());
    cleanup = [];
    let name = location.hash.replace(/^#\/?/, "");
    if (!(name in ROUTES)) name = "";
    if (!pet && name !== "account" && name !== "privacy") name = "new";
    if (pet && pet.swap && name !== "account" && name !== "privacy") name = "new";
    if (pet && Game.restState(pet) && Game.restState(pet).left > 0 && (name === "learn" || name === "quiz")) {
      toast(Game.restState(pet).kind === "sleep" ? `${pet.name} спит. Учёба откроется после сна.` : "Сейчас перерыв. Учёба откроется через пару минут.", "☾");
      name = "rest";
    }
    view.className = "";
    void view.offsetWidth;        // перезапуск анимации появления страницы
    view.className = "wrap view";
    document.body.classList.toggle("no-pet", !pet);
    document.body.classList.remove("on-land");
    document.body.classList.add("np");
    document.body.classList.toggle("np-run", !!pet && ["quiz", "review", "test"].includes(name));
    if (pet) Pets.setWear(pet.animal, pet.wear);
    if (name !== "shop") tryOn = null;
    ROUTES[name]();
    updateHeader(NAV[name]);
    updateTimerChip();
    restTick();
    Api.visit(name || "home");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  /** Перейти на страницу. Если адрес тот же самый, браузер не пришлёт hashchange — тогда рисуем сами. */
  function go(hash) {
    if (location.hash === hash || (hash === "#/" && location.hash === "")) render();
    else location.hash = hash;
  }
  window.addEventListener("hashchange", render);
  // язык: ҚАЗ / РУС
  $("#langBtn").textContent = I18N.lang() === "kk" ? "РУС" : "ҚАЗ";
  $("#langBtn").onclick = () => I18N.set(I18N.lang() === "kk" ? "ru" : "kk");
  document.addEventListener("click", (e) => { const b = e.target.closest("#landLang"); if (b) I18N.set(I18N.lang() === "kk" ? "ru" : "kk"); });
  $("#themeBtn").onclick = () => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    window.setTheme(dark ? "light" : "dark");
    toast(dark ? "Светлая тема" : "Тёмная тема", dark ? "☀" : "☾");
  };
  render();
  I18N.start();         // казахский: переводим страницу и всё, что появится потом
  Api.checkServer().then(() => updateHeader(currentRoute()));
  // связь вернулась: снова сохраняем прогресс в аккаунт и убираем сообщение «нет связи»
  const reconnect = async () => {
    if (Api.health() && Api.health().ok) return;
    if ((await Api.checkServer()).ok && $("#view .notice3")) render();
  };
  window.addEventListener("online", reconnect);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) reconnect(); });
})();
