#!/usr/bin/env bash
# Rename this template to a new project name.
#
# Usage: scripts/rename.sh <new-kebab-name> [github-owner]
# Example: scripts/rename.sh my-dashboard
#          scripts/rename.sh my-dashboard my-github-user
#
# The current name is derived from package.json ("name"), not
# hardcoded, so the script is re-runnable: rename again later and it
# replaces whatever the project is currently called. The optional
# second argument replaces the GitHub owner in the repository field
# and README URLs; without it the owner is left as-is.
#
# Replaces, everywhere in tracked files (except this script):
#   <current-name> -> <new-kebab-name>
#   github:<old-owner>/ and github.com/<old-owner>/ -> new owner
#
# What it does not rename: identity. The "author" field in
# package.json, the commit-author rule in AGENTS.md, the contact
# email in CODE_OF_CONDUCT.md and SECURITY.md, and the copyright
# holder in LICENSE-MIT / LICENSE-APACHE name the template author.
# Edit those to your own name/email if you are not them.
#
# Run it right after creating your project from the template, then
# run the full gate (see README) and commit the rename. Also clear
# the seeded entries under "Unreleased" in CHANGELOG.md — they
# describe the template, not your project.
set -euo pipefail

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ] || [ -z "$1" ]; then
	echo "usage: $0 <new-kebab-name> [github-owner]" >&2
	echo "example: $0 my-dashboard my-github-user" >&2
	exit 1
fi

NEW_KEBAB="$1"
NEW_OWNER="${2:-}"

if ! printf '%s' "$NEW_KEBAB" | grep -qE '^[a-z0-9]+(-[a-z0-9]+)*$'; then
	echo "error: name must be kebab-case (lowercase letters, digits, hyphens)" >&2
	exit 1
fi

if [ -n "$NEW_OWNER" ] && ! printf '%s' "$NEW_OWNER" | grep -qE '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?$'; then
	echo "error: github-owner must be a valid GitHub username" >&2
	exit 1
fi

if ! git rev-parse --show-toplevel >/dev/null 2>&1; then
	echo "error: run this script from the repository root" >&2
	exit 1
fi

if [ ! -f package.json ]; then
	echo "error: package.json not found; run this script from the repository root" >&2
	exit 1
fi

# Derive the current identity from package.json so a second rename
# works: "name" is the current project name, and "repository"
# (github:<owner>/<name>) carries the current owner.
OLD_KEBAB="$(sed -n 's/.*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' package.json | head -n 1)"
OLD_OWNER="$(sed -n 's/.*"repository"[[:space:]]*:[[:space:]]*"github:\([^/"]*\)\/.*/\1/p' package.json | head -n 1)"

if [ -z "$OLD_KEBAB" ]; then
	echo "error: could not read current name from package.json" >&2
	exit 1
fi

if [ "$NEW_KEBAB" = "$OLD_KEBAB" ] && { [ -z "$NEW_OWNER" ] || [ "$NEW_OWNER" = "$OLD_OWNER" ]; }; then
	echo "error: new name/owner is the same as the current one" >&2
	exit 1
fi

# Replace in tracked files only, so node_modules/ and build output
# are never touched. The script itself is excluded: rewriting it
# while it runs would corrupt the running script. Names and owners
# are validated above to characters that are safe in a sed pattern.
replace_everywhere() {
	local from="$1" to="$2" files
	files="$(git grep -l -F -e "$from" -- ':!scripts/rename.sh' || true)"
	if [ -n "$files" ]; then
		printf '%s\n' "$files" | while IFS= read -r file; do
			sed -i "s|$from|$to|g" "$file"
		done
	fi
}

if [ "$NEW_KEBAB" != "$OLD_KEBAB" ]; then
	echo "Renaming $OLD_KEBAB -> $NEW_KEBAB"
	replace_everywhere "$OLD_KEBAB" "$NEW_KEBAB"
fi

if [ -n "$NEW_OWNER" ] && [ "$NEW_OWNER" != "$OLD_OWNER" ]; then
	if [ -z "$OLD_OWNER" ]; then
		echo "warning: no github owner found in package.json repository; owner not replaced" >&2
	else
		echo "Replacing GitHub owner $OLD_OWNER -> $NEW_OWNER"
		replace_everywhere "github:$OLD_OWNER/" "github:$NEW_OWNER/"
		replace_everywhere "github.com/$OLD_OWNER/" "github.com/$NEW_OWNER/"
	fi
fi

echo "Done. If you are not the template author, also update identity:"
echo "the \"author\" field in package.json, the commit-author rule in"
echo "AGENTS.md, the contact email in CODE_OF_CONDUCT.md / SECURITY.md,"
echo "and the copyright holder in LICENSE-MIT / LICENSE-APACHE."
echo "Run 'bun run lint && bun run check && bun run test:unit && bun run build'"
echo "to verify, then commit the rename."
