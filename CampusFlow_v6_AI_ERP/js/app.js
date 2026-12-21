const STORE_KEY="cf6_v1",AUTH_KEY="cf6_auth",THEME_KEY="cf6_theme";
const SEED={
  students:[
    {id:"s1",regNo:"REG2026-101",rollNo:"CS-01",name:"Aarav Sharma",course:"B.Tech CSE",cgpa:8.85,attended:36,total:40,feeTotal:110000,feePaid:110000},
    {id:"s2",regNo:"REG2026-102",rollNo:"BC-14",name:"Priya Verma",course:"BCA",cgpa:9.4,attended:38,total:40,feeTotal:85000,feePaid:85000},
    {id:"s3",regNo:"REG2026-103",rollNo:"AI-07",name:"Rohan Patel",course:"B.Tech AI",cgpa:7.4,attended:23,total:38,feeTotal:115000,feePaid:80000},
    {id:"s4",regNo:"REG2026-104",rollNo:"CS-19",name:"Ananya Singh",course:"B.Tech CSE",cgpa:9.15,attended:34,total:38,feeTotal:110000,feePaid:98000}
  ],
  courses:[
    {code:"CS301",title:"DSA",credits:4,seats:60,enrolled:48},
    {code:"AI102",title:"ML",credits:4,seats:60,enrolled:54},
    {code:"CL401",title:"Cloud",credits:3,seats:45,enrolled:39}
  ],
  ledger:[{id:"tx1",regNo:"REG2026-104",name:"Ananya Singh",amount:98000,note:"NEFT"}],
  notices:[{id:"n1",title:"Lab Freeze",body:"Submissions close Friday 5 PM."}],
  chat:[{role:"ai",text:"CampusFlow v6 AI Copilot ready. Try 'at risk students', 'pending fees', 'simulate 9.2', or 'notice Exam Monday'.",actions:[{label:"Students",view:"students"},{label:"Ledger",view:"ledger"}]}],
  audit:[{time:new Date().toLocaleString("en-IN"),msg:"v6 AI ERP initialized."}],
  snapshot:null
};
let state=loadState(),viewMode="cards",lookupReg="REG2026-101";
function loadState(){try{const r=localStorage.getItem(STORE_KEY);if(!r){localStorage.setItem(STORE_KEY,JSON.stringify(SEED));return structuredClone(SEED);}return JSON.parse(r);}catch{return structuredClone(SEED);}}
function saveState(){localStorage.setItem(STORE_KEY,JSON.stringify(state));}
const esc=v=>String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const attPct=s=>s.total>0?Math.min(100,Math.round(s.attended/s.total*100)):0;
const riskScore=s=>Math.min(100,Math.round(Math.max(0,75-attPct(s))*1.4+Math.max(0,7.5-Number(s.cgpa||0))*12+(s.feeTotal>0?Math.max(0,(s.feeTotal-s.feePaid)/s.feeTotal)*25:0)));
const riskTier=sc=>sc>=60?"HIGH":sc>=30?"MEDIUM":"LOW";
function audit(msg){state.audit.unshift({time:new Date().toLocaleString("en-IN"),msg});saveState();}

function syncAuth(){const ok=localStorage.getItem(AUTH_KEY)==="1";document.getElementById("loginScreen").classList.toggle("hidden",ok);document.getElementById("erpApp").classList.toggle("hidden",!ok);}
document.getElementById("loginForm").addEventListener("submit",e=>{e.preventDefault();localStorage.setItem(AUTH_KEY,"1");syncAuth();renderAll();});
document.getElementById("demoLoginBtn").addEventListener("click",()=>{localStorage.setItem(AUTH_KEY,"1");syncAuth();renderAll();});
document.getElementById("logoutBtn").addEventListener("click",()=>{localStorage.removeItem(AUTH_KEY);syncAuth();});
function applyTheme(t){document.documentElement.setAttribute("data-theme",t);localStorage.setItem(THEME_KEY,t);}
document.getElementById("themeBtn").addEventListener("click",()=>applyTheme((document.documentElement.getAttribute("data-theme")||"dark")==="dark"?"light":"dark"));
applyTheme(localStorage.getItem(THEME_KEY)||"dark");

document.getElementById("snapshotBtn").addEventListener("click",()=>{state.snapshot=structuredClone({students:state.students,courses:state.courses,ledger:state.ledger,notices:state.notices});audit("Snapshot saved.");renderAll();});
document.getElementById("rollbackBtn").addEventListener("click",()=>{if(!state.snapshot)return alert("No snapshot.");Object.assign(state,structuredClone(state.snapshot));audit("Rolled back.");renderAll();});

const META={command:["Command Center","AI telemetry."],copilot:["AI Copilot","Ask anything."],students:["Students & Risk","Risk tiers."],courses:["Course Catalog","Seats & credits."],intelligence:["Lookup & Compare","Deltas."],attendance:["Bulk Attendance","Commit session."],ledger:["Fee Ledger","Payments."],calculator:["CGPA Simulator","Target SGPA."],notices:["Noticeboard","Broadcasts."],audit:["Audit & Snapshots","History."]};
function switchView(v){document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===v));document.querySelectorAll(".view").forEach(s=>s.classList.toggle("hidden",s.id!=="view-"+v));document.getElementById("viewTitle").textContent=META[v][0];document.getElementById("viewSubtitle").textContent=META[v][1];}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));

function askCopilot(prompt){
  const q=prompt.trim(),ql=q.toLowerCase();
  state.chat.push({role:"user",text:q});
  let reply="",actions=[];
  if(ql.startsWith("notice ")){const b=q.slice(7).trim();state.notices.unshift({id:"n-"+Date.now(),title:"AI Broadcast",body:b});audit("Notice: "+b);reply="Published: "+b;actions=[{label:"Notices",view:"notices"}];}
  else if(ql.includes("risk")||ql.includes("att")){const r=state.students.filter(s=>riskScore(s)>=30||attPct(s)<75);reply=r.length?"Flagged: "+r.map(s=>`${s.name} (Risk ${riskScore(s)}, ${attPct(s)}%)`).join(", "):"No at-risk students.";actions=[{label:"Students",view:"students"}];}
  else if(ql.includes("fee")||ql.includes("due")){const d=state.students.map(s=>({s,due:Math.max(0,s.feeTotal-s.feePaid)})).filter(x=>x.due>0);reply="Pending: "+d.map(x=>`${x.s.name} INR ${x.due}`).join(", ");actions=[{label:"Ledger",view:"ledger"}];}
  else if(ql.includes("sim")||ql.includes("cgpa")){const m=q.match(/(\d+(\.\d+)?)/);const t=m?Math.min(10,Number(m[1])):9;const avg=state.students.reduce((a,s)=>a+s.cgpa,0)/Math.max(1,state.students.length);const req=(t*102-avg*80)/22;reply=`Target ${t.toFixed(2)} needs ~${Math.max(0,req).toFixed(2)} SGPA next sem.`;}
  else if(ql.includes("top")){const top=[...state.students].sort((a,b)=>b.cgpa-a.cgpa).slice(0,3);reply="Toppers: "+top.map((s,i)=>`#${i+1} ${s.name} (${s.cgpa})`).join(", ");}
  else{const avg=state.students.reduce((a,s)=>a+s.cgpa,0)/Math.max(1,state.students.length);reply=`${state.students.length} students, avg CGPA ${avg.toFixed(2)}.`;}
  state.chat.push({role:"ai",text:reply,actions});saveState();renderChat();renderAll();
}
function renderChat(){
  const html=state.chat.map(m=>`<div class="msg ${m.role==="user"?"msg-user":"msg-ai"}"><div>${esc(m.text)}</div>${(m.actions||[]).length?`<div class="msg-actions">${m.actions.map(a=>`<button class="chip" data-jump="${esc(a.view)}">${esc(a.label)}</button>`).join("")}</div>`:""}</div>`).join("");
  document.getElementById("chatMessages").innerHTML=html;document.getElementById("drawerMessages").innerHTML=html;
  document.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>{switchView(b.dataset.jump);document.getElementById("copilotDrawer").classList.add("hidden");}));
}
document.getElementById("chatForm").addEventListener("submit",e=>{e.preventDefault();const i=document.getElementById("chatInput");askCopilot(i.value);i.value="";});
document.getElementById("drawerForm").addEventListener("submit",e=>{e.preventDefault();const i=document.getElementById("drawerInput");askCopilot(i.value);i.value="";});
document.querySelectorAll(".chip[data-prompt]").forEach(c=>c.addEventListener("click",()=>askCopilot(c.dataset.prompt)));
document.getElementById("clearChatBtn").addEventListener("click",()=>{state.chat=[];saveState();renderChat();});
document.getElementById("toggleDrawerBtn").addEventListener("click",()=>{document.getElementById("copilotDrawer").classList.toggle("hidden");renderChat();});
document.getElementById("closeDrawerBtn").addEventListener("click",()=>document.getElementById("copilotDrawer").classList.add("hidden"));
document.getElementById("briefToCopilotBtn").addEventListener("click",()=>{switchView("copilot");askCopilot("Summarize cohort health");});

const paletteModal=document.getElementById("paletteModal"),paletteSearch=document.getElementById("paletteSearch");
function openPalette(){paletteModal.classList.remove("hidden");paletteSearch.value="";renderPalette("");paletteSearch.focus();}
function closePalette(){paletteModal.classList.add("hidden");}
function renderPalette(q){
  const ql=q.trim().toLowerCase();
  const items=[...Object.keys(META).map(k=>({label:"Go: "+META[k][0],run:()=>switchView(k)})),...state.students.map(s=>({label:`${s.name} (${s.regNo})`,run:()=>{lookupReg=s.regNo;switchView("intelligence");renderIntelligence();}}))].filter(x=>!ql||x.label.toLowerCase().includes(ql));
  document.getElementById("paletteResults").innerHTML=items.slice(0,8).map((it,i)=>`<button class="row-item" style="width:100%;border:none;color:var(--text);cursor:pointer;" data-pidx="${i}">${esc(it.label)}</button>`).join("");
  document.querySelectorAll("[data-pidx]").forEach(b=>b.addEventListener("click",()=>{items[Number(b.dataset.pidx)].run();closePalette();}));
}
paletteSearch.addEventListener("input",()=>renderPalette(paletteSearch.value));
document.getElementById("openPaletteBtn").addEventListener("click",openPalette);
document.querySelectorAll('[data-close="palette"]').forEach(el=>el.addEventListener("click",closePalette));
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openPalette();}});

function renderQuadrant(){
  const w=500,h=210,p=32;
  const dots=state.students.map(s=>{const x=p+(attPct(s)/100)*(w-p*2),y=h-p-(Math.min(10,s.cgpa)/10)*(h-p*2),sc=riskScore(s),fill=sc>=60?"#f87171":sc>=30?"#fbbf24":"#34d399";return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${fill}" /><text x="${x.toFixed(1)}" y="${(y-10).toFixed(1)}" text-anchor="middle" font-size="10" fill="currentColor">${esc(s.name.split(" ")[0])}</text>`;}).join("");
  document.getElementById("quadrantChart").innerHTML=`<svg class="svg-box" viewBox="0 0 ${w} ${h}"><rect x="${p}" y="${p}" width="${w-p*2}" height="${h-p*2}" fill="none" stroke="currentColor" opacity=".2" />${dots}</svg>`;
}
function renderCourseFinance(){
  const m=new Map();state.students.forEach(s=>{const c=m.get(s.course)||{paid:0,due:0};c.paid+=s.feePaid;c.due+=Math.max(0,s.feeTotal-s.feePaid);m.set(s.course,c);});
  const rows=[...m.entries()],maxV=Math.max(1,...rows.map(([,v])=>v.paid+v.due));
  document.getElementById("courseFinanceChart").innerHTML=rows.map(([k,v])=>`<div class="row-item"><strong>${esc(k)}</strong><span>Paid ${v.paid} | Due ${v.due} (${Math.round(v.paid/maxV*100)}%)</span></div>`).join("");
}
function renderCommand(){
  const due=state.students.reduce((a,s)=>a+Math.max(0,s.feeTotal-s.feePaid),0);
  const scored=state.students.map(s=>({s,sc:riskScore(s)})).sort((a,b)=>b.sc-a.sc);
  const avgC=state.students.reduce((a,s)=>a+s.cgpa,0)/Math.max(1,state.students.length);
  const avgA=state.students.reduce((a,s)=>a+attPct(s),0)/Math.max(1,state.students.length);
  const health=Math.max(0,Math.round(100-(scored.reduce((a,x)=>a+x.sc,0)/Math.max(1,scored.length))));
  document.getElementById("kpiStudents").textContent=state.students.length;
  document.getElementById("kpiHighRisk").textContent="High Risk: "+scored.filter(x=>x.sc>=60).length;
  document.getElementById("kpiCgpa").textContent=avgC.toFixed(2);
  document.getElementById("kpiAtt").textContent="Avg Att: "+Math.round(avgA)+"%";
  document.getElementById("kpiDues").textContent="INR "+due.toLocaleString("en-IN");
  document.getElementById("kpiCourses").textContent="Courses: "+state.courses.length;
  document.getElementById("kpiHealth").textContent=health+"%";
  document.getElementById("kpiSnapshot").textContent="Snapshot: "+(state.snapshot?"Ready":"None");
  document.getElementById("aiBriefList").innerHTML=[`Low attendance count: ${state.students.filter(s=>attPct(s)<75).length}`,`Pending dues: INR ${due.toLocaleString("en-IN")}`].map(x=>`<div class="row-item"><span>${esc(x)}</span><span class="tag">AI</span></div>`).join("");
  renderQuadrant();renderCourseFinance();
  document.getElementById("riskQueue").innerHTML=scored.slice(0,4).map(({s,sc})=>`<div class="row-item"><span><strong>${esc(s.name)}</strong> (${attPct(s)}%)</span><span class="pill ${sc>=60?"pill-high":sc>=30?"pill-med":"pill-low"}">Risk ${sc}</span></div>`).join("");
  document.getElementById("pinnedNotices").innerHTML=state.notices.slice(0,3).map(n=>`<div class="row-item"><div><strong>${esc(n.title)}</strong><div class="muted">${esc(n.body)}</div></div><span class="tag">PIN</span></div>`).join("");
}
function renderStudents(){
  const q=document.getElementById("studentSearch").value.trim().toLowerCase(),rf=document.getElementById("riskFilter").value;
  const list=state.students.filter(s=>(!q||`${s.name} ${s.regNo} ${s.course}`.toLowerCase().includes(q))&&(rf==="ALL"||riskTier(riskScore(s))===rf));
  document.getElementById("studentsCards").classList.toggle("hidden",viewMode!=="cards");
  document.getElementById("studentsTableWrap").classList.toggle("hidden",viewMode!=="table");
  document.getElementById("studentsCards").innerHTML=list.map(s=>{const sc=riskScore(s);return `<article class="st-card"><strong>${esc(s.name)}</strong><div class="muted">${esc(s.regNo)} · ${esc(s.course)}</div><div class="inline-gap"><span class="tag">CGPA ${s.cgpa}</span><span class="tag">Att ${attPct(s)}%</span><span class="pill ${sc>=60?"pill-high":sc>=30?"pill-med":"pill-low"}">Risk ${sc}</span></div><div class="inline-gap"><button class="btn btn-ghost" data-edit="${esc(s.id)}">Edit</button><button class="btn btn-danger" data-del="${esc(s.id)}">Del</button></div></article>`;}).join("");
  document.getElementById("studentsTableBody").innerHTML=list.map(s=>`<tr><td>${esc(s.regNo)}</td><td>${esc(s.name)}</td><td>${esc(s.course)}</td><td>${s.cgpa}</td><td>${attPct(s)}%</td><td>${riskScore(s)}</td><td>${Math.max(0,s.feeTotal-s.feePaid)}</td><td><button class="btn btn-ghost" data-edit="${esc(s.id)}">Edit</button></td></tr>`).join("");
}
function renderCourses(){document.getElementById("coursesGrid").innerHTML=state.courses.map(c=>`<article class="st-card"><strong>${esc(c.code)} · ${esc(c.title)}</strong><div class="muted">${c.credits} cr · ${c.enrolled}/${c.seats}</div></article>`).join("");}
function renderIntelligence(){
  const opts=state.students.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
  const a=document.getElementById("cmpA"),b=document.getElementById("cmpB");a.innerHTML=opts;b.innerHTML=opts;if(state.students.length>1)b.selectedIndex=1;
  const st=state.students.find(s=>s.regNo.toLowerCase()===lookupReg.toLowerCase());
  document.getElementById("lookupPanel").innerHTML=st?`<div class="row-item"><strong>${esc(st.name)}</strong><span>CGPA ${st.cgpa} · Att ${attPct(st)}%</span></div>`:`<p class="muted">No match.</p>`;
}
function renderAttendance(){document.getElementById("attBody").innerHTML=state.students.map(s=>`<tr><td>${esc(s.regNo)}</td><td>${esc(s.name)}</td><td>${attPct(s)}%</td><td><select class="input att-sel" data-id="${esc(s.id)}"><option value="P">Present</option><option value="OD">OD</option><option value="A">Absent</option></select></td></tr>`).join("");}
function renderLedger(){document.getElementById("ledgerStudent").innerHTML=state.students.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");document.getElementById("ledgerList").innerHTML=state.ledger.map(t=>`<div class="row-item"><strong>${esc(t.name)}</strong><span>+${t.amount} (${esc(t.note)})</span></div>`).join("");}
function renderNotices(){document.getElementById("noticesList").innerHTML=state.notices.map(n=>`<div class="row-item"><div><strong>${esc(n.title)}</strong><div class="muted">${esc(n.body)}</div></div></div>`).join("");}
function renderAudit(){document.getElementById("auditList").innerHTML=state.audit.map(a=>`<div class="row-item"><span>${esc(a.msg)}</span><span class="muted">${esc(a.time)}</span></div>`).join("");}
function renderAll(){renderCommand();renderChat();renderStudents();renderCourses();renderIntelligence();renderAttendance();renderLedger();renderNotices();renderAudit();}

document.getElementById("modeCards").addEventListener("click",()=>{viewMode="cards";renderStudents();});
document.getElementById("modeTable").addEventListener("click",()=>{viewMode="table";renderStudents();});
["studentSearch","riskFilter"].forEach(id=>document.getElementById(id).addEventListener("input",renderStudents));
document.getElementById("courseForm").addEventListener("submit",e=>{e.preventDefault();state.courses.unshift({code:courseCode.value,title:courseTitle.value,credits:+courseCredits.value,seats:+courseSeats.value,enrolled:0});audit("Course added.");saveState();e.target.reset();renderAll();});
document.getElementById("lookupBtn").addEventListener("click",()=>{lookupReg=lookupInput.value.trim();renderIntelligence();});
document.getElementById("cmpBtn").addEventListener("click",()=>{const a=state.students.find(s=>s.id===cmpA.value),b=state.students.find(s=>s.id===cmpB.value);if(a&&b)cmpPanel.innerHTML=`<div class="row-item"><strong>${esc(a.name)} vs ${esc(b.name)}</strong><span>dCGPA ${(a.cgpa-b.cgpa).toFixed(2)} · dAtt ${attPct(a)-attPct(b)}%</span></div>`;});
document.getElementById("allPresentBtn").addEventListener("click",()=>document.querySelectorAll(".att-sel").forEach(s=>s.value="P"));
document.getElementById("commitAttBtn").addEventListener("click",()=>{document.querySelectorAll(".att-sel").forEach(sel=>{const s=state.students.find(x=>x.id===sel.dataset.id);if(s){s.total++;if(sel.value!=="A")s.attended++;}});audit("Attendance committed.");saveState();renderAll();});
document.getElementById("ledgerForm").addEventListener("submit",e=>{e.preventDefault();const s=state.students.find(x=>x.id===ledgerStudent.value),amt=+ledgerAmount.value;if(s&&amt>0){s.feePaid=Math.min(s.feeTotal,s.feePaid+amt);state.ledger.unshift({id:"tx-"+Date.now(),regNo:s.regNo,name:s.name,amount:amt,note:ledgerNote.value||"UPI"});audit("Fee posted.");saveState();e.target.reset();renderAll();}});
document.getElementById("simRunBtn").addEventListener("click",()=>{const req=(+simTarget.value*(+simDone.value+ +simNext.value)- +simCur.value* +simDone.value)/ +simNext.value;simOut.classList.remove("hidden");simOut.textContent="Required SGPA: "+Math.max(0,req).toFixed(2);});
document.getElementById("noticeForm").addEventListener("submit",e=>{e.preventDefault();state.notices.unshift({id:"n-"+Date.now(),title:noticeTitle.value,body:noticeBody.value});audit("Notice posted.");saveState();e.target.reset();renderAll();});
document.getElementById("clearAuditBtn").addEventListener("click",()=>{state.audit=[];saveState();renderAudit();});

const stModal=document.getElementById("studentModal");
function openStudentModal(s=null){stId.value=s?s.id:"";stReg.value=s?s.regNo:"";stRoll.value=s?s.rollNo:"";stName.value=s?s.name:"";stCourse.value=s?s.course:"B.Tech CSE";stCgpa.value=s?s.cgpa:8.5;stAtt.value=s?s.attended:34;stTot.value=s?s.total:40;stFeeTotal.value=s?s.feeTotal:95000;stFeePaid.value=s?s.feePaid:95000;stModal.classList.remove("hidden");}
document.getElementById("addStudentBtn").addEventListener("click",()=>openStudentModal());
document.getElementById("closeStudentModal").addEventListener("click",()=>stModal.classList.add("hidden"));
document.getElementById("cancelStudentModal").addEventListener("click",()=>stModal.classList.add("hidden"));
document.querySelectorAll('[data-close="student"]').forEach(el=>el.addEventListener("click",()=>stModal.classList.add("hidden")));
document.getElementById("studentForm").addEventListener("submit",e=>{e.preventDefault();const rec={regNo:stReg.value,rollNo:stRoll.value,name:stName.value,course:stCourse.value,cgpa:+stCgpa.value,attended:+stAtt.value,total:+stTot.value,feeTotal:+stFeeTotal.value,feePaid:+stFeePaid.value};if(stId.value)state.students=state.students.map(s=>s.id===stId.value?{...s,...rec}:s);else state.students.unshift({id:"s-"+Date.now(),...rec});audit("Student saved.");saveState();stModal.classList.add("hidden");renderAll();});
document.getElementById("view-students").addEventListener("click",e=>{const ed=e.target.closest("[data-edit]"),dl=e.target.closest("[data-del]");if(ed)openStudentModal(state.students.find(s=>s.id===ed.dataset.edit));if(dl&&confirm("Delete?")){state.students=state.students.filter(s=>s.id!==dl.dataset.del);audit("Student deleted.");saveState();renderAll();}});
document.getElementById("backupBtn").addEventListener("click",()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.download="campusflow_v6.json";a.click();});
document.getElementById("restoreInput").addEventListener("change",e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{state=JSON.parse(String(r.result));saveState();renderAll();};r.readAsText(f);});
document.getElementById("csvBtn").addEventListener("click",()=>{const rows=[["RegNo","Name","Course","CGPA","Att%","Risk","Due"]];state.students.forEach(s=>rows.push([s.regNo,s.name,s.course,s.cgpa,attPct(s),riskScore(s),Math.max(0,s.feeTotal-s.feePaid)]));const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"}));a.download="campusflow_v6.csv";a.click();});

syncAuth();renderAll();
