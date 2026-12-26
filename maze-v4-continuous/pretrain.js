"use strict";
(() => {
const data=learning;
const goals=experiment.rows.map(r=>({name:r.goal,reward:r.reward,id:100*experiment.goals[r.goal][0]+experiment.goals[r.goal][1]}));
const cells=Array.from({length:256},(_,i)=>100*(1+(i>>4))+1+i%16);
const centers=cells.filter(s=>!goals.some(g=>g.id===s));
const actors=["gaussian","flow"], names=["Gaussian","Flow Matching"];
const iq={
 cell:411,highlight:false,mode:"actor",actor:0,velocity:0,iql:200000,bc:100000,
 tau:data.taus.indexOf("0.9"),beta:data.betas.indexOf("3.0")
};
let en=false, view="maze";
const all=s=>Array.from(document.querySelectorAll(s));
const pressed=(el,on)=>el.setAttribute("aria-pressed",String(on));
const num=x=>x.toLocaleString("en-US");
const set=(id,value)=>$(id).textContent=value;
const html=(id,value)=>$(id).innerHTML=value;
const byQ=()=>iq.mode==="q", moving=()=>iq.mode==="move";
const key=(a=iq.actor,tau=iq.tau,beta=iq.beta)=> (view==="bc"?"bc":"iql-"+data.taus[tau]+"-"+data.betas[beta])+"-"+actors[a];
const criticKey=()=>"q-"+data.taus[iq.tau];
const actorStep=()=>Math.max(0,iq[view]/1000-(view==="bc"?0:100));
const qStep=()=>Math.min(100,iq.iql/1000);
const summary=(name,step=actorStep())=>data.series[name][step-data.first];

const t=(ko,english)=>en?english:ko;
const fmt=x=>x.toFixed(2);
const percent=p=>p===0?"0%":Math.abs(p-1)<1e-12?"100%":p<.0001?"<0.01%":p>.99995?">99.99%":(p*100).toFixed(2)+"%";
const arrows=["↑","→","↓","←"], offsets=[1,100,-1,-100];
// Coordinates are encoded as 100*x+y, with y increasing upward.
const passages=new Set(data.edges.flatMap(([a,b])=>[a*2000+b,b*2000+a]));
const canMove=(a,b)=>passages.has(a*2000+b);
const branches={1112:"A/B",411:"C/D",504:"E/F",1205:"G/H"};
const marks={808:"S",get 112(){return t("D 분기","D fork")}};
const coords=id=>"("+Math.floor(id/100)+", "+id%100+")";
const title=i=>goals[i].name.length===1?goals[i].name:t({UN:"북쪽",UE:"동쪽",US:"남쪽",UW:"서쪽"},{UN:"North",UE:"East",US:"South",UW:"West"})[goals[i].name];
const symbols={map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
training:'<path d="M3 19h18M4 15l5-6 4 3 7-8m-5 0h5v5"/>',
weight:'<path d="M3 18h18M6 13V9m6 4V4m6 9v-2" stroke-width="3"/>',
compare:'<path d="M5 19v-9m7 9V4m7 15v-6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.4"/>',
play:'<path d="M6 4l13 8-13 8z" fill="currentColor" stroke="none"/>',pause:'<path d="M9 5v14m6-14v14" stroke-width="4"/>',
move:'<path d="M12 21V3m-4 4 4-4 4 4M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4m1 5 4 4 4-4"/>'};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[k]+'</svg>';
const shape=r=>r===40?"M0-14 15 12H-15Z":"M0-17 5-5 18-5 8 3 11 16 0 9-11 16-8 3-18-5-5-5Z";
const badge=r=>'<svg class="icon" aria-hidden="true" viewBox="-20 -20 40 40"><path d="'+shape(r)+'" fill="var(--r'+r+')"/></svg>';
const X=s=>45+(Math.floor(s/100)-1)*33, Y=s=>30+(16-s%100)*33;
const point=s=>X(s)+","+Y(s);
const isGoal=s=>goals.findIndex(g=>g.id===s);
const label=s=>((isGoal(s)>=0?title(isGoal(s)):branches[s]||marks[s]||"")+" "+coords(s)).trim();
const mapText=(x,y,str,size,color,weight=500,align="middle")=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+align+'" dominant-baseline="central" fill="'+color+'" font-weight="'+weight+'">'+str+'</text>';
function mazeBase(current){
 const pieces=[],symbols=[],walls=[];
 for(let i=1;i<=16;i++){
   pieces.push(mapText(14,Y(100+i),i,12.8,"#62748a"),mapText(X(i*100+1),562,i,12.8,"#62748a"));
 }
 for(const s of cells){
    const x=X(s),y=Y(s),g=isGoal(s),r=g<0?0:goals[g].reward;
    const junction=branches[s]||s===112;
    const fill=s===808?"#d6e8ff":r===80?"#f1f6ff":r===160?"#e3f8ee":r===40?"#fff0f1":"#fff";
    const events=t("칸 정보","Inspect");
    const attrs=' data-id="'+s+'" aria-label="'+events+' '+label(s)+(r?", +"+r:"")+'"';
    const stroke=junction?"#598bea":"none";
    pieces.push('<g class="tile'+(s===current?' current':'')+'" role="button"'+attrs+'><rect x="'+(x-16.5)+'" y="'+(y-16.5)+'" width="33.05" height="33.05" fill="'+fill+'"/>'+(stroke==="none"?'':'<rect x="'+(x-13.2)+'" y="'+(y-13.2)+'" width="26.4" height="26.4" rx="4" fill="none" stroke="'+stroke+'" stroke-width="'+1.2+'"/>')+'</g>');
    const l=x-16.5,b=y+16.5;
    if(s<200)walls.push('M'+l+' '+b+'v-33');
    if(s%100===16)walls.push('M'+l+' '+(b-33)+'h33');
    if(!canMove(s,s+100))walls.push('M'+(l+33)+' '+b+'v-33');
    if(!canMove(s,s-1))walls.push('M'+l+' '+b+'h33');
    if(g>=0){
       symbols.push('<path transform="translate('+x+' '+y+') scale(.86)" d="'+shape(r)+'" fill="var(--r'+r+')" stroke="white" stroke-width="1.25" stroke-linejoin="round"/>');
       if(r!==40)symbols.push(mapText(x,y+1,goals[g].name,11.5,"white",750));
    }
 }
 pieces.push('<path class="walls" d="'+walls.join("")+'" fill="none" stroke="#263b50" stroke-linecap="round" stroke-width="3.45" pointer-events="none"/>');
 return {pieces:pieces.join(""),symbols:symbols.join("")};
}
const iqGreen=[[205,235,199],[119,197,116],[36,140,71],[0,70,36]];
const iqPurple=[[231,222,251],[187,156,236],[150,104,211],[93,45,159]];
function iqArrowColor(value,byQ){
 const colors=byQ?iqPurple:moving()?[[204,227,253],[119,173,248],[52,111,209],[10,56,134]]:iqGreen;
 const t=3*Math.max(0,Math.min(1,byQ?(value-60)/20:value));
 const i=Math.min(2,Math.floor(t));
 const rgb=colors[i].map((c,k)=>Math.round(c+(t-i)*(colors[i+1][k]-c)));
 return "rgb("+rgb.join(",")+")";
}
function iqLayout(){
 const board=$("iqBoard"),svg=board.querySelector("svg"),focus=$("iqFocus");
 if(!iq.highlight){
  svg.setAttribute("viewBox","0 0 570 592");
  return;
 }
 const w=board.clientWidth,h=board.clientHeight;
 if(!w||!h)return;
 const x=X(iq.cell),y=Y(iq.cell);
 const rx=focus.offsetWidth/2+8,ry=focus.offsetHeight/2+8;
 const k=Math.min(w/570,h/592,(w-rx)/Math.max(x,570-x),(h-ry)/Math.max(y,592-y));
 const cx=Math.max(rx,Math.min(w-rx,w/2+(x-285)*k));
 const cy=Math.max(ry,Math.min(h-ry,h/2+(y-296)*k));
 svg.setAttribute("viewBox",[x-cx/k,y-cy/k,w/k,h/k].join(" "));
 focus.style.left=cx+"px";
 focus.style.top=cy+"px";
}


// The page also works from a local file URL. Load only the selected run and tau.
const cache=new Map(), pending=new Map();
window.receiveMaze=async (id,b64)=>{
 const {resolve,reject}=pending.get(id);
 try {
  const bytes=Uint8Array.from(atob(b64),x=>x.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer=await new Response(stream).arrayBuffer();
  const n=101-data.first;
  let asset;
  if(id.startsWith("q-")){
   asset=new Float32Array(buffer);
   if(asset.length!==101*5*243*5)throw Error(id);
  }else if(id.startsWith("paths-")){
   asset=new Int16Array(buffer);
   if(asset.length!==n*30*321)throw Error(id);
  }else{
   const size=101*5*243*4;
   asset={pi:new Uint16Array(buffer,0,size),moves:new Uint16Array(buffer,2*size)};
   if(asset.moves.length!==n*256*5)throw Error(id);
  }
  cache.set(id,asset);
  resolve();
 }catch(e){reject(e)}
};
function need(id){
 if(cache.has(id))return Promise.resolve();
 if(pending.has(id))return pending.get(id).promise;
 const script=document.createElement("script");
 script.src="timeline/"+id+".js";
 const promise=new Promise((resolve,reject)=>{
  pending.set(id,{resolve,reject});
  script.onerror=()=>reject(Error(script.src));
 }).finally(()=>{pending.delete(id);script.remove()});
 pending.get(id).promise=promise;
 document.head.append(script);
 return promise;
}
// Reuse the demonstration maze, including its goal symbols and the D junction.
function makeComparison(){
 const template=$("board").cloneNode(true);
 template.querySelector("#cursor").remove();
 template.querySelector("#others").remove();
 template.querySelectorAll("[data-goal]").forEach(el=>el.removeAttribute("data-goal"));
 const track=template.querySelector("#track");
 track.removeAttribute("id");
 track.setAttribute("class","eval-paths");
 actors.forEach((actor,i)=>{
  const panel=document.createElement("div"),map=template.cloneNode(true);
  panel.innerHTML='<h3><span class="actor-name '+actor+'">'+names[i]+'</span><span>Return <b id="result-'+actor+'"></b></span></h3>';
  map.id="map-"+actor;
  panel.append(map);
  $("policy-maps").append(panel);
 });
 for(const field of ["tau","beta"]){
  const values=field==="tau"?data.taus:data.betas;
  values.forEach(v=>$(field).add(new Option(Number(v),v)));
  $(field).onchange=()=>choose(field,$(field).selectedIndex);
 }
}
function samplePaths(a,overlay=false){
 const xy=cache.get("paths-"+key(a));
 const color=overlay?"#df6808":colors[a];
 const scale=overlay ? .33 : .4;
 const [cx,cy]=overlay?[X(808),Y(808)]:pos(start);
 let paths="";
 for(let i=0;i<30;i++){
  const offset=((actorStep()-data.first)*30+i)*321;
  const coords=[];
  for(let j=0;j<xy[offset];j++){
   const k=offset+1+2*j;
   coords.push([(cx+scale*xy[k]).toFixed(2),(cy-scale*xy[k+1]).toFixed(2)]);
  }
  paths+=line(coords,color,overlay?1.45:3.4,overlay?'opacity=".53"':'opacity=".36"');
 }
 return paths;
}
function drawComparison(){
 const step=actorStep()*1000;
 $("compareStep").value=step;
 set("compareTotal",num(step));
 actors.forEach((actor,i)=>{
  const map=$("map-"+actor);
  map.setAttribute("aria-label",view.toUpperCase()+" · "+names[i]+" · "+num(step)+t("회 · 시드 0의 첫 30회 주행"," updates · first 30 episodes of seed 0"));
  map.querySelector(".eval-paths").innerHTML=samplePaths(i);
  set("result-"+actor,fmt(summary(key(i))[0]));
 });
}

// Force directions and first exits have different denominators.
// Every goal occupies a cell, but no policy is queried at a goal center.
function readCells(){
 const {pi,moves}=cache.get(key());
 const critic=view==="iql"?cache.get(criticKey()):null;
 const time=actorStep(),out=new Map();
 centers.forEach((id,i)=>{
  const j=((time*5+iq.velocity)*243+i)*4;
  const k=((qStep()*5+iq.velocity)*243+i)*5;
  const z=((time-data.first)*256+cells.indexOf(id))*5;
  const p=Array.from(pi.subarray(j,j+4),v=>v/5120);
  const count=Array.from(moves.subarray(z,z+5));
  const visits=count.reduce((a,b)=>a+b,0);
  const exit=count.slice(0,4).map(x=>visits?x/visits:null);
  const q=critic?Array.from(critic.subarray(k,k+4)):null;
  const row=byQ()?q:moving()?exit:p;
  const max=Math.max(...row);
  const best=moving()&&!max?-1:row.indexOf(max);
  const shown=row.map(x=>x!==null&&x>=(byQ()?max-1:.1));
  out.set(id,{p,count,visits,exit,q,v:critic?.[k+4],row,best,shown});
 });
 return out;
}

function glyph(id,d,stats){
 return d.row.map((value,a)=>{
  if(!d.shown[a])return "";
  const dest=id+offsets[a],wall=!canMove(id,dest);
  const opposing=!wall&&stats.get(dest)?.shown[(a+2)%4];
  const tip=33*(wall ? .381 : opposing ? .454 : .5),base=.407*tip,half=.193*33*(wall ? .84 : 1);
  const color=iqArrowColor(value,byQ());
  return '<g data-action="'+a+'" transform="rotate('+(a*90-90)+')">'+
   '<path d="M0 0H'+(base+.4)+'" stroke="'+color+'" stroke-width="1.551"/>'+
   '<path d="M'+tip+' 0L'+base+' '+(-half)+'V'+half+'Z" fill="'+color+'"/></g>';
 }).join("");
}
const probability=p=>p===null?"—":percent(p);
let baseKey="";
function drawBoard(stats){
 const board=$("iqBoard"),svg=board.querySelector("svg"),focus=$("iqFocus"),s=iq.cell;
 const d=stats.get(s);
 $("iqPanels").classList.toggle("q-arrows",byQ());
 $("iqPanels").classList.toggle("moving",moving());
 pressed($("iqActorArrows"),iq.mode==="actor");
 pressed($("iqMoves"),moving());
 pressed($("iqQArrows"),byQ());
 // Keep the 256 wall and cell elements in place when scrubbing.
 if(baseKey!==s+"-"+en){
  const {pieces,symbols}=mazeBase(s);
  svg.innerHTML=pieces+'<g class="sample">'+symbols+'<g id="arrows"></g><g id="policyPaths"></g></g>';
  baseKey=s+"-"+en;
 }
 html("arrows",centers.map(id=>{
  const cell=stats.get(id);
  return '<g class="iq-arrow" data-source="'+id+'" data-mode="'+cell.best+'" transform="translate('+point(id)+')">'+glyph(id,cell,stats)+'</g>';
 }).join(""));
 html("policyPaths",$("trace").checked?samplePaths(iq.actor,true):"");
 svg.setAttribute("aria-label",t("상태별 정책 · 선택한 칸 ","Policy by state · selected cell ")+label(s));
 board.classList.toggle("spotlight",iq.highlight);
 focus.hidden=!iq.highlight;
 focus.classList.toggle("terminal",!d);
 if(iq.highlight){
  if(!d){
   const r=goals[isGoal(s)].reward;
   focus.innerHTML=badge(r)+"<strong>+"+r+"</strong>";
  }else{
   focus.innerHTML='<div class="iq-center"><svg viewBox="-16.5 -16.5 33 33">'+glyph(s,d,stats)+'</svg></div>'+
    d.p.map((p,a)=>{
     const top=moving()?(d.visits?d.count[a]+" / "+d.visits:t("미방문","No visits")):d.q?"Q "+fmt(d.q[a]):arrows[a];
     return '<div class="iq-action'+(a===d.best?' best':'')+'" data-dir="'+a+'"><strong>'+top+'</strong><span>'+probability(moving()?d.exit[a]:p)+'</span></div>';
    }).join("");
  }
 }
 iqLayout();
 const hint=view==="iql"&&iq.iql<100000&&!byQ()?t("지금은 Q·V만 학습해요. ‘Q값’을 누르면 학습 중인 값이 보여요.",
   "Only Q and V are updating. Select Q value to inspect their progress."):byQ()?t("가장 높은 Q와 차이가 1 이내인 단위 힘을 표시해요. Q가 클수록 진해져요.",
                      "Purple shows unit forces within 1 of the highest Q. Darker means higher Q."):
  moving()?t("방문한 주행 중 10% 이상이 처음 빠져나간 방향이에요. 방문이 없으면 빈칸이에요.",
             "Blue arrows show first exits taken by at least 10% of visitors. Unvisited cells are blank."):
  t("Actor가 10% 이상 선택한 힘의 방향이에요. 확률이 높을수록 초록색이 진해져요.",
    "Green arrows show force directions sampled at least 10% of the time. Darker means more likely.");
 set("iqMapNote",(iq.highlight?t("Esc 또는 같은 칸을 누르면 전체 미로로 돌아가요.","Press Esc or select the same cell to return."):hint)+"\n"+
    t("← → 키로 학습 시점을 바꿀 수 있어요.","Use ← and → to step through updates."));
}
function head(cols){
 return "<thead><tr>"+cols.map(h=>"<th>"+h+"</th>").join("")+"</tr></thead>";
}
function inspect(stats){
 const d=stats.get(iq.cell);
 const m=summary(key());
 set("iqLocation",label(iq.cell));
 const metrics=[["Return",fmt(m[0])],["A +80",percent(m[2])],[t("D 분기 방문","D junction"),percent(m[3])]];
 html("iqMetrics",metrics.map(([name,value])=>"<div><dt>"+name+"</dt><dd>"+value+"</dd></div>").join(""));
 $("visitDetails").hidden=!d;
 if(!d){
  const goal=goals[isGoal(iq.cell)];
  set("iqCount",t("목표 중심","Goal center"));
  html("iqInfo",'<div class="iq-terminal">'+badge(goal.reward)+'<strong>'+title(isGoal(iq.cell))+' +'+goal.reward+'</strong><p>'+
       t("중심 반경 0.45 안에 들어서면 보상을 받고 종료합니다.","The episode ends within 0.45 of the center.")+'</p></div>');
 }else{
  const forces=data.visits[cells.indexOf(iq.cell)];
  const demos=forces.reduce((n,v)=>n+v,0);
  set("iqCount",t("시연 "+num(demos)+"스텝",num(demos)+" demo steps"));
  const labels=t(["위","오른쪽","아래","왼쪽"],["Up","Right","Down","Left"]);
  const cols=[t("방향","Direction"),t("인접 칸","Neighbor")];
  if(d.q)cols.push("Q(s, a)");
  cols.push(moving()?t("첫 이동","First exit"):t("Actor 확률","Actor prob."));
  const body=arrows.map((arrow,a)=>{
   const dest=iq.cell+offsets[a],wall=!canMove(iq.cell,dest);
   const prob=moving()?d.exit[a]:d.p[a];
   return '<tr data-action="'+a+'" class="'+(d.best===a?"supported":"")+'"><td><span>'+arrow+'</span> '+labels[a]+'</td><td>'+
     (wall?t("벽","Wall"):coords(dest))+'</td>'+(d.q?'<td>'+fmt(d.q[a])+'</td>':'')+
     '<td><div class="iq-pair"><span class="iq-bar"><i style="width:'+(prob*100)+'%"></i></span><b>'+probability(prob)+'</b></div></td></tr>';
  }).join("");
  const values=moving()?d.count:forces;
  const demoText=t("시연의 힘","Demo forces");
  const countsText=t("첫 이동","First exits");
  const detail=(moving()?countsText:demoText)+"　"+arrows.map((a,i)=>a+" "+num(values[i])).join("　");
  const visitsText=moving()?t("방문 "+num(d.visits)+"회 · 기타 "+d.count[4]+"회",num(d.visits)+" visits · "+d.count[4]+" other"):
                        t("평가 주행 중 방문 ","Visits in evaluation ")+num(d.visits)+" / 1,000";
  set("visitDetails",visitsText);
  html("iqInfo","<table>"+head(cols)+"<tbody>"+body+'</tbody></table><div class="iq-state">'+
      (d.q?'<strong>V(s)　'+fmt(d.v)+'</strong>':'')+'<span>'+detail+'</span></div>');
 }
 const note=moving()?t("각 주행에서 이 칸을 처음 벗어난 방향을 0.1초 간격으로 집계했어요. 대각선 이동과 미이탈은 기타에 포함해요.",
  "First exits use 0.1 s observations. Diagonal exits and no recorded exit count as other."):
  t("칸 중심에서 힘을 2,560번 뽑아 절댓값이 큰 축으로 분류했어요. 두 축이 같으면 절반씩 나눠요. 관성 때문에 이동 방향은 달라질 수 있어요.",
  "At each center, 2,560 clipped forces vote along their larger absolute component. Ties split evenly. Momentum can change the direction of travel.");
 set("iqNote",note+(d?.q?t(" Q는 각 방향으로 단위 힘을 준 값이에요."," Q uses a unit force in each direction."):"")+
     t(" 아래는 S에서 출발한 1,000회 평가예요."," Below are 1,000 episodes from S."));
}

const colors=["#007d85","#7540c4"];
const measureNames=()=>["Return","Return SD","A +80",t("D 분기 방문","D junction"),t("R 통로 진입","East exit"),"R +160",t("세모 +40","Triangle +40"),t("시간 초과","Timeout"),"A–H +80",t("평균 스텝","Mean steps"),..."BCDEFGH"];
function chart(field){
 const series=actors.map((_,a)=>data.series[key(a)].map(row=>row[field]));
 const factor=field===0?1:100;
 const ymax=field===0?Math.max(70,Math.ceil(Math.max(...series.flat())/10)*10):field===2?100:
     Math.max(10,Math.ceil(10*Math.max(...series.flat()))*10);
 const x=i=>36+278*i/100,y=v=>150-108*factor*v/ymax;
 const ticks=[0,.5,1].map(p=>'<path stroke="#e1e8f0" d="M36 '+(150-p*108)+'h278"/>'+
    mapText(31,150-p*108,p*ymax+(field?"%":""),11,"#64768d",500,"end")+
    mapText(x(p*100),164,["0","50k","100k"][2*p],11,"#64768d")).join("");
 const lines=series.map((values,a)=>'<polyline fill="none" stroke-width="1.9" stroke-linejoin="round" stroke="'+colors[a]+
    '" points="'+values.map((v,i)=>x(i+data.first)+","+y(v).toFixed(2)).join(" ")+'"/>').join("");
 return '<svg viewBox="0 0 336 175" data-field="'+field+'" data-max="'+ymax+'" role="img" aria-label="'+measureNames()[field]+'">'+
    mapText(5,16,measureNames()[field],13,"#203e79",650,"start")+ticks+lines+'<g class="cursor"></g></svg>';
}
function showCurves(){
 html("curves",[0,2,3].map(chart).join(""));
 const seek=e=>{
  const svg=e.target.closest("svg");
  if(!svg)return;
  const box=svg.getBoundingClientRect();
  const tick=Math.round(((e.clientX-box.left)*336/box.width-36)*100/278);
  seekStep((view==="bc"?0:100000)+1000*Math.max(data.first,Math.min(100,tick)));
 };
 $("curves").onpointerdown=e=>{e.target.closest("svg")?.setPointerCapture(e.pointerId);seek(e)};
 $("curves").onpointermove=e=>{if(e.buttons===1)seek(e)};
}
function cursors(){
 all("#curves svg").forEach(svg=>{
  const k=+svg.dataset.field, x=36+278*actorStep()/100;
  svg.querySelector(".cursor").innerHTML='<path stroke="#5c6b82" stroke-dasharray="3,3" d="M'+x+' 31V150"/>'+
   actors.map((_,a)=>{
    const v=summary(key(a))[k], y=150-108*v*(k?100:1)/svg.dataset.max;
    return '<circle r="3.6" fill="'+colors[a]+'" stroke="white" cx="'+x+'" cy="'+y+'"/>'+
        mapText(246+80*a,16,k?percent(v):fmt(v),13,colors[a],650,"end");
   }).join("");
 });
}
function compareTable(id,choices,which){
 const k=iq[which];
 const labels=measureNames();
 const rows=choices.map((name,i)=>{
  const m=summary(which==="beta"?key(iq.actor,iq.tau,i):key(i));
  return '<tr data-set="'+i+'" class="'+(k===i?'chosen':'')+'"><td><button aria-pressed="'+(k===i)+'">'+name+'</button></td>'+
    '<td>'+fmt(m[0])+' ± '+fmt(m[1])+'</td><td>'+percent(m[2])+'</td><td>'+percent(m[3])+'</td><td>'+percent(m[5])+'</td></tr>';
 }).join("");
 html(id,head([which==="beta"?"β":"Actor","Return ± SD",labels[2],labels[3],"R"])+
    "<tbody>"+rows+"</tbody>");
 $(id).onclick=e=>{
  const row=e.target.closest("[data-set]");
  if(row)choose(which,+row.dataset.set);
 };
}
function sweep(){
 const k=+$("measure").value;
 const vals=Object.entries(data.series).filter(([id])=>id.startsWith("iql")).map(([,m])=>m[actorStep()-data.first][k]);
 const hi=Math.max(...vals),lo=Math.min(...vals);
 html("grid",actors.map((_,a)=>{
  const rows=data.taus.map((tau,i)=>"<tr><th>"+tau+"</th>"+data.betas.map((beta,j)=>{
   const v=summary(key(a,i,j))[k], tone=hi===lo?0:(v-lo)/(hi-lo);
   const selected=iq.actor===a&&iq.tau===i&&iq.beta===j;
   const color="rgba("+(a?"117,64,196,":"0,125,133,")+(.04+.38*tone)+")";
   const label=[names[a],"τ "+tau,"β "+beta].join(" · ");
   const value=k<2||k===9?fmt(v):(100*v).toFixed(1)+"%";
   return '<td><button style="background:'+color+'" aria-label="'+label+' · '+value+'" data-cell="'+[a,i,j].join(",")+'" aria-pressed="'+selected+'">'+value+'</button></td>';
  }).join("")+"</tr>").join("");
  return "<div><h3>"+names[a]+"</h3><table>"+head(["τ / β",...data.betas.map(Number)])+"<tbody>"+rows+"</tbody></table></div>";
 }).join(""));
}
function tablesAtStep(){
 const stage="Actor "+num(1000*actorStep());
 set("iqActorSetting",stage);
 compareTable("iqActorTable",names,"actor");
 if(view==="iql"){
  set("iqBetaSetting","τ = "+data.taus[iq.tau]+" · "+names[iq.actor]);
  compareTable("iqBetaTable",data.betas.map(Number),"beta");
  sweep();
 }
 cursors();
}
function oldResults(){
 const cols=[t("실행","Run"),"Actor","Return ± SD","A",t("D 분기","D fork"),"R"];
 html("oldTable",head(cols)+"<tbody>"+actors.map((_,a)=>{
  const id=key(a);
  const m=summary(id,100);
  return [data.original[id],[m[0],m[1],m[2],m[3],m[5]]].map(([r,sd,A,G,R],i)=>
   "<tr><td>"+(i?t("재학습","New"):t("첫 학습","Original"))+"</td><td>"+names[a]+"</td><td>"+fmt(r)+" ± "+fmt(sd)+
   "</td><td>"+percent(A)+"</td><td>"+percent(G)+"</td><td>"+percent(R)+"</td></tr>").join("");
 }).join("")+"</tbody>");
}

function description(){
 const bc=view==="bc", gaussian=iq.actor===0;
 const setting=bc?"BC":"τ = "+data.taus[iq.tau]+"　β = "+Number(data.betas[iq.beta]);
 set("iqlCoef",names[iq.actor]+"　"+setting);
 all(".iql-only").forEach(el=>el.hidden=bc);
 all(".gaussian-only").forEach(el=>el.hidden=!gaussian);
 set("lossTitle",names[iq.actor]+(bc?" · BC":" · IQL"));
 set("lossDetails",gaussian?
  t("두 축의 평균은 상태에 따라 달라지고 표준편차는 축마다 하나씩 학습해요. 시연 행동의 음의 로그우도를 최소화해요. 표집한 힘은 축마다 [−1, 1]로 제한해요.",
    "The Gaussian learns a state-dependent mean and one standard deviation per axis. Training minimizes negative log likelihood. Sampled forces are clipped to [−1, 1]."):
  t("가우시안 잡음 z와 시연 행동 a를 직선으로 잇고 그 경로의 속도 a − z를 학습해요. 평가할 때는 Euler 10스텝 후 두 축을 [−1, 1]로 제한해요.",
    "Interpolate linearly from Gaussian noise z to demonstrated action a and regress the velocity a − z. Evaluation takes ten Euler steps and clips both axes to [−1, 1]."));
 $("gaussianLoss").hidden=!gaussian;
 $("flowLoss").hidden=gaussian;
 set("lossFoot",bc?t("BC는 w = 1로 두고 시연 전이를 균등하게 뽑아 초기 Actor부터 100,000회 학습합니다.",
                     "BC sets w = 1 and trains the actor from initialization for 100,000 updates on uniformly sampled transitions."):
                  t("w = ωβ로 두고 같은 τ와 시드의 모든 β 및 Actor가 100,000회 학습한 Q·V를 공유합니다. 이후 100,000회 동안 고정한 가중치로 Actor만 학습합니다.",
                    "With w = ωβ, all β and actor types for a given τ and seed share the same Q and V after 100,000 updates. Training then uses fixed weights for 100,000 actor updates."));
 const settings=[
  [t("오프라인 시연","Demonstrations"),t("A–H 각 50개 · 전이 22,905개","50 per goal A–H · 22,905 transitions")],
  [t("신경망","Network"),"256 × 256 · LayerNorm · ReLU"],
  [t("최적화","Optimizer"),"Adam · 0.0003 · batch 64"],
  [t("관측","Observations"),t("위치와 속도 4개 성분 표준화","Standardized position and velocity")],
  [t("고정 정책 평가","Fixed policy"),t("시드 0–9 · 시드당 100회","Seeds 0–9 · 100 episodes each")],
  [t("할인 수익","Discounted return"),t("0.996ᵀ⁻¹ × 종료 보상 · 시간 초과 0","0.996ᵀ⁻¹ × terminal reward · 0 on timeout")]
 ];
 html("iqExperiment",settings.map(([label,v])=>"<div><dt>"+label+"</dt><dd>"+v+"</dd></div>").join(""));
 set("iqSource",t("중간 모델을 저장하기 위해 같은 설정으로 다시 학습했습니다. 슬라이더는 재학습 모델만 사용합니다. 정지 또는 초당 4칸의 속도에서 칸별로 시드당 힘을 256번 표집합니다. ",
  "The slider uses only the new run saved every 1,000 updates. Each cell uses 256 force samples per seed at rest or at 4 cells/s. ")+
  (bc?"":t("Q는 각 시드의 타깃 Q 두 개 중 작은 값을 시드 평균한 추정치입니다. 시연이 드문 곳에서는 불확실합니다. ",
           "Q averages the smaller of the two target Q values over seeds. Estimates can be unreliable off the demonstrations. "))+
  t("첫 이동은 10 Hz로 읽은 칸의 변화를, D 분기 방문은 100 Hz로 (1, 12)에 진입한 주행을 셉니다. 궤적은 시드 0의 첫 30회에서 행동 직전 위치를 연결했습니다.",
    "First exits use cells at 10 Hz, while D junction visits use (1, 12) at 100 Hz. Paths connect pre-action positions in the first 30 episodes of seed 0."));
 set("previousLabel",t("첫 학습과 재학습의 최종 결과 비교","Original and new final results")+" · "+setting);
 set("previousNote",t("첫 학습은 최종 모델만 저장했습니다. 같은 시드와 배치 순서로 다시 학습했지만 Q·V 가중치에 차이가 있어 두 실행을 구분했습니다. 아래 두 CSV는 첫 학습 기록입니다.",
  "Only the final models were saved originally. The new Q and V differed despite matching seeds and batch order. The two CSVs below refer to the original run."));
 oldResults();
}
function textLabels(){
 const bc=view==="bc";
 set("methodLabel",t("방법","Method"));
 set("compareJump",t("정책 비교 ↓","Compare policies ↓"));
 set("comparisonTitle",t("같은 조건의 정책 비교","Compare policies under the same conditions"));
 set("triangleLabel",t("세모 +40","Triangles +40"));
 set("gateLabel",t("D 분기 (1, 12)","D junction (1, 12)"));
 set("comparisonNote",t("시드 0의 첫 30회 주행에서 행동 직전 위치를 이었어요. Return은 시드 10개의 전체 1,000회 평균이에요.",
  "Paths connect pre-action positions in the first 30 episodes of seed 0. Return averages all 1,000 episodes across 10 seeds."));
 set("referenceLink",t("BC 원본 이미지 ↗","Original BC image ↗"));
 set("iqMapTitle",t("상태별 정책","Policy by state"));
 set("iqArrowLabel",t("화살표 기준","Arrows"));
 set("iqActorArrows",t("Actor 확률","Actor"));
 set("iqMoves",t("실제 이동","Exits"));
 set("iqQArrows",t("Q값","Q value"));
 set("iqTimeLabel",t("오프라인 업데이트","Offline updates"));
 set("velLabel",t("칸 중심 속도","Probe velocity"));
 set("traceLabel",t("주행 궤적 30개","30 paths"));
 html("velocity",[t("정지","At rest"),...arrows.map(a=>a+" 4 "+t("칸/초","cells/s"))].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join(""));
 $("velocity").value=iq.velocity;
 html("iqLegend",[40,80,160].map(r=>'<span>'+badge(r)+'+'+r+'</span>').join(""));
 set("iqBetaTitle",t("β별 평가","Evaluation by β"));
 set("iqActorTitle",t("Actor별 평가","Evaluation by actor"));
 set("gridTitle",t("τ와 β에 따른 평가","Evaluation by τ and β"));
 set("curveTitle",t("Actor 업데이트별 평가","Evaluation by actor update"));
 html("curveLegend",names.map((name,a)=>'<span><i style="background:'+colors[a]+'"></i>'+name+'</span>').join(""));
 set("curveNote",t("가로축은 Actor 업데이트 횟수예요. 그래프를 누르면 해당 시점으로 이동해요. Return은 0.996ᵀ⁻¹ × 종료 보상입니다.",
   "Select an actor update on a chart to inspect its checkpoint. Return is 0.996ᵀ⁻¹ × terminal reward."));
 set("resultNote",t("±는 시드 간 표본 표준편차예요. 표에서 행을 선택하면 같은 학습 시점의 정책을 볼 수 있어요.",
   "± is the sample SD across seeds. Select a row to inspect the same update."));
 const measure=$("measure").selectedIndex;
 html("measure",measureNames().map((s,i)=>'<option value="'+i+'">'+s+'</option>').join(""));
 $("measure").selectedIndex=Math.max(0,measure);
 $("measure").setAttribute("aria-label",t("지표","Metric"));
 set("iqExpTitle",t("실험 설정","Experiment settings"));
 set("csvLink",t("학습 시점별 CSV ↓","Update CSV ↓"));
 set("oldSummary",t("설정별 CSV ↓","Run CSV ↓"));
 set("oldSeeds",t("시드별 CSV ↓","Seed CSV ↓"));
 $("iqQArrows").hidden=bc;
 $("sweep").hidden=$("iqBetaResults").hidden=bc;
 $("iqResults").style.gridTemplateColumns=bc?"1fr":"";
 $("iqTau").parentElement.hidden=$("iqBeta").parentElement.hidden=bc;
 $("iqStep").max=bc?100000:200000;
 const ticks=bc?[0,50000,100000]:[0,100000,200000];
 all("[data-at]").forEach((b,i)=>{b.dataset.at=ticks[i];b.textContent=num(ticks[i])});
 $("tau").disabled=$("beta").disabled=bc;
 all("[data-method]").forEach(b=>pressed(b,b.dataset.method===view));
}
function configure(){
 $("tau").selectedIndex=iq.tau;
 $("beta").selectedIndex=iq.beta;
 for(const [id,field,values] of [["iqActor","actor",names],["iqTau","tau",data.taus],["iqBeta","beta",data.betas.map(Number)]]){
  const buttons=all("#"+id+" button");
  if(!buttons.length){
   values.forEach((label,i)=>{
    const b=document.createElement("button");
    b.textContent=label;
    b.onclick=()=>choose(field,i);
    $(id).append(b);
   });
  }
  all("#"+id+" button").forEach((b,i)=>pressed(b,i===iq[field]));
 }
 if(view==="bc"&&byQ())iq.mode="actor";
 description();
 showCurves();
 update();
}
function choose(field,i){
 iq[field]=i;
 configure();
}
function clock(){
 const total=iq[view];
 $("iqStep").value=total;
 set("iqTotal",num(total));
 $("iqStep").setAttribute("aria-valuetext",num(total)+t("회"," updates"));
 const act=actorStep(), q=qStep(), bc=view==="bc";
 html("iqPhase",(bc?"":'<div class="'+(total<100000?"current":"")+'"><b>Q · V</b><span>'+num(q*1000)+(q===100?t(" · 고정"," · frozen"):"")+'</span></div>')+
  '<div class="'+(bc||total>=100000?"current":"")+'"><b>Actor</b><span>'+(act?num(act*1000):t("학습 전","Untrained"))+'</span></div>');
}
let task=0;
async function update(){
 if(view!=="bc"&&view!=="iql")return;
 const current=++task;
 clock();
 $("velocity").disabled=moving()&&view==="bc";
 const ids=[key(),"paths-"+key(0),"paths-"+key(1)];
 if(view==="iql")ids.push(criticKey());
 const missing=ids.filter(id=>!cache.has(id));
 if(missing.length){
  $("iqPanels").setAttribute("aria-busy","true");
  $("policy-maps").setAttribute("aria-busy","true");
  set("trainingLoad",t("저장한 모델의 평가를 불러오는 중…","Loading checkpoint evaluations…"));
  $("trainingLoad").hidden=false;
  try{await Promise.all(missing.map(need))}
  catch(e){
   if(current===task){
    console.error(e);
    set("trainingLoad",t("평가 파일을 열 수 없어요. 페이지를 새로고침해 주세요.","Unable to load evaluation data. Please refresh."));
   }
   return;
  }
 }
 if(current!==task)return;
 $("iqPanels").removeAttribute("aria-busy");
 $("policy-maps").removeAttribute("aria-busy");
 $("trainingLoad").hidden=true;
 const stats=readCells();
 drawBoard(stats);
 inspect(stats);
 drawComparison();
 tablesAtStep();
}
function seekStep(n){
 iq[view]=Math.min(+$("iqStep").max,Math.max(0,n));
 update();
}
$("iqStep").oninput=e=>seekStep(+e.target.value);
$("compareStep").oninput=e=>seekStep(+e.target.value+(view==="iql"?100000:0));
all("[data-at]").forEach(b=>b.onclick=()=>seekStep(+b.dataset.at));
$("velocity").onchange=e=>{iq.velocity=+e.target.value;update()};
$("trace").onchange=update;
$("measure").onchange=sweep;
$("grid").onclick=e=>{
 const cell=e.target.closest("[data-cell]");
 if(cell){
  [iq.actor,iq.tau,iq.beta]=cell.dataset.cell.split(",").map(Number);
  configure();
  document.querySelector(".iq-config").scrollIntoView();
 }
};
for(const [id,mode] of [["iqActorArrows","actor"],["iqQArrows","q"],["iqMoves","move"]]){
 $(id).onclick=()=>{iq.mode=mode;update()};
}
$("iqBoard").onclick=e=>{
 const tile=e.target.closest(".tile");
 if(!tile)return;
 const s=+tile.dataset.id;
 iq.highlight=iq.cell!==s||!iq.highlight;
 iq.cell=s;
 update();
};
new ResizeObserver(iqLayout).observe($("iqBoard"));
document.addEventListener("keydown",e=>{
 if(!["iql","bc"].includes(view)||$("setup").open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==="Escape"&&iq.highlight){iq.highlight=false;update();return}
 if(e.target.matches("input[type=range],select"))return;
 if(["ArrowLeft","ArrowRight"].includes(e.key)){
  e.preventDefault();
  seekStep(iq[view]+(e.key==="ArrowRight"?1000:-1000));
 }
});

let method="iql";
const dice=initDice({mazeBase,X,Y,label,t});
function navigation(scroll=true){
 ++task;
 const hash=location.hash.slice(1);
 const learn=["pretrain","comparison","sweep","bc","iql"].includes(hash);
 const weights=dice.matches(hash);
 if(hash==="iql"||hash==="bc")method=hash;
 if(hash==="sweep")method="iql";
 view=learn?method:weights?"dice":"maze";
 if(learn||weights){movie.pause();stop()}
 if($("setup").open&&hash!=="setup")$("setup").close();
 $("environment").hidden=learn||weights;
 $("diceView").hidden=!weights;
 $("compareJump").hidden=!learn;
 $("trainingLoad").hidden=true;
 $("iqlView").hidden=!learn;
 $("demoContext").hidden=learn||weights;
 $("langBtn").hidden=!learn&&!weights;
 if(!learn&&!weights)en=false;
 document.documentElement.lang=en?"en":"ko";
 set("langBtn",en?"한국어":"EN");
 $("close").setAttribute("aria-label",t("닫기","Close"));
 $("rulesBtn").setAttribute("aria-label",t("환경 규칙","Rules"));
 html("rulesBtn",icon("info")+t("환경 규칙","Rules"));
 set("back",t("이산 미로 ↗","Discrete maze ↗"));
 set("toTop",t("맨 위로 ↑","Back to top ↑"));
 html("demoTab",icon("map")+t("환경과 시연","Maze & demos"));
 html("pretrainTab",icon("training")+"Offline Pretraining");
 html("diceTab",icon("weight")+"DICE ratio");
 pressed($("demoTab"),!learn&&!weights);
 pressed($("diceTab"),weights);
 pressed($("pretrainTab"),learn);
 if(learn){textLabels();configure()}
 if(weights)dice.show(hash);
 if(hash==="setup"&&!$("setup").open)$("setup").showModal();
 if(!scroll)return;
 if(["comparison","sweep","turn","video"].includes(hash))$(hash).scrollIntoView();
 else window.scrollTo(0,0);
}
all("#tabs button").forEach(b=>b.onclick=()=>{
 const hash="#"+b.dataset.view;
 if(location.hash!==hash)history.pushState(null,"",hash);
 navigation();
});
all("[data-method]").forEach(b=>b.onclick=()=>{
 if(b.dataset.method===view)return;
 const compare=b.closest("#comparison");
 history.pushState(null,"","#"+b.dataset.method);
 navigation(false);
 if(compare)compare.scrollIntoView();
});
$("compareJump").onclick=()=>$("comparison").scrollIntoView();
$("rulesBtn").onclick=()=>$("setup").showModal();
$("close").onclick=()=>$("setup").close();
$("setup").onclose=()=>{if(location.hash==="#setup")history.replaceState(null,"","#maze")};
$("langBtn").onclick=()=>{en=!en;navigation(false)};
$("toTop").onclick=()=>window.scrollTo(0,0);
window.addEventListener("hashchange",()=>navigation());
makeComparison();
navigation();
})();
