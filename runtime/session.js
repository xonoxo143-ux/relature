/* Public session composition over the existing Forge interpreter. */
(function(root){
"use strict";
const L=typeof module!=="undefined"?require("./language.js"):root.ForgeLanguage;
const revision="c0e131662417efe2f59c29489c6354502c6bbae1";
const needs={
  understand:"Understand a relationship",
  simulate:"Realize a change",
  compare:"Examine another possibility",
  history:"Recover how a result was produced"
};
const components={
  source:"Explicit operations",
  consequence:"Observed consequences",
  producers:"Producing relationships",
  state:"Current state",
  inquiry:"Reciprocal inquiry",
  timeline:"Accepted event history"
};
const bindings=[
 ["understand","source"],["understand","consequence"],["understand","producers"],
 ["simulate","source"],["simulate","state"],["simulate","consequence"],
 ["compare","source"],["compare","inquiry"],["compare","consequence"],
 ["history","timeline"],["history","producers"]
];
const rule="(rule (need ?turn ?need) (capability ?need ?component) (interface-component ?turn ?component))";
const seed=[...bindings.map(([n,c])=>"(admit public-catalog (capability "+n+" "+c+"))"),"(admit public-catalog "+rule+")"];
const examples={
 understand:"(admit example (path start middle))\n(admit example (path middle destination))\n(admit example (rule (path ?x ?y) (path ?y ?z) (path ?x ?z)))\n(step (path start middle) (path middle destination) (rule (path ?x ?y) (path ?y ?z) (path ?x ?z)))\n(decompose (path start destination))",
 simulate:"(admit example (position start))\n(admit example (move middle))\n(admit example (rule (position ?p) (move ?q) (position ?q)))\n(focus traveler (position start))\n(transition traveler (position start) (move middle) (rule (position ?p) (move ?q) (position ?q)))\n(observe)",
 compare:"(admit example (query light physics noun))\n(admit example (binding light physics noun illumination))\n(admit example (binding light weight adjective low-weight))\n(admit example (rule (query ?form ?context ?role) (binding ?form ?context ?role ?meaning) (resolved ?form ?context ?role ?meaning)))\n(inquire (this (query light physics noun)) (project therefore))",
 history:"(observe)\n(verify)"
};
const known=Object.keys(needs);
const term=t=>Array.isArray(t)?"("+t.map(term).join(" ")+")":typeof t==="object"&&t!==null?'?'+JSON.stringify(t.v):JSON.stringify(t);
const literal=s=>{const request=s.trim().replace(/^i wish(?: to)?\s+/i,"").trim().toLowerCase();return known.filter(n=>request===n||request===needs[n].toLowerCase())};
class Session{
 constructor(){this.sources=[...seed];this.result=L.execute(this.sources.join("\n"),true);this.turn=0;this.plan=null;this.pending=null;}
 trial(sources){const r=L.execute(sources.join("\n"),true);if(!r.verified)throw Error("Replay failed");return r}
 commit(sources){const r=this.trial(sources);this.sources=sources;this.result=r;return r}
 begin(goal){
  if(typeof goal!=="string"||!goal.trim()||goal.length>1000)throw Error("Supply an intention of 1–1000 characters.");
  this.pending=goal.trim();
  const exact=literal(this.pending);
  if(exact.length)return this.resolve(exact);
  return {status:"needs-context",question:"What should this interaction help you do?",choices:known.map(n=>({id:n,label:needs[n]}))};
 }
 resolve(selected){
  if(this.pending===null)throw Error("No pending intention");
  if(!Array.isArray(selected)||!selected.length||selected.some(n=>!known.includes(n)))throw Error("Choose supported needs or leave unresolved.");
  const ns=[...new Set(selected)],id=String(this.turn+1);
  const s=[...this.sources,"(admit participant "+term(["intention",id,this.pending])+")"];
  const witnesses=[];
  for(const n of ns){
   const need=["need",id,n];s.push("(admit participant "+term(need)+")");
   s.push("(inquire (this "+term(need)+") (project therefore))");
   const observation=this.trial(s).output.at(-1);
   if(!observation.complete||!observation.witnesses.length)throw Error("Interface inquiry unresolved");
   for(const cell of observation.witnesses){
    if(cell[3][0]!=="interface-component"||cell[3][1]!==id||!Object.hasOwn(components,cell[3][2]))throw Error("Unexpected interface consequence");
    witnesses.push(cell);
    s.push("(step "+cell.slice(0,3).map(term).join(" ")+")");
   }
  }
  const r=this.commit(s);
  const cs=[...new Set(witnesses.map(c=>c[3][2]))];
  this.plan={status:"composed",turn:id,intention:this.pending,needs:ns,components:cs,witnesses,verified:r.verified};
  this.pending=null;this.turn++;return this.plan;
 }
 apply(source){if(!this.plan)throw Error("Establish an interface first");if(typeof source!=="string"||!source.trim())throw Error("Supply explicit operations");
  // The interpreter is the authority for accepted syntax, bounds and replay.
  return this.commit([...this.sources,source]);
 }
 evidence(){return {schema:"relature-public-observation-v1",runtime_revision:revision,plan:this.plan,source:this.sources.join("\n"),events:this.result.events,outputs:this.result.output,replay:this.result.verified,claim:"Local replay consistency only. Untrusted candidate evidence; no automatic learning or external action."}}
}
const api={revision,needs,components,examples,Session};if(typeof module!=="undefined")module.exports=api;else root.RelatureSession=api;
})(globalThis);
