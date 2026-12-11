// Verify every installed dependency — production and dev alike —
// uses an allowlisted licence. This is a template: the whole tree
// ships into every consuming project's dev environment and CI, so
// devDependencies are held to the same policy as production ones.
// Unknown or unlisted licences fail the check; adding one is a
// deliberate decision, never a silent pass.
//
// No dependencies of its own: it walks node_modules (including
// nested copies and scoped packages) and reads each package.json.
// Run after `bun install`; CI runs it in the Quality job.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = new Set([
	'MIT',
	'Apache-2.0',
	'ISC',
	'BSD-2-Clause',
	'BSD-3-Clause',
	'0BSD',
	'Unlicense',
	'CC0-1.0',
	'MPL-2.0',
	'BlueOak-1.0.0',
	// SIL Open Font License: the bundled font packages
	// (@fontsource-variable/*). Permissive for embedding and
	// redistribution; the fonts are assets, not linked code.
	'OFL-1.1'
]);

// Evaluate an SPDX expression against the allowlist: AND requires
// every side allowed, OR requires one side allowed (the consumer
// may choose that licence), WITH keeps the base licence verdict
// (the exception only relaxes its terms). Unknown identifiers fail.
function expressionAllowed(expression) {
	const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? [];
	let pos = 0;

	function parsePrimary() {
		const token = tokens[pos++];
		if (token === '(') {
			const value = parseOr();
			if (tokens[pos++] !== ')') return false;
			return value;
		}
		if (token === undefined) return false;
		const allowed = ALLOWED.has(token);
		if (tokens[pos] === 'WITH') {
			pos += 2; // skip WITH and the exception identifier
		}
		return allowed;
	}

	function parseAnd() {
		let value = parsePrimary();
		while (tokens[pos] === 'AND') {
			pos++;
			value = parsePrimary() && value;
		}
		return value;
	}

	function parseOr() {
		let value = parseAnd();
		while (tokens[pos] === 'OR') {
			pos++;
			value = parseAnd() || value;
		}
		return value;
	}

	const result = parseOr();
	return result && pos === tokens.length;
}

// Some packages ship a LICENSE file but no "license" field. Detect
// only unambiguous licence texts; anything else stays unknown and
// fails, so this is evidence-based, not a silent pass.
function licenceFromFile(packageDir) {
	for (const name of readdirSync(packageDir)) {
		if (!/^licen[cs]e/i.test(name)) continue;
		const head = readFileSync(join(packageDir, name), 'utf8').slice(0, 512);
		if (/^MIT License\b/m.test(head) || /Permission is hereby granted, free of charge/.test(head)) {
			return 'MIT (from LICENSE file)';
		}
		if (/Apache License\s*\n\s*Version 2\.0/.test(head)) {
			return 'Apache-2.0 (from LICENSE file)';
		}
	}
	return undefined;
}

function declaredLicence(pkg, packageDir) {
	if (typeof pkg.license === 'string') return pkg.license;
	if (pkg.license && typeof pkg.license.type === 'string') return pkg.license.type;
	if (Array.isArray(pkg.licenses)) {
		const types = pkg.licenses
			.map((entry) => (typeof entry === 'string' ? entry : entry?.type))
			.filter(Boolean);
		if (types.length > 0) return `(${types.join(' OR ')})`;
	}
	return licenceFromFile(packageDir);
}

// Collect package roots: a directory directly under a node_modules
// directory, or under an @scope directory inside one. Nested
// node_modules inside packages are walked too.
function collectPackages(dir, found) {
	if (!existsSync(dir)) return;
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
		if (entry.name.startsWith('.')) continue;
		const path = join(dir, entry.name);
		if (entry.name.startsWith('@')) {
			collectPackages(path, found);
			continue;
		}
		const manifest = join(path, 'package.json');
		if (existsSync(manifest)) {
			found.push(path);
			collectPackages(join(path, 'node_modules'), found);
		}
	}
}

const packageDirs = [];
collectPackages('node_modules', packageDirs);

if (packageDirs.length === 0) {
	console.error('No packages found under node_modules — run `bun install` first.');
	process.exit(1);
}

const byLicence = new Map();
let failed = false;

for (const dir of packageDirs) {
	let pkg;
	try {
		pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
	} catch {
		console.error(`FAIL unreadable package.json in ${dir}`);
		failed = true;
		continue;
	}
	const id = `${pkg.name ?? dir}@${pkg.version ?? 'unknown'}`;
	const licence = declaredLicence(pkg, dir);
	if (licence === undefined) {
		console.error(`FAIL ${id}: no licence declared and no recognisable LICENSE file`);
		failed = true;
		continue;
	}
	const expression = licence.replace(/ \(from LICENSE file\)$/, '');
	const ok = expressionAllowed(expression);
	if (!byLicence.has(licence)) byLicence.set(licence, []);
	byLicence.get(licence).push(id);
	if (!ok) failed = true;
}

for (const [licence, ids] of [...byLicence.entries()].sort()) {
	const expression = licence.replace(/ \(from LICENSE file\)$/, '');
	const ok = expressionAllowed(expression);
	process.stdout.write(`${ok ? 'OK  ' : 'FAIL'} ${licence}: ${ids.length} package(s)\n`);
	if (!ok) {
		for (const id of ids.sort()) process.stdout.write(`       ${id}\n`);
	}
}

if (failed) {
	console.error('Licence check failed: unlisted or unknown licence in installed dependencies.');
	console.error('Adding a licence to the allowlist in scripts/check-licenses.mjs is a deliberate,');
	console.error('reviewed decision — document why in the same commit.');
	process.exit(1);
}
process.stdout.write(`Licence check OK (${packageDirs.length} installed packages).\n`);
