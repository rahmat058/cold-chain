#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="${1:-git-log.md}"
SECTION="## Commit Log"

if [ ! -f "$LOG_FILE" ]; then
  printf '# AI Agent Log\n\n%s\n\n' "$SECTION" > "$LOG_FILE"
fi

if ! grep -Fxq "$SECTION" "$LOG_FILE"; then
  printf '\n%s\n\n' "$SECTION" >> "$LOG_FILE"
else
  printf '\n' >> "$LOG_FILE"
fi

added=0
while IFS=$'\t' read -r sha date author subject; do
  [ -z "$sha" ] && continue
  if grep -Fq "$sha" "$LOG_FILE"; then
    continue
  fi
  printf -- '- `%s` (%s) %s — %s\n' "$sha" "$date" "$author" "$subject" >> "$LOG_FILE"
  added=$((added + 1))
done < <(git log --reverse --date=short --pretty=format:'%H%x09%ad%x09%an%x09%s')

echo "Appended $added commit(s) to $LOG_FILE"
