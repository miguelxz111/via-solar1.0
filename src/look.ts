const humans=[
 {name:'Solar',skin:3,hair:0,dye:1,top:0,shirt:0,legs:0,pants:3,shoes:1,extra:0,size:1,build:1},
 {name:'Brisa',skin:2,hair:2,dye:3,top:1,shirt:2,legs:1,pants:1,shoes:0,extra:1,size:0,build:0},
 {name:'Asfalto',skin:6,hair:3,dye:0,top:2,shirt:4,legs:0,pants:8,shoes:5,extra:0,size:2,build:2},
 {name:'Rali',skin:1,hair:1,dye:2,top:3,shirt:5,legs:0,pants:5,shoes:4,extra:2,size:1,build:1},
 {name:'Neon',skin:5,hair:4,dye:0,top:4,shirt:6,legs:0,pants:4,shoes:2,extra:1,size:0,build:0},
 {name:'Viajante',skin:4,hair:5,dye:4,top:5,shirt:9,legs:1,pants:3,shoes:7,extra:3,size:2,build:1}
].map((p,i)=>({...p,id:['solar','brisa','asfalto','rali','neon','viajante'][i],
 face:[1,0,2,2,1,0][i],brows:[1,2,0,1,2,0][i],beard:[1,0,2,0,0,3][i],armor:0,alloy:0}))
export const oniId='oni-eclipse'
export const presets=[...humans,{...humans[0],name:'Oni do Eclipse',id:oniId,build:2,beard:0}]
export const armors=[0x631f2b,0x303c59,0x1d5048,0x373540]
export const alloys=[0xa77b48,0xbac4d2,0xd69568]
export type Look=typeof presets[number] & {job?:number}
export const tones=[0xffdbb1,0xf7c69c,0xe3a37c,0xc38157,0xa55f42,0x8d5038,0x693d30,0x462820]
export const dyes=[0x211920,0x472c28,0x86452d,0xf4bf64,0xb83e27,0xabb1bb]
export const fabrics=[0xf86622,0xfff1d2,0x18b9ac,0x213650,0x1f1e2d,0xcb3345,0x9870ed,0xffc034,0x5489c4,0x65804b]
export const outfit={saved:{...presets[0]},draft:{...presets[0]},angle:0,zoom:1,revision:0,preview:0}
export const fields={
 armor:['Placas',armors],alloy:['Metal',alloys],
 face:['Rosto',['Oval','Angular','Largo']],brows:['Sobrancelhas',['Retas','Marcadas','Arqueadas']],
 beard:['Barba',['Sem barba','Cerrada','Cheia','Cavanhaque']],
 skin:['Pele',tones],hair:['Cabelo',['Topete','Curto','Coque','Crespo','Rabo alto','Ondulado']],
 dye:['Cor do cabelo',dyes],top:['Roupa',humans.map(p=>p.name)],shirt:['Cor da blusa',fabrics],
 legs:['Parte de baixo',['Calça','Bermuda']],pants:['Cor da calça',fabrics],shoes:['Tênis',fabrics],
 extra:['Acessório',['Nenhum','Óculos','Boné','Mochila']],size:['Altura',['Baixa','Média','Alta']],build:['Porte',['Fino','Médio','Forte']]
} as const
export function compatible(p:Look,key:string){
 return (p.id===oniId)===(key==='armor'||key==='alloy')
}
export function validated(data:any){
 const p=presets.find(p=>data?.id?p.id===data.id:p.name===data?.name)||presets[0],copy={...p}
 for(const k of Object.keys(fields)){
  const v=data?.[k]
  if(compatible(p,k)&&Number.isInteger(v)&&v>=0&&v<fields[k][1].length)copy[k]=v
 }
 return copy
}
export function saveLook(){
 outfit.saved=validated(outfit.draft);outfit.revision++
 try{localStorage.setItem('solar-avatar',JSON.stringify({version:1,look:outfit.saved}));return true}catch{return false}
}
export function readLook(raw:string|null){
 try{
  const data=JSON.parse(raw||'{}')
  if(data.version===1)return validated(data.look)
 }catch{}
 return {...presets[0]}
}
if(typeof window!=='undefined')try{outfit.saved=readLook(localStorage.getItem('solar-avatar'))}catch{}
export function randomLook(i:number){
 const p=humans[i%humans.length],mature=i%7===0||i%11===0
 return {...p,skin:(i*3)%8,hair:(i+Math.floor(i/6))%6,dye:mature?5:(i*7%11)%5,shirt:(i*7)%10,
  pants:(i*3+4)%10,face:(i+Math.floor(i/4))%3,brows:i*5%3,build:Math.floor(i/3)%3,
  size:(i*7%13)%3,extra:i%5===0?3:i%4===0?1:i%7===0?2:0,beard:i%3===0?1+i%2:0}
}
