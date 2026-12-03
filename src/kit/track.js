let opened=false
export function track(event,props={},game={}) { if(event==='game_opened'){if(opened)return;opened=true} console.info(`[CurioTell] ${event}`,{...props,gameId:game.id,tier:game.tier}) }
