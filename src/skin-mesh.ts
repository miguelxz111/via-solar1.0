import * as T from 'three'

// Cor, rugosidade, metal e brilho vêm dos vértices. Assim a roupa toda usa uma chamada de desenho.
export const fabric=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
fabric.onBeforeCompile=shader=>{
 shader.vertexShader='attribute vec3 finish; varying vec3 surface;\n'+shader.vertexShader
  .replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=finish;')
 shader.fragmentShader='varying vec3 surface;\n'+shader.fragmentShader
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=surface.x;')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=surface.y;')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*surface.z;')
}
export const skin=[.65,0,0],cloth=[.89,0,0],leather=[.48,.05,0],metal=[.34,.62,0],light=[.24,.06,2]
export type Point=[number,number,number]
type Knot=[number,number,number,number]
type Ring=[y:number,w:number,d:number,z?:number,x?:number,blend?:number]
export const tint=(c:number,k:number)=>new T.Color(c).multiplyScalar(k).getHex()

export function tailor(low:boolean,hero:boolean){
 const bones:T.Bone[]=[],offset:T.Vector3[]=[]
 const xyz:number[]=[],colors:number[]=[],index:number[]=[],joints:number[]=[],weights:number[]=[],finish:number[]=[]
 const sides=low?5:hero?16:9
 function bone(parent:number,x:number,y:number,z=0){
  const b=new T.Bone()
  b.position.set(x,y,z)
  if(parent>=0)bones[parent].add(b)
  offset.push(b.position.clone().add(offset[parent]??new T.Vector3()))
  return bones.push(b)-1
 }
 const col=new T.Color()
 let previous=-1
 function vertex(j:number,c:number,x:number,y:number,z:number,f:number[],other=0,blend=0){
  const o=offset[j]
  if(previous!==c){col.setHex(c);previous=c}
  xyz.push(o.x+x,o.y+y,o.z+z)
  colors.push(col.r,col.g,col.b)
  joints.push(j,other,0,0);weights.push(1-blend,blend,0,0)
  finish.push(f[0],f[1],f[2])
 }
 function stitch(base:number,i:number,l:number,n:number){
  if(!i)return
  const k=base+i*n+l,next=base+i*n+(l+1)%n
  index.push(k-n,next-n,next,k-n,next,k)
 }
 function form(j:number,c:number,rows:Ring[],n=sides,f=cloth,other=0){
  const base=xyz.length/3
  for(const [i,[y,w,d,z=0,x=0,b=0]] of rows.entries())for(let l=0;l<n;l++){
   const a=l*Math.PI*2/n
   vertex(j,c,x+Math.sin(a)*w,y,z+Math.cos(a)*d,f,other,b)
   stitch(base,i,l,n)
  }
 }
 function oval(j:number,c:number,x:number,y:number,z:number,w:number,h:number,d:number,n=low?5:hero?12:7,f=cloth){
  const rings=low?3:hero?7:3,rows:Ring[]=[]
  for(let i=0;i<=rings;i++){
   const a=Math.PI*(i/rings-.5),k=Math.cos(a)
   rows.push([y+h*Math.sin(a),w*k,d*k,z,x])
  }
  form(j,c,rows,n,f)
 }
 function tube(j:number,c:number,path:Knot[],f=cloth,n=hero?9:6){
  const base=xyz.length/3,u=new T.Vector3(),v=new T.Vector3(),a=new T.Vector3()
  for(let i=0;i<path.length;i++){
   const [x,y,z,r]=path[i],p=path[Math.max(i-1,0)],q=path[Math.min(i+1,path.length-1)]
   a.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
   if(!i)u.set(Math.abs(a.z)>.9?1:0,0,Math.abs(a.z)>.9?0:1)
   v.crossVectors(a,u).normalize();u.crossVectors(v,a)
   for(let l=0;l<n;l++){
    const b=l*Math.PI*2/n,h=r*Math.cos(b),k=r*Math.sin(b)
    vertex(j,c,x+h*u.x+k*v.x,y+h*u.y+k*v.y,z+h*u.z+k*v.z,f)
    stitch(base,i,l,n)
   }
  }
 }
 // Placas chanfradas que acompanham o contorno do tronco ou da cabeça.
 function plate(j:number,c:number,points:Point[],depth=.007,f=leather){
  const base=xyz.length/3,n=points.length
  let mx=0,my=0,mz=0
  for(const [x,y,z] of points){mx+=x/n;my+=y/n;mz+=z/n}
  for(const [x,y,z] of points)vertex(j,c,x,y,z,f)
  for(const [x,y,z] of points)vertex(j,c,x*.9+mx*.1,y*.9+my*.1,z-depth,f)
  vertex(j,c,mx,my,mz-depth*1.55,f)
  for(let l=0;l<n;l++){
   stitch(base,1,l,n)
   index.push(base+n+l,base+n+(l+1)%n,base+2*n)
  }
 }
 function build(){
  const g=new T.BufferGeometry()
  for(const [name,values] of Object.entries({position:xyz,color:colors,finish}))g.setAttribute(name,new T.Float32BufferAttribute(values,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(index);g.computeVertexNormals()
  return g
 }
 return {bones,bone,form,oval,tube,plate,build,low,hero,sides}
}
export type Tailor=ReturnType<typeof tailor>
