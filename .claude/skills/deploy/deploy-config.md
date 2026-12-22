# Параметры публикации

| Параметр | Значение |
|---|---|
| Репозиторий | `kutya001/ER-Diagram` |
| Ветка | `main`, корень репозитория |
| Публикуемый файл | `index.html` (результат `npm run build`) |
| Сайт | https://kutya001.github.io/ER-Diagram/ |
| Прежняя версия | https://kutya001.github.io/ER-Diagram/legacy/ |

- `.nojekyll` нужен, чтобы Pages отдавал файлы без обработки.
- Настройка Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.
- Откат: `git revert <коммит>` и обычный push.
