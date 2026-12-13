# Maria's English Garden

Тренажёр английского для мамы. Сайт: https://katesharova03-cyber.github.io (закрыт от поисковиков).

## Устройство
- `index.html` — приложение (код). Данные уроков не здесь.
- `data/base.js` — темы, задания и словарь по урокам до 11.12.2026.
- `data/lessons.js` — `LAST_CLASS` (дата последнего обработанного урока) и список `LESSON_FILES`.
- `data/ГГГГ-ММ-ДД.js` — один файл на каждый новый урок: `TOPICS.push(...); EX.push(...); DICT.push(...);`
- `data/sync.js` — адрес облака (Cloudflare Worker `english-garden`, KV `PROGRESS`).
- `tools/check.js` — проверка данных: `node tools/check.js`.

## Новый урок
1. Создать `data/ГГГГ-ММ-ДД.js` (дата урока).
2. Дописать имя файла в `LESSON_FILES` перед `/*@@LESSONS_END@@*/` и обновить `LAST_CLASS`.
3. `node tools/check.js` → OK → commit и push в `main`.

id заданий не менять и не удалять: по ним хранится прогресс.

## Прогресс
Личная ссылка с `?u=<код>` запоминает код в браузере; прогресс сливается между устройством и облаком (GET/PUT `/p/<код>`).
