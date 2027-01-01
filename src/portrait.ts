import {tones,dyes,fabrics,type Look} from './look'
import {skin,tint,leather,metal,type Tailor} from './skin-mesh'

export function portrait(m:Tailor,head:number,p:Look){
 const {bone,form,oval,tube,plate,low,hero}=m
 const tone=tones[p.skin],hair=dyes[p.dye],shadow=tint(tone,.64),lip=tint(tone,.54)
 const jaw=[.069,.079,.092][p.face],w=[.099,.104,.111][p.face]
 const eye=low?head:bone(head,0,.011,-.105),iris=low?head:bone(eye,0,0,0)
 const tail=p.hair===4?bone(head,0,.113,.118):head
 form(head,tone,[[-.112,.031,.04,-.044],[-.099,jaw*.8,.064,-.036],[-.072,jaw,.087,-.022],
  [-.034,w*.97,.106,-.011],[.006,w,.112],[.04,w*1.03,.119],[.091,w,.107],[.14,.068,.075],[.16,0,0]],low?8:hero?24:14,skin)
 if(low){
  if(p.extra===1)oval(head,0x1c2231,0,.015,-.105,.097,.031,.022,6)
  else for(const s of [-1,1])oval(head,0x382430,s*.044,.012,-.103,.023,.011,.009,4)
  if(p.beard>1)oval(head,hair,0,-.086,-.082,.055,.036,.033,5)
 }else{
  const r=p.face*.002
  form(head,tone,[[-.044,.011,.009,-.119],[-.035,.016+r,.016,-.125],[-.025,.013,.02,-.125],[.027,.009,.01,-.112]],10,skin)
  oval(head,lip,0,-.063,-.11,.03,.004,.006,9,skin)
  oval(head,tint(tone,.86),0,-.069,-.109,.022,.005,.006,8,skin)
  for(const s of [-1,1]){
   oval(head,tone,s*w,-.012,0,.018,.034,.021,8,skin)
   oval(head,shadow,s*(w+.008),-.009,-.012,.01,.019,.01,6,skin)
   oval(head,shadow,s*.013,-.038,-.13,.006,.003,.005,5)
   oval(eye,0x422329,s*.043,.003,.001,.028,.014,.009,9)
   oval(eye,0xffefdc,s*.043,-.001,0,.025,.011,.011,10,leather)
   oval(iris,0x593829,s*.042,0,-.009,.011,.012,.004,9,leather)
   oval(iris,0x1b1521,s*.042,0,-.012,.006,.008,.003,7)
   oval(iris,0xfff6db,s*.042-.003,.005,-.015,.0028,.003,.002,5)
   const b=[.037,.043,.05][p.brows]
   tube(head,tint(hair,.58),[[s*.015,.033,-.115,.004],[s*.031,.036,-.114,p.brows===1?.009:.006],
    [s*.058,b,-.102,.006],[s*.079,.034,-.084,.001]],leather)
   if(p.beard&&p.beard!==3){
    const h=p.beard===2?.017:.006
    tube(head,p.beard===2?hair:tint(tone,.42),[[s*(w-.006),.02,-.042,.005],[s*(w-.008),-.04,-.048,h*.65],
     [s*jaw*.84,-.078,-.075,h],[s*.041,-.102,-.091,h],[0,-.107,-.095,h]])
   }
   if(p.beard>=2)tube(head,hair,[[0,-.05,-.116,.006],[s*.021,-.054,-.114,.008],[s*.037,-.063,-.106,.002]])
   if(p.extra===1){
    oval(head,0x172236,s*.048,.008,-.122,.047,.031,.012,10,metal)
    tube(head,0x312532,[[0,.017,-.131,.004],[s*.093,.021,-.123,.004],[s*.113,.01,0,.003]])
   }
  }
  if(p.beard>=2)oval(head,hair,0,-.098,-.093,.041,.027,.021,9)
 }
 const cap=p.extra===2,style=p.hair
 oval(head,hair,0,.046,.052,w+.005,.114,.083)
 form(head,hair,[[.063,w+.005,.12],[.112,w+.014,.127],[.159,.092,.095],[.184,.041,.048],[.189,0,0]])
 for(const s of [-1,1])oval(head,hair,s*w,.061,.001,.017,.063,.069)
 if(cap){
  const c=fabrics[p.shirt]
  form(head,c,[[.061,.126,.137],[.086,.138,.148],[.143,.122,.127],[.192,.067,.07],[.202,0,0]])
  oval(head,c,0,.068,-.121,.131,.011,.103)
  if(!low)plate(head,0xffcf83,[[-.023,.142,-.131],[.023,.142,-.131],[0,.096,-.151]])
 }else if(style===2){
  oval(head,hair,0,.178,.105,.083,.089,.08)
  oval(head,0xbc6839,0,.145,.094,.082,.02,.072)
 }else if(style===4){
  tube(tail,hair,[[0,0,0,.046],[0,-.029,.059,.071],[0,-.159,.084,.054],[.014,-.266,.081,.014]])
 }else if(style===3||style===5){
  const n=low?6:hero?19:10
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n
   oval(head,tint(hair,1+.17*Math.sin(7*a)),.095*Math.sin(a),.12+.024*Math.sin(3*a)+(style===5?.041*Math.cos(a)-.024:0),
    -.089*Math.cos(a),.056,style===3?.082:.093,.056,low?4:7)
  }
 }else if(style===0){
  const n=low?3:hero?10:6
  for(let i=0;i<n;i++){
   const k=i/(n-1),x=-.085+k*.16
   tube(head,tint(hair,.8+.37*Math.cos(i*3)),[[x,.068+.025*k,-.084,.012],
    [x-.013,.115,-.109+.039*k,.035],[x+.014,.162+.022*k,-.084,.038],
    [x+.025,.171,-.018,.026],[x+.03,.14,.066,.004]])
  }
 }
 return {eye,iris,tail}
}
