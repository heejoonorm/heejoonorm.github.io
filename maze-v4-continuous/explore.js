"use strict";
const $ = id => document.getElementById(id);
const {goals, walls, start, gate, rows, episodes, fork} = experiment;
const palette = key => key === "R" ? ["#00845c","#e5f8f0"] :
  key.startsWith("U") ? ["#cd394a","#fff0f0"] : ["#2365d6","#ebf2ff"];
const display = k => ({UN:"북",UE:"동",US:"남",UW:"서"}[k] || k);
const symbol = k => k.startsWith("U") ? "▲" : "★";
const pct = (v,n) => +(100*v/n).toFixed(1)+"%";
const pos = ([x,y]) => [38+(x-.5)*40, 8+(16.5-y)*40];
const svg = (tag, attrs, body="") => "<"+tag+" "+attrs+">"+body+"</"+tag+">";
const label = (x,y,t,fill,size=17) => svg("text",'x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" dominant-baseline="central" fill="'+fill+'"',t);
const shape = (x,y,k) => Array.from({length:k.startsWith("U") ? 3:10}, (_,i)=>{
  const tri=k.startsWith("U"), angle=i*2*Math.PI/(tri?3:10);
  const r=tri?17:i%2?10.5:18;
  return [x+r*Math.sin(angle),y-r*Math.cos(angle)].join(",");
}).join(" ");
const points = run => run.samples.map(s=>pos([s[0]/1000+start[0],s[1]/1000+start[1]]));
const time = $("step"), select = $("episode");
let goal="D", run, path, total, timer;

function setupBoard() {
  let grid = '<rect x="38" y="8" width="640" height="640" fill="#f7faff"/>';
  let icons = "";
  for (let i=1;i<=16;i++){
    const [x,y]=pos([i,i]);
    grid+=label(16,y,i,"#647890")+label(x,669,i,"#647890");
    if(i<16)grid+='<path d="M'+(x+20)+' 8v640 M38 '+(y-20)+'h640" stroke="#e0e8f0"/>';
  }
  for (let [x,y,w,h] of walls){
    const [u,v]=pos([x-w,y+h]);
    grid+='<rect x="'+u+'" y="'+v+'" width="'+80*w+'" height="'+80*h+'" fill="#324961"/>';
  }
  const [gx,gy]=pos(gate),[sx,sy]=pos(start);
  grid+='<rect x="'+(gx-16)+'" y="'+(gy-16)+'" width="32" height="32" rx="6" stroke="#9255dc" stroke-width="3.5" fill="#f2eafa"/>';
  icons+='<circle cx="'+sx+'" cy="'+sy+'" r="14" fill="#192f4a"/>'+label(sx,sy,"S","white",18);
  for(let [k,xy] of Object.entries(goals)){
    const [x,y]=pos(xy);
    const title=symbol(k)+" "+display(k)+" ("+xy.join(", ")+")";
    const marker='<title>'+title+'</title><rect x="'+(x-19)+'" y="'+(y-19)+'" width="38" height="38" fill="transparent"/>'+
      '<polygon points="'+shape(x,y,k)+'" fill="'+palette(k)[0]+'" stroke="'+palette(k)[0]+'" stroke-width="1.3" stroke-linejoin="round"/>';
    icons+=svg("g",'data-goal="'+k+'"',marker+(k.startsWith("U")?"":label(x,y,k,"white",15)));
  }
  $("board").innerHTML=grid+'<g id="others"></g><g id="track"></g>'+icons+'<g id="cursor" pointer-events="none"></g>';
}

function tables() {
  for (let r of rows) {
    const k=r.goal, [color,tint]=palette(k);
    const tr=document.createElement("tr");
    tr.dataset.goal=k;
    tr.style.setProperty("--tone",color);
    tr.style.setProperty("--tint",tint);
    tr.innerHTML='<td><button aria-label="'+display(k)+' 경로 선택">'+symbol(k)+' '+display(k)+'</button></td>'+
      '<td>+'+r.reward+'</td><td>'+r.mean_steps.toFixed(2)+'</td><td>'+r.mean_return.toFixed(2)+'</td>';
    $(r.split).append(tr);
  }
  const conditions={"0.075":"가우시안 σ = 0.075","0.15":"가우시안 σ = 0.15",uniform:"균등 입력",turn:"경로 지정"};
  for(let r of fork) {
    const name=r.stopped==="True"?"정지 후 σ = 0.15":conditions[r.policy];
    $("forkRows").insertAdjacentHTML("beforeend","<tr><td>"+name+"</td><td>"+pct(r.east,r.n)+"</td><td>"+pct(r.R,r.n)+"</td><td>"+pct(r.D,r.n)+"</td></tr>");
  }
  for (let i=0;i<50;i++)select.add(new Option((i+1)+" / 50",i));
  select.value="4";
  document.querySelectorAll("[data-goal]").forEach(el=>el.addEventListener("click",()=>{
    load(el.dataset.goal);
    if (el.matches("tr") && window.matchMedia("(max-width:825px)").matches) {
      $("maze").scrollIntoView({block:"start"});
    }
  }));
}

function line(coords,c,w,extra="") {
  return '<polyline points="'+coords.map(p=>p.join(",")).join(" ")+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
}
function background() {
  $("others").innerHTML=$("other").checked ? rows.filter(r=>r.split==="offline"&&r.goal!==goal)
    .map(r=>line(points(episodes[r.goal][+select.value]),"#afc8eb",4.3)).join(""):"";
}
function stop(){
  clearTimeout(timer);
  timer=null;
  $("play").textContent="▶";
  $("play").setAttribute("aria-label","재생");
}
function load(k) {
  stop();
  goal=k;
  const current=rows.find(r=>r.goal===k);
  run=episodes[k][+select.value];
  path=points(run);
  total=path.length-1;
  const color=palette(k)[0];
  $("dest").textContent=symbol(k)+" "+display(k);
  $("dest").style.color=color;
  $("kind").textContent=(current.split==="offline"?"시연":"평가")+" · ("+goals[k].join(", ")+") · seed "+run.seed;
  $("value").textContent=(run.ticks/100).toFixed(2)+"초 · Return "+(current.reward*current.gamma**(total-1)).toFixed(2);
  time.max=total;
  time.style.accentColor=color;
  document.querySelectorAll(".routes tr[data-goal]").forEach(el=>{
    const active=el.dataset.goal===goal;
    el.classList.toggle("selected",active);
    el.querySelector("button").setAttribute("aria-pressed",active);
  });
  background();
  seek(total);
}
function pair(s,i){
  return (s[i]/1000).toFixed(2)+", "+(s[i+1]/1000).toFixed(2);
}
function seek(n){
  time.value=n;
  n=+time.value;
  const s=run.samples[n], [x,y]=path[n], c=palette(goal)[0];
  $("track").innerHTML=(n<total?line(path,c,4.2,'opacity=".42" stroke-dasharray="4 7"'):"")+
    (n>0?line(path.slice(0,n+1),c,5.2):"")+
    path.slice(1,Math.min(total,n+1)).map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="1.9" fill="#fff"/>').join("");
  const goalCenter=pos(goals[goal]);
  $("cursor").innerHTML='<circle cx="'+goalCenter[0]+'" cy="'+goalCenter[1]+'" r="18.5" fill="none" stroke="'+c+'" stroke-width="2" />'+
    '<circle cx="'+x+'" cy="'+y+'" r="'+(n===total?5:7)+'" fill="#ffbb24" stroke="#493618" stroke-width="1.7"/>';
  $("clock").value=n+" / "+total;
  $("pos").textContent=pair(s,0);
  $("vel").textContent=pair(s,2);
  $("force").textContent=n===total?"종료":pair(s,4);
}
function advance() {
  const i=+time.value;
  if(i===total){stop();return}
  const delay=i===total-1 ? (run.ticks-i*10)*10 : 100;
  timer=setTimeout(()=>{seek(i+1);advance()},delay);
}
$("play").onclick=()=>{
  if(timer){stop();return}
  if(+time.value===total)seek(0);
  $("play").textContent="Ⅱ";
  $("play").setAttribute("aria-label","일시 정지");
  advance();
};
time.oninput=()=>{stop();seek(time.value)};
select.onchange=()=>load(goal);
$("other").onchange=background;
document.addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey ||
     e.target.matches("select,video,input[type=range]") || $("board").getBoundingClientRect().bottom<0)return;
  e.preventDefault();
  stop();
  seek(+time.value+(e.key==="ArrowRight"?1:-1));
});

const movie=$("movie"), firstCaption=$("caption").textContent;
function clip(index) {
  const name=index?"maze-v4-turn":"maze-v4-10hz";
  movie.pause();
  movie.poster=name+".jpg";
  movie.src=name+".mp4";
  movie.setAttribute("aria-label",index?"우회전 시점 비교":"D 시연과 R 경로 지정 평가");
  $("file").href=name+".mp4";
  document.querySelector(".jump").style.display=index?"none":"flex";
  document.querySelectorAll("[data-clip]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.clip===index));
  $("caption").textContent=index?
    "D 시연 5번에서 힘을 주기 시작하는 위치만 바꾼 결과예요. 왼쪽은 (1, 11)부터, 오른쪽은 (1, 12)부터 오른쪽으로 밀어요. 영상은 0.2배속입니다.":firstCaption;
}
document.querySelectorAll("[data-clip]").forEach(b=>b.onclick=()=>clip(+b.dataset.clip));
$("jump1").onclick=()=>{movie.currentTime=0;movie.play()};
$("jump2").onclick=()=>{movie.currentTime=8.8;movie.play()};
$("turnFilm").onclick=()=>{clip(1);$("video").scrollIntoView();movie.play()};
movie.onplay=stop;
function navigation(){
  const section=Array.from(document.querySelectorAll("main > [id]")).filter(s=>s.getBoundingClientRect().top<window.innerHeight*.33).pop();
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash==="#"+(section?.id || "maze"))a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  });
}
setupBoard();
tables();
load("D");
navigation();
window.addEventListener("scroll",navigation,{passive:true});
