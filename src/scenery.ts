import * as T from 'three'
import {track,height,route,slope,roads,lightAt,widths,tunnelAt,hasBridge,skyway,insideLane} from './road'
import {lake} from './winter'
import {alpine} from './alpine'
import {city} from './city'
import {V,mesh,box,flat,standard,sign,seed,texture,contact,batch,ao,plane,cube,shade} from './util'

// Libera as malhas e materiais do cenário ou do carro que acabou de sair da cena.
export function release(root){
 const seen=new Set<any>([ao,plane,cube,shade])

 function dispose(asset){
  if(asset&&!asset.userData?.persistent&&!seen.has(asset)){asset.dispose();seen.add(asset)}
 }
 for(const asset of root.userData.retired||[])dispose(asset)
 root.traverse(m=>{
  if(m.isInstancedMesh)m.dispose()
  for(const asset of [m.geometry,m.material,m.material?.map,m.material?.normalMap])dispose(asset)
 })
 root.removeFromParent()
}
export function scenery(scene,id:number,asphalt,orla=false){
 const root=new T.Group(),town=new T.Group()
 scene.add(root);root.add(town)
 const width=widths[id],length=roads[id].length
 const sample=(s,x=0)=>route(s,x,id)
 const rnd=seed(6142+id*135),stone=standard(0x787485),metal=standard(0x6d7582,.47,.61),wood=standard(0x6d4231)
 const wall=standard(0x343648),grass=standard(0x496338)
 const dark=standard(0x262737),cream=standard(0xffd7a8)
 const white=standard(0xfff4d0,.43),red=standard(0xe43a31),gold=standard(0xffc234,.4)
 const paint=id?{paint:white,gold,district:null,update:undefined}:city(root,orla)
 if(id===1)white.emissive.setHex(0x91a9ce).multiplyScalar(.58)
 const neon=[0xff3887,0x35e7ff,0xff9a31,0x975cff,0x42ffcb].map(c=>flat(new T.Color(c).multiplyScalar(3.2)))
 const green=[0x315234,0x4b762e,0x283e24,0x799f45].map(c=>standard(c))
 for(const mat of green)mat.userData.palette='canopy'
 for(const mat of neon)mat.userData.palette='night'
 for(const mat of [wall,stone,wood,cream,dark])mat.userData.palette='structure'
 const rock=new T.DodecahedronGeometry(1,0),cone=new T.ConeGeometry(1,1,8)
 const signs=['A U R A','VIA  SOLAR','L U M E','R E V','F A R O L','ORLA  07'].map((s,i)=>sign(s,'#fffbe9',['#a91e52','#202b54','#147574'][i%3]))
 const signals:any[]=[]
 function place(p,mat,w,h,d,y=0,rot=0){
  const m=box(town,mat,p.x,height(p.x,p.z,id)+y,p.z,w,h,d)
  m.rotation.set(slope(p.x,p.z,p.a,id),-p.a+rot,Math.atan(slope(p.x,p.z,p.a+1.57,id)),'YXZ')
  return m
 }
 function tree(p,palm=false){
  const h=4+rnd()*6,y=height(p.x,p.z,id)
  box(town,wood,p.x,y+h*.5,p.z,.35,h,.35)
  contact(town,p.x,p.z,4,4,y+.052)
  if(palm){
   for(let i=0;i<10;i++){
    const a=i*2.4
    const m=mesh(town,rock,green[i%4],p.x+Math.sin(a)*1.43,y+h,p.z+Math.cos(a)*1.43)
    m.scale.set(.53,.25,2.23);m.rotation.set(rnd()-.37,a,0,'YXZ')
   }
  }else for(let i=0;i<3;i++)mesh(town,cone,green[(i+Math.floor(h))%4],p.x,y+h*(.54+.22*i),p.z).scale.set(2.8-i*.56,h*.68,2.8-i*.56)
 }
 // Mar, faixa de areia e reflexo na água.
 let sea:any
 if(!id){
  const seaMat=standard(0x167991,.24,.21)
  const phase={value:0}
  seaMat.onBeforeCompile=s=>{
   s.uniforms.phase=phase
   if(orla){
    s.vertexShader='varying vec2 shoreUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     shoreUV=position.xy;
    `)
    s.fragmentShader='uniform float phase;varying vec2 shoreUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float shore=max(0.,190.-shoreUV.x);
     float breaker=sin(shore*.71+phase*1.38+sin(shoreUV.y*.076)*.72);
     float swell=sin(shore*.23+phase*.84+sin(shoreUV.y*.074+phase*.21));
     float chop=sin(shore*.93+shoreUV.y*.44+phase*2.1);
     float shelf=1.-smoothstep(6.,94.,shore);
     vec3 deep=vec3(.022,.142,.245);
     vec3 shallow=vec3(.053,.366,.343);
     diffuseColor.rgb=mix(deep,shallow,shelf)*(.84+.14*swell+.09*chop);
    `).replace('#include <opaque_fragment>',`
     float foam=smoothstep(.78,.98,breaker)*smoothstep(-.38,.87,swell);
     foam*=smoothstep(4.,9.,shore)*(1.-smoothstep(9.,27.,shore));
     outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.06,.55);
     outgoingLight=mix(outgoingLight,vec3(.61,.78,.73),foam*.74);
     #include <opaque_fragment>
    `)
    return
   }
   s.vertexShader='uniform float phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.z+=.116*sin(position.x*.9+phase)*cos(position.y*.4+phase);
    `)
   s.fragmentShader='uniform float phase;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(.3,.49,.54)*pow(.5+.5*sin(vViewPosition.x*2.+phase+sin(vViewPosition.z*4.+phase)*2.),13.);
    #include <opaque_fragment>`)
  }
  sea=phase
  const m=mesh(town,orla?new T.PlaneGeometry(970,1220,65,85):new T.PlaneGeometry(4100,5500,140,230),
   seaMat,orla?-300:0,-.94,orla?0:-1340)
  m.rotation.x=-Math.PI/2;m.castShadow=false
  if(orla){
   const sand=standard(0xb78555,.94)
   const beach=new T.PlaneGeometry(15,680,1,40)
   const p=beach.attributes.position
   for(let i=0;i<p.count;i++){
    const shore=p.getX(i)>0
    if(!shore)p.setX(i,p.getX(i)+2.1*Math.sin(p.getY(i)*.034)+1.35*Math.sin(p.getY(i)*.12))
    p.setZ(i,shore?.01:-1.05)
   }
   beach.computeVertexNormals()
   const strip=mesh(town,beach,sand,-117.5,0,0)
   strip.rotation.x=-Math.PI/2;strip.castShadow=false
  }
  for(let k=0;k<12;k++){
   const x=-(orla?137:113)-rnd()*92,z=-164+rnd()*330
   box(town,cream,x,-.5,z,3.3,1.5,9)
   box(town,wood,x,4,z,.16,10,.15)
   mesh(town,cone,k%3?white:red,x,4,z).scale.set(.5,8,3)
  }
 }
 if(orla){
  batch(town)
  return {root,...paint,update(time:number,p,level){
   sea.value=time
   paint.update?.(time,p,level)
  }}
 }
 if(id===0){
  for(let i=0;i<126;i++){
   const a=i*Math.PI/63
   const harbour=(r)=>({x:-50+Math.cos(a)*r,z:Math.sin(a)*r,a:Math.PI-a})
   if(i%4<2&&i>11&&i<115)place(harbour(50),gold,.13,.02,2.57,.01)
   for(const r of [42,58]){
    const p=harbour(r)
    if(p.x> -11)continue
    place(p,stone,.31,.87,3.25,.42)
    if(i%7===0)place(p,neon[2],.18,.16,.18,.96)
   }
   if(i%8===0&&i>14&&i<112)tree(harbour(37),true)
   if(i>79&&i<92){
    place(harbour(50),stone,17,.44,3.36,5.8)
    for(const r of [42,58])place(harbour(r),wall,.53,5.8,3.24,2.9)
    place(harbour(50),neon[2],2,.1,.77,5.51)
   }
  }
  for(let s of [-1,1]){
   box(town,metal,-94,6,s*24,.72,12,.72)
   box(town,metal,-81,6,s*24,.72,12,.72)
   box(town,cream,-87.5,12,s*24,14,.66,.96)
  }
  box(town,cream,-49,2.1,0,18,4.2,12)
  box(town,red,-49,4.27,0,19,.35,13)
  box(town,signs[5],-49,3,6.12,9,1.7,.16)
  for(let i=0;i<6;i++)box(town,white,-64,.02,-10+i*3,6,.024,.12)
 }

 // O bairro ao lado tem duas ligações com a rodovia.
 // O viaduto passa 9 m acima da pista principal.
 const elevated=hasBridge(id)
 if(elevated){
  for(let x=-259;x<260;x+=2){
   const h=skyway(x),tilt=Math.atan((skyway(x+1)-skyway(x-1))/2)
   if(h>.01)box(town,stone,x,h-.32,-750,2.09,.64,20).rotation.z=tilt
   if(x%4===-1||x%4===3)box(town,gold,x,h+.03,-750,1.98,.025,.15).rotation.z=tilt
   if(Math.abs(x)<243)for(const side of [-1,1]){
    box(town,metal,x,h+.55,-750+side*10,2.1,1,.3).rotation.z=tilt
    if((x+259)%20===0)box(town,neon[2],x,h+1.12,-750+side*10,.39,.18,.29)
    if((x+259)%40===0&&h>2)box(town,stone,x,h/2-1,-750+side*7,1.4,h,1.5)
   }
  }
  for(const side of [-1,1]){
   for(let i=-242;i<=242;i+=8)if(Math.abs(i)>14)box(town,gold,i,.03,-750+side*160,4,.02,.15)
   for(let i=-144;i<=144;i+=8)if(Math.abs(i)>14)box(town,gold,260*side,.03,-750+i,.15,.02,4)
   for(let i=-210;i<=210;i+=30)if(Math.abs(i)>32){
    const h=8+rnd()*23
    box(town,cream,i,h/2,-750+side*210,22,h,27)
    for(let j=2;j<h;j+=4)box(town,id?neon[1]:dark,i,j,-750+side*196,21,1,1)
   }
  }
 }
 if(id<=1){
  for(const s of id?[length*.21,length*.66]:[84,194,674,994]){
   const p=sample(s,width+.42)
   place(p,metal,.16,4.8,.16,2.4)
   place(p,dark,.59,1.56,.59,4.5)
   const m=mesh(root,new T.SphereGeometry(.194,10,7),flat(0xff3526),p.x,4.7,p.z)
   m.position.add(V(-Math.cos(p.a)*.31,0,-Math.sin(p.a)*.31));signals.push({m,s})
  }
 }
 batch(town,true)
 const facade=texture(256,512,(ctx,w,h)=>{
  ctx.fillStyle=id?'#12172c':'#5e5969';ctx.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=20)for(let x=0;x<w;x+=22){
   ctx.fillStyle=rnd()<.36?['#fdc987','#b98ef8','#83dcf9'][Math.floor(rnd()*3)]:'#272940'
   ctx.fillRect(x+3,y+3,15,9)
  }
 })
 const tower=new T.MeshBasicMaterial({map:facade})
 const warm=standard(0xc7795a),sand=standard(0xdeb69e)
 const falls=standard(0x70d3eb,.13,.15)
 const leftTurn=sign('‹   ‹   ‹','#ffca3a','#292631',124)
 const overlook=sign('MIRANTE   /   07','#fff4c6','#26534b',64)
 const coastal=sign('PONTE   /   BAÍA','#fff1bd','#153752',66)
 const braking=sign('150 m    ›','#ffdc5c','#181630',86)
 const hairpin=sign('›   ›   ›','#ffca3a','#292631',124)
 const panels=texture(512,128,(ctx,w,h)=>{
  ctx.fillStyle='#230c40';ctx.fillRect(0,0,w,h)
  ctx.font='italic 900 73px Arial';ctx.fillStyle='#68ffff';ctx.fillText(' N E O N    /// ',12,90)
 })
 panels.wrapS=T.RepeatWrapping
 const ticker=new T.MeshBasicMaterial({map:panels})
 const winter=id===3?alpine(root,asphalt.normalMap):null
 const total=Math.ceil(length/144),span=length/total
 const cache=new Map<number,any>()
 // Materiais, geometrias e letreiros podem ser reaproveitados quando o setor voltar.
 // Os buffers de instâncias são liberados quando o setor sai.
 const retired=new Set<any>()
 root.userData.retired=retired
 const anchors=Array.from({length:total},(_,i)=>sample((i+.5)*span))
 function sector(n:number){
  if(winter)return winter.sector(n,span)
  const group=new T.Group(),rand=seed(6813+n+id*992)
  const at=(s:number,lane:number,mat,w,h,d,y=0,yaw=0)=>{
   const p=sample(s,lane)
   const o=box(group,mat,p.x,height(p.x,p.z,id)+y,p.z,w,h,d)
   o.rotation.set(Math.atan(slope(p.x,p.z,p.a,id)),-p.a+yaw,Math.atan(slope(p.x,p.z,p.a+1.57,id)),'YXZ')
   return o
  }
  const stoneAt=(s:number,l:number,mat,w,h,d,y=0)=>{
   const p=sample(s,l)
   const o=mesh(group,rock,mat,p.x,height(p.x,p.z,id)+y,p.z)
   o.scale.set(w,h,d);return o
  }
  // A malha do terreno segue as coordenadas da pista. A altura de cada vértice
  // vem do mesmo cálculo usado pelas rodas e pela câmera externa.
  const geometry=(from:number,to:number,mat,y:number)=>{
   const pts:number[]=[],uv:number[]=[],indices:number[]=[]
   for(let i=0;i<=72;i++){
    for(let j=0;j<=4;j++){
     const p=sample((n+i/72)*span,from+(to-from)*j/4)
     pts.push(p.x,height(p.x,p.z,id)+y,p.z);uv.push((p.x+1800)/6000,(1650-p.z)/6000)
     const k=i*5+j
     if(i&&j)indices.push(k-6,k-5,k,k-6,k,k-1)
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(indices);geo.computeVertexNormals()
   mesh(group,geo,mat).castShadow=false
   return geo
  }
  const owned:any[]=[]
  if(id===2){
   owned.push(geometry(-width-.7,width+.7,asphalt,0))
   if(n%13!==4){owned.push(geometry(-63,-width,grass,-.37));owned.push(geometry(width,63,grass,-.37))}
  }
  for(let i=0;i<36;i++){
   const s=(n+(i+.5)/36)*span,p=sample(s)
   const center=!id&&p.z> -124&&p.z<124&&Math.abs(p.x)<14
   const crossing=elevated&&Math.abs(Math.abs(p.z+750)-160)<13&&Math.abs(p.x)<270
   if(center||crossing)continue
   const tunnel=tunnelAt(s,id)
   const coastBridge=id===0&&track.variant===0&&s>1680&&s<1990
   const bridge=id===2?n%13===4:coastBridge||s>280&&s<550
   if(coastBridge&&s<1684)at(s,11,coastal,6.2,1.4,.17,3,-.35)
   if(id===1&&track.variant===0&&s>=3006&&s<3010){
    at(s,0,braking,8,1.36,.16,5.8)
    at(s,0,neon[1],24,.1,.11,5)
   }
   if(tunnel){
    at(s,0,wall,2*width+2,.6,4.8,7)
    at(s,0,neon[id===1?0:2],3,.12,.63,6.65)
   }
   if(i%3===0)at(s,0,id===2?gold:white,.17,.025,4,.043)
   for(const side of [-1,1]){
    const extra=side===1?insideLane(s,id):0
    const w=side*(width+extra),run=4.09*(1-w*p.k)
    if(extra>=9.99){
     at(s,width+.6,i%2?white:red,.72,.6,run+.3,.29)
     if(i%4===0)at(s,width+.6,neon[2],.33,.18,.35,.72)
    }else if(extra&&i%2===0)at(s,width,gold,.2,.03,3,.046)
    at(s,w-side*.44,white,.16,.022,run,.044)
    if(id!==2&&i%3===0)at(s,side*width*.49,white,id===1?.19:.13,.02,id===1?5.6:4,.044)
    at(s,w+side*.5,stone,1,.34,run,.12)
    if(id===1&&s>2950&&s<3240&&i%2===0){
     at(s,w-side*.65,neon[1],.24,.036,1.9,.055)
     if(side<0&&s>3090)at(s,w,hairpin,3.6,1.12,.16,1.55,.58)
    }
    if(tunnel){
     at(s,w+side*.52,wall,.65,7,run+.2,3.5)
     at(s,w,neon[id===1?1:2],.16,.18,run,1.24)
     continue
    }
    if(id===2||bridge){
     at(s,w,metal,.25,.36,run,.68)
     at(s,w,metal,.18,.95,.18,.44)
     if(i%3===0)at(s,w,neon[2],.2,.15,.17,.93)
    }
    if(bridge){
     if(i===2||i===33){
      at(s,w+side,cream,1.25,61,1.82,3)
      if(side===1)at(s,0,cream,width*2+3,1.36,1.82,29)
     }
     if(i%2===0){
      const h=7+24*((i-18)/18)**2
      at(s,w+side,metal,.12,h,.12,h/2)
      const delta=48*(i-18)/324
      const cable=at(s,w+side,cream,.32,.36,8.35*Math.hypot(1,delta/4),h)
      cable.rotation.x+=Math.atan(delta/4)
      at(s,w+side,neon[id===1?1:2],.39,.44,.39,h)
     }
     continue
    }
    if(id===2){
     const view=p.x>1240&&p.z< -350&&p.z> -1200&&side*p.k<-.004
     if(view&&i%12===0){
      at(s,w+side*4,wood,7.6,.44,11,-.28)
      at(s,w+side*7,metal,.2,1.6,11,.62)
      at(s,w+side*2,overlook,4.5,1,.16,3,-side*.58)
     }
     const deep=view||n%4===1&&side===-1
     if(!deep&&i%2===0){
      const off=side*(14+rand()*11),h=6+rand()*12,q=sample(s,off)
      at(s,off,wood,.4,h,.4,h/2)
      for(let j=0;j<3;j++)mesh(group,cone,green[(i+j)%4],q.x,height(q.x,q.z,id)+h*(.45+j*.24),q.z).scale.set(3.9-j*.75,h*.66,3.9-j*.75)
     }
     if(!view&&i%3===0)stoneAt(s,side*35,stone,13,deep?7:13+rand()*22,15,-6)
     if(n%7===2&&i<7&&side===1){
      at(s,20,falls,1.1,23,4.6,11)
      stoneAt(s,15,cream,1.6,rand(),4,.3)
     }
     if(i%4===0&&Math.abs(p.k)>.005&&side*p.k<0){
      at(s,w+side,p.k>0?hairpin:leftTurn,4,.9,.18,1.7,-side*.85)
     }
    }else{
     if(id===0&&track.variant===0&&s>1980&&s<2440&&side<0){
      at(s,w,metal,.18,.38,run,.68)
      if(i%4===0)at(s,w,hairpin,3,.8,.16,1.8,.65)
      continue
     }
     if(elevated&&p.z< -548&&p.z> -940&&Math.abs(p.x)<32)continue
     if(i%6===0){
      const coast=!id&&side===-1&&p.x<60
      if(coast){
       const q=sample(s,-14)
       at(s,-14,wood,.44,7,.44,3.5)
       for(let k=0;k<8;k++){
        const a=k*2.4
        mesh(group,rock,green[k%4],q.x+Math.sin(a)*1.3,7,q.z+Math.cos(a)*1.3).scale.set(2,.4,1.4)
       }
       continue
      }
      const h=id?17+rand()*80:6+rand()*(n%3?23:62)
      const l=width+extra+6+rand()*4
      at(s,side*(l+8),id||h>26?tower:n%2?warm:sand,16,h,21,h/2)
      at(s,side*(l-.16),id?neon[i%5]:dark,.33,h,.44,h/2)
      at(s,side*(l-.27),id?neon[(i+1)%5]:cream,.34,.34,21,4.8)
      at(s,side*(l-.2),dark,.31,3.6,20,2.1)
      at(s,side*(l-.5),id&&i===12?ticker:signs[(n+i/6)%6],12,2.7,.15,6.4,-side*Math.PI/2)
      for(let j=-2;j<=2;j++)at(s+j*3.93,side*(l-.41),id?neon[(n+i+j+5)%5]:gold,.15,2.6,3.15,2.37)
      at(s,w+side*1.74,metal,.19,7,.19,3.5)
      at(s,w+side*.66,neon[id===1?1:2],2.63,.16,.31,7)
      if(id&&n%4===1&&i===18&&side>0){at(s,0,dark,42,1.32,11,9);at(s,0,neon[1],37,.17,11.3,8.3)}
     }
    }
   }
  }
  batch(group)
  root.add(group)
  return {group,owned}
 }
 return {root,...paint,update(time,p,level){
  if(sea)sea.value=time
  if(paint.district)paint.district.visible=Math.hypot(p.x-66,p.z)<[460,520,660][level]
  panels.offset.x=time*.26
  const range=[299,414,522][level]
  if(winter)winter.lakeShore.visible=Math.hypot(p.x-lake.x,p.z-lake.z)<range+156
  // Monta logo os setores perto do carro e carrega um setor distante por quadro.
  let next=-1,closest=range+85
  for(let i=0;i<anchors.length;i++){
   const a=anchors[i],dist=Math.hypot(a.x-p.x,a.z-p.z)
   if(!cache.has(i)){
    if(dist<228)cache.set(i,sector(i))
    else if(dist<closest){next=i;closest=dist}
   }
   const part=cache.get(i)
   if(!part)continue
   part.group.visible=dist<range
   const low=dist>(level===0?213:level===1?291:373)+(part.low?0:24)
   if(low&&!part.low){
    for(const m of part.group.children)m.visible=m.geometry!==winter?.pine&&m.material!==ao&&(m.geometry!==cube||m.count>10)
   }else if(!low&&part.low){
    for(const m of part.group.children)m.visible=true
   }
   part.low=low
   if(dist>range+145){
    part.group.removeFromParent()
    for(const m of part.group.children){
     if(m.isInstancedMesh)m.dispose()
     if(!part.owned.includes(m.geometry))retired.add(m.geometry)
     if(m.material.userData.palette)m.material.dispose()
     else retired.add(m.material)
     if(m.material.map)retired.add(m.material.map)
     if(m.material.normalMap)retired.add(m.material.normalMap)
    }
    for(const geo of part.owned)geo.dispose()
    cache.delete(i)
   }
  }
  if(next>=0)cache.set(next,sector(next))
  for(const {m,s} of signals)m.material.color.setHex(lightAt(s)?0xff2118:0x53ff66)
 }}
}
