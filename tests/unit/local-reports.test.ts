import { expect, it } from 'vitest'
import { figureAt } from '../../src/lib/figure'
import type { AccessScenario, Evidence } from '../../src/lib/local'
import type { RoleId } from '../../src/lib/roles'
import { ctx, land } from '../fixtures/atlas-world'

for (const classic of [true, false]) {
  const view = (lon:number, lat:number, year:number, role:RoleId, access:AccessScenario='baseline', evidence:Evidence='reconstruction') =>
    figureAt({...ctx, classic, access},land,{lon,lat},year,role,evidence,'en',null,false).observer!
  const mode = classic ? 'default' : 'diffusion'

  it(mode+' distinguishes the Samarkand court from routes used by merchants', () => {
    const reports = (role:RoleId) => view(66.97,39.65,660,role,'connected').channels
      .filter(c => c.roles[role] && c.targets.includes('north-china')).map(c=>c.id)
    expect(reports('official')).toContain('local-afrasiab')
    expect(reports('merchant')).toContain('local-samarkand')
    expect(reports('merchant')).not.toContain('local-afrasiab')
    expect(view(66.97,39.65,660,'merchant').resolution.features.has('area-north-china')).toBe(true)
    expect(view(66.97,39.65,660,'commoner','connected').resolution.features.has('area-north-china')).toBe(false)
    expect(view(66.97,39.65,660,'official','restricted').resolution.features.has('area-himalaya-tibet')).toBe(false)
    expect(view(66.97,39.65,660,'official','baseline','attested').resolution.features.has('area-himalaya-tibet')).toBe(false)
  })

  it(mode+' keeps local reports of the Atlantic encounter separate in time and place', () => {
    expect(view(12.5,41.9,1492,'scholar').resolution.features.has('area-greater-antilles')).toBe(false)
    expect(view(12.5,41.9,1493,'scholar').resolution.features.get('area-greater-antilles')?.tier).toBe('hypothetical')
    expect(view(12.5,41.9,1493,'commoner').resolution.features.has('area-greater-antilles')).toBe(false)
    expect(view(-71.08,19.88,1494,'commoner').resolution.features.get('area-iberia')?.tier).toBe('hypothetical')
    expect(view(-71.08,19.88,1492,'commoner').resolution.features.has('area-iberia')).toBe(false)
  })

  it(mode+' limits mail reports to plausible calls on this line and to the named audience', () => {
    const local = (role:RoleId, access:AccessScenario='baseline', evidence:Evidence='reconstruction') =>
      view(-69.94,-4.24,1895,role,access,evidence).resolution.features
    for (const id of ['manaus','iquitos']) {
      const stop = local('official').get(id)
      expect(stop?.tier).toBe('hypothetical')
      expect(stop?.primary.claim.recon?.audienceId).toBe('local-tabatinga')
      expect(local('official','restricted').has(id)).toBe(false)
      expect(local('official','baseline','attested').has(id)).toBe(false)
      expect(local('merchant','connected').has(id)).toBe(false)
      expect(view(-69.94,-4.4,1895,'official').resolution.features.has(id)).toBe(false)
    }
    expect(local('official').has('belem')).toBe(false)
    expect(local('official').has('ferreira-gomes')).toBe(false)
  })
}
