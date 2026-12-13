/*
  Питомцы: кто есть, что говорят и что на них надето.
  Картинки лежат в img/pets3d, одежда — в js/wear.js, позы — в js/app.js (PET3D).
*/
(function () {
  const SPECIES = {
    capybara: {
      title: "Капибара",
      about: "Невозмутима при любом дедлайне. Учит спокойно и без паники.",
      phrases: ["Спокойно, всё успеем.", "Один вопрос — и чай.", "Без паники, по порядку.", "Хороший темп."],
    },
    hamster: {
      title: "Хомяк",
      about: "Набивает щёки знаниями про запас. Любит частые маленькие занятия.",
      phrases: ["Ещё один факт в запас!", "Щёки полны знаний.", "Маленькими шагами — далеко.", "Давай ещё вопросик?"],
    },
    panda: {
      title: "Панда",
      about: "Учится без спешки, но каждый день. Ценит режим и перерывы.",
      phrases: ["Спокойно и по шагам.", "Без спешки, но каждый день.", "Хороший ритм. Продолжим?", "Маленькие шаги — большой результат."],
    },
  };
  // Этих питомцев больше нет. Ученик с таким питомцем выбирает нового, а прогресс остаётся (см. Game.loadPet).
  const RETIRED = ["sheep", "duck", "hedgehog"];

  // ---------- одежда из гардероба ----------
  const ITEMS = {
    bow: { slot: "hat", title: "Бантик", price: 40 },
    flower: { slot: "hat", title: "Цветочек", price: 50 },
    beanie: { slot: "hat", title: "Шапочка", price: 70 },
    phones: { slot: "hat", title: "Наушники", price: 130 },
    wizard: { slot: "hat", title: "Шляпа волшебника", price: 150 },
    crown: { slot: "hat", title: "Корона", price: 250 },
    glasses: { slot: "face", title: "Очки отличника", price: 40 },
    shades: { slot: "face", title: "Солнечные очки", price: 90 },
    bowtie: { slot: "neck", title: "Бабочка", price: 50 },
    scarf: { slot: "neck", title: "Шарф", price: 80 },
    medal: { slot: "neck", title: "Медаль отличника", price: 120 },
  };
  let WEAR = { animal: null, items: {} };     // что надето на питомца пользователя
  function setWear(animal, items) { WEAR = { animal, items: items || {} }; }

  window.Pets = { SPECIES, RETIRED, ITEMS, setWear, worn: (animal) => (WEAR.animal === animal ? WEAR.items : {}) };
})();
