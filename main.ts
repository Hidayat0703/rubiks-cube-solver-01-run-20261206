import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Cube,BASIC,inverseCube,rotateCube,mapMovesBack,moveName} from './cube.ts';
import {initTables} from './tables.ts';
import {search} from './phase-search.ts';
import type {View} from './phase-search.ts';

const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const MAPS=['URFDLB','RFULBD','FURBDL'];
const SAFE_NODES=20_000_000,VIEW_NODES=4_000_000,VIEW_NODES_EASY=1_000_000;
const PREMOVE_POOL=90_000_000,PREMOVE_NODES=2_500_000,PREMOVE_MOVES=[3,6]; // R, F
const RECOVERY_NODES=30_000_000,PHASE2_NODE_CAP=60_000,PHASE2_MAX_DEPTH=13,PHASE2_MAX_DEPTH_RECOVERY=18;
initTables();
let pool=PREMOVE_POOL;
for(const id of readdirSync(I).sort()){
 const cube=Cube.fromFacelets(readFileSync(join(I,id,'cube.txt'),'utf8').trim());if(!cube)throw new Error(`${id}: invalid cube`);
 const views:View[]=[];
 for(const inverted of [false,true])for(const map of MAPS)
  views.push({cube:rotateCube(inverted?inverseCube(cube):cube,map),map,inverted});
 let best:number[]|null=null;
 const makeAccept=(view:View)=>(moves:number[])=>{
  const orig=mapMovesBack(moves,view.map,view.inverted,view.pre);
  const test=new Cube(cube).apply(orig);
  if(test.solved()&&(!best||orig.length<best.length))best=orig;
  return best?best.length:Infinity;
 };
 // SAFE: first verified <=22 solution on the identity view.
 search(views[0],23,SAFE_NODES,makeAccept(views[0]),true,PHASE2_NODE_CAP,PHASE2_MAX_DEPTH,0);
 // Improvement: every view, big fixed budgets. Each view rotates the move
 // order so the views diversify which short solutions they find first.
 for(let vi=0;vi<views.length;vi++){const v=views[vi];
  search(v,best?best.length:23,best&&best.length<=17?VIEW_NODES_EASY:VIEW_NODES,makeAccept(v),false,PHASE2_NODE_CAP,PHASE2_MAX_DEPTH,vi*3);}
 // Premoves: only while best>19, from a pool shared across all cubes.
 if(best&&best.length>19){
  outer:for(const pre of PREMOVE_MOVES)for(let vi=0;vi<views.length;vi++){const v=views[vi];
   if(!best||best.length<=19||pool<=0)break outer;
   const pc=new Cube(v.cube);pc.turn(pre);
   const pv:View={cube:pc,map:v.map,inverted:v.inverted,pre};
   pool-=search(pv,best.length,Math.min(PREMOVE_NODES,pool),makeAccept(pv),false,PHASE2_NODE_CAP,PHASE2_MAX_DEPTH,vi*3);
  }
 }
 // Recovery: only if nothing verified yet.
 if(!best)for(const v of views){
  search(v,23,RECOVERY_NODES,makeAccept(v),true,PHASE2_NODE_CAP,PHASE2_MAX_DEPTH_RECOVERY);
  if(best)break;
 }
 if(!best)throw new Error(`${id}: no verified solution`);
 mkdirSync(join(O,id),{recursive:true});writeFileSync(join(O,id,'solution.txt'),best.map(moveName).join(' ')+'\n');
}
