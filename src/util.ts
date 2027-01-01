import * as T from 'three'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const color=(hex)=>new T.Color(hex)
export const standard=(col,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color:col,roughness,metalness})
export const flat=(col)=>new T.MeshBasicMaterial({color:col})
export const cube=new T.BoxGeometry()
export function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m)
 m.castShadow=m.receiveShadow=!!mat.isMeshStandardMaterial
 return m
}
export function box(parent,mat,x,y,z,w,h,d){
 const m=mesh(parent,cube,mat,x,y,z);m.scale.set(w,h,d);return m
}
export function seed(n:number){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
export function texture(w:number,h:number,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d')!,w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 return t
}
export function sign(label:string,fg:string,bg:string,size=76){
 const t=texture(512,128,(ctx,w,h)=>{
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=fg;ctx.font='900 '+size+'px Arial'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,w/2,h*.54,w*.92)
 })
 return new T.MeshBasicMaterial({map:t})
}
export const shade=texture(128,128,(ctx,w,h)=>{
 const grad=ctx.createRadialGradient(64,64,1,64,64,64)
 grad.addColorStop(0,'#130d20ef');grad.addColorStop(.55,'#160c2290');grad.addColorStop(1,'#140b2200')
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
})
export const ao=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.87})
export const plane=new T.PlaneGeometry()
export function contact(parent,x,z,w,d,y=.026){
 const m=mesh(parent,plane,ao,x,y,z)
 m.rotation.x=-Math.PI/2;m.scale.set(w,d,1)
 return m
}
// Junta as peças rígidas e deixa uma malha por material.
export function mergeParts(root){
 const groups=new Map()
 for(const part of root.children){
  part.updateMatrix()
  const geometry=part.geometry.clone().applyMatrix4(part.matrix)
  const material=part.material
  if(!groups.has(material))groups.set(material,[])
  groups.get(material).push(geometry)
 }
 root.clear()
 for(const [mat,parts] of groups){
  const merged=new T.BufferGeometry(),indices:number[]=[]
  const count=parts.reduce((n,g)=>n+g.attributes.position.count,0)
  for(const name of mat.map?['position','normal','uv']:['position','normal']){
   const size=name==='uv'?2:3,buffer=new Float32Array(count*size)
   let offset=0
   for(const part of parts){
    const data=part.attributes[name].array
    buffer.set(data,offset);offset+=data.length
   }
   merged.setAttribute(name,new T.BufferAttribute(buffer,size))
  }
  let base=0
  for(const part of parts){
   const pos=part.attributes.position
   for(let i=0;i<(part.index?.count??pos.count);i++)indices.push(base+(part.index?part.index.getX(i):i))
   base+=pos.count
  }
  merged.setIndex(indices)
  mesh(root,merged,mat)
 }
}

// Agrupa as peças estáticas por geometria e material para desenhar em lote.
export function batch(root,spatial=false){
 root.updateMatrixWorld()
 const groups=new Map()
 root.traverse(m=>{
  if(!m.isMesh)return
  const p=m.matrixWorld.elements
  const cell=spatial?Math.floor((p[12]+35)/68)+','+Math.floor(p[14]/72):''
  const id=(m.material.userData.palette||m.material.uuid)+m.geometry.uuid+cell
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(m)
 })
 root.clear()
 for(const items of groups.values()){
  const first=items[0],m=new T.InstancedMesh(first.geometry,first.material,items.length)
  items.forEach((o,i)=>{
   m.setMatrixAt(i,o.matrixWorld)
   if(first.material.userData.palette)m.setColorAt(i,o.material.color)
  })
  if(first.material.userData.palette){
   m.material=first.material.clone()
   m.material.onBeforeCompile=first.material.onBeforeCompile
   m.material.color.setHex(0xffffff)
  }
  m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow
  root.add(m)
 }
}