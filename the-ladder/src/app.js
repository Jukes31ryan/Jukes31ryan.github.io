/* THE LADDER. Standalone: own storage keys (ladder_*), no accounts, no network calls. */
const $=id=>document.getElementById(id),app=$("app"),nav=$("nav");
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const store={get(k,d){try{const v=localStorage.getItem("ladder_"+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem("ladder_"+k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};

/* one-time: bring over anything practiced while this lived inside Keepers */
if(!store.get("started",0)){try{const o=JSON.parse(localStorage.getItem("pk_srs")||"{}"),r=store.get("rec",{});
  for(const c of CARDS)if(o[c.id]&&!r[c.id])r[c.id]={box:o[c.id].box||0,miss:!!o[c.id].miss};store.set("rec",r);
  const b=JSON.parse(localStorage.getItem("pk_ladder")||"null");if(b&&b.best&&!store.get("best",0))store.set("best",b.best)}catch(e){}store.set("started",1)}

/* memory: box 0-5. A right answer moves up, a miss moves down and comes back first. */
const rec=()=>store.get("rec",{});
function grade(id,ok){const r=rec(),c=r[id]||{box:0};c.box=ok?Math.min(5,c.box+1):Math.max(0,c.box-1);c.miss=!ok;c.n=Date.now();r[id]=c;store.set("rec",r)}
const rank=id=>{const c=rec()[id];return !c?1:c.miss?0:2+c.box+(c.n||0)/1e14};
const weakest=(list,key=x=>x.id)=>{const r=new Map(list.map(x=>[x,rank(key(x))]));return shuffle(list).sort((a,b)=>r.get(a)-r.get(b))};
const solid=e=>{const c=rec()["sz-"+e.id];return !!c&&!c.miss&&c.box>=2};
const stdOf=e=>e.rung==="own"?e.std:RUNGS[e.rung].name;

/* navigation: Android's back button steps back through screens */
let scr="home",G=null,C=null,LOOK={q:"",r:null};
const TABS=["home","look","cards"];
function show(s,push=true){scr=s;if(push)history.pushState({s},"");draw();window.scrollTo(0,0)}
window.addEventListener("popstate",e=>{let s=(e.state&&e.state.s)||"home";if(!TABS.includes(s))s=s==="drill"?"cards":"home";scr=s;draw();window.scrollTo(0,0)});
nav.addEventListener("click",e=>{const t=e.target.dataset.t;if(t&&t!==scr)show(t)});
function draw(){nav.hidden=!TABS.includes(scr);nav.querySelectorAll("button").forEach(b=>b.dataset.t===scr?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  ({home,look,cards,climb,drill})[scr]()}
const on=(id,f)=>{const el=$(id);if(el)el.onclick=f};
const reveal=id=>setTimeout(()=>{const el=$(id);if(el)el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"})},40);

const body=e=>`<ul class="needs">${e.need.map(n=>`<li>${esc(n)}</li>`).join("")}</ul><p class="lim"><b>Where it stops</b>${esc(e.limit)}</p>${e.flag?`<p class="note"><b>Watch out</b>${esc(e.flag)}</p>`:""}<p class="src">${esc(e.source)}</p>`;
const item=e=>`<details><summary><b>${esc(e.act)}</b><span>${esc(stdOf(e))}</span></summary><p class="when">${esc(e.when)}</p>${body(e)}</details>`;

/* ---------- home ---------- */
function home(){
  const best=store.get("best",0);
  app.innerHTML=`<h1>The Ladder</h1><p class="lead">Border Patrol calls. How much do you need?</p>
  <div class="ladder">${[3,2,1,0].map(k=>{const l=ACTIONS.filter(e=>e.rung===k);return `<button class="rung" data-k="${k}" aria-label="${RUNGS[k].name}: see ${l.length} actions"><span><b>${RUNGS[k].name}</b><small>${esc(RUNGS[k].tip)}</small></span><span class="n">${l.filter(solid).length}/${l.length}</span></button>`}).join("")}</div>
  <button class="big" id="go">Climb: 10 quick calls</button>
  <p class="foot">${best?`Best climb: ${best} of 10. `:""}The numbers show how many you know cold. Tap a rung to see its actions.</p>
  <p class="foot">Study aid built from public court opinions. Not legal advice or official training material. Agency policy and your counsel come first.</p>`;
  on("go",climbStart);
  app.querySelectorAll(".rung").forEach(b=>b.onclick=()=>{LOOK={q:"",r:+b.dataset.k};show("look")});
}

/* ---------- climb ---------- */
function climbStart(){
  const by=[0,1,2,3].map(k=>weakest(ACTIONS.filter(e=>e.rung===k),e=>"sz-"+e.id)),pick=by.flatMap(a=>a.splice(0,2));
  G={list:shuffle(pick.concat(weakest(by.flat(),e=>"sz-"+e.id).slice(0,10-pick.length))),i:0,a:null,res:[]};
  if(scr==="climb"){draw();window.scrollTo(0,0)}else show("climb");
}
function climb(){
  if(!G)return climbStart();
  if(G.i>=G.list.length)return climbEnd();
  const e=G.list[G.i],d=G.a!==null,ok=G.a===e.rung;
  app.innerHTML=`<div class="top"><button class="quit" id="quit">Quit</button><span class="count">${G.i+1} of ${G.list.length}</span></div>
  <div class="ask"><h2>${esc(e.act)}</h2><p>${esc(e.when)}</p></div>
  <div class="ladder ${d?"done":""}">${[3,2,1,0].map(k=>`<button class="rung ${d&&k===e.rung?"right":d&&k===G.a?"wrong":""}" data-k="${k}" ${d?"disabled":""}><span><b>${RUNGS[k].name}</b><small>${esc(RUNGS[k].tip)}</small></span>${d&&k===e.rung?`<span class="n">Correct</span>`:d&&k===G.a?`<span class="n">You</span>`:""}</button>`).join("")}</div>
  ${d?`<div class="box" id="why" role="status"><p class="said ${ok?"ok":"no"}">${ok?"That's the one.":G.a<e.rung?"Not enough to act on.":"You need less than that."}</p>${body(e)}</div><button class="big" id="next">${G.i+1<G.list.length?"Next":"Finish"}</button>`:""}`;
  on("quit",()=>history.back());
  on("next",()=>{G.i++;G.a=null;draw();window.scrollTo(0,0)});
  if(!d)app.querySelectorAll(".rung").forEach(b=>b.onclick=()=>{G.a=+b.dataset.k;const r=G.a===e.rung;G.res.push(r);grade("sz-"+e.id,r);draw();reveal("next")});
}
function climbEnd(){
  const n=G.res.filter(Boolean).length,best=store.get("best",0),miss=G.list.filter((_,i)=>!G.res[i]);
  if(!G.saved){G.saved=true;G.nb=n>best;if(G.nb)store.set("best",n)}
  app.innerHTML=`<div class="top"><button class="quit" id="quit">Done</button></div><p class="score">${n}<small> of ${G.list.length}</small></p>
  <p class="lead">${G.nb?"New best. ":""}${miss.length?"These come up first next time.":"You got every one."}</p>${miss.map(item).join("")}
  <button class="big" id="again" style="margin-top:14px">Climb again</button>`;
  on("quit",()=>history.back());on("again",climbStart);
}

/* ---------- look it up ---------- */
function hits(){
  const w=LOOK.q.toLowerCase().split(/\s+/).filter(Boolean);
  const l=ACTIONS.filter(e=>{const h=[e.act,e.when,stdOf(e),e.need.join(" "),e.limit,e.source,e.tags||""].join(" ").toLowerCase();return(LOOK.r===null||e.rung===LOOK.r)&&w.every(x=>h.includes(x))});
  return l.length?l.map(item).join(""):`<p class="lead">Nothing matches. Try one word, like "car," "house" or "dog."</p>`;
}
function look(){
  const ch=[[null,"All"],[0,"No suspicion"],[1,"Reasonable suspicion"],[2,"Probable cause"],[3,"Warrant"],["own","Special rules"]];
  app.innerHTML=`<h1>Look It Up</h1><input class="find" id="find" type="search" placeholder="checkpoint, van, house, dog" aria-label="Search actions" autocomplete="off" value="${esc(LOOK.q)}">
  <div class="chips">${ch.map(([v,t],i)=>`<button class="chip ${LOOK.r===v?"on":""}" aria-pressed="${LOOK.r===v}" data-i="${i}">${t}</button>`).join("")}</div><div id="hits">${hits()}</div>`;
  $("find").oninput=e=>{LOOK.q=e.target.value;$("hits").innerHTML=hits()};
  app.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{LOOK.r=ch[+b.dataset.i][0];look()});
}

/* ---------- cards ---------- */
function cards(){
  const r=rec(),cats=[...new Set(CARDS.map(c=>c.cat))],missed=CARDS.filter(c=>r[c.id]&&r[c.id].miss);
  const blurb={"What Do You Need?":"Name the standard","The Basics":"What counts as a search or seizure","Outdated Rules":"Old teaching that's now wrong","Make the Call":"Short scenarios"};
  app.innerHTML=`<h1>Cards</h1><p class="lead">Ten at a time, weakest first.</p><button class="big" id="mix">Deal 10 cards</button>${missed.length?`<button class="big alt" id="miss">Go over ${missed.length} missed</button>`:""}
  <div style="margin-top:18px">${cats.map((c,i)=>`<button class="row" data-i="${i}"><span><b>${esc(c)}</b><span>${esc(blurb[c]||"")}</span></span><span>${CARDS.filter(x=>x.cat===c).length}</span></button>`).join("")}</div>
  <button class="quit foot" id="reset">Erase my progress</button>`;
  on("mix",()=>deal(CARDS));on("miss",()=>deal(missed));
  app.querySelectorAll(".row").forEach(b=>b.onclick=()=>deal(CARDS.filter(c=>c.cat===cats[+b.dataset.i])));
  on("reset",()=>{if(confirm("Erase your progress in The Ladder?")){store.set("rec",{});store.set("best",0);cards()}});
}
function fresh(c){return{open:false,a:null,o:c.choices?shuffle(c.choices.map((_,i)=>i)):c.steps?shuffle(c.steps.map((_,i)=>i)):[],p:[]}}
function deal(list){C={list:weakest(list).slice(0,10),i:0,res:[],pool:list};C.st=fresh(C.list[0]);if(scr==="drill"){draw();window.scrollTo(0,0)}else show("drill")}
function drill(){
  if(!C)return show("cards",false);
  if(C.i>=C.list.length){const n=C.res.filter(Boolean).length;
    app.innerHTML=`<div class="top"><button class="quit" id="quit">Done</button></div><p class="score">${n}<small> of ${C.list.length}</small></p><p class="lead">${n===C.list.length?"You got every one.":"Misses come back first."}</p><button class="big" id="more">Deal 10 more</button>`;
    on("quit",()=>history.back());on("more",()=>deal(C.pool));return}
  const c=C.list[C.i],s=C.st,end=ok=>{grade(c.id,ok);C.res.push(ok);C.i++;if(C.i<C.list.length)C.st=fresh(C.list[C.i]);draw();window.scrollTo(0,0)};
  const extra=`${c.flag?`<p class="note"><b>Watch out</b>${esc(c.flag)}</p>`:""}<p class="src">${esc(c.source)}</p>`;
  let h="";
  if(c.type==="flip"){const a=ACTIONS.find(e=>"sz-"+e.id===c.id);
    h=`<h2 class="q">${esc(c.front)}</h2>${a?`<p class="lead">${esc(a.when)}</p>`:""}`+(s.open?`<div class="box" id="why"><p class="ans ${c.back.length>45?"long":""}">${esc(c.back)}</p>${a?body(a):`${c.note?`<p class="lim">${esc(c.note)}</p>`:""}${extra}`}</div><div class="two" id="two"><button class="big alt" id="no">Missed it</button><button class="big" id="yes">Knew it</button></div>`:`<button class="big" id="open">Show answer</button>`)}
  else if(c.type==="order"){const full=s.p.length===c.steps.length,ok=full&&s.p.every((x,i)=>x===i);
    h=`<h2 class="q">${esc(c.q)}</h2>${s.p.map((x,i)=>`<button class="opt ${full?(x===i?"right":"wrong"):""}" data-u="${i}" ${full?"disabled":""}>${i+1}. ${esc(c.steps[x])}</button>`).join("")}${full?"":`<p class="lead">Tap the ${s.p.length?"next":"first"} one</p>${s.o.filter(x=>!s.p.includes(x)).map(x=>`<button class="opt" data-s="${x}">${esc(c.steps[x])}</button>`).join("")}`}${full?`<div class="box" id="why"><p class="said ${ok?"ok":"no"}">${ok?"That's the order.":"Not that order."}</p>${ok?"":`<p class="lim">${c.steps.map(esc).join(", then ")}.</p>`}<p class="lim">${esc(c.explain)}</p>${extra}</div><button class="big" id="next">Next</button>`:""}`;
    s.ok=ok}
  else{const d=s.a!==null;s.ok=s.a===c.answer;
    h=`${c.setup?`<p>${esc(c.setup)}</p>`:""}<h2 class="q">${esc(c.q)}</h2>${s.o.map(x=>`<button class="opt ${d&&x===c.answer?"right":d&&x===s.a?"wrong":""}" data-a="${x}" ${d?"disabled":""}>${esc(c.choices[x])}</button>`).join("")}${d?`<div class="box" id="why"><p class="said ${s.ok?"ok":"no"}">${s.ok?"Right.":"Not this one."}</p><p class="lim">${esc(c.explain)}</p>${extra}</div><button class="big" id="next">Next</button>`:""}`}
  app.innerHTML=`<div class="top"><button class="quit" id="quit">Quit</button><span class="count">${C.i+1} of ${C.list.length}</span></div>${h}`;
  on("quit",()=>history.back());on("open",()=>{s.open=true;draw();reveal("two")});on("yes",()=>end(true));on("no",()=>end(false));on("next",()=>end(s.ok));
  app.querySelectorAll("[data-a]").forEach(b=>{if(!b.disabled)b.onclick=()=>{s.a=+b.dataset.a;draw();reveal("next")}});
  app.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{s.p.push(+b.dataset.s);draw();reveal("next")});
  app.querySelectorAll("[data-u]").forEach(b=>{if(!b.disabled)b.onclick=()=>{s.p.splice(+b.dataset.u,1);draw()}});
}
history.replaceState({s:"home"},"");draw();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
