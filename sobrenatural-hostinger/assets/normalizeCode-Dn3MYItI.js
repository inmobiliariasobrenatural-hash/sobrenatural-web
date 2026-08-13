function t(r){if(r==null)return"000000000";const n=String(r).replace(/\D/g,"");return n?n.length>=7&&n[0]==="1"?n:n.padStart(9,"0"):"000000000"}export{t as n};
