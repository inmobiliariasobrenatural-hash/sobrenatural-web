const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/leadsService-BzCDxOfq.js","assets/index-CFUW1HAb.js","assets/vendor-DqQjOae1.js","assets/firebase-BLwJ28Uq.js","assets/data-wasi-BfM6kP8T.js","assets/index-1gmZx6nH.css"])))=>i.map(i=>d[i]);
import{_ as s}from"./index-CFUW1HAb.js";const a="573004994252",m="inmobiliariasobrenatural@gmail.com";function i(e,t={}){let n="";e==="lead"?n=`Hola, soy *${t.name||"un interesado"}* 👋

Estoy interesado(a) en: ${t.propertyTitle||"un inmueble"}
`+(t.phone?`📞 Mi teléfono: ${t.phone}
`:"")+(t.email?`✉️ Mi correo: ${t.email}
`:"")+(t.msg?`
💬 ${t.msg}`:""):e==="listing"?n=`🏠 *Nuevo inmueble publicado!*

📋 Título: ${t.title||t.titulo||"—"}
💰 Precio: ${t.price||"—"}
📍 Zona: ${t.zone||t.zona||"—"}
👤 Por: ${t.userName||"Usuario"}`:e==="aliado"&&(n=`🤝 *Nuevo inmueble de aliado!*

📋 Título: ${t.title||"—"}
💰 Precio: ${t.price||"—"}
📍 Zona: ${t.zone||"—"}
🔗 Fuente: ${t.wasiUrl||"Wasi"}`),n&&window.open(`https://wa.me/${a}?text=${encodeURIComponent(n)}`,"_blank")}async function c(e,t={}){return{ok:!1,reason:"EmailJS no configurado"}}async function _(e){try{const{saveLeadFirestore:t}=await s(async()=>{const{saveLeadFirestore:n}=await import("./leadsService-BzCDxOfq.js");return{saveLeadFirestore:n}},__vite__mapDeps([0,1,2,3,4,5]));return t(e)}catch{return null}}async function p(){try{const{getLeadsFirestore:e}=await s(async()=>{const{getLeadsFirestore:t}=await import("./leadsService-BzCDxOfq.js");return{getLeadsFirestore:t}},__vite__mapDeps([0,1,2,3,4,5]));return e()}catch{return[]}}async function S(e,t){try{const{updateLeadStatusFirestore:n}=await s(async()=>{const{updateLeadStatusFirestore:o}=await import("./leadsService-BzCDxOfq.js");return{updateLeadStatusFirestore:o}},__vite__mapDeps([0,1,2,3,4,5]));return n(e,t)}catch{}}const u=new Map;async function l(e){try{const{getLeadCountByPropertyFirestore:t}=await s(async()=>{const{getLeadCountByPropertyFirestore:o}=await import("./leadsService-BzCDxOfq.js");return{getLeadCountByPropertyFirestore:o}},__vite__mapDeps([0,1,2,3,4,5])),n=await t(e);return u.set(String(e),n),n}catch{return 0}}async function y(e=[]){const t=await Promise.allSettled(e.map(o=>l(o))),n={};return e.forEach((o,r)=>{n[String(o)]=t[r].status==="fulfilled"?t[r].value:0}),n}function d(e){try{const t=JSON.parse(localStorage.getItem("sn_stats")||"{}"),n=String(e);return t[n]=(t[n]||0)+1,localStorage.setItem("sn_stats",JSON.stringify(t)),t[n]}catch{return 0}}function w(e){try{return JSON.parse(localStorage.getItem("sn_stats")||"{}")[String(e)]||0}catch{return 0}}function f(e,t={}){try{const n=JSON.parse(localStorage.getItem("sn_notifs")||"[]");n.unshift({id:Date.now(),type:e,data:t,createdAt:new Date().toISOString(),read:!1}),localStorage.setItem("sn_notifs",JSON.stringify(n.slice(0,200)))}catch{}}function L(){try{return JSON.parse(localStorage.getItem("sn_notifs")||"[]")}catch{return[]}}function h(){try{const t=JSON.parse(localStorage.getItem("sn_notifs")||"[]").map(n=>({...n,read:!0}));localStorage.setItem("sn_notifs",JSON.stringify(t))}catch{}}function N(e,t={}){f(e,t),e==="lead"&&i(e,t),c(e,t)}export{m as A,p as a,L as b,d as c,l as d,w as g,h as m,y as p,_ as s,N as t,S as u};
