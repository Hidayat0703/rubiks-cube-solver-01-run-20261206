import {BASIC,Cube} from './cube.ts';
import {COORD} from './coordinates.ts';
export const N={twist:2187,flip:2048,FRtoBR:11880,URFtoDLF:20160,URtoDF:20160,URtoUL:1320,UBtoDF:1320,slice1:495,slice2:24};
export const MOVES2=[0,1,2,4,7,9,10,11,13,16];
export const PARITY_MOVE=[[1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1],[0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0]];
export const NEXT1=Array.from({length:7},(_,last)=>Int8Array.from(Array.from({length:18},(_,m)=>m).filter(m=>last===6||((m/3|0)!==last&&(m/3|0)!==last-3))));
export const NEXT2=Array.from({length:7},(_,last)=>Int8Array.from(MOVES2.filter(m=>last===6||((m/3|0)!==last&&(m/3|0)!==last-3))));
export const T:any={};
const FACT=[1,1,2,6,24,120,720,5040,40320];
export function rankPerm(p:number[]|Uint8Array,n:number):number{let r=0;for(let i=0;i<n;i++){let c=0;for(let j=i+1;j<n;j++)if(p[j]<p[i])c++;r=r*(n-i)+c;}return r;}
function unrankPerm(r:number,n:number,out:number[]):void{const avail=Array.from({length:n},(_,i)=>i);for(let i=0;i<n;i++){const f=FACT[n-1-i];const d=(r/f)|0;r%=f;out[i]=avail[d];avail.splice(d,1);}}
// 18-move permutation tables (face*3+power), composed from the quarter turns.
// PERM18[m].cp[i] = source corner for position i; .ep likewise for edges.
const PERM18=Array.from({length:18},(_,m)=>{
 const face=BASIC[(m/3)|0],times=m%3+1;
 let cp=[0,1,2,3,4,5,6,7],ep=[0,1,2,3,4,5,6,7,8,9,10,11];
 for(let t=0;t<times;t++){const ocp=cp,oep=ep;cp=cp.map((_,i)=>ocp[face.cp[i]]);ep=ep.map((_,i)=>oep[face.ep[i]]);}
 return {cp,ep};
});
// Queue BFS over a product coordinate (a,b) with `width` moves each.
function pairPruning(a:Uint16Array|Uint8Array,b:Uint16Array|Uint8Array,na:number,nb:number,width:number):Uint8Array{
 const size=na*nb,dist=new Uint8Array(size).fill(255),q=new Int32Array(size);
 dist[0]=0;q[0]=0;let qh=0,qt=1;
 while(qh<qt){const i=q[qh++],d=dist[i],ai=((i/nb)|0)*width,bi=(i%nb)*width;
  for(let m=0;m<width;m++){const j=a[ai+m]*nb+b[bi+m];if(dist[j]===255){dist[j]=d+1;q[qt++]=j;}}}
 return dist;
}
function moveTable(corners:boolean,coord:string,size:number){const a=new Int32Array(size*18),c=new Cube(),meth=corners?'cornerMultiply':'edgeMultiply';for(let i=0;i<size;i++){COORD[coord].set(c,i);for(let f=0;f<6;f++){for(let p=0;p<3;p++){(c as any)[meth](BASIC[f]);a[i*18+f*3+p]=COORD[coord].get(c);} (c as any)[meth](BASIC[f]);}}return a;}
function pruning(size:number,moves:number[],next:(i:number,m:number)=>number){const a=new Uint8Array(size).fill(255);a[0]=0;let done=1;for(let d=0;done<size;d++)for(let i=0;i<size;i++)if(a[i]===d)for(const m of moves){const j=next(i,m);if(a[j]===255){a[j]=d+1;done++;}}return a;}
export function initTables(){if(T.ready)return;
 T.twist=moveTable(true,'twist',N.twist);T.flip=moveTable(false,'flip',N.flip);T.FRtoBR=moveTable(false,'FRtoBR',N.FRtoBR);T.URFtoDLF=moveTable(true,'URFtoDLF',N.URFtoDLF);T.URtoDF=moveTable(false,'URtoDF',N.URtoDF);T.URtoUL=moveTable(false,'URtoUL',N.URtoUL);T.UBtoDF=moveTable(false,'UBtoDF',N.UBtoDF);
 T.merge=new Int32Array(336*336);const a=new Cube(),b=new Cube();for(let x=0;x<336;x++)for(let y=0;y<336;y++){COORD.URtoUL.set(a,x);COORD.UBtoDF.set(b,y);let ok=true;for(let i=0;i<8;i++)if(a.ep[i]!==-1){if(b.ep[i]!==-1){ok=false;break;}b.ep[i]=a.ep[i];}T.merge[x*336+y]=ok?COORD.URtoDF.get(b):-1;}
 const all=Array.from({length:18},(_,m)=>m);
 T.sliceTwist=pruning(N.slice1*N.twist,all,(i,m)=>{const s=i%N.slice1,t=(i/N.slice1)|0;return T.twist[t*18+m]*N.slice1+((T.FRtoBR[s*24*18+m]/24)|0);});
 T.sliceFlip=pruning(N.slice1*N.flip,all,(i,m)=>{const s=i%N.slice1,f=(i/N.slice1)|0;return T.flip[f*18+m]*N.slice1+((T.FRtoBR[s*24*18+m]/24)|0);});
 // twistFlip joint pruning (2187x2048). Queue BFS: the level-scan pruning()
 // above is O(levels*size*18) and far too slow at 4.5M states.
 T.twistFlip=new Uint8Array(N.twist*N.flip).fill(255);T.twistFlip[0]=0;
 {const q=new Int32Array(N.twist*N.flip);let qh=0,qt=0;q[qt++]=0;
  while(qh<qt){const i=q[qh++],d=T.twistFlip[i],t=(i/N.flip)|0,f=i%N.flip;
   for(let m=0;m<18;m++){const j=T.twist[t*18+m]*N.flip+T.flip[f*18+m];
    if(T.twistFlip[j]===255){T.twistFlip[j]=d+1;q[qt++]=j;}}}}
 // Phase-2 full coordinates: cp = permutation of all 8 corners (40320),
 // ep = permutation of the 8 U/D edges (40320), sp = permutation of the 4
 // slice edges (24). Pair pruning tables over (cp,sp) and (ep,sp) are far
 // stronger than the old 6-item coordinates.
 T.cpMove=new Uint16Array(40320*10);T.epMove=new Uint16Array(40320*10);T.spMove=new Uint8Array(24*10);
 {const p8=new Array<number>(8),q8=new Array<number>(8),p4=new Array<number>(4),q4=new Array<number>(4);
  for(let r=0;r<40320;r++){unrankPerm(r,8,p8);for(let k=0;k<10;k++){const mv=PERM18[MOVES2[k]];
   for(let i=0;i<8;i++)q8[i]=p8[mv.cp[i]];T.cpMove[r*10+k]=rankPerm(q8,8);
   for(let i=0;i<8;i++)q8[i]=p8[mv.ep[i]];T.epMove[r*10+k]=rankPerm(q8,8);}}
  for(let r=0;r<24;r++){unrankPerm(r,4,p4);for(let k=0;k<10;k++){const mv=PERM18[MOVES2[k]];
   for(let i=0;i<4;i++)q4[i]=p4[mv.ep[i+8]-8];T.spMove[r*10+k]=rankPerm(q4,4);}}}
 T.cornerSlice=pairPruning(T.cpMove,T.spMove,40320,24,10);
 T.edgeSlice=pairPruning(T.epMove,T.spMove,40320,24,10);
 // sliceMove: the slice-combination transition (495x18) without a division
 // in the hot phase-1 loop: sliceMove[s*18+m] = (FRtoBR[s*24*18+m]/24)|0.
 T.sliceMove=new Uint16Array(N.slice1*18);
 for(let s=0;s<N.slice1;s++)for(let m=0;m<18;m++)T.sliceMove[s*18+m]=(T.FRtoBR[s*24*18+m]/24)|0;
 T.sliceCP=pruning(N.slice2*N.URFtoDLF*2,MOVES2,(i,m)=>{const p=i%2,s=(i/2|0)%N.slice2,c=(i/2/N.slice2)|0;return (T.URFtoDLF[c*18+m]*N.slice2+T.FRtoBR[s*18+m])*2+PARITY_MOVE[p][m];});
 T.sliceEP=pruning(N.slice2*N.URtoDF*2,MOVES2,(i,m)=>{const p=i%2,s=(i/2|0)%N.slice2,c=(i/2/N.slice2)|0;return (T.URtoDF[c*18+m]*N.slice2+T.FRtoBR[s*18+m])*2+PARITY_MOVE[p][m];});T.ready=true;
}
