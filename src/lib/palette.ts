import type { KnowledgeClass } from './types'

export type Theme = 'dark' | 'light'
export const CLASS_KEYS: KnowledgeClass[] = ['visited', 'reliable', 'indirect', 'mentioned', 'legendary', 'misconception', 'documented_unknown']

// Hues differ in lightness as well as hue; legendary, misconception and documented-unknown also carry a pattern,
// so the hierarchy never depends on colour alone.
export const PALETTE: Record<Theme, Record<string, string>> = {
  dark: { horizon: '#52bce0', ocean: '#0f2737', land: '#344d59', landLine: '#72939c', border: '#3a4c6a', visited: '#e5b16b', reliable: '#81c3aa', indirect: '#7faed8', mentioned: '#c3a9d2', legendary: '#f472b6', misconception: '#ff8a50', documented_unknown: '#05080f',
    both: '#4cc9a4', onlyA: '#f6c453', onlyB: '#6aa8ff', route: '#f6c453', recon: '#ffc274', text: '#e8eef8', halo: '#0b1626', pattern: 'rgba(255,255,255,0.55)' },
  light: { horizon: '#0b8099', ocean: '#cbe3e7', land: '#e9e9df', landLine: '#678484', border: '#8f897a', visited: '#c98600', reliable: '#0f7f62', indirect: '#1d58c0', mentioned: '#6b3fc4', legendary: '#b5206f', misconception: '#c2410c', documented_unknown: '#1b2640',
    both: '#0f7f62', onlyA: '#c98600', onlyB: '#1d58c0', route: '#9a5b00', recon: '#b04e0c', text: '#1b2433', halo: '#f4efe4', pattern: 'rgba(0,0,0,0.5)' },
}
const FILL: Record<string, number> = { visited: 0.86, reliable: 0.8, indirect: 0.7, mentioned: 0.56, legendary: 0.46, misconception: 0.7, documented_unknown: 0.78 }
export const fillOpacity = (cls: KnowledgeClass) => FILL[cls] ?? 0

export interface FeatureStyle { tone?: 'outline' | 'broad' | 'weak' | 'strong'; base: string; coverage?: 'full' | 'partial' | 'coastal' | 'point' | 'local'; unresolved?: boolean; color: string; opacity: number; pattern: '' | 'hatch' | 'dots' | 'cross' | 'recon'; dashed: boolean; line: string }
