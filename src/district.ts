import {limits,orlaClearance} from './orla.ts'

export type Point={x:number,z:number}
export type Place={id:string,name:string,x:number,z:number,face:number,color:number,action:string}
export const places:Place[]=[
 {id:'oca',name:'Café Oca',x:-57,z:56,face:-1,color:0xb64026,action:'Pedir um café'},
 {id:'mira',name:'Sorveteria Mira',x:-73,z:56,face:-1,color:0xd1476e,action:'Escolher sabor'},
 {id:'brisa',name:'Loja Brisa',x:-89,z:56,face:-1,color:0x227674,action:'Experimentar roupas'},
 {id:'solar',name:'Oficina Solar',x:-56,z:-18,face:1,color:0x34426e,action:'Personalizar carro'},
 {id:'mercado',name:'Mercado do Farol',x:-74,z:-36,face:1,color:0x44783b,action:'Falar com o caixa'},
 {id:'guia',name:'Centro do Farol',x:-91,z:-36,face:1,color:0x176297,action:'Consultar guia'},
 {id:'aurora',name:'Padaria Aurora',x:206,z:-34,face:1,color:0xc15c26,action:'Falar com Aurora'},
 {id:'linha',name:'Barbearia Linha Solar',x:258,z:-34,face:1,color:0x186266,action:'Falar com Léo'},
 {id:'mare',name:'Restaurante Maré Mansa',x:206,z:32,face:-1,color:0x9c3d38,action:'Ver cardápio'},
 {id:'horizonte',name:'Livraria Horizonte',x:258,z:32,face:-1,color:0x485184,action:'Falar com Nina'},
 {id:'porto',name:'Peixaria Porto Vivo',x:-45,z:-213,face:1,color:0x116888,action:'Falar com Raul'},
 {id:'aquario',name:'Aquário da Enseada',x:-18,z:-213,face:1,color:0x0c7385,action:'Conhecer o aquário'},
 {id:'pousada',name:'Pousada Sol Nascente',x:10,z:-213,face:1,color:0xb85439,action:'Dicas da pousada'},
 {id:'artesanato',name:'Artesanato das Ondas',x:74,z:-213,face:1,color:0x278063,action:'Montar cartão'},
 {id:'cinema',name:'Cinema Luz da Orla',x:190,z:-213,face:1,color:0xb33945,action:'Consultar sessão'},
 {id:'voltagem',name:'Fliperama Voltagem',x:220,z:-213,face:1,color:0x743aad,action:'Conhecer o jogo'},
 {id:'galeria',name:'Galeria das Marés',x:250,z:-213,face:1,color:0x216280,action:'Falar com o curador'},
 {id:'vento',name:'Esportes Vento Sul',x:280,z:-213,face:1,color:0xce5425,action:'Falar com Bia'}
]
// Na coordenada da loja, u corre pela fachada e d vai da entrada para a parede do fundo.
export function at(s:Place,u:number,d:number){
 return {x:s.x+s.face*u,z:s.z-s.face*d}
}
export function interior(p:Point){
 return places.findIndex(s=>Math.abs(p.x-s.x)<6&&(s.z-p.z)*s.face>0&&(s.z-p.z)*s.face<9)
}
export type Solid={x:number,z:number,w:number,d:number,top:number,bottom:number}
const cells=new Map<number,Solid[]>()
type Slab=Point & {w:number,d:number,h:number,cos:number,sin:number}
const pavement=new Map<number,Slab[]>()
const key=(x:number,z:number)=>Math.floor(x/6)*1024+Math.floor(z/6)
function register<T extends Point>(grid:Map<number,T[]>,o:T,rx:number,rz:number){
 for(let i=Math.floor((o.x-rx)/6);i<=Math.floor((o.x+rx)/6);i++)
 for(let j=Math.floor((o.z-rz)/6);j<=Math.floor((o.z+rz)/6);j++){
  const k=i*1024+j
  if(!grid.has(k))grid.set(k,[])
  grid.get(k)!.push(o)
 }
}
export function obstacle(x:number,z:number,w:number,d:number,top=10,bottom=0){
 // A margem cobre o raio do carro e as amostras usadas para calcular a normal da colisão.
 register(cells,{x,z,w:w/2,d:d/2,top,bottom},w/2+1.2,d/2+1.2)
}
export function sidewalk(x:number,z:number,w:number,d:number,h:number,a=0){
 const cos=Math.cos(a),sin=Math.sin(a)
 register(pavement,{x,z,w:w/2,d:d/2,h,cos,sin},
  (Math.abs(cos)*w+Math.abs(sin)*d)/2+.35,(Math.abs(sin)*w+Math.abs(cos)*d)/2+.35)
}
export function wheelHeight(x:number,z:number){
 let y=0
 const bucket=pavement.get(key(x,z))
 if(bucket)for(const b of bucket){
  const dx=x-b.x,dz=z-b.z
  const edge=Math.max(Math.abs(dx*b.cos+dz*b.sin)-b.w,Math.abs(dz*b.cos-dx*b.sin)-b.d)
  // A roda sobe o meio-fio aos poucos. A rampa curta também cobre as emendas da calçada.
  if(edge<.35)y=Math.max(y,b.h*(1-Math.max(0,edge)/.35))
 }
 return y
}
export let generation=0
export function clearDistrict(){generation++;cells.clear();pavement.clear()}
export function driveClearance(x:number,z:number){
 // Dá para subir na calçada até 3,075 m além do asfalto. A ilha da rotatória bloqueia o carro.
 let space=Math.min(orlaClearance(x,z)+3.075,Math.hypot(x+81,z)-9.55)
 const bucket=cells.get(key(x,z))
 if(bucket)for(const b of bucket){
  if(b.bottom>1.8)continue
  const dx=Math.abs(x-b.x)-b.w,dz=Math.abs(z-b.z)-b.d
  space=Math.min(space,dx>0&&dz>0?Math.hypot(dx,dz):Math.max(dx,dz))
 }
 return space
}
export function blocked(x:number,z:number,r=.32,y=0,h=1.87){
 const beach=x> -116+r&&z> -270+r&&z< -110-r
 const pier=z> -184+r&&z< -176-r&&x> -142+r
 if(x<limits.west+r&&!pier&&!beach||x>limits.east-r||z<limits.north+r||z>limits.south-r||(x+104)**2+(z+48)**2<(6.55+r)**2)return true
 const bucket=cells.get(key(x,z))
 if(bucket)for(const b of bucket){
  if(y>=b.top||y+h<=b.bottom)continue
  const dx=Math.max(0,Math.abs(x-b.x)-b.w),dz=Math.max(0,Math.abs(z-b.z)-b.d)
  if(dx*dx+dz*dz<r*r)return true
 }
 return false
}
export const benches=[{x:221,z:-24},{x:243,z:-24},{x:-95,z:-204},{x:26,z:-201},{x:236,z:-206},{x:203,z:-200}]
export function floorAt(x:number,z:number){
 if(x< -105&&Math.abs(z+180)<4)return .16
 if(x>=214&&x<=250&&z< -232&&z>=-260)return Math.min(3,(-232-z)*.25)+.02
 if(x>=181&&x<=285&&z> -34&&z<=-11)return .12
 for(const s of places)if(Math.abs(s.x-x)<6.4){
  const depth=(s.z-z)*s.face
  if(depth>=-2.5&&depth<=9)return depth>=0?.22:.12
 }
 if(x>=-98&&x<=-62&&z<=-30&&z>=-36)return .12
 if(x>=-101.5&&x<=-96.5&&z>32.5&&z<53.5)return .091
 if(x>=-101&&x<=-97&&Math.abs(z+29)<4.5)return .09
 if(x>=-62.5&&x<=-49.5&&Math.abs(z+13.8)<3)return .095
 if(x>=-97&&x<=-40&&z>=49.5&&z<56)return Math.min(.12,(z-49.5)*.06)
 if(x>=-73&&x<=-43&&Math.abs(z-49)<.52)return .206
 if(Math.abs(z-33)<14.5&&Math.abs(Math.abs(x+58)-16.7)<.76)return .157
 if((x+81)**2+z*z<91)return .35
 const clear=orlaClearance(x,z)
 return clear<0&&clear> -3.12?.16:.02
}
export function clearLine(a:Point,b:Point,r=.13,h=1.2){
 const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.14)
 for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r,h,.18))return false
 return true
}
