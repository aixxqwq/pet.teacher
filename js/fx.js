/* Анимации интерфейса.
   Идеи и параметры взяты из библиотеки Fancy Components и переписаны с React на обычный JavaScript:
   Vertical Cut Reveal, Letter Swap, Center Underline. Анимации лендинга — в js/landing.js.
   https://github.com/danielpetho/fancy — MIT License, Copyright (c) 2024 Daniel Petho
   (полный текст лицензии: js/fancy-components-MIT.txt)

   Файл подключается последним: к этому моменту страница уже нарисована и переведена.
   Если в системе включено «меньше движения», ничего не запускаем. */
(() => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const view = document.getElementById("view");
  const el = (cls, text) => {
    const s = document.createElement("span");
    s.className = cls;
    if (text != null) s.textContent = text;
    return s;
  };

  // ---------- 1. Заголовок страницы выезжает по словам ----------
  let lastTitle = "";
  function title(h1) {
    const text = h1.textContent.trim().replace(/\s+/g, " ");
    const key = location.hash + "|" + text;
    if (!text || key === lastTitle) return;      // та же страница просто перерисовалась — не повторяем
    lastTitle = key;
    const box = el("fx-title");
    box.setAttribute("aria-hidden", "true");     // экранный диктор читает заголовок целиком, из aria-label
    box.setAttribute("data-noi18n", "");
    const words = text.split(" ");
    words.forEach((w, i) => {
      const clip = el("fx-clip"), word = el("fx-word", w);
      word.style.setProperty("--k", i);
      clip.append(word);
      box.append(clip, i < words.length - 1 ? " " : "");
    });
    h1.setAttribute("aria-label", text);
    h1.classList.add("fx-on");
    h1.replaceChildren(box);
  }

  // ---------- 2. Буквы главной кнопки перелистываются при наведении ----------
  function swap(btn) {
    const node = [...btn.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (!node || btn.disabled) return;
    const text = node.nodeValue, box = el("fx-swap");
    box.setAttribute("data-noi18n", "");
    [...text.trim()].forEach((c, i) => {
      const s = el("", c === " " ? "\u00a0" : c);
      s.dataset.c = s.textContent;                 // вторая копия буквы рисуется в ::after и не попадает в текст
      s.style.setProperty("--k", i);
      box.append(s);
    });
    node.replaceWith(box);
    const back = () => setTimeout(() => { if (box.isConnected) box.replaceWith(text); }, 250);
    btn.addEventListener("mouseleave", back, { once: true });
  }
  if (window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("mouseover", (e) => {
      const b = e.target.closest && e.target.closest(".btn-sun");
      if (!b || calm.matches || b.contains(e.relatedTarget) || b.querySelector(".fx-swap")) return;
      swap(b);
    });
  }
  // 3. Подчёркивание ссылок из центра — целиком в css/fx.css

  function run() {
    if (calm.matches) return;
    const h1 = view.querySelector("h1:not(.ld h1)");   // у лендинга своя анимация
    if (h1 && !h1.classList.contains("fx-on")) title(h1);
    if (!h1) lastTitle = "";
  }
  new MutationObserver(run).observe(view, { childList: true });
  run();
})();
