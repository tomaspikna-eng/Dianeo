// GLYMEQ – jazykové mutácie. Slovenčina je zdroj; ostatné jazyky prekladajú zobrazené texty podľa slovníka.
(function(){
"use strict";
const LANGS={sk:"Slovenčina",cs:"Čeština",en:"English",de:"Deutsch",fr:"Français",es:"Español",pl:"Polski"};
const LOCALE={sk:"sk-SK",cs:"cs-CZ",en:"en-GB",de:"de-DE",fr:"fr-FR",es:"es-ES",pl:"pl-PL"};
const KEY="glymeq.lang";
function pick(){let s=null;try{s=localStorage.getItem(KEY)}catch{}if(s&&LANGS[s])return s;
 const q=new URLSearchParams(location.search).get("lang");if(q&&LANGS[q])return q;
 for(const l of navigator.languages||[navigator.language||"sk"]){const b=String(l).toLowerCase().slice(0,2);if(b==="cs")return "cs";if(LANGS[b])return b}
 return "en"}
const lang=pick();window.glymeqLang=lang;document.documentElement.lang=lang;
window.glymeqLangs=LANGS;
window.glymeqSetLang=function(l){if(!LANGS[l])return;try{localStorage.setItem(KEY,l)}catch{}location.reload()};
window.glymeqLangSelect=function(cls){return `<label class="lang-select ${cls||""}"><span class="sr-only">Language</span><select data-lang-select aria-label="Language">${Object.entries(LANGS).map(([k,v])=>`<option value="${k}" ${k===lang?"selected":""}>${k.toUpperCase()} · ${v}</option>`).join("")}</select></label>`};
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-lang-select]");if(s)window.glymeqSetLang(s.value)});

// Dátumy a čísla v jazyku používateľa.
const loc=LOCALE[lang];
if(lang!=="sk"){const fix=a=>(a===undefined||a===null||/^sk(-SK)?$/i.test(String(a)))?loc:a;
 for(const m of ["toLocaleString","toLocaleDateString","toLocaleTimeString"]){const o=Date.prototype[m];Date.prototype[m]=function(a,b){return o.call(this,fix(a),b)}}
 const n=Number.prototype.toLocaleString;Number.prototype.toLocaleString=function(a,b){return n.call(this,fix(a),b)};}

function addSwitchers(){document.querySelectorAll("[data-lang-slot]").forEach(el=>{if(!el.querySelector("[data-lang-select]"))el.insertAdjacentHTML("beforeend",window.glymeqLangSelect())})}
if(lang==="sk"){window.glymeqT=s=>s;if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addSwitchers);else addSwitchers();return}

// Kým sa načíta slovník, stránku skryjeme, aby nepreblikla slovenčina.
const st=document.createElement("style");st.textContent="html.i18n-wait body{visibility:hidden}";document.head.appendChild(st);
document.documentElement.classList.add("i18n-wait");
let D=null;const NUM=/\d+(?:[.,]\d+)?/g;
const EXTRA={en:{"Nakúpené":"Bought"},de:{"Nakúpené":"Gekauft"},cs:{"Nakúpené":"Nakoupeno"},fr:{"Nakúpené":"Acheté"},es:{"Nakúpené":"Comprado"},pl:{"Nakúpené":"Kupione"}}[lang]||{};
function look(t){if(D[t]!=null)return D[t];const nums=t.match(NUM);if(!nums)return null;const v=D[t.replace(NUM,"{n}")];if(v==null)return null;let i=0;return v.replace(/\{n\}/g,()=>nums[i++]??"")}
const PREF=/^(Nakúpené|Súhlasy udelené|Zdroj:|Generované|Vystavené:|verzia) (.+)$/;
function pref(t){const p=t.match(PREF);if(!p)return null;const h=D[p[1]]??EXTRA[p[1]];return h==null?null:h+" "+(look(p[2])??p[2].split(" · ").map(x=>look(x)??pref(x)??x).join(" · "))}
function part(p){return look(p)??pref(p)??p}
function tr(s){if(!D||typeof s!=="string")return s;const t=s.replace(/\s+/g," ").trim();if(!t||!/[A-Za-zÀ-ž]/.test(t))return s;
 let r=look(t)??pref(t);
 if(r==null&&t.includes(" · ")){const parts=t.split(" · ");const m=parts.map(part);if(m.some((x,i)=>x!==parts[i]))r=m.join(" · ")}
 if(r==null){const sent=t.split(/(?<=[.!?])\s+/);if(sent.length>1){const m=sent.map(part);if(m.some((x,i)=>x!==sent[i]))r=m.join(" ")}}
 if(r==null)return s;return s.match(/^\s*/)[0]+r+s.match(/\s*$/)[0]}
window.glymeqT=tr;
const ATTR=["placeholder","aria-label","title","alt","data-month","data-year","data-l"];
const done=new WeakMap();
function node(n){if(n.nodeType===3){const p=n.parentElement;if(!p||p.closest("script,style,textarea,[data-no-i18n]"))return;if(p.isContentEditable)return;const v=n.nodeValue;if(done.get(n)===v)return;const r=tr(v);if(r!==v)n.nodeValue=r;done.set(n,n.nodeValue);return}
 if(n.nodeType!==1)return;if(n.closest&&n.closest("[data-no-i18n]"))return;
 for(const a of ATTR){if(n.hasAttribute(a)){const v=n.getAttribute(a),r=tr(v);if(r!==v)n.setAttribute(a,r)}}
 if(n.tagName==="INPUT"&&["button","submit"].includes(n.type)&&n.value){const r=tr(n.value);if(r!==n.value)n.value=r}
 if(["SCRIPT","STYLE","TEXTAREA"].includes(n.tagName))return;
 for(const c of n.childNodes)node(c)}
let titleBusy=false;
function title(){if(titleBusy)return;titleBusy=true;const r=tr(document.title);if(r!==document.title)document.title=r;titleBusy=false}
function start(){node(document.documentElement);title();addSwitchers();
 new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")node(m.target);else if(m.type==="attributes")node(m.target);else m.addedNodes.forEach(node)}title()}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
 document.documentElement.classList.remove("i18n-wait")}
const oc=window.confirm.bind(window),oa=window.alert.bind(window),op=window.prompt.bind(window);
window.confirm=m=>oc(tr(String(m)));window.alert=m=>oa(tr(String(m)));window.prompt=(m,d)=>op(tr(String(m)),d);
const base=(document.currentScript&&document.currentScript.src)?new URL("i18n/",document.currentScript.src).href:"i18n/";
const ready=new Promise(r=>{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",r);else r()});
const fail=setTimeout(()=>document.documentElement.classList.remove("i18n-wait"),2500);
fetch(base+lang+".json?v=2").then(r=>r.ok?r.json():{}).catch(()=>({})).then(d=>{D=d||{};return ready}).then(()=>{clearTimeout(fail);start()});
})();
