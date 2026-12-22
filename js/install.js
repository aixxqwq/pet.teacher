/*
  Установка Bilim Buddy на телефон или компьютер как приложения.
  Включает sw.js и рисует блок «Установить» на странице аккаунта.
*/
const Install = (() => {
  let ask = null;   // окно установки, которое даёт сам браузер (Chrome, Edge, Samsung)
  let box = null;

  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; draw(); });
  window.addEventListener("appinstalled", () => { ask = null; if (box) box.innerHTML = ""; });

  function draw() {
    if (!box || !box.isConnected) return;
    if (installed()) { box.innerHTML = ""; return; }
    const how = ask ? "Иконка появится рядом с другими приложениями."
      : apple() ? "Нажми «Поделиться», потом «На экран „Домой“»."
      : "Открой меню браузера и выбери «Установить приложение» или «Добавить на главный экран».";
    box.innerHTML = `<section class="t white inst">
        <img src="img/app/icon-192.png" width="64" height="64" alt="">
        <div><h2>Установи как приложение</h2><p class="soft">${how}</p></div>
        ${ask ? `<button class="btn" id="instBtn">Установить</button>` : ""}
      </section>`;
    const b = box.querySelector("#instBtn");
    if (b) b.onclick = async () => {
      const p = ask;
      ask = null;               // браузер разрешает показать окно только один раз
      b.disabled = true;
      try { await p.prompt(); await p.userChoice; } catch (e) { /* закрыли окно */ }
      draw();
    };
  }

  return { mount(el) { box = el; draw(); } };
})();
