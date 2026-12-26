"use strict";
function initDice({mazeBase,X,Y,label,t}){
 const {groups,runs,sweep}=diceData;
 const goals="ABCDEFGH", marks=["↑","→","↓","←","◎"], offsets=[1,100,-1,-100];
 const limits=[.01,.5,.9,1.1,2,4];
 const colors=["#8b3d1f","#d7763b","#eeb175","#87969a","#71afa3","#237e78","#004c52"];
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const sd=a=>Math.sqrt(a.reduce((sum,x)=>sum+(x-avg(a))**2,0)/(a.length-1));
 const pct=x=>(100*x).toFixed(3)+"%";
 const change=x=>(x>0?"+":"")+(100*x).toFixed(3);
 const name=k=>k==="exact"?t("시연 기준해","Empirical solution"):k==="mlp"?t("일반 MLP","Plain MLP"):"RFF + MLP";
 const width=k=>k==="mlp"?"512×512":"256×256";
 const ids=[...new Set(groups.map(g=>g[0]))];
 const groupIds=cell=>groups.flatMap(([s],i)=>s===cell?[i]:[]);
 const routeNames=[...goals];
 const links=new Map([["dice",["mlp",.5]]]);
 for(const {alpha} of runs){
   links.set("dice-"+alpha,["mlp",alpha]);
   for(const model of ["mlp","rff"])links.set("dice-"+model+"-"+alpha,[model,alpha]);
 }
 let cell=411,model,run,edges,shares;
 const edgeValues=(kind,i)=>run[kind].edges.map(row=>row[i]);
 const routeValues=(kind,i)=>run[kind].routes.map(row=>row[i]);
 const shown=k=>k===model?' class="dice-chosen"':"";
 const edit=(id,s)=>$(id).innerHTML=s;
 const table=(columns,rows)=>"<thead><tr>"+columns.map(x=>'<th scope="col">'+x+'</th>').join("")+"</tr></thead><tbody>"+rows.join("")+"</tbody>";
 function changeRun(k,a){
   const hash="dice-"+k+"-"+a;
   history.replaceState(null,"","#"+hash);
   show(hash);
 }
 function selectCell(id){
   cell=id;
   draw("exact");
   draw(model);
   for(const row of $("diceCells").querySelectorAll("tr[data-cell]"))
     row.classList.toggle("dice-selected",+row.dataset.cell===cell);
 }
 function arrow(color,len){
   const neck=len*.55;
   return '<path d="M0 -2.9H'+neck+'V-7L'+len+' 0 '+neck+' 7V2.9H0Z" fill="'+color+'" stroke="'+color+'" stroke-width=".7" stroke-linejoin="round"/>';
 }
 function draw(k){
   const panel=$(k==="exact"?"diceExact":"diceNet"), svg=panel.querySelector("svg");
   const {pieces,symbols}=mazeBase(cell);
   const title=name(k)+(k==="exact"?"":" · "+width(k));
   panel.querySelector("h2").textContent=title;
   panel.querySelector(".dice-share").textContent=t("D 경로 비중 ","D share ")+pct(shares[k][3]);
   svg.setAttribute("aria-label",title+" · α = "+run.alpha);
   const flow=groups.map(([s,a,n],i)=>{
     if(a===4)return "";
     const w=edges[k][i], next=s+offsets[a];
     const start=s===808?12:3.8, end=Object.values(experiment.goals).some(([x,y])=>100*x+y===next)?14:3.8;
     const len=33-start-end, angle=90*(a-1);
     const summary=label(s)+" "+marks[a]+" · ρ "+w.toFixed(4)+(k==="exact"?"":" ± "+sd(edgeValues(k,i)).toFixed(4))+" · n = "+n;
     return '<g class="dice-edge" data-id="'+s+'" data-direction="'+a+'" transform="translate('+X(s)+' '+Y(s)+') rotate('+angle+') translate('+start+' 0)"><title>'+summary+'</title><rect y="-10" width="'+len+'" height="20" fill="transparent"/>'+arrow(colors[limits.filter(b=>w>b).length],len)+'</g>';
   }).join("");
   const start='<circle cx="'+X(808)+'" cy="'+Y(808)+'" r="12" fill="#223c59"/><text x="'+X(808)+'" y="'+(Y(808)+4)+'" text-anchor="middle" fill="white" font-weight="700" font-size="13">S</text>';
   svg.innerHTML=pieces+flow+'<g pointer-events="none">'+symbols+start+'</g>';
   const picker=panel.querySelector("select");
   picker.setAttribute("aria-label",title+t(" 선택 칸"," selected cell"));
   const choices=ids.includes(cell)?ids:[cell,...ids];
   picker.innerHTML=choices.map(s=>'<option value="'+s+'">'+label(s)+'</option>').join("");
   picker.value=cell;
   const values=groupIds(cell).map(i=>{
     const [,a,n]=groups[i];
     return '<span>'+marks[a]+' <small>n='+n+'</small> <b>'+edges[k][i].toFixed(4)+'</b></span>';
   });
   panel.querySelector("output").innerHTML=values.join("")||t("시연 없음","No demo rows");
 }
 function results(){
   const cols=["exact","mlp","rff"];
   const dist=(k1,k2)=>avg(run[k1].routes.map((r,j)=>r.reduce((s,v,i)=>s+Math.abs(v-run[k2].routes[k2==="exact"?0:j][i]),0)/2));
   const deltas=routeNames.map((_,i)=>shares.rff[i]-shares.mlp[i]);
   const largest=deltas.map(Math.abs).indexOf(Math.max(...deltas.map(Math.abs)));
   $("diceRouteTitle").textContent=t("목표별 가중치 비중","Weight share by goal")+" · α = "+run.alpha;
   $("diceCsv").textContent=t("경로별 CSV ↓","Route CSV ↓");
   const diff=change(deltas[largest]);
   const distance=pct(dist("rff","mlp"));
   $("diceFinding").textContent=t(
    "두 모델의 목표별 비중을 비교한 평균 총변동거리(TV)는 "+distance+"입니다. 평균 비중 차이가 가장 큰 경로는 "+goals[largest]+"입니다 (RFF − MLP, "+diff+"%p).",
    "Mean TV distance between the two models is "+distance+". The largest difference in mean share is on route "+goals[largest]+" (RFF − MLP, "+diff+" pp).");
   const rows=routeNames.map((g,i)=>'<tr><th scope="row">'+g+'</th>'+cols.map(k=>'<td'+shown(k)+'>'+pct(shares[k][i])+'</td>').join("")+'<td class="'+(deltas[i]>0?"dice-more":"dice-less")+'">'+change(deltas[i])+'</td></tr>');
   rows.push('<tr class="dice-total"><th scope="row">'+t("기준해와 TV","TV vs. ref.")+'</th><td>—</td>'+cols.slice(1).map(k=>'<td'+shown(k)+'>'+pct(dist(k,"exact"))+'</td>').join("")+'<td>—</td></tr>');
   edit("diceRoutes",table([t("목표","Goal"),t("기준해","Reference"),"MLP","RFF",t("RFF − MLP (%p)","RFF − MLP (pp)")],rows));
   $("diceRouteNote").textContent=t(
    "각 목표로 간 시연 50개의 가중치 합을 전체 가중치 합으로 나눴습니다. TV는 시드마다 여덟 비중 차이의 절댓값 합을 2로 나눈 뒤 평균했습니다. 정책의 도달률은 별도 평가가 필요합니다.",
    "Each share is the fraction of all weight assigned to the 50 demos for that goal. TV is half the sum of absolute share differences, averaged over seeds. Rollout success requires a separate policy evaluation.");
   $("diceCellsTitle").textContent=t("시작점과 분기별 가중치 ρ","Weights ρ at the start and forks");
   $("diceWeights").textContent=t("전체 칸 CSV ↓","All cells CSV ↓");
   const cells=[];
   for(const s of [808,1112,411,112,504,1205]){
     for(const i of groupIds(s)){
       const [,a,n]=groups[i];
       cells.push('<tr data-cell="'+s+'"><th scope="row"><button class="text">'+label(s)+" "+marks[a]+'</button></th><td>'+n+'</td>'+cols.map(k=>'<td'+shown(k)+'>'+edges[k][i].toFixed(4)+'</td>').join("")+'</tr>');
     }
   }
   edit("diceCells",table([t("칸 · 이동","Cell · exit"),"n",t("기준해","Ref."),"MLP","RFF"],cells));
   $("diceCellsNote").textContent=t("행을 선택하면 두 지도에서 같은 칸이 열립니다. CSV에는 칸과 이동 방향별 전이 수, 평균, 시드 간 표본 표준편차와 개별 시드 값이 있습니다.",
     "Select a row to inspect both maps. CSV includes row counts, means, sample SD and individual seed values by cell and exit.");
   $("diceTraining").textContent=t("목적함수와 학습 설정","Objective and training setup");
   const settings=[
    [t("은닉층","Hidden layers"),"512 × 512","256 × 256"],
    [t("입력","Inputs"),t("위치·속도 4차원","4D state"),t("상태 + RFF 64개","State + 64 RFFs")],
    [t("Adam 학습률","Adam LR"),"0.003 → 0.000003","0.001 → 0.000001"],
    ["MAE · α = "+run.alpha,run.mlp.mae.toFixed(5),run.rff.mae.toFixed(5)],
    [t("ρ = 0인 전이","Zero weights"),pct(run.mlp.zero),pct(run.rff.zero)]
   ];
   edit("diceSettings",'<h3>'+t("기본 모델은 일반 MLP 512×512입니다","Plain MLP 512×512 is the default")+'</h3><table>'+table([t("설정","Setting"),"MLP","RFF"],settings.map(([title,a,b])=>'<tr><th scope="row">'+title+'</th><td'+shown("mlp")+'>'+a+'</td><td'+shown("rff")+'>'+b+'</td></tr>'))+'</table><p>'+t(
     "두 모델 모두 위치와 속도를 차원별로 표준화하고 SiLU를 사용했습니다. 시드 0–9에서 배치 512로 10만 회 학습했습니다. 처음 5만 회는 초기 학습률을 유지하고 나머지 5만 회는 코사인 감쇠를 적용했습니다. MAE는 시드별로 전이 22,905개의 기준해 대비 절대오차를 구한 뒤 평균했습니다.",
     "Both use standardized position and velocity, SiLU, 10 seeds and batches of 512. The learning rate stays constant for 50k updates and follows cosine decay for the next 50k. MAE is computed on 22,905 transitions against the empirical solution and averaged over seeds.")+'</p><p>'+t(
     "RFF는 고정 주파수 32개의 사인과 코사인을 입력에 추가합니다. 표준화한 상태 간 거리의 중앙값은 r = 2.7434입니다. 너비 256에서 σ = r/2, r/3, r/5의 일곱 α 평균 MAE는 각각 ",
     "RFF adds sine and cosine features for 32 fixed frequencies. The median distance between standardized states is r = 2.7434. At width 256, mean MAEs across seven α values for σ = r/2, r/3 and r/5 were ")+sweep.map(x=>x.toFixed(5)).join(", ")+t("입니다. 지도에는 r/5를 사용했습니다."," respectively. The map uses r/5.")+'</p>');
 }
 function show(hash){
   const [net,alpha]=links.get(hash);
   model=net;
   run=runs.find(v=>v.alpha===alpha);
   edges={};shares={};
   for(const k of ["exact","mlp","rff"]){
      edges[k]=groups.map((_,i)=>avg(edgeValues(k,i)));
      shares[k]=routeNames.map((_,i)=>avg(routeValues(k,i)));
   }
   for(const b of $("diceModels").querySelectorAll("button")){
     const k=b.dataset.network;
     b.setAttribute("aria-pressed",String(k===model));
     b.innerHTML="<b>"+name(k)+"</b><span>MAE "+run[k].mae.toFixed(5)+"</span>";
   }
   for(const b of $("diceAlphas").querySelectorAll("button"))b.setAttribute("aria-pressed",String(+b.dataset.alpha===alpha));
   $("diceInput").textContent=model==="mlp"?t("기본 · 512×512 · 위치와 속도","Default · 512×512 · position and velocity"):"256×256 · σ = r/5";
   $("diceMapNote").textContent=t(
    "한쪽 지도에서 칸을 선택하면 양쪽의 ρ가 표시됩니다. 화살표는 시연이 그 칸을 처음 빠져나간 방향입니다. 색은 해당 방향으로 나가기 전까지 칸 안의 전이 n개에 준 ρ의 평균입니다. 신경망은 10개 시드의 평균을 표시합니다. 목표 칸 안에서 끝난 49개 전이는 별을 선택하면 ◎로 표시됩니다.",
    "Select a cell to inspect both maps. Arrows show where demos exited the cell. Color is the mean ρ over the n transitions in the cell before exit. Network values are averaged over 10 seeds. Select a star to see rows that ended inside the goal cell (◎, 49 rows overall).");
   results();
   selectCell(cell);
 }
 function download(kind){
   const routes=kind==="routes";
   const ids=routes?routeNames:groups;
   const values=routes?routeValues:edgeValues;
   const rows=[[...(routes?["goal"]:["x","y","exit","rows"]),"alpha","model","mean","sample_sd",...Array.from({length:10},(_,i)=>"seed"+i)]];
   ids.forEach((id,i)=>{
      for(const k of ["exact","mlp","rff"]){
         const v=values(k,i);
         const key=routes?[id]:[Math.floor(id[0]/100),id[0]%100,["U","R","D","L","goal"][id[1]],id[2]];
         rows.push([...key,run.alpha,k,avg(v),...(k==="exact"?Array(11).fill(""):[sd(v),...v])]);
      }
   });
   const a=document.createElement("a");
   a.href=URL.createObjectURL(new Blob([rows.map(row=>row.join(",")).join("\n")+"\n"],{type:"text/csv"}));
   a.download="continuous-dice-"+kind+"-alpha"+run.alpha+".csv";
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 edit("dicePanels",["diceExact","diceNet"].map(id=>'<section class="card mapcard" id="'+id+'"><div class="line panel-title"><h2></h2><b class="dice-share"></b></div><div class="mapbox"><svg class="board" viewBox="0 0 570 580" role="group"></svg></div><div class="dice-inspect"><select></select><output aria-live="polite"></output></div></section>').join(""));
 edit("diceAlphas","<b>α</b>"+runs.map(r=>'<button data-alpha="'+r.alpha+'" aria-label="α = '+r.alpha+'">'+r.alpha+'</button>').join(""));
 edit("diceLegend","<strong>Pearson DICE · ρ</strong>"+["≤0.01","0.01–0.5","0.5–0.9","0.9–1.1","1.1–2","2–4",">4"].map((x,i)=>'<span><svg viewBox="-1 -9 27 18" aria-hidden="true">'+arrow(colors[i],25)+'</svg>'+x+'</span>').join(""));
 for(const b of $("diceModels").querySelectorAll("button"))b.onclick=()=>changeRun(b.dataset.network,run.alpha);
 for(const b of $("diceAlphas").querySelectorAll("button"))b.onclick=()=>changeRun(model,+b.dataset.alpha);
 $("dicePanels").onclick=e=>{
   const tile=e.target.closest("[data-id]");
   if(tile)selectCell(+tile.dataset.id);
 };
 $("dicePanels").onchange=e=>selectCell(+e.target.value);
 $("diceCells").onclick=e=>{
   const row=e.target.closest("[data-cell]");
   if(row){selectCell(+row.dataset.cell);$("dicePanels").scrollIntoView({block:"start"})}
 };
 $("diceCsv").onclick=()=>download("routes");
 $("diceWeights").onclick=()=>download("cells");
 return {matches:hash=>links.has(hash),show};
}
