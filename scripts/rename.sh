#!/usr/bin/env bash
# Rename this template to a new project name.
#
# Usage: scripts/rename.sh <new-kebab-name>
# Example: scripts/rename.sh my-dashboard
#
# Replaces, everywhere in tracked files (except this script):
#   sveltekit-template -> <new-kebab-name>
#
# Run it right after creating your project from the template, then run
# the full gate (see README) and commit the rename. Also clear the
# seeded entries under "Unreleased" in CHANGELOG.md — they describe
# the template, not your project.
set -euo pipefail

OLD_KEBAB="sveltekit-template"

if [ "$#" -ne 1 ] || [ -z "$1" ]; then
	echo "usage: $0 <new-kebab-name>" >&2
	echo "example: $0 my-dashboard" >&2
	exit 1
fi

NEW_KEBAB="$1"

if [ "$NEW_KEBAB" = "$OLD_KEBAB" ]; then
	echo "error: new name is the same as the template name" >&2
	exit 1
fi

if ! printf '%s' "$NEW_KEBAB" | grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$'; then
	echo "error: name must be kebab-case (lowercase letters, digits, hyphens)" >&2
	exit 1
fi

if ! git rev-parse --show-toplevel >/dev/null 2>&1; then
	echo "error: run this script from the repository root" >&2
	exit 1
fi

echo "Renaming $OLD_KEBAB -> $NEW_KEBAB"

# Replace in tracked files only, so node_modules/ and build output are
# never touched. The script itself is excluded: rewriting it while it
# runs would corrupt the running script.
git grep -l -e "$OLD_KEBAB" -- ':!scripts/rename.sh' | while IFS= read -r file; do
	sed -i "s/$OLD_KEBAB/$NEW_KEBAB/g" "$file"
done

echo "Done. Run 'bun run lint && bun run check && bun run test:unit && bun run build' to verify, then commit the rename."
