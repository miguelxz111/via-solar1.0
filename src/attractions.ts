// Cinema, pesca e fliperama usam o mesmo canvas enquanto o passeio fica pausado.
export function attractions(canvas:HTMLCanvasElement,caption:HTMLElement,finish:(label:string,value:number)=>void){
 const ctx=canvas.getContext('2d')!
 canvas.width=480;canvas.height=216
 let kind='',time=0,lane=1,score=0,windowStart=0,round=0
 function start(name:string){
  kind=name;time=score=0;lane=1;windowStart=1.6+(round++*1.37)%2.5
 }
 function end(text:string,value:number){
  kind='';finish(text,value)
 }
 function press(dir:number){
  if(kind==='fish'){
   const catchFish=time>=windowStart&&time<windowStart+1.15
   end(catchFish?'✓ Você fisgou uma tainha!':'Muito cedo. Espere a boia afundar.',+catchFish)
  }else if(kind==='game')lane=Math.max(0,Math.min(2,lane+dir))
 }
 function update(dt:number){
  if(!kind)return
  time+=Math.min(dt,.08)
  function rect(c:string,x:number,y:number,w:number,h:number){
   ctx.fillStyle=c;ctx.fillRect(x,y,w,h)
  }
  function circle(c:string,x:number,y:number,r:number){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  if(kind==='game'){
   rect('#171631',0,0,480,216)
   const row=(time*.86+.027*time*time),step=Math.floor(row)
   const pos=216*(row-step)-25,slot=(step*7+Math.floor(step/3))%3
   for(let i=0;i<=3;i++){
    for(let j=-1;j<8;j++)rect('#42c7b9',108+i*88,j*32+pos%32,3,18)
   }
   for(const [n,y,color] of [[lane,160,'#65edcd'],[slot,pos,'#ff7e52']] as const){
    const x=137+n*88
    rect(color,x,y,32,44);rect('#2c2642',x+4,y+10,24,11)
    for(const k of [0,22])rect('#fff',x+2+k,y+2,6,4)
   }
   if(pos>116&&lane===slot){end('Fim da corrida · '+score+' pontos',score);return}
   if(step>score){score=step;caption.textContent='Desvie dos carros  ·  '+score+' pontos'}
   return
  }
  const film=kind==='film'
  const sky=ctx.createLinearGradient(0,0,0,130)
  sky.addColorStop(0,film?'#8d629a':'#52a9ca');sky.addColorStop(1,'#ffbe81')
  ctx.fillStyle=sky;ctx.fillRect(0,0,480,216)
  circle('#ffefb0',349,film?40+time*9:60,32)
  rect('#166775',0,118,480,98)
  for(let i=0;i<26;i++)rect(i%3?'#3596a1':'#fbaa72',(i*109+time*14)%500-20,125+i%11*8,25,2)
  if(film){
   for(let k=0;k<6;k++)rect(k%2?'#fff3ce':'#e65535',60+k,102-k*13,31-k*2,14)
   rect('#392942',57,21,37,17)
   circle('#ffffbc',76,29,5+2*Math.sin(time*3))
   const x=time*52-55
   rect('#411e3d',x,130,81,11)
   rect('#fff4d2',x+37,54,2,76)
   ctx.fillStyle='#ffebbd';ctx.beginPath();ctx.moveTo(x+42,56);ctx.lineTo(x+42,126);ctx.lineTo(x+79,126);ctx.fill()
   if(time>=11)end('Fim · O último barco',1)
   return
  }
  const strike=time>=windowStart,y=strike?184:150+4*Math.sin(time*4)
  rect('#ae6042',0,178,136,39)
  ctx.strokeStyle='#482e32';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(80,179);ctx.lineTo(238,42);ctx.stroke()
  ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.lineTo(307,y);ctx.stroke()
  circle(strike?'#fff6a1':'#ff693f',307,y,strike?14:9)
  if(strike)caption.textContent='Agora! Puxe a linha!'
  if(time>windowStart+1.15)end('O peixe escapou. Tente outra vez.',0)
 }
 return {start,press,update,stop(){kind=''},playing:()=>kind}
}
