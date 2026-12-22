#!/usr/bin/env bash
# PreToolUse для Bash: останавливает опасные команды. Код 2 — отказ, причина уходит в stderr.
cmd=$(node -e '
  let s = "";
  process.stdin.on("data", (d) => (s += d)).on("end", () => {
    process.stdout.write(String(JSON.parse(s).tool_input?.command ?? ""));
  });') || { echo "validate-bash: не удалось разобрать команду" >&2; exit 2; }

deny() { echo "Заблокировано: $1" >&2; exit 2; }
has() { grep -Eq -- "$1" <<<"$cmd"; }

has 'git[^|;&]* push[^|;&]*( --force( |$)| -f( |$)| \+[A-Za-z])' && deny "принудительный push переписывает историю; допустим только --force-with-lease"
has 'git[^|;&]* add[^|;&]*( -f( |$)| --force( |$))' && deny "git add -f обходит .gitignore; так в публичный репозиторий может попасть выгрузка базы"
has 'git[^|;&]* commit[^|;&]* --no-verify' && deny "не пропускайте проверки перед коммитом"
has 'rm +(-[A-Za-z]+ +)*-[A-Za-z]*[rR][A-Za-z]* +(-[A-Za-z]+ +)*(/|~|\.|\.\.|\*|\.git|src|legacy)/?( |;|&|$)' && deny "рекурсивное удаление важной папки"
exit 0
