---
description: Проверить текущие изменения перед коммитом
argument-hint: "[ветка или файл]"
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(npm run check), Bash(npm test), Read, Grep, Glob, Task
---
Проверь изменения: $ARGUMENTS (если пусто — незакоммиченные правки).

!`git status --short`

1. Посмотри diff файлов в `src/`, `tests/`, `scripts/`. `index.html` построчно не читай: он собирается.
2. Запусти `npm test`.
3. Поручи проверку агенту `code-reviewer`; если затронуты вывод в HTML, загрузка файлов или `.claude/`, ещё и `security-auditor`.
4. Выдай список замечаний от важных к мелким: файл и строка, что сломается, как исправить. Код не меняй.
