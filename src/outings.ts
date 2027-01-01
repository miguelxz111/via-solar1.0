import {at,places,clearLine} from './district'
import {destination,exhibit,isBusy,photos,pier,spots,course} from './guide'
import {zone,neighborhoods} from './orla'
import {attractions} from './attractions'
import {avatar,walking as w,foot,distanceTo,useSeat} from './walk'
import {outfit,oniId} from './look'

const key='solar-orla-v1'
const shop=(id:string)=>places.findIndex(s=>s.id===id)
const done=new Set<string>()
let best=0,record=0
const album:string[]=[]
try{
 const data=JSON.parse(localStorage.getItem(key)||'null')
 if(data?.version===1){
  if(Number.isFinite(data.best)&&data.best>=0)best=data.best
  if(Number.isFinite(data.record)&&data.record>=0)record=data.record
  if(Array.isArray(data.album))for(const uri of data.album.slice(0,6))album.push(typeof uri==='string'&&uri.startsWith('data:image/jpeg;base64,')&&uri.length<40000?uri:'')
 }
 if(data?.version===1&&Array.isArray(data.done))for(const id of data.done)if(typeof id==='string'&&id.length<64)done.add(id)
}catch{}
export function outings(change,notify,edit,car,chart,game){
 const $=(id:string)=>document.getElementById(id)!
 function award(id:string){
  if(done.has(id)&&id!=='course'&&id!=='game'&&!id.startsWith('photo'))return
  done.add(id)
  try{localStorage.setItem(key,JSON.stringify({version:1,done:[...done],best,record,album}))}catch{notify('Progresso apenas nesta sessão')}
 }
 const screen=$('outingScreen') as HTMLCanvasElement
 function close(){cleanup();change('drive')}
 function cleanup(){
  screen.hidden=true;$('choices').classList.remove('atlas');mini.stop()
 }
 function button(text:string,act:()=>void){
  const b=document.createElement('button');b.textContent=text;b.onclick=act;return b
 }
 const mini=attractions(screen,$('greeting')!, (text,value)=>{
  const name=activity
  if(name==='game'){
   best=Math.max(best,value);text+=' · Recorde '+best
  }
  if(value||name==='game')award(name)
  menu($('shopTitle').textContent!,text,['Repetir',()=>play(name)],['Voltar',()=>{}])
 })
 let activity=''
 function play(name:string){
  activity=name
  const game=name==='game',fish=name==='fish'
  menu(game?'Voltagem':fish?'Pesca no píer':'O último barco',game?'Desvie dos carros · ← → · Recorde '+best:fish?'Espere a boia afundar…':'Uma sessão de 11 segundos')
  screen.hidden=false;mini.start(name)
  const choices=$('choices')
  if(game)choices.append(button('← Esquerda',()=>mini.press(-1)),button('Direita →',()=>mini.press(1)))
  if(fish)choices.append(button('Puxar linha',()=>mini.press(0)))
  choices.append(button('Encerrar',close));(choices.firstChild as HTMLElement).focus()
 }
 type Option=[string,()=>void]
 function menu(title:string,text:string,...choices:Option[]){
  cleanup()
  $('shopTitle').textContent=title;$('greeting').textContent=text
  $('choices').replaceChildren(...choices.map(([label,action],i)=>{
   const b=document.createElement('button');b.textContent=label
   if(!i)b.className='primary'
   b.onclick=()=>{close();action()}
   return b
  }))
  change('visit')
 }
 function cancel(){w.parcel=w.course=-1;w.goal=shop('aurora');notify('Passeio encerrado')}
 function deliver(to:number):Option{
  return ['Levar pacote a pé · '+places[to].name,()=>{
   w.parcel=w.room;w.goal=to;avatar.gesture=1
   notify('Leve ao balcão · '+places[to].name)
  }]
 }
 function service(){
  const id=w.room,s=places[id]
  award('visit-'+s.id)
  if(w.parcel>=0&&w.goal===id){
   menu(s.name,'Encomenda de '+places[w.parcel].name+'. Obrigado por trazer!',[
    'Entregar pacote',()=>{award('delivery-'+places[w.parcel].id);w.parcel=-1;avatar.gesture=1;notify('✓ Entrega concluída')}
   ])
   return true
  }
  if(!s||['oca','mira','brisa','solar','mercado','guia'].includes(s.id))return false
  const options:Option[]=isBusy()?[['Abandonar passeio',cancel]]:[]
  if(s.id==='aurora')menu(s.name,'Aurora · O pão saiu agora! Sente à direita para comer. A barbearia fica depois da fonte.',
   ['Pão de mel',()=>{w.meal=id;w.item=5;notify('Sente à mesa da direita')}],
   ['Pão de queijo',()=>{w.meal=id;w.item=4;notify('Lanche pronto · mesa da direita')}],
   ...(options.length?options:[deliver(shop('linha'))]))
  if(s.id==='linha'){
   const oni=outfit.saved.id===oniId
   menu(s.name,oni?'Léo · A máscara fica. Posso polir o metal e mudar as placas.':'Léo · Vamos acertar o corte? Você pode experimentar antes de salvar.',
    [oni?'Ajustar armadura':'Cabelo e barba',()=>edit('drive',true)],...options)
  }
  if(s.id==='mare')menu(s.name,'Dora · Sente à mesa da direita para escolher seu prato.',['Ver mesa',()=>notify('Procure a cadeira perto da entrada')],...options)
  if(['horizonte','galeria','aquario'].includes(s.id)){
   const count=exhibits(s.id)
   menu(s.name,stories[s.id][0]+' · '+count+'/3',['Procurar nas laterais',()=>notify('Use a interação perto de cada peça')],...options)
  }
  if(s.id==='porto')menu(s.name,'Raul · Siga os barcos até a ponta do píer. A pousada também pediu peixe fresco.',
   ['Marcar píer',()=>mark(spots.indexOf(pier))],...(options.length?options:[deliver(shop('pousada'))]))
  if(s.id==='pousada')menu(s.name,'Iara · Cheguei de barco. Do pátio você vê os toldos da feira. Experimente a exposição ao lado.',
   ['Visitar o aquário',()=>mark(shop('aquario'))],['Caminhar pela marina',()=>mark(spots.indexOf(pier))],...options)
  if(s.id==='artesanato')postcard()
  if(s.id==='cinema')menu(s.name,'Caio · O último barco, um curta da Orla. Sente à direita para entrar na sessão.',['Ir à poltrona',()=>{}])
  if(s.id==='voltagem')menu(s.name,'Zeca · Vá até um dos gabinetes laterais para jogar. Recorde local de '+best+' pontos.',['Jogar agora',()=>play('game')])
  if(s.id==='vento')menu(s.name,'Bia · Siga os cinco pontos até o mirante. '+(record?'Melhor tempo '+record.toFixed(2)+' s':''),['Experimentar roupas',()=>edit('drive')],
   ...(options.length?options:[['Corrida a pé',()=>startCourse(true)],['Passeio sem tempo',()=>startCourse(false)],deliver(shop('galeria'))] as Option[]))
  return true
 }
 function sit(){
  if(places[w.room]?.id==='cinema'){play('film');return}
  if(places[w.room]?.id==='mare'){
   const order=(dish:string)=>{award('meal-mare');w.duration=3;w.item=4;avatar.gesture=1.52;notify('Dora · Aqui está '+dish+'!')}
   menu(places[w.room].name,'Dora · Qual vai ser o prato de hoje?',['Moqueca',()=>order('a moqueca')],['Cuscuz',()=>order('o cuscuz')])
   return
  }
  if(w.meal===w.room&&w.room>=0){
   avatar.gesture=1.52;w.item=w.item===5?5:4;w.duration=2.8;award('meal-'+places[w.room].id);w.meal=-1;notify('Bom apetite!')
  }
 }
 const stories:Record<string,string[]>={
  horizonte:['Nina · Procure o diário, a carta e o atlas','Diário · A primeira fornada da Aurora era levada de bicicleta até o farol.','Carta · À tarde, o sol desenha uma estrada na água do píer.','Atlas · A rampa atrás do cinema leva ao mirante.'],
  aquario:['Lia · Encontre os três cardumes','Dourados · Os pequenos nadam junto às algas.','Corais · A cor avermelhada se destaca no azul.','Turquesas · Observe como mudam juntos de direção.'],
  galeria:['Davi · Encontre as três cores da Orla','Âmbar · A luz da manhã na praça.','Coral · Os telhados da vila vistos do alto.','Turquesa · Reflexos no cais.']
 }
 function exhibits(id:string){return [0,1,2].filter(i=>done.has(id+i)).length}
 function examine(){
  const s=places[w.room],i=exhibit(w.room,avatar)
  if(i<0)return
  if(s.id==='artesanato'){postcard();return}
  award(s.id+i)
  const count=exhibits(s.id)
  menu(s.name,stories[s.id][1+i],[count===3?'✓ Visita completa':'Vistos '+count+'/3',()=>{}])
 }
 function postcard(){
  const list=photos.filter((p,i)=>done.has('photo'+i)).map(p=>p.name)
  menu('Artesanato das Ondas',list.length?'Escolha o tema do cartão.':'Fotografe um marco da cidade para montar seu cartão.',
   ...list.map((name):Option=>[(done.has('card-'+name)?'✓  ':'')+name,()=>{
    menu('Lembrança da Orla',name+' · '+list.length+' de 6 marcos',['Guardar cartão',()=>{award('card-'+name);notify('✓ Cartão guardado')}])
    const i=photos.findIndex(p=>p.name===name)
    if(album[i]){const img=new Image();img.src=album[i];img.style.width='100%';$('choices').prepend(img)}
   }]),['Ver roteiro',()=>map(4)])
 }
 function mark(index:number){
  if(isBusy()){notify('Conclua ou cancele o passeio primeiro');return}
  w.goal=index;notify('Destino · '+destination(car).name)
 }
 let timed=false
 function startCourse(timer:boolean){
  timed=timer;w.elapsed=0;w.course=0;w.goal=spots.indexOf(course[0]);notify('Siga os cinco pontos')
 }
 function advance(dt:number){
  if(w.course<0||w.mode!=='foot')return
  w.elapsed+=dt
  if(distanceTo(avatar,course[w.course])>2.6)return
  if(++w.course===course.length){
   if(timed&&(!record||w.elapsed<record))record=w.elapsed
   w.course=-1;award('course');notify(timed?'✓ '+w.elapsed.toFixed(2)+' s · Melhor '+record.toFixed(2)+' s':'✓ Passeio completo')
  }else w.goal++
 }
 function photo(i:number){
  const p=photos[i],a=Math.atan2(p.tx-avatar.x,avatar.z-p.tz)
  const trim=i===0?7:1
  if(!game.framed(p.tx,[10,6,1.7,3,3,4][i],p.tz)||Math.cos(w.yaw-a)<.954||w.pitch>.39||i!==3&&!clearLine(avatar,{x:p.tx-trim*Math.sin(a),z:p.tz+trim*Math.cos(a)},.05,3.8)){
   w.yaw=a;w.pitch=i===0?-.13:.08;notify('Enquadre e pressione de novo para fotografar');return
  }
  game.draw()
  const canvas=$('world') as HTMLCanvasElement,small=document.createElement('canvas')
  small.width=192;small.height=108
  small.getContext('2d')!.drawImage(canvas,0,0,192,108)
  album[i]=small.toDataURL('image/jpeg',.77);award('photo'+i)
  const url=canvas.toDataURL('image/jpeg',.93)
  menu(p.name,'✓ Foto no álbum',['Exportar JPG',()=>{
   const a=document.createElement('a');a.download='orla-'+i+'.jpg';a.href=url;a.click()
  }],['Continuar',()=>{}])
  const preview=new Image();preview.src=url;preview.style.width='100%';$('choices').prepend(preview)
 }
 function nearby(){
  if(w.mode!=='foot'||w.seat>=0)return
  const s=places[w.room]
  if(s?.id==='voltagem'&&Math.abs(avatar.x-s.x)>2.25&&Math.abs(avatar.z-s.z+2.3)<1.25)return {text:'Jogar Voltagem',run:()=>play('game')}
  if(exhibit(w.room,avatar)>=0)return {text:'Examinar',run:examine}
  if(w.room>=0)return
  const i=photos.findIndex(p=>distanceTo(p,avatar)<3.6)
  if(distanceTo(avatar,pier)<3&&w.goal!==spots.indexOf(photos[3]))return {text:'Pescar no píer',run:()=>play('fish')}
  if(i>=0)return {text:'Fotografar · '+photos[i].name,run:()=>photo(i)}
 }
 function map(filter=zone(avatar.x,avatar.z)){
  const target=destination(car),p=foot()?avatar:car
  menu('Guia da Orla',neighborhoods[zone(p.x,p.z)]+'   /   '+(isBusy()?'Em andamento · ':'')+target.name+'  ·  '+Math.round(distanceTo(p,target))+' m')
  const holder=$('choices'),nav=document.createElement('nav'),tabs=document.createElement('div')
  const wrap=document.createElement('div'),canvas=document.createElement('canvas')
  wrap.className='expanded';wrap.append(canvas);canvas.width=canvas.height=600
  holder.classList.add('atlas');holder.append(wrap,nav);chart(canvas,0,true)
  tabs.className='tabs';nav.append(tabs)
  ;['Centro','Praça','Marina','Vila','Fotos'].forEach((name,i)=>{
   const b=button(name,()=>map(i));if(filter===i)b.className='primary';tabs.append(b)
  })
  if(isBusy())nav.append(button('Abandonar passeio',()=>{close();cancel()}))
  else if(foot())nav.append(button('Localizar meu carro',()=>{close();mark(-1)}))
  for(const [i,s] of spots.entries()){
   if(filter===4?!photos.includes(s as typeof photos[number]):zone(s.x,s.z)!==filter||i>=places.length&&s!==pier)continue
   const b=button((i===w.goal?'◆  ':places[i]&&done.has('visit-'+places[i].id)?'✓  ':'')+s.name,()=>{close();mark(i)})
   if(filter===4&&album[i-places.length]){
    const img=new Image();img.src=album[i-places.length];b.prepend(img)
   }
   b.disabled=isBusy();nav.append(b)
  }
  const log=document.createElement('small')
  log.textContent='Entregas '+[...done].filter(k=>k.startsWith('delivery-')).length+'/3 · Visitas '+Object.keys(stories).filter(k=>exhibits(k)===3).length+'/3 · Fotos '+album.filter(Boolean).length+'/6'
  nav.append(log);(tabs.children[filter] as HTMLElement).focus()
 }
 const status=()=>w.course>=0?(w.course+1)+'/5 '+(timed?w.elapsed.toFixed(1)+' s  ':''):w.parcel>=0?'Entrega · ':''
 return {cancel,service,sit,map,nearby,advance,mini,cleanup,status}
}
