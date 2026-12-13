// Проверка данных уроков: node tools/check.js
// Загружает data/base.js, data/lessons.js и все файлы из LESSON_FILES так же, как сайт,
// и проверяет: синтаксис, уникальность id, темы, ответы choice, пропуски cloze, файлы на месте.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = vm.createContext({ console });
const run = f => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
let bad = [];
try {
  run("data/base.js"); run("data/lessons.js"); run("data/sync.js");
  const top = vm.runInContext("typeof SPEAKOUT_TOP==='string'?SPEAKOUT_TOP:''", ctx);
  if (!top) bad.push("Нет SPEAKOUT_TOP в data/lessons.js");
  const files = vm.runInContext("LESSON_FILES", ctx);
  const dateRe = /^(speakout-)?\d{4}-\d{2}-\d{2}\.js$/;
  files.forEach(f => {
    if (!dateRe.test(f)) bad.push("Имя файла урока не ГГГГ-ММ-ДД.js / speakout-ГГГГ-ММ-ДД.js: " + f);
    if (!fs.existsSync(path.join(root, "data", f))) bad.push("Нет файла data/" + f);
    else run("data/" + f);
  });
  const last = vm.runInContext("LAST_CLASS", ctx);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(last)) bad.push("LAST_CLASS не в формате ГГГГ-ММ-ДД");
  const classFiles = files.filter(f => !f.startsWith("speakout-"));
  if (classFiles.length && classFiles[classFiles.length - 1].slice(0, 10) > last) bad.push("LAST_CLASS раньше последнего файла урока");
  const { TOPICS, EX, DICT } = vm.runInContext("({TOPICS,EX,DICT})", ctx);
  const tids = new Set(), ids = new Set();
  TOPICS.forEach(t => { if (tids.has(t.id)) bad.push("Повтор темы " + t.id); tids.add(t.id); if (!t.ru || !t.rule) bad.push("Тема без ru/rule: " + t.id); });
  const kinds = new Set(["choice", "type", "cloze", "drag", "order", "fix", "match", "pic"]);
  EX.forEach(e => {
    if (!e.id) bad.push("Задание без id");
    if (ids.has(e.id)) bad.push("Повтор id " + e.id); ids.add(e.id);
    if (!tids.has(e.t)) bad.push(e.id + ": нет темы " + e.t);
    if (!kinds.has(e.k)) bad.push(e.id + ": неизвестный вид " + e.k);
    if (!e.why) bad.push(e.id + ": нет why");
    if (e.k === "choice" && !(Array.isArray(e.o) && e.o.includes(e.a))) bad.push(e.id + ": ответ a не входит в o");
    if (e.k === "type" && !(Array.isArray(e.a) && e.a.length)) bad.push(e.id + ": у type a должен быть массивом");
    if (e.k === "cloze" && !/\[\[.+?\|.+?\]\]/.test(e.s || "")) bad.push(e.id + ": у cloze нет [[ответ|подсказка]]");
    if (e.k === "drag" && !(Array.isArray(e.a) && e.a.every(x => e.bank.includes(x)) && (e.q.match(/___/g) || []).length === e.a.length)) bad.push(e.id + ": drag — ответы/пропуски не сходятся");
    if (e.k === "fix" && !(e.s || "").split(" ").some(t => t.replace(/[.,!?]/g, "") === e.bad)) bad.push(e.id + ": fix — bad должен быть одним словом из s");
    if ((e.k === "match" || e.k === "pic") && !(Array.isArray(e.p) && e.p.length >= 2)) bad.push(e.id + ": match/pic без пар");
  });
  const words = new Set();
  DICT.forEach(d => { const k = String(d.w).toLowerCase(); if (words.has(k)) bad.push("Повтор слова в DICT: " + d.w); words.add(k); if (!Array.isArray(d.ex) || !d.ex.length) bad.push("Слово без примеров: " + d.w); });
  console.log(`Темы: ${TOPICS.length}, задания: ${EX.length}, слова: ${DICT.length}, LAST_CLASS: ${last}, файлов уроков: ${files.length}`);
} catch (e) { bad.push("Ошибка выполнения: " + e.message); }
if (bad.length) { console.error("ОШИБКИ:\n- " + bad.join("\n- ")); process.exit(1); }
console.log("OK");
