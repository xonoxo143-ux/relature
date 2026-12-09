"use strict";
const R=RelatureSession,session=new R.Session(),$g=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const status=(id,t)=>{$g(id).textContent=t};
function report(){status("evidence-preview",JSON.stringify(session.evidence(),null,2));$g("share-consent").checked=false;$g("export-observation").disabled=true}
function compose(plan){
 $g("clarify").hidden=true;$g("composed-interface").hidden=false;
 status("wish-status","Interface composed and replay verified.");
 status("plan-summary",plan.components.map(c=>R.components[c]).join(" · "));
 status("plan-witnesses",JSON.stringify(plan.witnesses,null,2));
 const host=$g("interface-components");host.replaceChildren();
 if(plan.components.includes("source")){
  const label=el("label","Explicit operations");label.htmlFor="relature-source";host.append(label);
  const input=el("textarea");input.id="relature-source";input.rows=8;input.maxLength=16000;input.spellcheck=false;input.style.cssText="display:block;width:100%;font:14px/1.5 monospace";host.append(input);
  for(const n of plan.needs.filter(n=>n!=="history")){
   const b=el("button","Load example: "+R.needs[n]);b.type="button";b.onclick=()=>{input.value=R.examples[n]};host.append(b)
  }
  const apply=el("button","Apply operations");apply.type="button";apply.onclick=()=>{try{session.apply(input.value);refresh();status("turn-status","Accepted and replay verified.");input.value=""}catch(e){status("turn-status",e.message)}};host.append(apply)
 }
 for(const c of plan.components.filter(c=>c!=="source")){
  const details=el("details"),summary=el("summary",R.components[c]),pre=el("pre");details.open=true;pre.id="component-"+c;pre.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;max-height:340px;overflow:auto";details.append(summary,pre);host.append(details)
 }
 refresh()
}
function refresh(){
 const r=session.result,state=ForgeLanguage.recordedState(r,r.events.length).state;
 const vals={consequence:r.frames.filter(f=>!["admit","step","focus","transition"].includes(f.expression[0])).slice(-12),producers:state.history,state:state.active,inquiry:r.frames.filter(f=>f.expression[0]==="inquire").slice(-12),timeline:r.events};
 for(const [c,v] of Object.entries(vals))if($g("component-"+c))status("component-"+c,JSON.stringify(v,null,2));report()
}
$g("wish-form").onsubmit=e=>{e.preventDefault();try{const plan=session.begin($g("wish").value);if(plan.status==="composed")compose(plan);else{$g("clarify").hidden=false;status("wish-status",plan.question);const options=$g("need-options");options.replaceChildren();for(const c of plan.choices){const label=el("label"),input=el("input");input.type="checkbox";input.name="need";input.value=c.id;label.style.display="block";label.append(input,document.createTextNode(" "+c.label));options.append(label)}}}catch(e){status("wish-status",e.message)}};
$g("clarify").onsubmit=e=>{e.preventDefault();try{const choices=[...$g("need-options").querySelectorAll("input:checked")].map(x=>x.value);compose(session.resolve(choices))}catch(e){status("wish-status",e.message)}};
$g("share-consent").onchange=()=>{$g("export-observation").disabled=!$g("share-consent").checked};
$g("export-observation").onclick=()=>{if(!$g("share-consent").checked)return;const b=new Blob([JSON.stringify(session.evidence(),null,2)],{type:"application/json"}),url=URL.createObjectURL(b),a=el("a");a.href=url;a.download="relature-observation.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
