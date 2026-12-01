// GLYMEQ ULTRA – zobrazenie ceny podľa krajiny (orientačne; záväznú sumu ukáže platobná brána).
(function(){
"use strict";
const P={EUR:[1.99,23.88],CZK:[49,588],PLN:[7.99,95.88],HUF:[699,8388],RON:[8.99,107.88],CHF:[2.49,29.88],GBP:[1.99,23.88],USD:[2.49,29.88],SEK:[24.9,298.8],DKK:[14.9,178.8],NOK:[24.9,298.8]};
const TZ={"Europe/Prague":"CZK","Europe/Warsaw":"PLN","Europe/Budapest":"HUF","Europe/Bucharest":"RON","Europe/Zurich":"CHF","Europe/London":"GBP","Europe/Stockholm":"SEK","Europe/Copenhagen":"DKK","Europe/Oslo":"NOK","Europe/Dublin":"EUR"};
function currency(){let tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch{}
 if(TZ[tz])return TZ[tz];if(/^(America\/|US\/|Pacific\/Honolulu)/.test(tz))return "USD";return "EUR"}
function fmt(v,cur,loc){try{return new Intl.NumberFormat(loc||document.documentElement.lang||"sk",{style:"currency",currency:cur,minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2}).format(v)}catch{return v+" "+cur}}
window.glymeqPrice=function(interval){const cur=currency(),v=P[cur][interval==="year"?1:0];return {currency:cur,value:v,text:fmt(v,cur),monthly:fmt(P[cur][0],cur),yearly:fmt(P[cur][1],cur)}};
function paint(root){if(!root)return;const iv=root.dataset.interval||"month",p=window.glymeqPrice(iv);
 root.querySelectorAll("[data-price]").forEach(el=>{el.textContent=p.text});
 root.querySelectorAll("[data-per]").forEach(el=>{el.textContent=el.dataset[iv==="year"?"year":"month"]||""});
 root.querySelectorAll("[data-interval-btn]").forEach(b=>{const on=b.dataset.intervalBtn===iv;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))});}
window.glymeqPaintPrices=function(){document.querySelectorAll("[data-pricing]").forEach(paint)};
document.addEventListener("click",e=>{const b=e.target.closest("[data-interval-btn]");if(!b)return;const root=b.closest("[data-pricing]");if(!root)return;root.dataset.interval=b.dataset.intervalBtn;paint(root);if(window.glymeqOnInterval)window.glymeqOnInterval(root.dataset.interval)});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",window.glymeqPaintPrices);else window.glymeqPaintPrices();
})();
