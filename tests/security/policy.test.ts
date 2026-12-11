import { describe, expect, it } from 'vitest';
import { assertRequestedScopes, calculateTokenLifetime, canTransitionRun, intersectScopes, tokenMatchesAuthorityState, type DelegatedTokenClaims, type TokenAuthorityState } from '../../packages/authorization/policy';

describe('delegated authorization policy',()=>{
  it('uses the intersection of every authority boundary',()=>{
    expect(intersectScopes(['documents:read','documents:write'],['documents:read'],['documents:read','documents:delete'])).toEqual(['documents:read']);
  });
  it('rejects any requested scope outside the intersection',()=>{
    expect(()=>assertRequestedScopes(['documents:read','documents:delete'],['documents:read'],['documents:read','documents:delete'])).toThrow('SCOPE_NOT_GRANTED:documents:delete');
  });
  it('makes run revocation terminal',()=>{
    expect(canTransitionRun('ACTIVE','REVOKED')).toBe(true);
    expect(canTransitionRun('REVOKED','ACTIVE')).toBe(false);
  });
  it('caps token lifetime at the earliest authority expiry',()=>{
    expect(calculateTokenLifetime(1_000_000,900,[1_600_000,1_250_500])).toBe(250);
  });
  it('binds every delegated claim to its persisted authority record',()=>{
    const claims:DelegatedTokenClaims={sub:'usr_1',act:{sub:'run_1'},aud:'docs',org_id:'org_1',agent_id:'agt_1',delegation_id:'dlg_1',task_id:'summarize',scope:'documents:search documents:read'};
    const state:TokenAuthorityState={token_org:'org_1',token_run:'run_1',token_delegation:'dlg_1',token_audience:'docs',token_scopes:'["documents:read","documents:search"]',human_id:'usr_1',agent_id:'agt_1',task:'summarize'};
    expect(tokenMatchesAuthorityState(claims,state,'docs')).toBe(true);
    expect(tokenMatchesAuthorityState(claims,{...state,token_run:'run_other'},'docs')).toBe(false);
    expect(tokenMatchesAuthorityState(claims,{...state,token_scopes:'not-json'},'docs')).toBe(false);
    expect(tokenMatchesAuthorityState(claims,state,'other')).toBe(false);
  });
});
