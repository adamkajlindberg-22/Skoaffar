declare global { interface Window { kardua_tidiga?: { b: HTMLButtonElement; t: number; n: string; p: string }[]; /** Delar av sidan som ska byggas om efter adressen. Se adress.tsx. */ kardua_bygger?: number } }

/**
 * På en långsam telefon hinner man trycka innan sidan har vaknat. Trycket sparas och görs om tills det kommer fram, en gång per knapp.
 * Två saker kan stoppa det: React har inte börjat lyssna, eller så lyssnar React men är inte klart och kastar trycket innan det når knappen.
 * Når trycket knappen har det kommit fram, och då glöms det. Efter tio sekunder har kunden gett upp, och då är det fel att plötsligt utföra det.
 * Byggs sidan om under tiden finns inte knappen kvar. Då söks den nya upp på namnet, om det bara finns en sådan på samma sida.
 * Byts knappen ut medan musknappen är nere skickar webbläsaren inget klick alls. Då räknas det när musen släpps på den nya.
 * Skriptet ligger i sidans HTML, före allt annat. Därför är det en text.
 */
export const tidigaTryck = `(function(d,k,gar){window.kardua_tidiga=k;
function glom(b){for(var i=k.length;i--;)if(k[i].b===b)k.splice(i,1)}
function framme(e){if(window.kardua_bygger||!e.currentTarget.isConnected)e.stopPropagation();else glom(e.currentTarget)}
function lyssnar(){return Object.keys(d).some(function(n){return n.indexOf("__reactContainer$")===0})}
function namn(b){return b.getAttribute("aria-label")||b.textContent}
function leta(x){if(x.b.isConnected||x.p!==location.pathname)return;var l=[].filter.call(d.querySelectorAll('button[type="button"]'),function(b){return namn(b)===x.n});if(l.length===1)x.b=l[0]}
function igen(){k.slice().forEach(function(x){leta(x);if(!x.b.isConnected||Date.now()-x.t>1e4)glom(x.b);else if(lyssnar()&&!x.b.disabled)x.b.click()});gar=k.length>0;if(gar)setTimeout(igen,100)}
function knapp(e){return e.target.closest&&e.target.closest('button[type="button"]')}
function spara(b){if(lyssnar())b.addEventListener("click",framme);if(!k.some(function(x){return x.b===b}))k.push({b:b,t:Date.now(),n:namn(b),p:location.pathname});if(!gar){gar=true;setTimeout(igen,100)}}
var ner=null;
d.addEventListener("pointerdown",function(e){var b=e.pointerType==="mouse"&&!e.button&&knapp(e);ner=b?{b:b,n:namn(b)}:null},true);
d.addEventListener("pointerup",function(e){var x=ner,b=x&&!x.b.isConnected&&knapp(e);ner=null;if(b&&namn(b)===x.n)spara(b)},true);
d.addEventListener("click",function(e){var b=knapp(e);if(b)spara(b)},true)})(document,[],false)`;
