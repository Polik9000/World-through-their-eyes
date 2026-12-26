// Puts the same questions to several versions of the engine: the working tree and older commits, all on today's data.
// Vite loads the same TypeScript and JSON modules as the browser, without an HTTP listener.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

export const ROLES = ['commoner', 'merchant', 'traveller', 'official', 'scholar']
const HOME = process.cwd(), git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const read = name => JSON.parse(readFileSync(join(HOME, 'public/data', name + '.json'), 'utf8'))
export const atlas = read('atlas'), S = read('settlement'), land = read('land'), geometry = read('geometry')

/** An engine from a commit, or from the working tree. Call close() at the end: it also removes the temporary checkout. */
export async function openEngine(commit) {
  let root = HOME, clean = () => {}
  if (commit) {
    const temporary = mkdtempSync(join(tmpdir(), 'wtte-'))
    root = join(temporary, 'engine')
    git('worktree', 'add', '--detach', '--force', root, commit)
    symlinkSync(join(HOME, 'node_modules'), join(root, 'node_modules'), 'junction')
    clean = () => { git('worktree', 'remove', '--force', root); rmSync(temporary, { recursive: true, force: true }) }
  }
  const server = await createServer({ configFile: false, root, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
  const use = path => server.ssrLoadModule(path)
  const { buildIndex } = await use('/src/lib/resolve.ts'), { figureAt, figureChangeYears } = await use('/src/lib/figure.ts'), { buildObserver } = await use('/src/lib/local.ts')
  const context = claims => ({ index: buildIndex({ ...atlas, claims }), S, geometry })
  return {
    name: commit ? git('log', '-1', '--format=%h', commit) : 'working tree', use, context, ctx: context(atlas.claims),
    /** What a person at this place knew. */
    observe(pos, year, role, { evidence = 'reconstruction', ctx = this.ctx } = {}) { return figureAt(ctx, land, pos, year, role, evidence, 'en', null, false).observer },
    /** What a member of this society knew, wherever they stood. */
    ofSociety: (ctx, zone, year, role) => buildObserver(ctx, zone, year, role, 'reconstruction', 'en'),
    changeYears(pos, role) { return figureChangeYears(this.ctx, land, pos, role) },
    async close() { await server.close(); clean() },
  }
}

/** "no", "hypothetical", "probable" "inferred" or "documented", whatever words an engine uses for its reasons. */
export const strength = f => (!f ? 'no' : f.status === 'reconstructed' ? f.tier : f.status)
export const known = o => [...(o?.resolution.features ?? [])]
/** Regions of the reconstruction beyond the ones where the person lives. */
export const regionsKnown = o => known(o).flatMap(([id]) => (id.startsWith('area-') && !id.startsWith('area-horizon-') && !o.zone.areaIds.includes(id.slice(5)) ? [id.slice(5)] : []))

export const count = n => n.toLocaleString('en-US')
export const percent = (part, whole) => (whole ? `${(100 * part / whole).toFixed(1)}%` : '–')
/** A Markdown table. */
export function table(head, rows) {
  console.log(['', `| ${head.join(' | ')} |`, `|${head.map((_, i) => (i ? '---:' : '---')).join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n'))
}
