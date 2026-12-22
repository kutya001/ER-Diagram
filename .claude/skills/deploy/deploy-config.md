# Параметры публикации

| Параметр | Значение |
|---|---|
| Репозиторий | `kutya001/ER-Diagram` |
| Ветка | `main`, корень репозитория |
| Публикуемые файлы | `index.html` и `sw.js` (результат `npm run build`), `manifest.webmanifest`, `icons/` |
| Сайт | https://kutya001.github.io/ER-Diagram/ |
| Прежняя версия | https://kutya001.github.io/ER-Diagram/legacy/ |

- `.nojekyll` нужен, чтобы Pages отдавал файлы без обработки.
- Настройка Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.
- Откат: `git revert <коммит>` и обычный push.
