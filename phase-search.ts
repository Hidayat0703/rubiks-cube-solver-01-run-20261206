import {Cube} from './cube.ts';
import {COORD} from './coordinates.ts';
import {initTables,N,T,NEXT1,NEXT2,MOVES2,rankPerm} from './tables.ts';
const IN2=new Uint8Array(18);for(const m of MOVES2)IN2[m]=1;
// MOVES2[k] is a move index (0..17); K2 maps a move index back to its k (0..9).
const K2=new Int8Array(18).fill(-1);for(let k=0;k<10;k++)K2[MOVES2[k]]=k;
export type View={cube:Cube;map:string;inverted:boolean;pre?:number};
// Kociemba two-phase search on one view of the cube.
// bound: only accept view-frame solutions shorter than bound (the premove, if
// any, counts: local cap = bound - (pre?1:0)). budget: node cap (deterministic).
// accept(moves): called with each found view-frame solution; must return the
// current global best length (or Infinity if none). firstOnly: stop at the
// first accepted solution. phase2NodeCap: max nodes spent on one phase-1
// endpoint's phase-2 attempts. phase2MaxDepth: max phase-2 depth tried.
// rot: rotates the move iteration order (diversifies views). Returns nodes spent.
export function search(view:View,bound:number,budget:number,accept:(moves:number[])=>number,firstOnly:boolean,phase2NodeCap:number,phase2MaxDepth:number,rot=0):number{
 initTables();const cube=view.cube;
 const flip0=COORD.flip.get(cube),twist0=COORD.twist.get(cube),fr0=COORD.FRtoBR.get(cube),slice0=(fr0/24)|0;
 const path=new Int8Array(64);let bestLen=bound-(view.pre===undefined?0:1),spent=0,stop=false,endpointStop=false,endpointNodes=0;
 const d1=(f:number,t:number,s:number)=>Math.max(T.sliceFlip[N.slice1*f+s],T.sliceTwist[N.slice1*t+s],T.twistFlip[t*N.flip+f]);
 const d1over=(f:number,t:number,s:number,left:number)=>T.sliceFlip[N.slice1*f+s]>left||T.sliceTwist[N.slice1*t+s]>left||T.twistFlip[t*N.flip+f]>left;
 const d2=(cp:number,ep:number,sp:number)=>Math.max(T.cornerSlice[cp*24+sp],T.edgeSlice[ep*24+sp]);
 const d2over=(cp:number,ep:number,sp:number,left:number)=>T.cornerSlice[cp*24+sp]>left||T.edgeSlice[ep*24+sp]>left;
 function phase2(depth:number,left:number,cp:number,ep:number,sp:number,last:number):boolean{
  if(++spent>budget){stop=true;return false;}
  if(++endpointNodes>phase2NodeCap){endpointStop=true;return false;}
  if(d2over(cp,ep,sp,left))return false;
  if(!left)return cp===0&&ep===0&&sp===0;
  const moves=NEXT2[last],ci=cp*10,ei=ep*10,si=sp*10;
  for(let q=0;q<moves.length;q++){const m=moves[(q+rot)%moves.length],k=K2[m];path[depth]=m;
   if(phase2(depth+1,left-1,T.cpMove[ci+k],T.epMove[ei+k],T.spMove[si+k],m/3|0))return true;
   if(stop||endpointStop)return false;}
  return false;}
 function phase1(depth:number,left:number,f:number,t:number,s:number,last:number){
  if(++spent>budget){stop=true;return;}
  if(!left){
   if(d1(f,t,s)===0&&(depth===0||!IN2[path[depth-1]])){
    // Replay the phase-1 path to the endpoint's full cubie state, then rank
    // the phase-2 coordinates: all 8 corners, the 8 U/D edges, the 4 slice
    // edges (as a 0..3 permutation).
    const c=new Cube(cube);for(let i=0;i<depth;i++)c.turn(path[i]);
    const cp=rankPerm(c.cp,8),ep=rankPerm(c.ep.slice(0,8),8);
    const sp=rankPerm([c.ep[8]-8,c.ep[9]-8,c.ep[10]-8,c.ep[11]-8],4);
    const lastMv=depth?(path[depth-1]/3|0):6,min=d2(cp,ep,sp);
    endpointNodes=0;endpointStop=false;
    for(let n=min;depth+n<bestLen&&n<=phase2MaxDepth;n++){
     if(phase2(depth,n,cp,ep,sp,lastMv)){
      const sol=Array.from(path.subarray(0,depth+n));
      // Cap by the VIEW-frame length only: mapMovesBack can only shorten a
      // solution (simplify), so the global (simplified) best must never be
      // used as the view-frame cap, or a frame-length solution that would
      // simplify shorter would be pruned away.
      bestLen=sol.length;accept(sol);
      if(firstOnly){stop=true;return;}
      return;
     }
     if(stop)return;
     if(endpointStop)break;
    }
   }
   return;}
  if(d1over(f,t,s,left))return;
  const moves=NEXT1[last],ti=t*18,fi=f*18,si=s*18;
  for(let q=0;q<moves.length;q++){const m=moves[(q+rot)%moves.length];path[depth]=m;phase1(depth+1,left-1,T.flip[fi+m],T.twist[ti+m],T.sliceMove[si+m],m/3|0);if(stop)return;}}
 const lower=d1(flip0,twist0,slice0);
 for(let d=lower;d<bestLen&&!stop;d++)phase1(0,d,flip0,twist0,slice0,6);
 return Math.min(spent,budget);
}
