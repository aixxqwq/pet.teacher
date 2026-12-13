/* Лендинг: первая страница для тех, у кого ещё нет питомца.
   Дизайн «Латте и кирпич», стили — в css/landing.css.

   Тексты здесь сразу на двух языках: t("по-русски", "қазақша"). Поэтому на всём лендинге стоит data-noi18n,
   и общий переводчик (js/i18n.js) его не трогает.

   Жирные буквы у курсора — по мотивам Fancy Components, https://github.com/danielpetho/fancy,
   MIT License, Copyright (c) 2024 Daniel Petho (текст лицензии: js/fancy-components-MIT.txt). */
window.Landing = (() => {
  const t = (ru, kk) => (I18N.lang() === "kk" ? kk : ru);
  const IMG = "img/pets3d/";
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const pets = () => [
    { id: "capybara", name: t("Капибара", "Капибара"), note: t("спокойная, никуда не торопится", "сабырлы, ешқайда асықпайды"), wait: t("Капибара уже ждёт тебя", "Капибара сені күтіп отыр") },
    { id: "hamster", name: t("Хомяк", "Атжалман"), note: t("шустрый, запасает знания за щёки", "ширақ, білімді ұртына жинайды"), wait: t("Хомяк уже ждёт тебя", "Атжалман сені күтіп отыр") },
    { id: "panda", name: t("Панда", "Панда"), note: t("добрая, любит учиться не спеша", "мейірімді, асықпай оқығанды ұнатады"), wait: t("Панда уже ждёт тебя", "Панда сені күтіп отыр") },
    { id: "unicorn", name: t("Единорог", "Жалғызмүйіз"), note: t("мечтатель, верит в твою цель", "арманшыл, мақсатыңа сенеді"), soon: true },
  ];

  // r — номер правильного ответа, why — объяснение, tip — подсказка после ошибки
  const subjects = () => [
    { name: t("Математика", "Математика"), tone: "latte", tag: t("Графики функций", "Функция графиктері"),
      text: t("Парабола y = x² − 4 пересекает ось x в точках…", "y = x² − 4 параболасы x осін қай нүктелерде қияды?"),
      opts: t(["x = 4 и x = −4", "x = 2 и x = −2", "только x = 0"], ["x = 4 және x = −4", "x = 2 және x = −2", "тек x = 0"]), r: 1,
      why: t("Верно: x² = 4, значит x = 2 или x = −2.", "Дұрыс: x² = 4, демек x = 2 немесе x = −2."),
      tip: t("Подсказка: приравняй y к нулю.", "Кеңес: y-ті нөлге теңестір.") },
    { name: t("Английский", "Ағылшын тілі"), tone: "white", tag: t("Времена, уровень B2", "Шақтар, B2 деңгейі"),
      text: "She ___ in Almaty since 2020.", opts: ["lives", "is living", "has lived"], r: 2,
      why: t("Верно: since требует Present Perfect.", "Дұрыс: since сөзі Present Perfect шағын қажет етеді."),
      tip: t("Подсказка: обрати внимание на since.", "Кеңес: since сөзіне назар аудар.") },
    { name: "SAT®", tone: "dark", tag: "Reading and Writing",
      text: "The results were ___, so the team repeated the experiment.", opts: ["unclear", "certain", "final"], r: 0,
      why: "Correct: unclear results are a reason to repeat it.", tip: "Hint: why would a team repeat an experiment?" },
    { name: "IELTS®", tone: "brick", tag: t("Writing, лексика", "Writing, лексика"),
      text: t("Какое слово лучше подойдёт для эссе вместо big?", "Эсседе big сөзінің орнына қайсысы жақсырақ?"), opts: ["huge", "significant", "nice"], r: 1,
      why: t("Верно: significant звучит академично.", "Дұрыс: significant академиялық стильге сай."),
      tip: t("Подсказка: ищи слово формального стиля.", "Кеңес: ресми стильдегі сөзді ізде.") },
    { name: t("История", "Тарих"), tone: "pale", tag: t("История Казахстана", "Қазақстан тарихы"),
      text: t("В каком веке образовалось Казахское ханство?", "Қазақ хандығы қай ғасырда құрылды?"),
      opts: t(["XIII век", "XV век", "XVII век"], ["XIII ғасыр", "XV ғасыр", "XVII ғасыр"]), r: 1,
      why: t("Верно: ханство основали Керей и Жанибек.", "Дұрыс: хандықтың негізін Керей мен Жәнібек қалады."),
      tip: t("Подсказка: вспомни Керея и Жанибека.", "Кеңес: Керей мен Жәнібекті есіңе түсір.") },
  ];

  const hints = () => [
    t("Перенеси 5 в правую часть. Что получится справа?", "5-ті оң жаққа көшір. Оң жақта не шығады?"),
    t("Верно: 13 − 5 = 8, значит 2x = 8.", "Дұрыс: 13 − 5 = 8, демек 2x = 8."),
    t("Осталось разделить обе части на 2.", "Енді екі жағын да 2-ге бөлу қалды."),
  ];
  const bar = (name, val, cls = "") => `<div class="ld-bar ${cls}"><span>${name}</span><b>${val}%</b><i><u style="width:${val}%"></u></i></div>`;
  const pic = (file) => `<img src="${IMG}${file}.webp" alt="" loading="lazy" decoding="async">`;

  function html(o) {
    return `<div class="ld" data-noi18n>
      <div class="ld-nav"><nav aria-label="${t("Главное меню", "Басты мәзір")}">
        <a class="ld-logo" href="#/">${document.querySelector(".bb svg").outerHTML}Bilim Buddy</a>
        <button type="button" class="ld-link" data-to="how">${t("Как это работает", "Қалай жұмыс істейді")}</button>
        <button type="button" class="ld-link" data-to="subjects">${t("Предметы", "Пәндер")}</button>
        <button type="button" class="ld-link" data-to="teachers">${t("Учителям", "Мұғалімдерге")}</button>
        <button type="button" class="ld-link ld-lang" id="landLang" aria-label="${t("Қазақша", "Русский")}">${t("ҚАЗ", "РУС")}</button>
        ${o.auth ? "" : `<button type="button" class="ld-login" data-login>${t("Войти", "Кіру")}</button>`}
        <button type="button" class="ld-go" data-start>${t("Начать", "Бастау")}</button>
      </nav></div>

      <header class="ld-top">
        <section class="ld-hero">
          <div class="ld-glow" aria-hidden="true"></div>
          <div class="ld-kapi"><img src="${IMG}capybara.webp" alt="${t("Капибара, один из питомцев", "Капибара, жануарлардың бірі")}" fetchpriority="high"></div>
          <div class="ld-hero-text">
            <h1>${t("Учись каждый <br>день вместе <br>с&nbsp;питомцем", "Күн сайын <br>жануарыңмен <br>бірге оқы")}</h1>
            <p>${t("Подготовка к SAT®, IELTS® и школьным предметам. Учитель объясняет ошибки, план дня подстраивается под твою цель, а питомец растёт, пока ты занимаешься.",
              "SAT®, IELTS® және мектеп пәндеріне дайындық. Мұғалім қателерді түсіндіреді, күндік жоспар мақсатыңа бейімделеді, ал жануарың сен оқыған сайын өседі.")}</p>
            <div class="ld-btns">
              <button type="button" class="ld-btn" data-start>${t("Я ученик", "Мен оқушымын")}</button>
              <button type="button" class="ld-btn2" data-to="teachers">${t("Я родитель или учитель", "Ата-ана немесе мұғаліммін")}</button>
            </div>
          </div>
        </section>
        <section class="ld-tile ld-plan"><b>${t("План на сегодня", "Бүгінгі жоспар")}</b>
          <span class="done">${t("10 карточек", "10 карточка")}</span><span>${t("Графики функций", "Функция графиктері")}</span><span>Reading SAT®</span></section>
        <section class="ld-tile ld-streak"><b>${t("Серия", "Серия")}</b><strong>7</strong><span>${t("дней подряд", "күн қатарынан")}</span></section>
        <section class="ld-tile ld-chat"><p class="me">${t("Почему тут ответ −2?", "Неге мұнда жауап −2?")}</p>
          <p>${t("Посмотри, где парабола пересекает ось x. Какой корень меньше?", "Параболаның x осін қай жерде қиятынын қара. Қай түбір кішірек?")}</p></section>
      </header>

      <div class="ld-main">
        <section class="ld-feat" id="ld-how">
          <div class="ld-panel">
            <div class="ld-float tl"><b class="sm">${t("Серия", "Серия")}</b><span class="ld-dots">${"<i></i>".repeat(6)}<i class="off"></i></span><span class="sm">${t("6 дней подряд", "6 күн қатарынан")}</span></div>
            <div class="ld-float br dark" id="ldFed" hidden><b>${t("+20 опыта", "+20 тәжірибе")}</b><span>${t("Капи сыта", "Капи тойды")}</span></div>
            <div class="ld-mock" style="max-width:340px">
              <div class="ld-line2"><b style="font-size:18px">Капи</b><span class="ld-chip">${t("уровень 4", "4-деңгей")}</span></div>
              <div class="ld-pet168" id="ldPet"></div>
              <div id="ldBars" class="ld-bars">${bar(t("Сытость", "Тоқтық"), 64)}${bar(t("Настроение", "Көңіл күй"), 58)}${bar(t("Энергия", "Қуат"), 45)}</div>
              <button type="button" class="ld-btn3" id="ldFeed"></button>
            </div>
          </div>
          <h2>${t("Питомец, ради которого <br>хочется вернуться", "Қайта оралғың <br>келетін жануар")}</h2>
          <p>${t("Каждое задание кормит питомца и даёт опыт. Пропустишь день, и он заскучает. Так учёба превращается в привычку, а не в подвиг раз в неделю.",
            "Әр тапсырма жануарды тамақтандырып, тәжірибе береді. Бір күн өткізіп алсаң, ол жалығады. Осылайша оқу аптасына бір реткі ерлік емес, әдетке айналады.")}</p>
        </section>

        <section class="ld-feat wide" id="ld-pets">
          <h2>${t("С кем будешь учиться?", "Кіммен бірге оқисың?")}</h2>
          <p>${t("Выбери друга. Он будет расти вместе с твоими знаниями.", "Досыңды таңда. Ол біліміңмен бірге өседі.")}</p>
          <div class="ld-pets">${pets().map((p) => `<button type="button" class="ld-petc" data-pet="${p.id}" ${p.soon ? "disabled" : ""}>
            <b>${p.name}</b><span>${p.note}</span>${p.soon ? `<em>${t("скоро", "жақында")}</em>` : ""}${pic(p.id)}</button>`).join("")}</div>
          <p class="ld-note2">${t("А ещё на сайте живут овечка, утёнок и ёжик", "Сайтта қозы, үйрек балапаны және кірпі де бар")}</p>
        </section>

        <section class="ld-feat">
          <div class="ld-panel latte">
            <div class="ld-float tl">${t("Только учебные темы", "Тек оқу тақырыптары")}</div>
            <div class="ld-float br"><b id="ldHintN"></b></div>
            <div class="ld-mock" style="max-width:420px">
              <span class="ld-tag">${t("Алгебра: линейное уравнение", "Алгебра: сызықтық теңдеу")}</span>
              <div class="ld-eq">2x + 5 = 13</div>
              <div id="ldHints" class="ld-hints" aria-live="polite"></div>
              <button type="button" class="ld-btn3" id="ldHint"></button>
            </div>
          </div>
          <h2>${t("Учитель, который подсказывает, <br>а не решает за тебя", "Сенің орныңа шешпейтін, <br>жол көрсететін мұғалім")}</h2>
          <p>${t("ИИ-учитель объясняет ошибки шаг за шагом и отвечает на учебные вопросы. Грубые слова и посторонние темы фильтруются.",
            "ЖИ-мұғалім қателерді қадам сайын түсіндіреді және оқу сұрақтарына жауап береді. Дөрекі сөздер мен бөгде тақырыптар сүзіледі.")}</p>
        </section>

        <section class="ld-feat wide" id="ld-subjects">
          <h2>${t("Математика, английский, SAT®, IELTS® и&nbsp;не&nbsp;только", "Математика, ағылшын тілі, SAT®, IELTS® және басқалар")}</h2>
          <p>${t("При регистрации выбираешь цель и любимые предметы. План дня строится под них, а остальные разделы всегда открыты.",
            "Тіркелу кезінде мақсатың мен сүйікті пәндеріңді таңдайсың. Күндік жоспар соған қарай құрылады, ал қалған бөлімдер әрқашан ашық.")}</p>
          <div class="ld-acc" id="ldAcc">${subjects().map((s) => `<div class="ld-accp ${s.tone}">
            <button type="button" class="ld-acch"><span>${s.name}</span></button>
            <div class="ld-accb"><div class="ld-acci"><b class="ld-accn">${s.name}</b><span class="ld-acct">${s.tag}</span><div class="ld-accq">${s.text}</div>
              <div class="ld-acco">${s.opts.map((x, j) => `<button type="button" data-j="${j}">${x}</button>`).join("")}</div><span class="ld-why" aria-live="polite"></span></div></div></div>`).join("")}</div>
          <p class="ld-note2">${t("А ещё физика, биология, Python и любая своя тема", "Сондай-ақ физика, биология, Python және өз тақырыбың")}</p>
        </section>

        <section class="ld-feat">
          <div class="ld-panel latte tall">
            <div class="ld-tabs" role="tablist" aria-label="${t("Экзамен", "Емтихан")}"><button type="button" role="tab" data-exam="sat">SAT®</button><button type="button" role="tab" data-exam="ielts">IELTS®</button></div>
            <div class="ld-exam" id="ldExam"></div>
          </div>
          <h2>${t("Готовься к SAT® и IELTS® <br>шаг за шагом", "SAT® пен IELTS®-ке <br>қадам-қадаммен дайындал")}</h2>
          <p>${t("Тренировочные задания по математике, чтению и письму. После каждого ответа понятный разбор, а эссе для IELTS® ИИ-учитель проверяет по критериям и показывает, что исправить.",
            "Математика, оқылым және жазылым бойынша жаттығу тапсырмалары. Әр жауаптан кейін түсінікті талдау беріледі, ал IELTS® эссесін ЖИ-мұғалім критерийлер бойынша тексеріп, нені түзету керегін көрсетеді.")}</p>
        </section>

        <section class="ld-feat" id="ld-teachers">
          <div class="ld-panel">
            <div class="ld-float tr"><span class="sm">${t("За неделю", "Бір аптада")}</span><b style="font-size:24px">+118</b><span class="sm">${t("верных ответов", "дұрыс жауап")}</span></div>
            <div class="ld-mock" style="max-width:440px;gap:18px">
              <div class="ld-line2"><b style="font-size:17px">${t("Прогресс ученика", "Оқушының прогресі")}</b><span class="sm">${t("цель: SAT®", "мақсаты: SAT®")}</span></div>
              <div class="ld-two">
                <div><svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="#EDE2D3" stroke-width="6"/><circle cx="22" cy="22" r="18" fill="none" stroke="#7A5636" stroke-width="6" stroke-linecap="round" stroke-dasharray="98 113" transform="rotate(-90 22 22)"/></svg><span><b>87%</b><small>${t("точность", "дәлдік")}</small></span></div>
                <div><span><b>24</b><small>${t("темы пройдено", "тақырып өтілді")}</small></span></div>
              </div>
              <div class="ld-heat" aria-hidden="true">${[2, 4, 1, 3, 4, 2, 1, 3, 4, 4, 3, 2, 5, 1].map((n) => `<i class="h${n}"></i>`).join("")}</div>
              <div class="ld-bars">${bar(t("Графики функций", "Функция графиктері"), 80, "brown")}${bar(t("Лексика B2", "B2 лексикасы"), 70, "brown")}${bar("Reading SAT®", 55, "brown")}</div>
            </div>
          </div>
          <h2>${t("Видно, что ученик <br>занимается по-настоящему", "Оқушының шынымен <br>оқып жүргені көрінеді")}</h2>
          <p>${t("Серия дней, верные ответы и пройденные темы собраны в одном месте. Учителям и родителям не нужно гадать, был ли прогресс.",
            "Күндер сериясы, дұрыс жауаптар және өтілген тақырыптар бір жерде жиналған. Мұғалімдер мен ата-аналарға прогресс болды ма деп болжаудың қажеті жоқ.")}</p>
        </section>

        <section class="ld-three">
          <div><b>${t("ИИ-учитель", "ЖИ-мұғалім")}</b><p>${t("объясняет ошибки шаг за шагом и учит думать, а не списывать", "қателерді қадам сайын түсіндіреді, көшіруге емес, ойлануға үйретеді")}</p></div>
          <div><b>${t("2 языка", "2 тіл")}</b><p>${t("русский и казахский", "қазақша және орысша")}</p></div>
          <div><b>${t("Доступно", "Қолжетімді")}</b><p>${t("цена, посильная для каждой семьи", "әр отбасының қалтасына сай баға")}</p></div>
        </section>

        <section class="ld-end"><div id="ldEndPic"></div><h2 id="ldEndText"></h2>
          <p>${t("Выбери питомца и начни первый день за минуту.", "Жануарыңды таңдап, алғашқы күніңді бір минутта баста.")}</p>
          <button type="button" class="ld-go big" data-start>${t("Завести питомца", "Жануар алу")}</button></section>
      </div>
    </div>`;
  }

  // ---------- карточки экзаменов ----------
  function satView(pick) {
    const right = 1;
    return `<div class="ld-float tl"><span class="sm">${t("Осталось", "Қалды")}</span><b style="font-size:22px">12:40</b></div>
      <div class="ld-mock" style="max-width:440px"><div class="ld-line2"><span class="ld-tag">Math, Functions</span><span class="sm">Question 4 of 22</span></div>
        <div class="ld-prog"><i></i></div><b class="ld-q">If f(x) = 3x − 7, what is the value of f(5)?</b>
        ${["−8", "8", "15", "22"].map((x, k) => `<button type="button" class="ld-opt ${pick != null && k === right ? "yes" : pick === k ? "no" : ""}" data-sat="${k}">${x}</button>`).join("")}
        <div class="ld-expl" ${pick == null ? "hidden" : ""}>${pick === right ? t("Верно! 3 · 5 = 15, и 15 − 7 = 8.", "Дұрыс! 3 · 5 = 15, ал 15 − 7 = 8.") : t("Почти. Подставь 5 вместо x: 3 · 5 − 7 = 8.", "Сәл қалды. x орнына 5 қой: 3 · 5 − 7 = 8.")}</div></div>`;
  }
  const ieltsView = () => `<div class="ld-float tl"><span class="sm">Writing Task 2</span><b style="font-size:22px">${t("268 слов", "268 сөз")}</b></div>
      <div class="ld-float br"><b>${t("Все 4 части экзамена", "Емтиханның 4 бөлімі де")}</b></div>
      <div class="ld-mock" style="max-width:460px"><span class="ld-tag">${t("Разбор эссе", "Эссе талдауы")}</span>
        <p class="ld-essay">Many people believe that online learning <mark class="bad">are</mark> as effective as classes. <mark>In my view, it depends on the learner.</mark></p>
        <p class="ld-li bad"><span><b>${t("Грамматика:", "Грамматика:")}</b> ${t("learning — единственное число, нужно <b>is</b>.", "learning — жекеше түрде, <b>is</b> керек.")}</span></p>
        <p class="ld-li"><span><b>${t("Сильная сторона:", "Күшті жағы:")}</b> ${t("чёткая позиция уже во введении.", "ұстаным кіріспеде-ақ анық көрінеді.")}</span></p>
        <p class="ld-li mid"><span><b>${t("Что улучшить:", "Нені жақсарту керек:")}</b> ${t("добавь пример из жизни во второй абзац.", "екінші абзацқа өмірден мысал қос.")}</span></p></div>`;

  /** Нарисовать лендинг. o: { auth, animal, onPet(id), onStart(id), onLogin() } */
  function mount(view, o) {
    view.innerHTML = html(o);
    const root = view.querySelector(".ld"), $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
    const list = pets();
    let cur = list.find((p) => p.id === o.animal && !p.soon) || list[0];

    $$("[data-to]").forEach((b) => (b.onclick = () => $("#ld-" + b.dataset.to).scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" })));
    $$("[data-start]").forEach((b) => (b.onclick = () => o.onStart(cur.id)));
    $$("[data-login]").forEach((b) => (b.onclick = o.onLogin));

    // питомец
    const showPet = () => {
      $$("[data-pet]").forEach((b) => { const on = b.dataset.pet === cur.id; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      $("#ldEndPic").className = "ld-endpic " + cur.id;
      $("#ldEndPic").innerHTML = pic(cur.id === "capybara" ? "capybara-joy" : cur.id);
      $("#ldEndText").textContent = cur.wait;
    };
    $$("[data-pet]").forEach((b) => (b.onclick = () => { cur = list.find((p) => p.id === b.dataset.pet); o.onPet(cur.id); showPet(); }));
    showPet();

    // покормить: сами полоски не перерисовываем, меняем только ширину, чтобы они ехали плавно
    let fed = false;
    const showFed = () => {
      const v = fed ? [88, 70, 45] : [64, 58, 45];
      $$("#ldBars .ld-bar").forEach((b, i) => { b.querySelector("b").textContent = v[i] + "%"; b.querySelector("u").style.width = v[i] + "%"; });
      $("#ldPet").innerHTML = pic(fed ? "capybara-joy" : "capybara-side");
      $("#ldFed").hidden = !fed;
      $("#ldFeed").textContent = fed ? t("Ещё задание", "Тағы бір тапсырма") : t("Решить задачу и покормить", "Есеп шығарып, тамақтандыру");
    };
    $("#ldFeed").onclick = () => { fed = !fed; showFed(); };
    showFed();

    // подсказки учителя
    let n = 1;
    const showHints = () => {
      $("#ldHints").innerHTML = hints().slice(0, n).map((h) => `<div>${pic("capybara-side")}<p>${h}</p></div>`).join("");
      $("#ldHintN").textContent = t(`Подсказка ${n} из 3`, `Кеңес: ${n} / 3`);
      $("#ldHint").textContent = n === 3 ? t("Ответ: x = 4. Начать заново", "Жауабы: x = 4. Қайта бастау") : t("Следующая подсказка", "Келесі кеңес");
    };
    $("#ldHint").onclick = () => { n = n === 3 ? 1 : n + 1; showHints(); };
    showHints();

    // раздвижные предметы
    const subs = subjects(), panels = $$("#ldAcc .ld-accp");
    const open = (i) => panels.forEach((p, k) => {
      const on = k === i, head = p.querySelector(".ld-acch");
      p.classList.toggle("on", on);
      head.setAttribute("aria-expanded", on);
      head.tabIndex = on ? -1 : 0;
      if (!on) { p.querySelectorAll(".ld-acco button").forEach((b) => (b.className = "")); p.querySelector(".ld-why").textContent = ""; }
    });
    panels.forEach((p, i) => {
      p.querySelector(".ld-acch").onclick = () => open(i);
      const opts = [...p.querySelectorAll(".ld-acco button")];
      opts.forEach((b) => (b.onclick = () => {
        const ok = +b.dataset.j === subs[i].r;
        opts.forEach((x) => (x.className = x === b ? (ok ? "yes" : "no") : ""));
        p.querySelector(".ld-why").textContent = ok ? subs[i].why : subs[i].tip;
      }));
    });
    open(0);

    // SAT® / IELTS®
    const exam = (kind, pick) => {
      $$("[data-exam]").forEach((b) => { const on = b.dataset.exam === kind; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
      $("#ldExam").innerHTML = kind === "sat" ? satView(pick) : ieltsView();
      $$("[data-sat]").forEach((b) => (b.onclick = () => { exam("sat", +b.dataset.sat); $(`[data-sat="${b.dataset.sat}"]`).focus({ preventScroll: true }); }));
    };
    $$("[data-exam]").forEach((b) => (b.onclick = () => exam(b.dataset.exam)));
    exam("sat");

    if (!calm.matches && window.matchMedia("(hover: hover)").matches) { letters($("h1")); $$(".ld-panel").forEach(floats); }
  }

  /** Буквы заголовка становятся жирнее рядом с курсором. */
  function letters(h) {
    let list = null;
    const split = () => {
      h.setAttribute("aria-label", h.innerText.replace(/\s+/g, " "));
      h.style.whiteSpace = "nowrap";
      [...h.childNodes].filter((x) => x.nodeType === 3 && x.nodeValue.trim()).forEach((node) => {
        const line = document.createElement("span");
        line.setAttribute("aria-hidden", "true");
        [...node.nodeValue.trim()].forEach((c) => { const s = document.createElement("span"); s.textContent = c; line.append(s); });
        node.replaceWith(line);
      });
      list = [...h.querySelectorAll("span > span")];
    };
    const zone = h.parentElement;
    zone.addEventListener("pointermove", (e) => {
      if (!list) split();
      const boxes = list.map((s) => s.getBoundingClientRect());
      list.forEach((s, i) => {
        const b = boxes[i], near = Math.max(0, 1 - Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / 130);
        s.style.fontWeight = Math.round(500 + 400 * near);
      });
    });
    zone.addEventListener("pointerleave", () => list && list.forEach((s) => (s.style.fontWeight = 500)));
  }

  /** Маленькие карточки вокруг панели плывут за курсором. */
  function floats(p) {
    const set = (x, y) => p.querySelectorAll(".ld-float").forEach((f, i) => { const k = i % 2 ? -1 : 1; f.style.transform = `translate(${x * 22 * k}px, ${y * 16 * k}px)`; });
    p.addEventListener("pointermove", (e) => { const r = p.getBoundingClientRect(); set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
    p.addEventListener("pointerleave", () => set(0, 0));
  }

  return { mount };
})();
