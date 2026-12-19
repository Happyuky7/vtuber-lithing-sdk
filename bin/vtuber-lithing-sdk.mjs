#!/usr/bin/env node
// vtuber-lithing-sdk validate <folder-or-zip>
// Applies the application installer's rules to an extension folder or ZIP.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { checkManifest, iconFileProblem, MANIFEST_VERSION } from '../dist/manifest.js';
import { SDK_VERSION, sdkSatisfies } from '../dist/version.js';

const usage = 'Usage: vtuber-lithing-sdk validate <extension folder or .zip>';

/** Files of a ZIP by path, read lazily. Enough of the format for extension ZIPs (stored or deflated). */
function readZip(path) {
  const data = readFileSync(path);
  let end = -1;
  for (let offset = data.length - 22; offset >= Math.max(0, data.length - 65557); offset--) {
    if (data.readUInt32LE(offset) === 0x06054b50) { end = offset; break; }
  }
  if (end < 0) throw new Error('Not a ZIP file.');
  const count = data.readUInt16LE(end + 10);
  let offset = data.readUInt32LE(end + 16);
  const files = new Map();
  for (let index = 0; index < count; index++) {
    if (data.readUInt32LE(offset) !== 0x02014b50) throw new Error('Damaged ZIP central directory.');
    const method = data.readUInt16LE(offset + 10);
    const compressed = data.readUInt32LE(offset + 20);
    const size = data.readUInt32LE(offset + 24);
    const nameLength = data.readUInt16LE(offset + 28);
    const extraLength = data.readUInt16LE(offset + 30);
    const commentLength = data.readUInt16LE(offset + 32);
    const local = data.readUInt32LE(offset + 42);
    const name = data.subarray(offset + 46, offset + 46 + nameLength).toString('utf8');
    offset += 46 + nameLength + extraLength + commentLength;
    if (name.endsWith('/')) continue;
    files.set(name, {
      size,
      read() {
        const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
        const raw = data.subarray(start, start + compressed);
        if (method === 0) return raw;
        if (method === 8) return inflateRawSync(raw);
        throw new Error(`${name}: unsupported compression method ${method}.`);
      }
    });
  }
  return files;
}

function source(target) {
  if (statSync(target).isDirectory()) {
    return {
      kind: 'folder',
      exists: (path) => existsSync(join(target, path)) && statSync(join(target, path)).isFile(),
      size: (path) => statSync(join(target, path)).size,
      read: (path) => readFileSync(join(target, path))
    };
  }
  const files = readZip(target);
  return {
    kind: 'zip',
    exists: (path) => files.has(path),
    size: (path) => files.get(path).size,
    read: (path) => files.get(path).read()
  };
}

function validate(target) {
  const errors = [];
  const warnings = [];
  const files = source(target);
  if (!files.exists('manifest.json')) return { errors: [`manifest.json is missing${files.kind === 'zip' ? ' at the root of the ZIP' : ''}.`], warnings };
  if (files.size('manifest.json') > 1024 * 1024) return { errors: ['manifest.json exceeds 1 MB.'], warnings };
  let raw;
  try { raw = JSON.parse(files.read('manifest.json').toString('utf8').replace(/^﻿/, '')); }
  catch (error) { return { errors: [`manifest.json is not valid JSON: ${error.message}`], warnings }; }

  const check = checkManifest(raw);
  errors.push(...check.errors.map((issue) => issue.message));
  warnings.push(...check.warnings);
  const manifest = check.manifest;
  if (!manifest) return { errors, warnings };

  if (manifest.sdkVersion && !sdkSatisfies(SDK_VERSION, manifest.sdkVersion)) {
    warnings.push(`sdkVersion ${manifest.sdkVersion} is newer than this SDK package (${SDK_VERSION}) or of another major version.`);
  }
  if (!manifest.sdkVersion) warnings.push('sdkVersion is missing: the application assumes its own version and logs a warning.');
  if (!files.exists(manifest.entry)) errors.push(`The entry ${manifest.entry} does not exist${files.kind === 'folder' ? ' (build first?)' : ''}.`);
  const localeFile = `${manifest.locales.replace(/\/$/, '')}/en.json`;
  let english;
  if (!files.exists(localeFile)) errors.push(`The English fallback ${localeFile} is missing.`);
  else {
    try { english = JSON.parse(files.read(localeFile).toString('utf8').replace(/^﻿/, '')); }
    catch (error) { errors.push(`${localeFile} is not valid JSON: ${error.message}`); }
  }
  if (manifest.icon) {
    if (!files.exists(manifest.icon)) errors.push(`The icon ${manifest.icon} does not exist.`);
    else {
      const problem = iconFileProblem(manifest.icon, new Uint8Array(files.read(manifest.icon)));
      if (problem) errors.push(problem);
    }
  }
  if (english && typeof english === 'object') {
    const keys = [
      ...(manifest.consent ? [manifest.consent.title, manifest.consent.text, ...(manifest.consent.confirmations ?? [])] : []),
      ...Object.values(manifest.permissions?.reasons ?? {})
    ];
    for (const key of keys) if (typeof english[key] !== 'string') warnings.push(`Locale key "${key}" is not in ${localeFile}.`);
  }
  return { errors, warnings, manifest };
}

const [command, target] = process.argv.slice(2);
if (command !== 'validate' || !target) {
  console.error(usage);
  process.exit(command === '--help' || command === '-h' ? 0 : 2);
}
const path = resolve(target);
if (!existsSync(path)) {
  console.error(`Not found: ${path}`);
  process.exit(2);
}
let result;
try { result = validate(path); }
catch (error) { result = { errors: [error.message], warnings: [] }; }
for (const warning of result.warnings) console.warn(`warning: ${warning}`);
for (const error of result.errors) console.error(`error: ${error}`);
if (result.errors.length) {
  console.error(`✗ ${target}: ${result.errors.length} error(s).`);
  process.exit(1);
}
console.log(`✓ ${target}: ${result.manifest.id} ${result.manifest.version}, manifest format ${result.manifest.manifestVersion} (this SDK reads up to ${MANIFEST_VERSION}).`);
