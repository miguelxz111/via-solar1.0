// O progresso fica ligado ao ID da etapa, mesmo quando a ordem no menu muda.
export const stages=[
 {id:'farol',name:'Volta do Farol',theme:'Orla Solar',goal:'Complete duas voltas. Freie antes dos esses.',map:0,variant:0,mode:4,laps:2,rivals:0},
 {id:'baia',name:'Ponte da Baía',theme:'Baía Solar',goal:'Termine entre os três primeiros. Preserve velocidade na curva após a ponte.',map:0,variant:0,mode:1,laps:1,rivals:4},
 {id:'neon',name:'Saída de luz',theme:'Neon Metropolis',goal:'Vença o duelo na chuva. Use as balizas azuis para frear.',map:1,variant:0,mode:3,laps:1,rivals:1},
 {id:'serra',name:'Cotovelos do mirante',theme:'Serra Dourada',goal:'Complete o contrarrelógio sem reset. Freie antes de descer.',map:2,variant:3,mode:4,laps:1,rivals:0},
 {id:'gelo',name:'Travessia de gelo',theme:'Vale do Gelo',goal:'Termine sem bater nem usar reset. Alivie o acelerador nas faixas azuis.',map:3,variant:2,mode:4,laps:1,rivals:0},
 {id:'lago',name:'Ritmo do lago',theme:'Vale do Gelo',goal:'Faça duas voltas com até 5 s de diferença, sem reset.',map:3,variant:1,mode:2,laps:2,rivals:2}
]
export function mastered(id:string,rank:number,resets:number,impacts:number,total:number,last:number){
 switch(id){
  case 'farol':return true
  case 'baia':return rank<=3
  case 'neon':return rank===1
  case 'serra':return !resets
  case 'gelo':return !resets&&!impacts
  case 'lago':return !resets&&Math.abs(total-2*last)<=5
  default:return false
 }
}
