import {Cube} from './cube.ts';
const Cnk=(n:number,k:number)=>{if(n<k)return 0;if(k>n/2)k=n-k;let s=1;for(let i=n,j=1;i!==n-k;i--,j++){s*=i;s/=j;}return s;};
const fact=(n:number)=>{let r=1;for(let i=2;i<=n;i++)r*=i;return r;};
const rotateL=(a:number[],l:number,r:number)=>{const t=a[l];for(let i=l;i<r;i++)a[i]=a[i+1];a[r]=t;};
const rotateR=(a:number[],l:number,r:number)=>{const t=a[r];for(let i=r;i>l;i--)a[i]=a[i-1];a[l]=t;};
function permIndex(corners:boolean,start:number,end:number,fromEnd=false){
 const mx=end-start,base=fact(mx+1),all=corners?7:11,name=corners?'cp':'ep',our=Array(mx+1).fill(0);
 return {set(c:Cube,index:number){for(let i=0;i<=mx;i++)our[i]=i+start;let b=index%base,a=(index/base)|0;const p=(c as any)[name];for(let i=0;i<=all;i++)p[i]=-1;
  for(let j=1;j<=mx;j++){let k=b%(j+1);b=(b/(j+1))|0;while(k-->0)rotateR(our,0,j);}
  let x=mx;if(fromEnd){for(let j=0;j<=all;j++){const v=Cnk(all-j,x+1);if(a-v>=0){p[j]=our[mx-x];a-=v;x--;}}}else{for(let j=all;j>=0;j--){const v=Cnk(j,x+1);if(a-v>=0){p[j]=our[x];a-=v;x--;}}}return c;},
 get(c:Cube){const p=(c as any)[name];for(let i=0;i<=mx;i++)our[i]=-1;let a=0,b=0,x=0;if(fromEnd){for(let j=all;j>=0;j--)if(start<=p[j]&&p[j]<=end){a+=Cnk(all-j,x+1);our[mx-x]=p[j];x++;}}else{for(let j=0;j<=all;j++)if(start<=p[j]&&p[j]<=end){a+=Cnk(j,x+1);our[x]=p[j];x++;}}
   for(let j=mx;j>=0;j--){let k=0;while(our[j]!==start+j){rotateL(our,0,j);k++;}b=(j+1)*b+k;}return a*base+b;}};
}
export const COORD:any={
 twist:{set(c:Cube,v:number){let p=0;for(let i=6;i>=0;i--){const o=v%3;v=(v/3)|0;c.co[i]=o;p+=o;}c.co[7]=(3-p%3)%3;return c;},get(c:Cube){let v=0;for(let i=0;i<7;i++)v=3*v+c.co[i];return v;}},
 flip:{set(c:Cube,v:number){let p=0;for(let i=10;i>=0;i--){const o=v%2;v=(v/2)|0;c.eo[i]=o;p+=o;}c.eo[11]=(2-p%2)%2;return c;},get(c:Cube){let v=0;for(let i=0;i<11;i++)v=2*v+c.eo[i];return v;}},
 URFtoDLF:permIndex(true,0,5),URtoUL:permIndex(false,0,2),UBtoDF:permIndex(false,3,5),URtoDF:permIndex(false,0,5),FRtoBR:permIndex(false,8,11,true)
};
export const cornerParity=(c:Cube)=>{let s=0;for(let i=7;i>=1;i--)for(let j=i-1;j>=0;j--)if(c.cp[j]>c.cp[i])s++;return s%2;};
