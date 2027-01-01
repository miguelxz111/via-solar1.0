// O lago usa as mesmas coordenadas nos dois sentidos da pista.
export const lake={x:110,z:-302,rx:94,rz:148,y:-.38}
function smooth(x:number){
 const t=Math.max(0,Math.min(1,x))
 return t*t*(3-2*t)
}
export function alpineHeight(x:number,z:number){
 const rise=smooth((Math.hypot(x-lake.x,z-lake.z)-182)/460)
 return rise*(32+17*Math.sin(x*.0041)+13*Math.cos(z*.0053)+5*Math.sin(.009*(x+z)))
}
export function lookout(s:number){
 return 7*smooth((37-Math.abs(s-323))/19)
}

// Asfalto, neve e gelo se misturam na transição. Pneus e rivais usam os mesmos pesos.
export function winterSurface(x:number,z:number){
 const bend=z+Math.sin(x*.09)*2.4
 const shore=smooth((70-Math.abs(bend+301))/22)*smooth((65-Math.abs(x))/35)
 const ridge=smooth((57-Math.abs(bend+837+x*.32))/25)
 const blacktop=smooth((62-Math.abs(bend+474-x*.24))/18)
 const thaw=smooth((.19-Math.abs(Math.sin(x*.006+z*.004+1.8)))/.14)*smooth((x-140)/85)
 const asphalt=Math.max(blacktop,thaw)
 const frozen=smooth((1.08-Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz))/.23)
 const ice=Math.max(shore,ridge,frozen)*(1-asphalt)
 return {snow:1-ice-asphalt,ice,asphalt}
}
export function winterGrip(x:number,z:number,rally:boolean,{ice,snow}=winterSurface(x,z)){
 return .97-snow*(rally?.13:.24)-ice*(rally?.4:.54)
}
