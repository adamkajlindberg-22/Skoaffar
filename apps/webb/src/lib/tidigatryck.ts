declare global { interface Window { kardua_tidiga?: { b: HTMLButtonElement; t: number; n: string; p: string; i: string }[]; /** Delar av sidan som ska byggas om efter adressen. Se adress.tsx. */ kardua_bygger?: number } }

/**
 * På en långsam telefon hinner man trycka innan sidan har vaknat. Trycket sparas och görs om tills det kommer fram, en gång per knapp.
 * Två saker kan stoppa det: React har inte börjat lyssna, eller så lyssnar React men är inte klart och kastar trycket innan det når knappen.
 * Når trycket knappen har det kommit fram, och då glöms det. Efter tio sekunder har kunden gett upp, och då är det fel att plötsligt utföra det.
 * Byggs sidan om under tiden finns inte knappen kvar. Då söks den nya upp på sitt id, annars på namnet om det bara finns en sådan på samma sida.
 * Den kan dröja medan skorna hämtas, så trycket väntar på den.
 * Byts knappen ut medan musknappen är nere skickar webbläsaren inget klick alls. Då räknas det när musen släpps på den nya.
 * Flyttar sig knappen eller länken undan under en mus som står still går klicket också förlorat. Då räknas det på den som trycktes ner.
 * Ett formulär som skickas för tidigt väntar på samma sätt. Annars skickar webbläsaren det själv, med mejladressen i adressfältet.
 * Det man skriver eller kryssar i innan fältet har vaknat känner React inte till, och raderar det vid nästa ändring. Därför berättas det en gång till
 * så fort fältet har vaknat. Trycken och formulären väntar tills det är gjort. Fältets värde byts fram och tillbaka först, annars tror React att inget har hänt.
 * React märker fältet en stund innan det lyssnar. Därför jämförs det första man skriver i varje fält med vad React själv har noterat, och trycken
 * släpps fram först när det stämmer. Efter ett tryck är det sidan som bestämmer vad som står i fältet.
 * Skriptet ligger i sidans HTML, före allt annat. Därför är det en text.
 */
export const tidigaTryck = `(function(d,k,gar){window.kardua_tidiga=k;
function glom(b){for(var i=k.length;i--;)if(k[i].b===b)k.splice(i,1)}
function framme(e){if(window.kardua_bygger||!e.currentTarget.isConnected)e.stopPropagation();else glom(e.currentTarget)}
function lyssnar(){return Object.keys(d).some(function(n){return n.indexOf("__reactContainer$")===0})}
function noterat(f){var n=Object.keys(f).filter(function(n){return n.indexOf("__reactProps$")===0})[0];return n?f[n]:null}
function vaken(f){return!!noterat(f)}
function varde(f){var p=noterat(f)||{},v=kryss(f)?p.checked:p.value;return v==null?null:String(v)}
var s=[],egen=false;
function kryss(f){return/^(checkbox|radio)$/.test(f.type)}
function beratta(x){var f=x.f;if(!x.g)x.r=varde(f);x.g=(x.g||0)+1;x.n=0;egen=true;
if(kryss(f)){f.checked=f.type==="checkbox"&&!x.c;f.click()}
else if(f.tagName==="SELECT"){f.value=x.v;f.dispatchEvent(new Event("change",{bubbles:true}))}
else{f.value=x.v?"":" ";Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f),"value").set.call(f,x.v);f.dispatchEvent(new Event("input",{bubbles:true}))}egen=false}
function falten(){s=s.filter(function(x){var f=x.f;if(!f.isConnected)return false;if(!vaken(f))return true;if(!x.g){beratta(x);return true}
var r=varde(f);if(r===null?kryss(f)?f.checked===x.c:f.value===x.v:r===(kryss(f)?String(x.c):x.v)){x.h=f.kardua_hord=1;return ++x.n<5}if(r!==x.r&&!x.h||x.g>9)return false;x.h=0;beratta(x);return true});if(s.length)setTimeout(falten,60)}
function minns(f,v,c){var x=s.filter(function(y){return y.f===f})[0];if(!x){x={f:f};s.push(x);if(s.length===1)setTimeout(falten,60)}x.v=v;x.c=c}
function skrev(e){var f=e.target;if(egen||!f.matches||!f.matches('input:not([type="file"]),textarea,select'))return;var v=f.value,c=f.checked;if(!vaken(f)||s.some(function(y){return y.f===f}))return minns(f,v,c);
if(f.kardua_hord)return;var fore=varde(f);if(fore===(kryss(f)?String(c):v))return;if(fore===null){f.kardua_hord=1;return}
setTimeout(function(){if(f.kardua_hord||!f.isConnected)return;if(varde(f)!==fore)f.kardua_hord=1;else minns(f,v,c)},0)}
function klara(){s=s.filter(function(x){return!x.h})}
d.addEventListener("input",skrev,true);d.addEventListener("change",skrev,true);
function sagt(){return!s.some(function(x){return!x.h})}
function namn(b){return b.getAttribute("aria-label")||b.textContent}
function leta(x){if(x.b.isConnected||x.p!==location.pathname)return;if(x.i){x.b=d.getElementById(x.i)||x.b;return}var l=[].filter.call(d.querySelectorAll('button[type="button"]'),function(b){return namn(b)===x.n});if(l.length===1)x.b=l[0]}
function igen(){k.slice().forEach(function(x){leta(x);var har=x.b.isConnected;if(Date.now()-x.t>1e4||!har&&x.p!==location.pathname)glom(x.b);else if(har&&lyssnar()&&sagt()&&!x.b.disabled)x.b.click()});gar=k.length>0;if(gar)setTimeout(igen,100)}
function knapp(e){return e.target.closest&&e.target.closest('button[type="button"]')}
function still(e,x){return Math.abs(e.clientX-x.x)<6&&Math.abs(e.clientY-x.y)<6&&!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)}
function spara(b){if(lyssnar())b.addEventListener("click",framme);if(!k.some(function(x){return x.b===b}))k.push({b:b,t:Date.now(),n:namn(b),p:location.pathname,i:b.id});if(!gar){gar=true;setTimeout(igen,100)}}
var ner=null;
d.addEventListener("pointerdown",function(e){var m=e.pointerType==="mouse"&&!e.button,b=m&&knapp(e),l=m&&!b&&e.target.closest&&e.target.closest("a[href]");ner=b||l?{b:b||l,l:l,n:namn(b||l),i:(b||l).id,x:e.clientX,y:e.clientY}:null},true);
d.addEventListener("pointerup",function(e){var x=ner,b;ner=null;if(!x)return;if(x.b.isConnected){if(!x.b.contains(e.target)&&still(e,x)){if(x.l)x.b.click();else spara(x.b)}return}
b=!x.l&&knapp(e);if(b&&(x.i?b.id===x.i:namn(b)===x.n))spara(b)},true);
d.addEventListener("click",function(e){if(!egen)klara();var b=knapp(e);if(b)spara(b)},true);
var f=null;
function form(){var x=f.m.isConnected?f.m:(d.getElementById(f.i)||{}).form;return x&&x.querySelector('[type="submit"]')}
function skicka(){setTimeout(function(){if(!f)return;if(Date.now()-f.t>1e4||f.p!==location.pathname){f=null;return}var b=lyssnar()&&sagt()&&!window.kardua_bygger&&form();if(b)b.click();if(f)skicka()},100)}
window.addEventListener("submit",function(e){klara();var m=e.target,fram=false;if(m.hasAttribute("action")||m.method==="dialog")return;e.preventDefault();e.preventDefault=function(){fram=true};if(window.kardua_bygger)e.stopImmediatePropagation();
setTimeout(function(){if(fram){f=null;return}if(f)return;var i=m.querySelector("input[id],textarea[id]");f={m:m,i:i?i.id:"",t:Date.now(),p:location.pathname};skicka()},0)},true)})(document,[],false)`;
