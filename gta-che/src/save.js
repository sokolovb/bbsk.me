/** Снимок прогресса. Ключ отдельно от качества графики `gpq`. */
export const SAVE_KEY='gpSave', SAVE_V=1;
const KEYS=['x','z','h','money','hp','arm','st','weapon','time'];
export function readSave(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;
    const s=JSON.parse(raw);if(!s||s.v!==SAVE_V)return null;
    for(const k of KEYS)if(!Number.isFinite(s[k]))return null;
    if(!Array.isArray(s.has)||!Array.isArray(s.ammo)||!Array.isArray(s.mag)||!Array.isArray(s.found))return null;
    if(s.has.length<4||s.ammo.length<4||s.mag.length<4)return null;
    if(s.hp<=0||s.hp>100||s.arm<0||s.arm>100)return null;
    return s;
  }catch{return null}
}
export function writeSave(s){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(s));return true}catch{return false}
}
export function packSave(G){
  const p=G.player;
  return{v:SAVE_V,x:p.x,z:p.z,h:p.h,money:G.money,hp:p.hp,arm:p.arm,st:p.st,weapon:p.weapon,
    has:[...p.has],ammo:[...p.ammo],mag:[...p.mag],found:[...G.found],time:G.world.time,
    store:G.nearStore?G.nearStore.i:0,t:Date.now()};
}
