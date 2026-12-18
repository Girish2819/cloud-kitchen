#!/usr/bin/env bash
set -euo pipefail

status=0

for example in .env.compose.example backend/.env.example backend/.env.test.example frontend/.env.example; do
    if [[ ! -f "$example" ]] || ! git ls-files --error-unmatch -- "$example" >/dev/null 2>&1; then
        printf 'Missing tracked environment example: %s\n' "$example" >&2
        status=1
    fi
done

while IFS= read -r -d '' path; do
    case "${path##*/}" in
        .env.example|.env.*.example) ;;
        .env|.env.*)
            printf 'Tracked environment file: %s\n' "$path" >&2
            status=1
            ;;
    esac
done < <(git ls-files -z)

exit "$status"
