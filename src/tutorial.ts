// Em cada linha, a mesma ação aparece com o comando de teclado, toque e controle.
const commands=[
 ['Sair, entrar ou interagir','T','Ação','Direcional ←'],
 ['Andar na Orla','W A S D','Disco','Analógico esquerdo'],
 ['Correr a pé','Shift','Disco no limite','RT'],
 ['Pular','Espaço','Pular','A'],
 ['Olhar a pé','Arrastar','Arrastar','Analógico direito'],
 ['Acelerar','W ↑','@up','RT'],
 ['Frear e segurar para ré','S ↓','FREIO/RÉ','LT'],
 ['Virar à esquerda','A ←','@left','Analógico ←'],
 ['Virar à direita','D →','@right','Analógico →'],
 ['Nitro com acelerador','Shift','NITRO','R3'],
 ['Freio de mão','Espaço','MÃO','A'],
 ['Recolocar na pista','R','@reset','B'],
 ['Trocar câmera','C','@cam','Y'],
 ['Olhar para trás (segure)','V','@eye','X'],
 ['Ligar ou apagar faróis','F','',''],
 ['Buzinar','H','@on',''],
 ['Ampliar mapa','M','Minimapa',''],
 ['Pausar ou continuar','Esc','@pause','Start'],
 ['Marchas manuais','Q E','− +','LB RB'],
 ['Aceitar Volta do Farol','Enter','Volta do Farol','↑'],
 ['Dispensar convite','X','×','↓'],
 ['Abrir ou reiniciar corrida','','@flag','']
]
const keyNames={ShiftLeft:'Shift',ShiftRight:'Shift',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Espaço'}
const hints=[
 'Pressione uma tecla para testar. Para entrar no cockpit, use C duas vezes a partir da câmera inicial.',
 'Segure a seta laranja para acelerar e vire com o outro dedo. Para derrapar, vire e toque em MÃO.',
 'Use o analógico esquerdo para virar. Para fazer uma curva fechada, freie antes de virar e acelere na saída.'
]

export function tutorial(change:(mode:string)=>void,icon:(name:string)=>string){
 const el=(id:string)=>document.getElementById(id)!
 const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('.guideModes button'))
 const rows=el('guideRows'),tip=el('guideTip')
 let origin='lobby',index=0
 function show(tab:number){
  index=tab
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)))
  rows.replaceChildren()
  for(const row of commands){
   const keys=row[tab+1]
   if(!keys)continue
   const line=document.createElement('div')
   const text=document.createElement('span')
   text.textContent=row[0]
   line.append(text)
   for(const key of keys.split(' ')){
    const cap=document.createElement('kbd')
    if(key.startsWith('@'))cap.innerHTML=icon(key.slice(1))
    else cap.textContent=key
    line.append(cap)
   }
   rows.append(line)
  }
  rows.scrollTop=0
  tip.textContent=hints[tab]
 }
 function open(from:string){
  origin=from
  change('tutorial')
  el('guideBack').textContent=origin==='lobby'?'Voltar ao lobby':'Voltar à pausa'
  show(matchMedia('(pointer:coarse)').matches?1:0)
  buttons[index].focus({preventScroll:true})
 }
 function close(){
  change(origin)
  el(origin==='lobby'?'howTo':'howToPause').focus({preventScroll:true})
 }
 el('howTo').onclick=()=>open('lobby')
 el('howToPause').onclick=()=>open('paused')
 buttons.forEach((b,i)=>b.onclick=()=>show(i))
 el('guideBack').onclick=el('closeGuide').onclick=close
 return (e:KeyboardEvent)=>{
  if(e.code==='Escape'){close();return}
  if(index!==0||e.altKey||e.ctrlKey||e.metaKey)return
  const key=keyNames[e.code]||e.code.replace(/^Key/,'')
  const cap=Array.from(rows.querySelectorAll('kbd')).find(k=>k.textContent===key)
  if(!cap)return
  e.preventDefault()
  if(e.repeat)return
  rows.querySelector('.tested')?.classList.remove('tested')
  cap.classList.add('tested')
  cap.scrollIntoView({block:'nearest'})
  const label=cap.parentElement!.firstElementChild!.textContent
  tip.textContent=key+' · '+(key==='Q'?'Reduzir marcha':key==='E'?'Subir marcha':label)+'. '+(
   key==='C'?'A sequência é perseguição, panorâmica, cockpit, capô e para-choque.':
   key==='Shift'?'Acelere e segure Shift. Recarregue com ultrapassagens, vácuo e drift.':
   key==='Espaço'?'Vire e dê um toque curto para derrapar. Solte para recuperar a aderência.':
   'Teste outra tecla ou pressione Esc para voltar.')
 }
}