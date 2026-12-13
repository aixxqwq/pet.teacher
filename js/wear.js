/* ============================================================
   Одежда из магазина: рисунки без обводки и место каждой вещи.
   Все вещи нарисованы в координатах картинки «Капи спереди» (583×822),
   а для других картинок указано, куда сдвинуть и как уменьшить:
   [x, y, масштаб, поворот] для головы (hat), глаз (face) и шеи (neck).
   ============================================================ */
(function () {
  "use strict";
  const BLUE = "url(#w-blue)", RED = "url(#w-red)", GOLD = "url(#w-gold)", CREAM = "#FFF8EC", DARK = "#2A1D15";
  const star = (x, y, r, c) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1L.28-.28 1 0 .28.28 0 1-.28.28-1 0-.28-.28z" fill="${c}"/>`;
  const butterfly = (c) => `<path d="M0 0C-30-52-96-56-92 0S-30 52 0 0zM0 0C30-52 96-56 92 0S30 52 0 0z" fill="${c}"/>`;

  // box — какую часть рисунка показывать на плитке в магазине
  const ART = {
    bow: { box: "355 -30 214 190", svg: `<g transform="translate(462 66) rotate(18)">${butterfly(RED)}<ellipse rx="20" ry="23" fill="#8E3416"/></g>` },
    flower: { box: "40 0 160 150", svg: `<g transform="translate(120 74)"><g fill="${CREAM}"><circle cy="-34" r="25"/><circle cx="32" cy="-11" r="25"/><circle cx="20" cy="28" r="25"/><circle cx="-20" cy="28" r="25"/><circle cx="-32" cy="-11" r="25"/></g><circle r="22" fill="${GOLD}"/></g>` },
    beanie: { box: "110 -120 364 250", svg: `<circle cx="292" cy="-62" r="38" fill="${CREAM}"/><path d="M142 82C128-76 456-76 442 82z" fill="${BLUE}"/><g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".3"><path d="M212 60C210 10 226-18 244-30M292 62V-34M372 60C374 10 358-18 340-30"/></g><rect x="126" y="54" width="332" height="50" rx="25" fill="${CREAM}"/>` },
    wizard: { box: "60 -190 464 300", svg: `<path d="M162 52L300-166Q318-186 330-160L422 52Q292 92 162 52z" fill="url(#w-night)"/><path d="M172 36Q292 70 415 36L422 58Q292 96 162 58z" fill="${RED}"/><ellipse cx="292" cy="66" rx="206" ry="26" fill="url(#w-night)"/><path d="M168 40Q292 78 416 40L424 62Q292 100 160 62z" fill="${RED}"/>${star(292, -60, 26, "#FFE39A")}${star(246, 6, 15, CREAM)}${star(350, -4, 17, "#FFE39A")}` },
    crown: { box: "160 -100 264 190", svg: `<path d="M200 42L186-52 240-12 292-76 344-12 398-52 384 42Q292 66 200 42z" fill="${GOLD}" stroke="#E0A93B" stroke-width="10" stroke-linejoin="round"/><circle cx="292" cy="14" r="13" fill="#B04A26"/><circle cx="236" cy="18" r="9" fill="#4F7F99"/><circle cx="348" cy="18" r="9" fill="#4F7F99"/>` },
    phones: { box: "20 -40 544 330", svg: `<path d="M76 190C60-70 524-70 508 190" fill="none" stroke="${DARK}" stroke-width="26" stroke-linecap="round"/><rect x="40" y="150" width="66" height="122" rx="32" fill="${RED}"/><rect x="478" y="150" width="66" height="122" rx="32" fill="${RED}"/>`,
      side: `<path d="M373 190C380 92 348 16 284 2" fill="none" stroke="${DARK}" stroke-width="26" stroke-linecap="round"/><rect x="330" y="156" width="88" height="128" rx="43" fill="${RED}"/><rect x="348" y="178" width="52" height="84" rx="26" fill="#8E3416" opacity=".5"/>` },
    glasses: { box: "90 90 404 178", svg: `<g fill="rgba(255,255,255,.16)" stroke="${DARK}" stroke-width="13"><circle cx="175" cy="179" r="66"/><circle cx="409" cy="179" r="66"/><path d="M241 170Q292 142 343 170" fill="none" stroke-linecap="round"/></g>`,
      side: `<g fill="rgba(255,255,255,.16)" stroke="${DARK}" stroke-width="13" stroke-linecap="round"><circle cx="292" cy="179" r="64"/><path d="M356 168L470 140M228 172Q206 160 190 172" fill="none"/></g>` },
    shades: { box: "90 90 404 178", svg: `<path d="M236 150Q292 132 348 150" fill="none" stroke="${DARK}" stroke-width="15" stroke-linecap="round"/><path d="M96 134H252Q262 250 178 250 92 250 96 134zM332 134H488Q492 250 406 250 322 250 332 134z" fill="url(#w-glass)"/><g stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".4"><path d="M124 160L150 208M360 160L386 208"/></g>`,
      side: `<path d="M360 150L474 132" stroke="${DARK}" stroke-width="15" stroke-linecap="round"/><path d="M214 130H372Q380 248 296 248 208 248 214 130z" fill="url(#w-glass)"/><path d="M244 158L268 206" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".4"/>` },
    bowtie: { box: "180 350 224 130", svg: `<g transform="translate(292 414)">${butterfly(BLUE)}<ellipse rx="20" ry="23" fill="#34596E"/></g>` },
    scarf: { box: "50 350 484 320", svg: `<path d="M78 372Q292 480 506 372L514 430Q292 548 70 430z" fill="${BLUE}"/><path d="M372 470L440 452 462 640 386 650z" fill="${BLUE}"/><g stroke="#E8F1F5" stroke-width="10" opacity=".8"><path d="M378 530L446 516M382 560L450 546M385 590L454 577"/></g>` },
    medal: { box: "170 370 244 220", svg: `<path d="M196 384L292 486 388 384" fill="none" stroke="${RED}" stroke-width="30" stroke-linejoin="round"/><circle cx="292" cy="520" r="52" fill="${GOLD}"/><circle cx="292" cy="520" r="38" fill="none" stroke="#B87A1E" stroke-width="5" opacity=".6"/>${star(292, 520, 27, CREAM)}` },
  };
  const HOME = { hat: [292, 30], face: [292, 179], neck: [292, 400] };   // где вещь стоит на «Капи спереди»

  /** Для каждой картинки img/pets3d: размер и места. side — голова боком (очки и наушники рисуем в профиль,
   *  бабочку и медаль — ближе к подбородку, chin), flip — смотрит вправо, back — видно только спину.  */
  const FIT = {
    "capybara": { w: 583, h: 822, hat: [292, 30, 1], face: [292, 179, 1], neck: [292, 400, 1] },
    "capybara-joy": { w: 684, h: 818, hat: [341, 30, 1.04], face: [341, 152, .95], neck: [341, 384, 1] },
    "capybara-side": { w: 617, h: 831, hat: [330, 30, .86, 4], face: [263, 178, .9], neck: [338, 398, .93, 2], chin: [205, 392, .8], side: true },
    "capybara-desk": { w: 787, h: 803, hat: [325, 24, .84, -2], face: [317, 172, .85], neck: [318, 384, .84, -3], chin: [392, 388, .62], side: true, flip: true },
    "capybara-back": { w: 585, h: 832, hat: [292, 30, 1], neck: [292, 370, 1.02], back: true },
    "hamster": { w: 565, h: 738, hat: [284, 36, .9], face: [284, 180, .72], neck: [284, 372, .98] },
    "hamster-asleep": { w: 565, h: 738, hat: [284, 36, .9], face: [284, 180, .72], neck: [284, 372, .98] },
    "hamster-side": { w: 428, h: 543, hat: [205, 26, .58, 6], face: [121, 128, .56], neck: [222, 258, .68, -4], chin: [98, 252, .5], side: true },
    "panda": { w: 564, h: 799, hat: [283, 30, .95], face: [283, 206, .76], neck: [283, 388, .98] },
    "panda-asleep": { w: 564, h: 799, hat: [283, 30, .95], face: [283, 206, .76], neck: [283, 388, .98] },
    "panda-side": { w: 467, h: 589, hat: [222, 24, .62, 4], face: [162, 152, .56], neck: [225, 272, .7, 4], chin: [118, 262, .55], side: true },
  };

  /** Вещи в новых координатах. at: { hat: [x, y, масштаб, поворот], … } */
  function dress(items, at) {
    return ["neck", "face", "hat"].map((slot) => {
      const id = items[slot], art = ART[id], small = id === "bowtie" || id === "medal", a = small && at.chin ? at.chin : at[slot];
      if (!art || !a || (at.back && small)) return "";
      const [x, y, k = 1, r = 0] = a, [hx, hy] = HOME[slot];
      return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${at.flip && art.side ? -k : k} ${k}) translate(${-hx} ${-hy})">${at.side && art.side ? art.side : art.svg}</g>`;
    }).join("");
  }
  /** Объёмный питомец в одежде: картинка и вещи одним рисунком. */
  function picture(name, items) {
    const f = FIT[name], on = f ? dress(items, f) : "";
    if (!on) return `<img src="img/pets3d/${name}.webp?v=1" alt="" draggable="false">`;
    return `<svg class="dressed" viewBox="0 0 ${f.w} ${f.h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><image href="img/pets3d/${name}.webp?v=1" width="${f.w}" height="${f.h}"/><g class="wear3">${on}</g></svg>`;
  }
  /** Одна вещь для плитки магазина. */
  const thumb = (id) => `<svg class="thing" viewBox="${ART[id].box}" aria-hidden="true">${ART[id].svg}</svg>`;

  // общие цвета вещей
  const g = (id, a, b) => `<linearGradient id="w-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const defs = document.createElement("div");
  defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${g("gold", "#FFE39A", "#D99A2B")}${g("red", "#E0714A", "#A9421F")}${g("blue", "#8FB8CE", "#4F7F99")}${g("night", "#5D7F92", "#2F4A5A")}${g("glass", "#4A3A30", "#1C130E")}</defs></svg>`;
  document.body.prepend(defs.firstElementChild);

  window.Wear = { ART, dress, picture, thumb };
})();
