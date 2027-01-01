import {foot,walking,avatar} from './walk'
import {state as c,keys,bots,traffic,rain,clamp,tunnelAt,nearest,track} from './road'

export function engine(){
 const ctx=new AudioContext()
 const gain=(out:AudioNode)=>{
  const g=ctx.createGain();g.gain.value=0;g.connect(out);return g
 }
 const master=gain(ctx.destination),fx=gain(master),ambient=gain(master),ui=gain(ctx.destination)
 const filter=(out:AudioNode,freq:number,type:BiquadFilterType)=>{
  const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=freq;node.connect(out);return node
 }
 const motor=filter(master,260,'lowpass')
 const tunnel=gain(master),echo=ctx.createDelay(.5)
 echo.delayTime.value=.143;motor.connect(echo);echo.connect(tunnel)

 const osc=(out:AudioNode,type:OscillatorType)=>{
  const node=ctx.createOscillator(),g=gain(out)
  node.type=type;node.connect(g);node.start()
  return {node,g:g.gain}
 }
 const tones=[osc(motor,'sawtooth'),osc(motor,'triangle'),osc(motor,'sine'),osc(motor,'sine')]
 const horn=osc(fx,'square');horn.node.frequency.value=369
 const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;noise.start()
 function hiss(out:AudioNode,freq:number,type:BiquadFilterType){
  const g=gain(out);noise.connect(filter(g,freq,type));return g.gain
 }
 const surf=hiss(ambient,820,'lowpass'),fountain=hiss(ambient,2260,'bandpass')
 const tires=hiss(fx,1510,'bandpass'),wind=hiss(ambient,400,'lowpass'),spray=hiss(fx,2700,'bandpass')
 const drops=hiss(ambient,4300,'highpass'),hit=hiss(fx,320,'lowpass'),turbo=hiss(fx,3200,'bandpass')
 const boost=hiss(fx,1340,'bandpass'),gear=hiss(fx,480,'lowpass')
 const nearby=Array.from({length:5},()=>{
  const stereo=ctx.createStereoPanner();stereo.connect(ambient)
  return {stereo,...osc(filter(stereo,230,'lowpass'),'sawtooth')}
 })
 let pressure=0,vent=0
 const set=(param:AudioParam,value:number,t=.052)=>param.setTargetAtTime(value,ctx.currentTime,t)
 return {resume:()=>ctx.resume(),beep(){
  const b=ctx.createOscillator(),g=gain(ui)
  b.frequency.value=624;b.connect(g);b.start()
  g.gain.setValueAtTime(.08,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.065)
  b.stop(ctx.currentTime+.07);b.onended=()=>{b.disconnect();g.disconnect()}
 },update(volume:number,settings,internal:boolean){
  set(master.gain,volume*.56);set(ui.gain,settings.sound?settings.ui*settings.volume*.0001:0)
  if(!volume)return
  set(fx.gain,settings.effects/100);set(ambient.gain,settings.ambient/(walking.room>=0?350:internal?186:100),.18)
  if(walking.sound){
   const door=walking.sound==='door',s=ctx.createBufferSource(),envelope=gain(fx)
   const tone=filter(envelope,door?195:walking.sound==='tile'?1250:walking.sound==='wood'?320:580,'lowpass')
   s.buffer=buffer;s.connect(tone)
   const length=door?.18:.087
   envelope.gain.setValueAtTime(door?.86:.24,ctx.currentTime)
   envelope.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+length)
   s.start(0,Math.random());s.stop(ctx.currentTime+length)
   s.onended=()=>{s.disconnect();tone.disconnect();envelope.disconnect()}
   walking.sound=''
  }
  const speed=Math.abs(c.v),ev=c.spec===5,base=c.rpm*[.038,.056,.043,.029,.046,.062][c.id]
  const power=foot()?0:(.36+c.gas*.49)*(c.shift?.53:1)*settings.motor/100
  set(tunnel.gain,!track.orla&&tunnelAt(nearest(c.x,c.z))?.43:0,.14)
  set(boost,c.boosting?(ev?.064:.22):0,.062)
  set(gear,c.shift?.23:0,.019)
  const kit=c.setup?.t
  set(motor.frequency,(internal?170:290)+base*(1.43+(kit?.exhaust??0)*.28))
  for(let i=0;i<tones.length;i++){
   set(tones[i].node.frequency,Math.max(25,base*[1,2.03,3,.52][i]))
   set(tones[i].g,power*(ev?[0,.028,.051,.08]:[.3,.17,.09,.086])[i])
  }
  set(horn.g,keys.has('horn')?.12:0,.014)
  const snow=c.snow
  const slip=Math.max(c.frontSkid,c.rearSkid)
  set(tires,(slip*.5+c.drift*.08)*(1-.85*snow-.77*c.ice-.68*c.water))
  set(wind,.034+speed*.006)
  set(spray,snow*clamp(speed/42)*(.24+c.drift*.16)+c.water*clamp(speed/90)*.34+c.ice*clamp(speed/46)*.11)
  set(drops,rain()*.083);set(hit,c.impact*1.11,.018)
  const spool=ev||foot()?0:c.gas*clamp(c.rpm/(c.setup?.rpm??8500))*
   (kit?.induction?.035+kit.pressure*.004:[1,4].includes(c.id)?.036:0)
  if(kit?.induction===1&&pressure-spool>.034)vent=ctx.currentTime+.16
  pressure=spool
  set(turbo,spool+(!ev&&!foot()&&kit?.induction===1?Math.max(0,vent-ctx.currentTime)*.72:0))
  const listener=foot()?avatar:c
  const coast=track.orla&&!track.farol&&walking.room<0
  const swell=.082+.031*Math.sin(ctx.currentTime*1.6)
  set(surf,coast?swell*clamp((-listener.x-72)/36):0,.23)
  set(fountain,coast?.057*clamp(1-Math.hypot(listener.x-232,listener.z+21)/18):0,.13)
  const cars=[...bots,...traffic].filter(o=>!o.finish&&!o.abandoned).map(o=>{
   const q=o.car,x=q.x-listener.x,z=q.z-listener.z,d=Math.hypot(x,z)||1
   const rel=((q.v*Math.sin(q.a)-c.v*Math.sin(c.a))*x+(c.v*Math.cos(c.a)-q.v*Math.cos(q.a))*z)/d
   return {q,d,rel,pan:(x*Math.cos(listener.a)+z*Math.sin(listener.a))/d}
  }).sort((a,b)=>a.d-b.d)
  nearby.forEach((m,i)=>{
   const o=cars[i]
   set(m.g,o?.d<60?.13/(1+o.d*.19):0)
   if(o){set(m.stereo.pan,clamp(o.pan,-1,1));set(m.node.frequency,o.q.rpm*.036*clamp(343/(343+o.rel),.69,1.51))}
  })
 }}
}
