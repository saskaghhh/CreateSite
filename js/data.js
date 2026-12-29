/* ======= CreateSite · статические данные игры ======= */

const PRODUCTS = [
  { id: 't1',  name: 'Шаблон лендинга',      base: 60,     mult: 1.9,  icon: '▣' },
  { id: 't2',  name: 'Форма обратной связи', base: 180,    mult: 1.85, icon: '✎' },
  { id: 't3',  name: 'Тема оформления',      base: 520,    mult: 1.9,  icon: '◐' },
  { id: 't4',  name: 'Модуль оплаты',        base: 1500,   mult: 1.9,  icon: '▸' },
  { id: 't5',  name: 'AI-чат-бот',           base: 4800,   mult: 1.95, icon: '⌬' },
  { id: 't6',  name: 'CRM-модуль',           base: 14000,  mult: 2.0,  icon: '◫' },
  { id: 't7',  name: 'SEO-пакет',            base: 42000,  mult: 2.0,  icon: '≡' },
  { id: 't8',  name: 'Аналитика-дашборд',    base: 130000, mult: 2.1,  icon: '▤' },
  { id: 't9',  name: 'Мобильное приложение', base: 400000, mult: 2.2,  icon: '◨' },
  { id: 't10', name: 'Маркетинг-экосистема', base: 1200000, mult: 2.3, icon: '★' },
];

const CLIENTS = [
  'Студия «Альфа»', 'Интернет-магазин', 'Кофейня в центре', 'Салон красоты',
  'Студия фитнеса', 'Агентство SMM', 'Детский сад', 'Магазин кухонь',
  'Блог-промо', 'Онлайн-школа', 'Студия event-продаж', 'Лимузины',
];

const CODE_GOOD = [
  "const price = base * 2;",
  "fetch('/api/orders').then(r => r.json());",
  "const total = items.reduce((s, i) => s + i.price, 0);",
  "if (user.isAdmin) { openSettings(); }",
  "const name = item.title.trim();",
  "window.addEventListener('resize', render);",
  "const now = new Date().toISOString();",
  "const url = new URL('/site', location.origin);",
  "const found = list.find(i => i.id === id);",
  "button.addEventListener('click', save);",
  "const tax = total * 0.2;",
  "const count = items.filter(i => i.price > 0).length;",
];

const CODE_BAD = [
  "const price = ;",
  "if (user.isAdmin = true) { openSettings(); }",
  "button.addEventListener('click', save;",
  "const name = items.map((i) => i.title;",
  "let total = 0; total = total + ;",
  "window.addEventListener('resize', render;",
  "const url = new URL('/site', location.origin;",
  "const tax = total * Math.round(0.2 * 10;",
  "const name = item.title.trim());",
  "const found = list.find(i => i.id == id;",
  "const total = items.reduce((s, i) => s + i.price, 0));",
  "const name = item.title ? item.title.trim();",
  "const price = base * 2; const price = 1.5;",
  "const url = new URL('/site', location.origin).to;",
];

const CONTACTS = [
  { id: 'c1', name: '@malenkij',        title: 'Мелкий блогер',         price: 800,       mult: 1.5,  dur: 45 },
  { id: 'c2', name: '@techchannel',     title: 'Техканал',              price: 3200,      mult: 2.0,  dur: 60 },
  { id: 'c3', name: '@itmedia_ru',      title: 'IT-медиа',               price: 14000,     mult: 2.5,  dur: 75 },
  { id: 'c4', name: '@softprom',        title: 'Компания «СофтПром»',    price: 52000,     mult: 3.5,  dur: 90 },
  { id: 'c5', name: '@big_bloger',      title: 'Мега-блогер',            price: 220000,    mult: 5.0,  dur: 120 },
  { id: 'c6', name: '@businessleader',  title: 'Бизнес-лидер',           price: 900000,    mult: 8.0,  dur: 150 },
  { id: 'c7', name: '@bigcorp_ads',     title: 'BigCorp',                price: 4500000,   mult: 12.0, dur: 180 },
  { id: 'c8', name: '@megastar',        title: 'Мега-звезда',            price: 22000000,  mult: 20.0, dur: 180 },
];

const UPGRADES = [
  { id: 'code',      name: 'Ускоритель кода', icon: '>_', desc: '+60% к награде за ответы в консоли за уровень', base: 180,   mult: 3.2, max: 20 },
  { id: 'price',     name: 'Наценка',        icon: '◈',  desc: '+25% к цене продажи за уровень',               base: 350,   mult: 3.1, max: 20 },
  { id: 'marketing', name: 'Маркетинг',      icon: '▲',  desc: '+1 слот для новых заказов на сайте',           base: 500,   mult: 3.0, max: 10 },
  { id: 'storage',   name: 'Склад',          icon: '▤',  desc: '+5 вместимости склада',                        base: 240,   mult: 2.8, max: 15 },
  { id: 'speed',     name: 'Скорость сервера', icon: '»', desc: 'Заказы приходят чаще: 10 → 8 → 6 → 4 → 2 сек', base: 2200,  mult: 4.0, max: 4 },
  { id: 'automation', name: 'Автоматизация', icon: '◉',  desc: 'Заказы продаются автоматически',               base: 25000, mult: 1.0, max: 1 },
];

const LOANS = [
  { id: 'l1', face: 10000,     rate: 0.10 },
  { id: 'l2', face: 50000,     rate: 0.15 },
  { id: 'l3', face: 200000,    rate: 0.20 },
  { id: 'l4', face: 1000000,   rate: 0.25 },
  { id: 'l5', face: 10000000,  rate: 0.30 },
  { id: 'l6', face: 100000000, rate: 0.35 },
];

const ACHIEVEMENTS = [
  { id: 'a1',  name: 'Первый заработок',        desc: 'Суммарно заработать 50 ₽',          target: 50,         val: s => s.totalEarned,   reward: 50 },
  { id: 'a2',  name: 'Три верных ответа',       desc: '3 верных ответа в консоли',         target: 3,          val: s => s.codeCorrect,   reward: 150 },
  { id: 'a3',  name: 'Первый заказ',           desc: 'Выполнить первый заказ',             target: 1,          val: s => s.sales,        reward: 150 },
  { id: 'a4',  name: 'Тысячник',                desc: 'Баланс 1 000 ₽',                      target: 1000,       val: s => s.money,        reward: 300 },
  { id: 'a5',  name: 'Десятитысячник',          desc: 'Баланс 10 000 ₽',                    target: 10000,      val: s => s.money,        reward: 1500 },
  { id: 'a6',  name: 'Пятнадцать заказов',      desc: 'Выполнить 15 заказов',               target: 15,         val: s => s.sales,        reward: 2500 },
  { id: 'a7',  name: 'Рекламщик',               desc: 'Запустить рекламу у контакта',       target: 1,          val: s => s.adsLaunched,  reward: 1200 },
  { id: 'a8',  name: 'Заёмщик',                 desc: 'Взять первый кредит',                target: 1,          val: s => s.loansTaken,   reward: 400 },
  { id: 'a9',  name: 'Платёжная история',       desc: 'Погасить взятый кредит',             target: 1,          val: s => s.debtPaid,     reward: 1800 },
  { id: 'a10', name: 'Качество кода 100',        desc: 'Качество кода сайта 100',             target: 100,        val: s => s.quality,      reward: 5000 },
  { id: 'a11', name: 'Стотысячник',             desc: 'Баланс 100 000 ₽',                   target: 100000,     val: s => s.money,        reward: 10000 },
  { id: 'a12', name: 'Миллионер',               desc: 'Баланс 1 000 000 ₽',                 target: 1000000,    val: s => s.money,        reward: 60000 },
  { id: 'a13', name: 'Десятимиллионер',         desc: 'Баланс 10 000 000 ₽',                target: 10000000,   val: s => s.money,        reward: 300000 },
  { id: 'a14', name: 'Стомиллионник',           desc: 'Баланс 100 000 000 ₽',               target: 100000000,  val: s => s.money,        reward: 1500000 },
  { id: 'a15', name: 'Сайт за 1 млрд',          desc: 'Продать сайт за 1 000 000 000 ₽',    target: 1,          val: s => s.soldSite ? 1 : 0, reward: 0 },
];

const PHONE_APPS = [
  { id: 'games',    name: 'Мини-игры', icon: '▸',  sub: '2048 · Сапёр · Казино' },
  { id: 'social',   name: 'Соцсети',   icon: '@',  sub: 'Реклама у блогеров' },
  { id: 'shop',     name: 'Магазин',   icon: '▤',  sub: 'Улучшения сайта' },
  { id: 'settings', name: 'Настройки', icon: '#',  sub: 'Оптимизация и прогресс' },
  { id: 'bank',     name: 'Банк',      icon: '▦',  sub: 'Кредиты и долги' },
];

const CTX = {
  visitors: 'посетителей',
};

window.GAME_DATA = {
  PRODUCTS, CLIENTS, CODE_GOOD, CODE_BAD, CONTACTS, UPGRADES,
  LOANS, ACHIEVEMENTS, PHONE_APPS, CTX,
};
