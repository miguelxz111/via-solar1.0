import {bench} from './vehicle'
import {cars,derive,installed,limits,names,original,output,preset,requestPower,preview,slots,type Key} from './tuning'

type Field=[Key,string,string,(string[]|string)?,number?]
const parts=['Original','Esportivo','Competição']
function groups(ev:boolean):[string,Field[]][]{
 const motor:Field[]=[
  ['stage',ev?'Motores':'Motor','Aumenta a potência disponível.',['Original','Stage 1','Stage 2','Stage 3']],
  ['ecu',ev?'Controlador':'ECU','Libera potência adicional.','%'],
  ['pedal','Acelerador','Maior resposta com menos curso.','%'],
  ['curve',ev?'Torque de saída':'Curva de torque','Valores altos antecipam a entrega.'],
  ['cut',ev?'Limite do rotor':'Corte de giro','Variação do limite em rotações por minuto.',' rpm',100]
 ]
 if(!ev)motor.push(['intake','Admissão','Melhora o fluxo de ar.',parts],['exhaust','Escapamento','Altera a potência e o som.',parts],
  ['internals','Kit interno','Reforça o conjunto do motor.',parts],['induction','Sobrealimentação','Compressor entrega força mais cedo.',['De fábrica','Turbo','Compressor']],
  ['pressure','Pressão extra','Aumenta a potência sobrealimentada.',' bar'])
 motor.push(['cooler',ev?'Refrigeração':'Intercooler',ev?'Aumenta a potência elétrica disponível.':'Melhora o ganho da sobrealimentação.',parts])
 const trans:Field[]=[['final','Relação final','Acima de 100% encurta a transmissão.','%']]
 if(!ev)trans.push(['shift','Tempo de troca','Reduz a interrupção de torque.',['64 ms','42 ms','24 ms']],
  ['drive','Tração','Escolhe os eixos motrizes.',['Original','Dianteira','Traseira','Integral']])
 trans.push(['split','Torque dianteiro','Divide a força entre os eixos.','%'],['diff','Diferencial','Controla a tendência de sair de traseira.',['Aberto','Autoblocante','Bloqueado']],
  ['accLock','Bloqueio em aceleração','Mais tração e rotação ao acelerar.','%'],['coastLock','Bloqueio na redução','Estabiliza a traseira na freada.','%'])
 if(!ev)for(let i=1;i<=8;i++)trans.push([('g'+i) as Key,i+'ª marcha','Maior valor encurta a marcha.','%'])
 return [
  ['Motor',motor],['Transmissão',trans],
  ['Freios',[
   ['brakes','Conjunto','Aumenta a capacidade de frenagem.',parts],['force','Força','Ajusta a desaceleração.','%'],
   ['bias','Distribuição dianteira','Mais força na frente preserva aderência atrás.','%'],['hand','Freio de mão','Regula a trava da traseira.','%']]],
  ['Pneus e suspensão',[
   ['tire','Composto','Escolha conforme o piso e o estilo.',['Rua','Esportivo','Semisslick','Drift','Neve e rali']],
   ['width','Largura','Mais contato e resistência ao avanço.','%'],['profile','Perfil','Altera o raio e a aderência.','%'],
   ['rim','Variação do aro','Muda o raio e a relação efetiva.','″'],['ride','Altura','Desloca a carroceria e o centro de gravidade.',' cm'],
   ['spring','Molas','Mais rigidez reduz o mergulho ao frear.','%'],['damper','Amortecimento','Controla o retorno da carroceria.','%'],
   ['bar','Barra estabilizadora','Mais rigidez reduz a rolagem.','%'],['steer','Esterço','Aumenta o ângulo em manobras.','%'],
   ['camber','Cambagem','Negativa agiliza curvas e reduz contato.','°'],['toe','Convergência','Positiva estabiliza e acrescenta arrasto.','°']]],
  ['Aerodinâmica',[
   ['weight','Alívio de peso','Melhora a relação peso/potência.',['Original','Leve','Esportivo','Competição']],
   ['wing','Aerofólio','Ganha apoio em alta com mais arrasto.',['Original','Esportivo','Competição']],
   ['lip','Splitter','Aumenta apoio e resistência em alta.',['Original','Esportivo']],
   ['diffuser','Difusor','Reforça o apoio aerodinâmico.',['Original','Esportivo']],
   ['balance','Equilíbrio dianteiro','Mais apoio na frente favorece a entrada em curva.','%']]],
  ['Nitro',[
   ['boost','Força','Aumenta o impulso e a velocidade de pico.','%'],['tank','Capacidade','Aumenta a reserva de impulso.','%'],
   ['duration','Duração','Distribui a força ao longo de mais tempo.','%']]],
  ['Visual',[
   ['kit','Saias laterais','Altera o acabamento das laterais.',['Original','Carbono','Cor do carro']],
   ['caliper','Pinças','Muda a cor dos freios.',['Original','Azul','Amarelo','Verde','Branco']],
   ...(!ev?[[ 'tips','Ponteiras','Altera as saídas do escapamento.',['Original','Cromadas','Titânio']] as Field]:[])]],
  ['Configurações salvas',[]]]
}

export function workshop(id:number,optics,close:(apply:boolean)=>void){
 const garage=document.getElementById('garage')!,panel=document.createElement('div')
 const current=installed[id],ev=id===5,tabs=groups(ev),factory=derive(id,{})
 let saved=slots[id].slice(),tab=0,t={...current.t},style={paint:optics.paint[id],finish:optics.finish[id],rims:optics.rims[id]}
 panel.className='panel';panel.id='workshop'
 panel.innerHTML=`
  <header>OFICINA SOLAR <b>${cars[id].name}</b></header>
  <div class="pair"><select id="packages" aria-label="Preparação"></select><button id="stock">Restaurar original</button></div>
  <div id="summaryTune" aria-live="polite"></div>
  <nav></nav><div id="adjust"></div>
  <div class="pair"><button id="discard">Cancelar</button><button class="primary" id="install">Aplicar preparação</button></div>`
 garage.classList.add('service');garage.append(panel)
 const get=(q:string)=>panel.querySelector<HTMLElement>(q)!
 const pick=get('#packages') as HTMLSelectElement,adjust=get('#adjust')
 for(const name of [...names,'Personalizada'])pick.add(new Option(name))
 pick.options[names.length].disabled=true
 const packages=names.map((_,i)=>JSON.stringify(preset(id,i)))
 const maxPower=derive(id,requestPower(id,original,2500)).spec.hp
 const controls=new Map<Key,HTMLInputElement|HTMLSelectElement>()
 const field=(title:string,hint:string,el:HTMLElement)=>{
  const row=document.createElement('label'),caption=document.createElement('span'),small=document.createElement('small')
  caption.textContent=title;small.textContent=hint;caption.append(small)
  row.append(caption,el);adjust.append(row);return row
 }
 function refresh(){
  const s=preview.setup=derive(id,t)
  preview.style=style
  const spec=s.spec
  pick.selectedIndex=packages.indexOf(JSON.stringify(s.t))
  if(pick.selectedIndex<0)pick.selectedIndex=names.length
  for(const [key,el] of controls){
   el.closest('label')!.hidden=(key==='split'&&spec.drive!=='AWD')||
    (['accLock','coastLock'].includes(key)&&t.diff!==1)||(!ev&&['pressure','cooler'].includes(key)&&!t.induction)||
    (key==='balance'&&!s.aero)
  }
  get('#summaryTune').innerHTML='<span></span><span>Fábrica</span><span>Atual</span><span>Prévia</span>'+
   [['Potência','hp',' cv'],['Final est.','top',' km/h'],['Peso','m',' kg']].map(([label,key,unit])=>
    '<span>'+label+'</span>'+[factory,current,s].map(x=>'<b>'+Math.round(Number(x.spec[key as keyof typeof spec]))+unit+'</b>').join('')).join('')+
   '<small>'+spec.drive+'　·　'+(spec.m/spec.hp).toFixed(2)+' kg/cv　·　'+Math.round(spec.hp*.7355)+' kW　·　'+s.rpm+' rpm</small>'
  if(tab===0){
   const target=get('#tune-power') as HTMLInputElement
   target.value=String(spec.hp)
   get('#powerValue').textContent=spec.hp+' cv'
   const chart=get('svg'),points=[0,1].map(()=>[] as number[])
   let peak=0
   for(let i=1;i<=60;i++){
    const cv=spec.hp*output(s,i/60),nm=cv*7023/(s.rpm*i/60)
    points[0].push(cv);points[1].push(nm);peak=Math.max(peak,nm)
   }
   chart.innerHTML=points.map((line,i)=>'<polyline fill="none" stroke="'+(i?'#6adfd9':'#ffa44d')+'" stroke-width="2" points="'+line.map((v,j)=>[j*5+2,59-55*v/(i?peak:spec.hp)].join(',')).join(' ')+'"/>').join('')
   get('#curveLabel').textContent='Potência e torque por rpm   ·   '+Math.round(peak)+' Nm de pico'
  }
  get('#measured').textContent=''
 }
 function render(){
  adjust.replaceChildren();controls.clear();adjust.scrollTop=0
  Array.from(get('nav').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)))
  if(tab===0)adjust.innerHTML='<figure><figcaption id="curveLabel"></figcaption><svg viewBox="0 0 300 62" aria-hidden="true"></svg><small>Potência (cv)　 /　 Torque (Nm)　 ·　 escalas relativas</small></figure>'
  if(tab===0){
   const wrap=document.createElement('div'),el=document.createElement('input'),value=document.createElement('output')
   value.id='powerValue';el.id='tune-power';el.type='range'
   el.min=String(factory.spec.hp);el.max=String(maxPower);wrap.append(value,el)
   adjust.prepend(field('Potência desejada','Ajusta o motor e a ECU de '+el.min+' a '+el.max+' cv.',wrap))
   el.oninput=()=>{
    t=requestPower(id,t,el.valueAsNumber)
    for(const [k,node] of controls){
     if(node instanceof HTMLSelectElement)node.selectedIndex=t[k]
     else{
      node.value=String(t[k])
      const out=node.previousElementSibling as HTMLElement
      if(k==='ecu'||k==='pressure')out.textContent=k==='pressure'?t[k]/10+' bar':t[k]+'%'
     }
    }
    refresh()
   }
  }
  if(tab===6){
   for(const [key,title,choices] of [['paint','Pintura',[]],['finish','Acabamento',['Metálica','Brilhante','Fosca','Perolizada']],['rims','Rodas',['Original','Cinco raios','Grafite','Bronze']]] as const){
    const el=document.createElement(key==='paint'?'input':'select')
    if(el instanceof HTMLInputElement){el.type='color';el.value=style.paint;el.oninput=()=>{style.paint=el.value}}
    else{for(const name of choices)el.add(new Option(name));el.selectedIndex=style[key];el.onchange=()=>{style[key]=el.selectedIndex}}
    field(title,'',el)
   }
  }
  for(const [key,title,hint,unit,step] of tabs[tab][1]){
   const el=document.createElement(Array.isArray(unit)?'select':'input')
   el.id='tune-'+key;controls.set(key,el)
   if(el instanceof HTMLSelectElement){
    for(const label of unit as string[])el.add(new Option(label))
    el.selectedIndex=t[key]
    el.onchange=()=>{t[key]=el.selectedIndex
     if(tab===0)t.cap=0
     if(key==='induction'&&t.induction&&!t.pressure){t.pressure=6;render();controls.get(key)?.focus();return}
     refresh()}
    field(title,hint,el)
   }else{
    const [min,max]=limits[key],wrap=document.createElement('div'),value=document.createElement('output')
    el.type='range';el.min=String(key==='pressure'?1:min);el.max=String(max);el.step=String(step||1);el.value=String(t[key])
    const update=()=>value.textContent=String(t[key]/(['pressure','toe'].includes(key)?10:1))+(unit||'')
    el.oninput=()=>{t[key]=el.valueAsNumber;if(key==='ecu'||key==='pressure')t.cap=0;update();refresh()}
    update();wrap.append(value,el);field(title,hint,wrap)
   }
  }
  if(tab===7){
   const input=document.createElement('input')
   input.maxLength=24;input.placeholder='Nome da configuração'
   const save=document.createElement('button')
   save.textContent='Guardar no rascunho'
   save.onclick=()=>{
    let name=input.value.trim()
    if(!name){let n=1;while(saved.some(v=>v.name==='Acerto '+n))n++;name='Acerto '+n}
    const i=saved.findIndex(v=>v.name===name)
    if(i<0&&saved.length>=8){save.textContent='Limite de 8 · remova um acerto';return}
    saved[i<0?saved.length:i]={name,t:preview.setup!.t,...style};render()
   }
   adjust.append(input,save)
   const help=document.createElement('small')
   help.textContent='Aplicar grava a lista e o carro em prévia. Repita o nome para substituir.'
   adjust.append(help)
   for(const [i,v] of saved.entries()){
    const row=document.createElement('div'),load=document.createElement('button'),remove=document.createElement('button')
    row.className='pair';load.textContent=v.name;remove.textContent='Excluir'
    load.onclick=()=>{t={...v.t};style={paint:v.paint,finish:v.finish,rims:v.rims};tab=0;render()}
    remove.onclick=()=>{saved.splice(i,1);render()}
    row.append(load,remove);adjust.append(row)
   }
  }
  const measure=document.createElement('button'),result=document.createElement('div')
  measure.textContent='Simular em reta seca';result.id='measured'
  measure.onclick=()=>{
   const runs=[factory,current,preview.setup!].map(s=>bench(id,s))
   result.innerHTML='<small>Simulação · automático · ABS · sem vácuo</small><span>Teste</span><span>Fábrica</span><span>Atual</span><span>Prévia</span>'+
    Object.entries({hundred:'0–100 s',two:'0–200 s',passing:'80–160 s',stop100:'100–0 m',stop200:'200–0 m',top:'Final km/h',peak:'Nitro km/h'}).map(([key,title])=>
     '<span>'+title+'</span>'+runs.map(r=>'<b>'+(r[key as keyof typeof r]?.toFixed(2)||'—')+'</b>').join('')).join('')
   result.scrollIntoView({block:'nearest'})
  }
  adjust.append(measure,result);refresh()
 }
 tabs.forEach(([label],i)=>{
  const b=document.createElement('button');b.textContent=label
  b.onclick=()=>{tab=i;render()};get('nav').append(b)
 })
 pick.onchange=()=>{t=preset(id,pick.selectedIndex);render()}
 get('#stock').onclick=()=>{t={...original};style={paint:cars[id].paint,finish:0,rims:0};render()}
 get('#discard').onclick=()=>close(false)
 get('#install').onclick=()=>close(true)
 render()
 return (apply:boolean)=>{
  if(apply){
   installed[id]=preview.setup!;slots[id]=saved
   optics.paint[id]=style.paint;optics.finish[id]=style.finish;optics.rims[id]=style.rims
  }
  preview.setup=preview.style=undefined
  panel.remove();garage.classList.remove('service')
 }
}
