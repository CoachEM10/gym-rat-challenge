/* Internal navigation only; no browser history, no persisted student identifiers. */
export function createNavigation(limit=30){
 let current=null,stack=[];const key=r=>JSON.stringify([r.tab,r.filter??'Todos',r.selected??null,r.planId??null,r.letter??null,r.month??null]);
 return {visit(route,scroll=0){const next={...route,scroll:0};if(current&&key(current)===key(next)){current={...current,...route};return false}if(current){stack.push({...current,scroll:Math.max(0,Number(scroll)||0)});if(stack.length>limit)stack.shift()}current=next;return true},replace(route){current={...current,...route};return {...current}},back(){if(!stack.length)return null;current=stack.pop();return {...current}},current(){return current?{...current}:null},previous(){return stack.length?{...stack.at(-1)}:null},clear(){current=null;stack=[]}};
}
