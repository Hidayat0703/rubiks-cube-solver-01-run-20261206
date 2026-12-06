export const FACES = 'URFDLB';
const CORNER_FACELET = [[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]];
const EDGE_FACELET = [[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]];
const CORNER_COLOR = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EDGE_COLOR = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];

export const BASIC = [
  {cp:[3,0,1,2,4,5,6,7],co:[0,0,0,0,0,0,0,0],ep:[3,0,1,2,4,5,6,7,8,9,10,11],eo:[0,0,0,0,0,0,0,0,0,0,0,0]},
  {cp:[4,1,2,0,7,5,6,3],co:[2,0,0,1,1,0,0,2],ep:[8,1,2,3,11,5,6,7,4,9,10,0],eo:[0,0,0,0,0,0,0,0,0,0,0,0]},
  {cp:[1,5,2,3,0,4,6,7],co:[1,2,0,0,2,1,0,0],ep:[0,9,2,3,4,8,6,7,1,5,10,11],eo:[0,1,0,0,0,1,0,0,1,1,0,0]},
  {cp:[0,1,2,3,5,6,7,4],co:[0,0,0,0,0,0,0,0],ep:[0,1,2,3,5,6,7,4,8,9,10,11],eo:[0,0,0,0,0,0,0,0,0,0,0,0]},
  {cp:[0,2,6,3,4,1,5,7],co:[0,1,2,0,0,2,1,0],ep:[0,1,10,3,4,5,9,7,8,2,6,11],eo:[0,0,0,0,0,0,0,0,0,0,0,0]},
  {cp:[0,1,3,7,4,5,2,6],co:[0,0,1,2,0,0,2,1],ep:[0,1,2,11,4,5,6,10,8,9,3,7],eo:[0,0,0,1,0,0,0,1,0,0,1,1]},
];

export class Cube {
  cp:number[]; co:number[]; ep:number[]; eo:number[];
  constructor(o?:Cube) {
    this.cp=o?o.cp.slice():[0,1,2,3,4,5,6,7]; this.co=o?o.co.slice():Array(8).fill(0);
    this.ep=o?o.ep.slice():[0,1,2,3,4,5,6,7,8,9,10,11]; this.eo=o?o.eo.slice():Array(12).fill(0);
  }
  cornerMultiply(m:any) { const cp=Array(8),co=Array(8); for(let i=0;i<8;i++){const f=m.cp[i];cp[i]=this.cp[f];co[i]=(this.co[f]+m.co[i])%3;}this.cp=cp;this.co=co; }
  edgeMultiply(m:any) { const ep=Array(12),eo=Array(12);for(let i=0;i<12;i++){const f=m.ep[i];ep[i]=this.ep[f];eo[i]=(this.eo[f]+m.eo[i])%2;}this.ep=ep;this.eo=eo; }
  turn(m:number) { const face=BASIC[(m/3)|0];for(let i=0;i<=m%3;i++){this.cornerMultiply(face);this.edgeMultiply(face);} }
  apply(ms:number[]) { for(const m of ms)this.turn(m); return this; }
  solved() { for(let i=0;i<8;i++)if(this.cp[i]!==i||this.co[i])return false;for(let i=0;i<12;i++)if(this.ep[i]!==i||this.eo[i])return false;return true; }
  toFacelets() { const out=new Array<string>(54);
    for(let i=0;i<8;i++)for(let n=0;n<3;n++)out[CORNER_FACELET[i][(n+this.co[i])%3]]=CORNER_COLOR[this.cp[i]][n];
    for(let i=0;i<12;i++)for(let n=0;n<2;n++)out[EDGE_FACELET[i][(n+this.eo[i])%2]]=EDGE_COLOR[this.ep[i]][n];
    return out.join(''); }
  static fromFacelets(s:string) {
    if(!/^[URFDLB]{54}$/.test(s))return null;
    for(let i=0;i<6;i++)if(s[9*i+4]!==FACES[i])return null;
    const c=new Cube(), seenC=new Set<number>(),seenE=new Set<number>();
    for(let i=0;i<8;i++){let o=0;while(o<3&&s[CORNER_FACELET[i][o]]!=='U'&&s[CORNER_FACELET[i][o]]!=='D')o++;if(o===3)return null;
      const a=s[CORNER_FACELET[i][(o+1)%3]],b=s[CORNER_FACELET[i][(o+2)%3]];
      const j=CORNER_COLOR.findIndex(x=>x[0]===s[CORNER_FACELET[i][o]]&&x[1]===a&&x[2]===b);if(j<0||seenC.has(j))return null;seenC.add(j);c.cp[i]=j;c.co[i]=o;}
    for(let i=0;i<12;i++){const a=s[EDGE_FACELET[i][0]],b=s[EDGE_FACELET[i][1]];let j=EDGE_COLOR.findIndex(x=>x[0]===a&&x[1]===b),o=0;if(j<0){j=EDGE_COLOR.findIndex(x=>x[0]===b&&x[1]===a);o=1;}if(j<0||seenE.has(j))return null;seenE.add(j);c.ep[i]=j;c.eo[i]=o;}
    return c;
  }
}
export const moveName=(m:number)=>FACES[(m/3)|0]+(['','2',"'"][m%3]);
export function simplifyMoves(moves:number[]):number[]{
 const stack:number[]=[];
 for(const m of moves){const last=stack[stack.length-1];
  if(last!==undefined&&((last/3)|0)===((m/3)|0)){stack.pop();const p=(last%3+m%3+2)%4;if(p)stack.push(((m/3)|0)*3+p-1);}
  else stack.push(m);}
 return stack;
}
export function inverseCube(c:Cube):Cube{
 const r=new Cube();
 for(let i=0;i<8;i++){r.cp[c.cp[i]]=i;r.co[c.cp[i]]=(3-c.co[i])%3;}
 for(let i=0;i<12;i++){r.ep[c.ep[i]]=i;r.eo[c.ep[i]]=c.eo[i];}
 return r;
}
// Whole-cube rotation at the facelet level. faceMap is a permutation of 'URFDLB':
// a sticker of colour X becomes colour faceMap[X]. The rotated cube is built by
// relabelling every cubie's colours through faceMap and placing each cubie at its
// mapped position, then parsed back through fromFacelets.
export function rotateCube(c:Cube,faceMap:string):Cube{
 const out=new Array<string>(54);
 for(let f=0;f<6;f++)out[f*9+4]=FACES[f];
 const mapped=(s:string)=>Array.from(s,ch=>faceMap[FACES.indexOf(ch)]).join('');
 for(let i=0;i<8;i++){
  const position=mapped(CORNER_COLOR[i]);
  const j=CORNER_COLOR.findIndex(p=>Array.from(position).every(ch=>p.includes(ch)));
  for(let n=0;n<3;n++){
   const slot=CORNER_COLOR[j].indexOf(position[(n+c.co[i])%3]);
   out[CORNER_FACELET[j][slot]]=faceMap[FACES.indexOf(CORNER_COLOR[c.cp[i]][n])];
  }
 }
 for(let i=0;i<12;i++){
  const position=mapped(EDGE_COLOR[i]);
  const j=EDGE_COLOR.findIndex(p=>Array.from(position).every(ch=>p.includes(ch)));
  for(let n=0;n<2;n++){
   const slot=EDGE_COLOR[j].indexOf(position[n^c.eo[i]]);
   out[EDGE_FACELET[j][slot]]=faceMap[FACES.indexOf(EDGE_COLOR[c.ep[i]][n])];
  }
 }
 const r=Cube.fromFacelets(out.join(''));if(!r)throw new Error('rotateCube: invalid rotation');
 return r;
}
// Map a solution found in a view's frame back to the original cube's frame.
// viewMap is the faceMap the view was rotated with; inverted views were solved
// on the inverse cube, so their sequences are reversed with inverted powers.
// A premove (a single move index, or undefined) is prepended before mapping.
export function mapMovesBack(moves:number[],viewMap:string,inverted:boolean,pre?:number):number[]{
 const prefixed=pre===undefined?moves.slice():[pre,...moves];
 let out=prefixed.map(m=>viewMap.indexOf(FACES[(m/3)|0])*3+m%3);
 if(inverted)out=out.reverse().map(m=>((m/3)|0)*3+2-m%3);
 return simplifyMoves(out);
}
