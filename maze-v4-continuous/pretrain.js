"use strict";
(() => {
  // The two exported tables contain only simple numeric and categorical fields.
  function parse(text) {
    const [head, ...lines] = text.trim().split("\n");
    const fields = head.split(",");
    return lines.map(line => Object.fromEntries(line.split(",").map((v,i) =>
      [fields[i], i<3 || !v ? v : Number(v)])));
  }
  const data=parse(pretraining.summary), seeds=parse(pretraining.seeds);
  const sample=data.filter(row=>row.evaluation==="sample"), iql=sample.filter(row=>row.method==="IQL");
  const actors=["gaussian","flow"], names={gaussian:"Gaussian",flow:"Flow Matching"};
  const taus=[...new Set(iql.map(r=>r.tau))], betas=[...new Set(iql.map(r=>r.beta))];
  const title=a=>'<span class="actor-name '+a+'">'+names[a]+'</span>';
  const rate=v=>(100*v).toFixed(1)+"%";
  const score=r=>r.Return.toFixed(2)+' <small>± '+r.Return_sd.toFixed(2)+'</small>';
  const count=r=>Math.round(1000*r.R).toLocaleString("en-US")+" / 1,000";
  const setting=r=>r.method==="BC"?"BC":"IQL · τ "+r.tau+" · β "+r.beta;
  const winner=a=>iql.filter(r=>r.actor===a).reduce((x,y)=>x.Return>y.Return?x:y);
  let method="IQL";
  for(const [id,options] of [["tau",taus],["beta",betas]]) {
    for(const v of options) $(id).add(new Option(v,v));
    $(id).value=winner("gaussian")[id];
    $(id).onchange=update;
  }
  const same=r=>r.method===method && (method==="BC" || (r.tau===+$("tau").value && r.beta===+$("beta").value));
  function table(head,body) {
    return '<table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join("")+
      '</tr></thead><tbody>'+body.map(cells=>'<tr>'+cells.map((v,i)=>
        i?'<td data-label="'+head[i]+'">'+v+'</td>':'<th scope="row">'+v+'</th>').join("")+'</tr>').join("")+'</tbody></table>';
  }
  const best=[...actors.map(a=>sample.find(r=>r.method==="BC"&&r.actor===a)),...actors.map(winner)];
  $("top-policies").innerHTML=table(["학습 조건","Actor","할인 Return","A 도달","A–H 도달","세모","시간 초과","D 분기","R 도달"],
    best.map((r,i)=>['<a href="#comparison" data-best="'+i+'" aria-label="'+names[r.actor]+' '+setting(r)+' 조건으로 비교">'+setting(r)+' ↓</a>',
      title(r.actor),score(r),rate(r.A),rate(r.star),rate(r.triangle),rate(r.timeout),rate(r.gate),count(r)]));
  document.querySelectorAll("[data-best]").forEach(link=>link.onclick=()=>{
    const r=best[link.dataset.best];
    method=r.method;
    if(method==="IQL"){ $("tau").value=r.tau; $("beta").value=r.beta; }
    update();
  });

  function heatmaps(){
    const field=$("measure").value;
    const percent=!["Return","steps","Return_sd"].includes(field);
    const fmt=v=>percent?rate(v).slice(0,-1):v.toFixed(2);
    const metric=$("measure").selectedOptions[0].text+(percent?" (%)":"");
    const values=iql.map(r=>r[field]), min=Math.min(...values), max=Math.max(...values);
    $("heat-pair").innerHTML=actors.map(a=>{
      const rows=taus.map(t=>[t,...betas.map(b=>{
        const v=iql.find(r=>r.actor===a && r.tau===t && r.beta===b)[field];
        const f=(v-min)/(max-min);
        return '<button type="button" data-t="'+t+'" data-b="'+b+'" style="--shade:'+f+';color:'+
          (f>.62?"#fff":"#142942")+'" aria-label="'+names[a]+' τ '+t+' β '+b+' '+metric+' '+fmt(v)+'">'+fmt(v)+'</button>';
      })]);
      return '<div><h3>'+title(a)+'</h3>'+table(["τ \\ β",...betas],rows)+'</div>';
    }).join("");
    $("scale").innerHTML=metric+' &nbsp; '+fmt(min)+' <i></i> '+fmt(max);
    $("heat-pair").querySelectorAll("button").forEach(b=>b.onclick=()=>{
      method="IQL"; $("tau").value=b.dataset.t; $("beta").value=b.dataset.b;
      update();
    });
    highlight();
  }
  function highlight(){
    $("heat-pair").querySelectorAll("button").forEach(b=>{
      const active=method==="IQL" && b.dataset.t===$("tau").value && b.dataset.b===$("beta").value;
      b.setAttribute("aria-pressed", active);
    });
  }
  // Share the geometry, coordinate transform and symbols with the demonstration explorer.
  const board=$("board").cloneNode(true);
  board.removeAttribute("id");
  board.querySelectorAll("[data-goal]").forEach(el=>el.removeAttribute("data-goal"));
  board.querySelector("#cursor").remove();
  board.querySelector("#others").remove();
  const track=board.querySelector("#track");
  track.removeAttribute("id");
  track.setAttribute("class","eval-paths");
  for (const a of actors) {
    const figure=document.createElement("div");
    figure.innerHTML='<h3>'+title(a)+'<span id="result-'+a+'"></span></h3>';
    const map=board.cloneNode(true);
    map.id="map-"+a;
    figure.append(map);
    $("policy-maps").append(figure);
  }
  function draw(r) {
    const key=(method==="BC"?"bc":"iql-"+r.tau.toFixed(1)+"-"+(Number.isInteger(r.beta)?r.beta.toFixed(1):r.beta))+"-"+r.actor;
    const map=$("map-"+r.actor);
    map.setAttribute("aria-label",setting(r)+" "+names[r.actor]+" 시드 0의 첫 30회 평가 궤적");
    map.querySelector(".eval-paths").innerHTML=pretraining.paths[key].map(data=>{
      const bytes=new DataView(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
      const xy=[];
      for(let i=0;i<bytes.byteLength;i+=4){
        const [x,y]=pos([start[0]+bytes.getInt16(i,true)/100,start[1]+bytes.getInt16(i+2,true)/100]);
        xy.push([+x.toFixed(2),+y.toFixed(2)]);
      }
      return line(xy,r.actor==="gaussian"?"#007d85":"#7540c4",3.4,'opacity=".36"');
    }).join("");
    $("result-"+r.actor).innerHTML='Return <b>'+r.Return.toFixed(2)+'</b>';
  }
  function update() {
    document.querySelectorAll("[data-method]").forEach(b=>b.setAttribute("aria-pressed",method===b.dataset.method));
    $("tau").disabled=$("beta").disabled=method==="BC";
    highlight();
    const [g,f]=actors.map(a=>sample.find(r=>same(r)&&r.actor===a));
    $("selection").textContent=setting(g)+" 비교 ↓";
    draw(g); draw(f);
    const columns=["지표","Gaussian","Flow Matching"];
    $("comparison-data").innerHTML=table(columns,[
      ["할인 Return",score(g),score(f)],["A 도달",rate(g.A),rate(f.A)],
      ["A–H 도달",rate(g.star),rate(f.star)],["세모 도달",rate(g.triangle),rate(f.triangle)],
      ["시간 초과",rate(g.timeout),rate(f.timeout)],["D 분기 방문",rate(g.gate),rate(f.gate)],
      ["R 통로 진입",rate(g.east),rate(f.east)],["R 도달",count(g),count(f)],
      ["평균 스텝",g.steps.toFixed(2),f.steps.toFixed(2)]]);
    const bySeed=seeds.filter(r=>r.evaluation==="sample"&&same(r));
    $("per-seed").innerHTML='<div>'+table(["목표",...columns.slice(1)],
      Array.from("ABCDEFGHR",k=>[k,rate(g[k]),rate(f[k])]))+'</div><div>'+
      table(["시드",...columns.slice(1)],Array.from({length:10},(_,i)=>[i,...actors.map(a=>
        bySeed.find(r=>r.actor===a&&r.seed===i).Return.toFixed(2))]))+'</div>';
    const m=data.find(r=>r.evaluation==="mean"&&same(r));
    $("mean-policy").innerHTML=table(["Gaussian","표집 행동","평균 행동"],[
      ["할인 Return",score(g),score(m)],["A–H 도달",rate(g.star),rate(m.star)],
      ["A 도달",rate(g.A),rate(m.A)],["D 분기 방문",rate(g.gate),rate(m.gate)],
      ["시간 초과",rate(g.timeout),rate(m.timeout)]]);
  }
  document.querySelectorAll("[data-method]").forEach(b=>b.onclick=()=>{method=b.dataset.method;update()});
  $("measure").onchange=heatmaps;
  heatmaps(); update();
})();
