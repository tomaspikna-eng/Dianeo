// GLYMEQ ULTRA – zobrazenie ceny podľa krajiny (orientačne; záväznú sumu ukáže platobná brána).
(function(){
"use strict";
const P={EUR:[1.99,23.88],CZK:[49,588],PLN:[7.99,95.88],HUF:[699,8388],RON:[8.99,107.88],CHF:[2.49,29.88],GBP:[1.99,23.88],USD:[2.49,29.88],SEK:[24.9,298.8],DKK:[14.9,178.8],NOK:[24.9,298.8]};
const TZ={"Europe/Prague":"CZK","Europe/Warsaw":"PLN","Europe/Budapest":"HUF","Europe/Bucharest":"RON","Europe/Zurich":"CHF","Europe/London":"GBP","Europe/Stockholm":"SEK","Europe/Copenhagen":"DKK","Europe/Oslo":"NOK","Europe/Dublin":"EUR"};
function region(){const r=String(navigator.language||"").split("-")[1];return r?r.toUpperCase():""}
function byTz(){let tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch{}if(TZ[tz])return TZ[tz];if(/^(America\/|US\/|Pacific\/Honolulu)/.test(tz))return "USD";return "EUR"}
const CC={CZ:"CZK",PL:"PLN",HU:"HUF",RO:"RON",CH:"CHF",LI:"CHF",GB:"GBP",US:"USD",SE:"SEK",DK:"DKK",NO:"NOK"};
window.glymeqCurrencyOf=c=>CC[c]||"EUR";
function currency(){const c=window.glymeqCountry;if(c)return CC[c]||"EUR";const l=window.glymeqLang||"sk",r=region();
 if(l==="sk")return "EUR";if(l==="cs")return "CZK";if(l==="pl")return "PLN";
 if(l==="de"||l==="fr")return r==="CH"?"CHF":"EUR";if(l==="es")return "EUR";
 if(l==="en"){if(r==="GB")return "GBP";if(r==="US")return "USD";const t=byTz();return ["GBP","USD","CHF","SEK","DKK","NOK"].includes(t)?t:"EUR"}
 return byTz()}
function fmt(v,cur,loc){try{return new Intl.NumberFormat(loc||document.documentElement.lang||"sk",{style:"currency",currency:cur,minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2}).format(v)}catch{return v+" "+cur}}
window.glymeqPrice=function(interval){const cur=currency(),v=P[cur][interval==="year"?1:0];return {currency:cur,value:v,text:fmt(v,cur),monthly:fmt(P[cur][0],cur),yearly:fmt(P[cur][1],cur)}};
function paint(root){if(!root)return;const iv=root.dataset.interval||"month",p=window.glymeqPrice(iv);
 root.querySelectorAll("[data-price]").forEach(el=>{el.textContent=p.text});
 root.querySelectorAll("[data-per]").forEach(el=>{el.textContent=el.dataset[iv==="year"?"year":"month"]||""});
 root.querySelectorAll("[data-interval-btn]").forEach(b=>{const on=b.dataset.intervalBtn===iv;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))});
 root.querySelectorAll("[data-interval-toggle]").forEach(t=>{t.setAttribute("aria-checked",String(iv==="year"));t.classList.toggle("on",iv==="year")});}
window.glymeqPaintPrices=function(){document.querySelectorAll("[data-pricing]").forEach(paint)};
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-interval-toggle]"),b=e.target.closest&&e.target.closest("[data-interval-btn]");if(!t&&!b)return;const root=(t||b).closest("[data-pricing]");if(!root)return;root.dataset.interval=t?(root.dataset.interval==="year"?"month":"year"):b.dataset.intervalBtn;paint(root);if(window.glymeqOnInterval)window.glymeqOnInterval(root.dataset.interval)});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",window.glymeqPaintPrices);else window.glymeqPaintPrices();
})();
