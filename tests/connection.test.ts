import { describe, expect, it } from 'vitest';
import { connectionLabel } from '../src/hooks/useConnection';

const streams = {path:'/streams/live', mode:'live', live:true, received:true} as const;
const usenet = {...streams,path:'/usenet/live'};
const stats = {...streams,path:'/usenet/stats',live:false};
const failed = {...usenet,mode:'disconnected',status:503} as const;

describe('connection header',()=>{
  it('scopes persistent chart feeds to the current page',()=>{
    expect(connectionLabel('overview',[streams,failed])).toBe('Partial');
    expect(connectionLabel('streams',[streams,failed])).toBe('Live');
    expect(connectionLabel('stream/id',[streams,failed])).toBe('Live');
    expect(connectionLabel('provider/id',[streams,failed])).toBe('Stale');
    expect(connectionLabel('indexers',[streams,failed,stats])).toBe('Periodic');
    expect(connectionLabel('history',[streams,failed])).toBe('Connecting');
  });

  it('gives relevant access errors priority over fallback and partial results',()=>{
    const polling = {...streams,mode:'polling'} as const;
    expect(connectionLabel('overview',[polling,usenet])).toBe('REST fallback');
    expect(connectionLabel('overview',[polling,{...failed,status:401}])).toBe('Sign in required');
    expect(connectionLabel('overview',[polling,{...failed,status:403}])).toBe('Access denied');
    expect(connectionLabel('streams',[streams,{...failed,status:403}])).toBe('Live');
  });

  it('distinguishes a retained reading from an initial failure',()=>{
    expect(connectionLabel('usenet',[failed])).toBe('Stale');
    expect(connectionLabel('usenet',[{...failed,received:false}])).toBe('Unavailable');
    expect(connectionLabel('usenet',[{...failed,received:false},stats])).toBe('Partial');
  });
});
