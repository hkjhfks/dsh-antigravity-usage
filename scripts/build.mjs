#!/usr/bin/env node
/**
 * Build script for dsh-antigravity-usage:
 * 1. Compiles Host TypeScript files (src/*.ts -> lib/*.js) using `tsc` when available,
 *    or Node 24's built-in `module.stripTypeScriptTypes` as zero-dependency fallback.
 * 2. Composes modular browser client sources (src/client/*) + styles.css into lib/client.js.
 */
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

const CLIENT_ORDER = [
  'rpc.js',
  'charts.js',
  'dock.js',
  'context-panel.js',
  'page-overview.js',
  'page-quota.js',
  'page-models-speed.js',
  'page-requests.js',
  'settings.js',
  'main.js',
]

function isLink(p) {
  try { return lstatSync(p).isSymbolicLink() } catch { return false }
}

function linkIfPresent(name, absolute) {
  if (!existsSync(join(absolute, 'package.json')) && !existsSync(join(absolute, 'node', 'package.json'))) return
  const link = join(root, 'node_modules', name)
  mkdirSync(dirname(link), { recursive: true })
  const isWin = process.platform === 'win32'
  const wanted = isWin ? absolute : relative(dirname(link), absolute)
  if (existsSync(link) || isLink(link)) {
    if (isLink(link) && resolve(dirname(link), readlinkSync(link)) === resolve(absolute)) return
    rmSync(link, { recursive: true, force: true })
  }
  symlinkSync(wanted, link, isWin ? 'junction' : 'dir')
}

function tryLinkPeers() {
  const checkout = process.env.DSH_CHECKOUT ? resolve(process.env.DSH_CHECKOUT) : undefined
  if (checkout && existsSync(join(checkout, 'vendor', 'cordis', 'package.json'))) {
    linkIfPresent('@deepseek-ai/cordis', join(checkout, 'vendor', 'cordis'))
    linkIfPresent('@deepseek-ai/dsh-typert-protocol', join(checkout, 'packages', 'typert', 'protocol'))
    linkIfPresent('@types', join(checkout, 'node_modules', '@types'))
    return checkout
  }
  const globalDsh = process.env.DSH_INSTALL_DIR || join(homedir(), '.npm-global', 'lib', 'node_modules', '@deepseek-ai', 'dsh')
  if (existsSync(join(globalDsh, 'node_modules', '@deepseek-ai', 'cordis', 'package.json'))) {
    linkIfPresent('@deepseek-ai/cordis', join(globalDsh, 'node_modules', '@deepseek-ai', 'cordis'))
    linkIfPresent('@deepseek-ai/dsh-typert-protocol', join(globalDsh, 'node_modules', '@deepseek-ai', 'dsh-typert-protocol'))
  }
  return checkout
}

const repo = tryLinkPeers()

const tscCandidates = [
  join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  repo ? join(repo, 'node_modules', 'typescript', 'bin', 'tsc') : undefined,
  join(root, '..', 'node_modules', 'typescript', 'bin', 'tsc'),
].filter(Boolean)
const tscBin = tscCandidates.find((p) => existsSync(p))

function rewriteRelativeTsImports(code) {
  return code
    .replace(/(from\s+['"])(\.[^'"]+?)\.ts(['"])/g, '$1$2.js$3')
    .replace(/(import\s+['"])(\.[^'"]+?)\.ts(['"])/g, '$1$2.js$3')
    .replace(/(import\s*\(\s*['"])(\.[^'"]+?)\.ts(['"]\s*\))/g, '$1$2.js$3')
}

function transpileWithNodeStrip() {
  const srcDir = join(root, 'src')
  const libDir = join(root, 'lib')
  mkdirSync(libDir, { recursive: true })
  const entries = readdirSync(srcDir, { withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.ts')) continue
    const srcPath = join(srcDir, entry.name)
    const outPath = join(libDir, entry.name.replace(/\.ts$/, '.js'))
    const raw = readFileSync(srcPath, 'utf8')
    const stripped = stripTypeScriptTypes(raw, { mode: 'transform', sourceUrl: entry.name })
    const rewritten = rewriteRelativeTsImports(stripped)
    writeFileSync(outPath, rewritten, 'utf8')
  }
}

function syntaxCheckJsFiles(files) {
  for (const file of files) {
    const res = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' })
    if (res.status !== 0) {
      console.error(`syntax check failed: ${relative(root, file)}`)
      process.exit(res.status ?? 1)
    }
  }
}

function composeClientBundle() {
  const clientDir = join(root, 'src', 'client')
  const cssPath = join(clientDir, 'styles.css')
  const css = existsSync(cssPath) ? readFileSync(cssPath, 'utf8') : ''
  const parts = [`const CLIENT_CSS = ${JSON.stringify(css)};\n`]
  for (const name of CLIENT_ORDER) {
    const file = join(clientDir, name)
    if (!existsSync(file)) continue
    parts.push(`// --- ${name} ---\n${readFileSync(file, 'utf8')}\n`)
  }
  return `;(() => {\n'use strict';\n${parts.join('\n')}\n})();\n`
}

if (checkOnly) {
  if (tscBin) {
    const res = spawnSync(process.execPath, [tscBin, '-p', join(root, 'tsconfig.json'), '--noEmit'], { stdio: 'inherit' })
    process.exit(res.status ?? 1)
  }
  const tempCheckDir = join(root, 'lib')
  if (existsSync(tempCheckDir)) {
    const jsFiles = readdirSync(tempCheckDir).filter((f) => f.endsWith('.js')).map((f) => join(tempCheckDir, f))
    syntaxCheckJsFiles(jsFiles)
    console.log('dsh-antigravity-usage: syntax check ok (tsc not installed)')
    process.exit(0)
  }
  console.log('dsh-antigravity-usage: run npm run build first (tsc not installed)')
  process.exit(0)
}

rmSync(join(root, 'lib'), { recursive: true, force: true })
mkdirSync(join(root, 'lib'), { recursive: true })

if (tscBin) {
  const tsc = spawnSync(process.execPath, [tscBin, '-p', join(root, 'tsconfig.json')], { stdio: 'inherit' })
  if (tsc.status !== 0) process.exit(tsc.status ?? 1)
} else {
  transpileWithNodeStrip()
}

const clientBundle = composeClientBundle()
const clientTarget = join(root, 'lib', 'client.js')
writeFileSync(clientTarget, clientBundle, 'utf8')

const builtJs = readdirSync(join(root, 'lib'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => join(root, 'lib', f))
syntaxCheckJsFiles(builtJs)

if (readFileSync(clientTarget, 'utf8') !== composeClientBundle()) {
  console.error('gate: lib/client.js does not match composition rule')
  process.exit(1)
}
console.log(`dsh-antigravity-usage: built lib/ (${builtJs.length} js modules${tscBin ? ', tsc' : ', node:stripTypeScriptTypes'})`)
