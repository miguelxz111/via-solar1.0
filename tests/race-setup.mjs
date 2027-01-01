import assert from 'node:assert/strict'
import {raceSetup} from '../src/race-setup.ts'
import * as game from '../src/road.ts'

const choice={mode:1,map:3,time:1,variant:2,car:5,skill:3}
for(const mode of [0,1,2,3,4,5]){
 for(const map of [0,1,2,3]){
  const setup=raceSetup({...choice,mode,map},null,3)
  assert.equal(setup.weather,[0,2,0,5][map])
  assert.equal(setup.time,1)
  Object.assign(game.config,setup.config)
  game.mapChange(setup.map,setup.weather,setup.time,setup.variant)
  if(mode)game.begin()
  assert.equal(game.state.id,5)
  assert.equal(game.track.variant,2)
  assert.equal(game.config.traffic,mode?0:3)
  assert.equal(game.config.skill,3)
  assert(game.config.nitro&&game.config.equal&&!game.config.reverse)
  assert.equal(game.bots.length,[0,4,5].includes(mode)?0:5)
  assert.equal(game.race.active,mode!==0)
  if(!mode)continue
  assert.equal(game.race.laps,mode===1||mode===3?1:2)
  assert.equal(game.race.length,game.lap*(mode===3?.76:1))
  if(mode===3)assert.equal(game.config.laps,2)
 }
}

const cup={round:1,points:{Nina:25},car:2,seed:204,skill:1,rivals:7,laps:4,equal:false,nitro:false}
const original=raceSetup(choice,null,1)
for(const [round,expected] of [[0,[0,0,2,0,false]],[1,[2,3,0,4,true]],[2,[1,2,3,2,false]]]){
 const start=raceSetup({...choice,mode:6},{...cup,round},1)
 assert.deepEqual([start.map,start.variant,start.time,start.weather,start.config.reverse],expected)
 for(const key of ['car','skill','rivals','laps','equal','nitro'])assert.equal(start.config[key],cup[key])
}
assert.deepEqual(raceSetup(choice,cup,1),original)
const invalid=raceSetup({...choice,map:4,time:-1,variant:8},null,1)
assert.deepEqual([invalid.map,invalid.time,invalid.variant],[0,2,0])
console.log('OK • Largada nos quatro mapas, provas solo e retomada do campeonato')
