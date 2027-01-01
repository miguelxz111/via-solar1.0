import * as T from 'three'
import {mesh,box,contact,flat,standard,mergeParts,color} from './util'
import {bodywork,rimScale,seatHeight} from './bodywork'

import {cars,height,slope,bodyWidths,wheelOffset} from './road'
import type {Setup} from './tuning'
import {wheelHeight} from './district'
export function chassis(id:number,compact=false,opening=false,setup?:Setup){
 const spec=cars[id],long=spec.base/2.86,wide=bodyWidths[id]
 const car=new T.Group(),body=new T.Group(),model=new T.Group(),suspension=new T.Group()
 car.add(model);model.add(suspension);model.scale.set(wide,1,long)
 suspension.add(body)
 const red=new T.MeshPhysicalMaterial({color:0xdd0910,roughness:.24,metalness:.38,clearcoat:1,clearcoatRoughness:.1,side:T.DoubleSide})
 const glass=standard(0x111c2c,.105,.31),rubber=standard(0x19181e,.96),trim=standard(0x16131c,.36,.36)
 const chrome=standard(0xc1c2c7,.18,.92),metal=standard(0x44434b,.39,.71)
 for(const m of [glass,trim,rubber])m.side=T.DoubleSide
 const reverse=flat(0x3b313a),rear=flat(color(0xff0000).multiplyScalar(2.2)),white=flat(color(0xffebc9).multiplyScalar(4))
 // Filtra os grãos da pintura conforme o tamanho na tela. Os reflexos vêm do mapa de ambiente (PMREM).
 red.onBeforeCompile=shader=>{
   shader.uniforms.flake={value:1}
   shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;')
   shader.fragmentShader='uniform float flake;varying vec3 panel;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float flakeFootprint=max(length(dFdx(panel)),length(dFdy(panel)));
    float nearPaint=flake*(1.-smoothstep(4.,14.,length(vViewPosition)));
    nearPaint*=1.-smoothstep(.009,.031,flakeFootprint);
    if(nearPaint>0.){
     vec3 cell=floor(panel*86.);
     vec2 grain=fract(sin(vec2(dot(cell,vec3(34.,63.,79.)),dot(cell,vec3(88.,23.,75.))))*4312.);
     normal=normalize(normal+vec3(grain-.5,0.)*nearPaint*.011);
    }
   `)
 }
 for(const m of [reverse,rear,white])m.side=T.DoubleSide
 if(opening)Object.assign(glass,{transparent:true,opacity:.36,depthWrite:false,side:T.FrontSide})
 const doors=bodywork(id,body,{red,trim,chrome,glass,rubber,reverse,rear,white},compact,opening,setup?.t)
 for(const s of [-1,1])for(const z of [-1.43,1.43])contact(model,s*.9,z,1.04,1.39,.039)
 contact(model,0,0,3.3,6.8);contact(model,0,0,2.9,5.1)
 return {car,model,body,doors,suspension,red,glass,chrome,rubber,trim,metal,reverse,rear,white}
}
export function makeCar(scene,id=0,rims=0,opening=false,setup?:Setup){
 const {car,model,body,doors,suspension,red,glass,chrome,rubber,trim,metal,reverse,rear,white}=chassis(id,false,opening,setup)
 scene.add(car)
 mergeParts(body)
 for(const door of doors){mergeParts(door);suspension.add(door)}
 const steering=opening?new T.Group():null
 if(steering){
  steering.position.set(-.38,seatHeight(id)+.34,-.37)
  steering.rotation.x=-.24
  mesh(steering,new T.TorusGeometry(.164,.017,7,28),rubber)
  box(steering,rubber,0,0,0,.32,.037,.025)
  box(steering,rubber,0,-.082,0,.033,.164,.025)
  mergeParts(steering);suspension.add(steering)
 }
 const wheels:any[]=[]
 const tireGeo=new T.TorusGeometry(.304,.056,8,36)
 const t=setup?.t
 const caliper=standard([0xc24215,0x2785e6,0xfac439,0x70e147,0xf0ecdf][t?.caliper??0],.41,.52)
 const tireRadius=setup?.radius??.36
 const radius=rimScale[id]*(1+(t?.rim??0)*.045)
 for(const s of [-1,1])for(const z of [-1.43,1.43]){
  const pivot=new T.Group(),wheel=new T.Group();car.add(pivot);pivot.add(wheel);pivot.position.set(wheelOffset(id)*s,.36,z*model.scale.z)
  box(pivot,caliper,s*.107,.014,.163*radius,.043,.161*radius,.072*radius).castShadow=false
  pivot.scale.set((t?.width??100)/100,tireRadius/.36,tireRadius/.36)
  pivot.rotation.z=-(t?.camber??0)*s*Math.PI/180
  wheels.push({pivot,wheel,front:z<0})
  for(const x of [-.069,.069])mesh(wheel,tireGeo,rubber,x).rotation.y=Math.PI/2
  function disk(mat,x,r,h){
   mesh(wheel,new T.CylinderGeometry(r,r,h,40),mat,s*x).rotation.z=Math.PI/2
  }
  disk(rubber,0,.356,.166);disk(trim,.071,.261*radius,.03)
  disk(metal,.086,.21*radius,.018);disk(chrome,.137,.056,.03)
  mesh(wheel,new T.TorusGeometry(.246*radius,.013,8,44),chrome,.13*s).rotation.y=Math.PI/2
  const spokes=rims?[10,5,12,7][rims]:[10,7,5,6,11,9][id]
  const rimMat=rims===2?trim:rims===3?standard(0xf3ac57,.29,.73):chrome
  for(let i=0;i<spokes;i++){
   const a=i*Math.PI*2/spokes
   box(wheel,rimMat,s*.143,.139*radius*Math.cos(a),.139*radius*Math.sin(a),.024,.21*radius,.245/spokes).rotation.x=a+.17
  }
  for(let i=0;i<40;i++){
   const a=i*Math.PI/20
   box(wheel,rubber,0,.355*Math.cos(a),.355*Math.sin(a),.19,.009,.022).rotation.x=a
  }
  mergeParts(wheel)
  for(const m of wheel.children)m.castShadow=false
 }
 const lamps:any[]=[],beams:any[]=[]
 for(const x of [-.69,.69]){
  const light=new T.SpotLight(0xffe6bb,43,21,.39,.73,1.35)
  light.position.set(x,.64,-2.41);light.target.position.set(x*1.7,-.12,-11)
  car.add(light,light.target);lamps.push(light)
  const beam=mesh(car,new T.ConeGeometry(1.25,6,24,1,true),new T.MeshBasicMaterial({color:0xffeac7,opacity:.048,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),x,.44,-5.39)
  beam.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying float fade;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfade=uv.y*uv.y;')
   shader.fragmentShader='varying float fade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=fade;\n#include <opaque_fragment>')
  }
  beam.rotation.x=1.5;beams.push(beam)
 }
 return {car,model,doors,suspension,steering,red,glass,lamps,beams,wheels,update(c,mapId,onOrla=false,rideCm=0){
  if(steering)steering.rotation.z=-c.steer*5.55
  car.position.set(c.x,height(c.x,c.z,mapId),c.z)
  car.rotation.set(Math.atan(slope(c.x,c.z,c.a,mapId)),-c.a,Math.atan(slope(c.x,c.z,c.a+Math.PI/2,mapId)),'YXZ')
  if(onOrla){
   // As alturas das quatro rodas definem a inclinação do chassi. A suspensão compensa as diferenças.
   const sin=Math.sin(c.a),cos=Math.cos(c.a),half=cars[id].base/2,width=wheelOffset(id)
   let rise=0,pitch=0,roll=0
   for(const w of wheels){
    const {x,z}=w.pivot.position
    w.ground=wheelHeight(c.x+cos*x-sin*z,c.z+sin*x+cos*z)
    rise+=w.ground/4
    pitch-=w.ground*z/(4*half*half)
    roll+=w.ground*x/(4*width*width)
   }
   car.position.y+=rise
   car.rotation.x+=Math.atan(pitch)
   car.rotation.z+=Math.atan(roll)
   for(const w of wheels){
    const p=w.pivot.position
    p.y=tireRadius+w.ground-rise+pitch*p.z-roll*p.x
   }
  }else for(const w of wheels)w.pivot.position.y=tireRadius
  suspension.rotation.set(c.pitch||0,0,c.roll||0)
  suspension.position.y=rideCm*.01+(tireRadius-.36)+.025-Math.min(.014,Math.abs(c.ax||0)*.00075)
  suspension.rotation.x*=1.15
  rear.color.setRGB(c.brake?5.1:c.lights?1.32:.52,c.brake?.038:.005,.002)
  reverse.color.setHex(c.v<-.1?0xfffceb:0x3b313a)
  white.color.setHex(c.lights===false?0x8c8988:0xfff2d5).multiplyScalar(c.lights===false?1:3)
  for(const w of wheels){w.wheel.rotation.x=w.front?c.spin:c.rearSpin;if(w.front)w.pivot.rotation.y=-c.steer}
 }}
}
