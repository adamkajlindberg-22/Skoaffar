declare global { interface Window { kardua_tidiga?: { b: HTMLButtonElement; t: number }[] } }

/**
 * På en långsam telefon hinner man trycka innan sidan har vaknat. Trycket sparas och görs om tills det kommer fram, en gång per knapp.
 * Två saker kan stoppa det: React har inte börjat lyssna, eller så lyssnar React men är inte klart och kastar trycket innan det når knappen.
 * Når trycket knappen har det kommit fram, och då glöms det. Efter tio sekunder har kunden gett upp, och då är det fel att plötsligt utföra det.
 * Skriptet ligger i sidans HTML, före allt annat. Därför är det en text.
 */
export const tidigaTryck = `(function(d,k,gar){window.kardua_tidiga=k;
function glom(b){for(var i=k.length;i--;)if(k[i].b===b)k.splice(i,1)}
function framme(e){glom(e.currentTarget)}
function lyssnar(){return Object.keys(d).some(function(n){return n.indexOf("__reactContainer$")===0})}
function igen(){k.slice().forEach(function(x){if(!x.b.isConnected||Date.now()-x.t>1e4)glom(x.b);else if(lyssnar()&&!x.b.disabled)x.b.click()});gar=k.length>0;if(gar)setTimeout(igen,100)}
d.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest('button[type="button"]');if(!b)return;if(lyssnar())b.addEventListener("click",framme);if(!k.some(function(x){return x.b===b}))k.push({b:b,t:Date.now()});if(!gar){gar=true;setTimeout(igen,100)}},true)})(document,[],false)`;
