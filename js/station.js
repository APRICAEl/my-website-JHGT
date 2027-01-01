(() => {
 const categories=[
  ['经济实力','GDP','人均GDP','经济增速'],
  ['人口活力','常住人口','人口增长率','城镇化率'],
  ['文旅热度','游客接待量','旅游收入','人均旅游消费'],
  ['文化底蕴','全国重点文物保护单位数量','国家级非遗','博物馆数量'],
  ['产业结构','第三产业占比','第一产业占比','第二产业占比']
 ];
 const format=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
 let data=[],current,category=0,gdpMax=1,growthStart=0;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 fetch('assets/culture/city-metrics.json?v=workbook2025').then(response=>response.ok?response.json():[]).catch(()=>[]).then(rows=>{data=rows;gdpMax=Math.max(1,...rows.map((_,i)=>gdp2025(i)??0));if(current){growthStart=performance.now();showMetrics()}});
 function metrics(index){
  const row=data[index];
  if(!row)return [];
  const group=row.workbookMetrics?.groups[category]??[];
  if(category!==0)return group;
  const value=gdp2025(index);
  return value===undefined?group:[{value,unit:'亿元',year:2025},...group.slice(1)];
 }
 function gdp2025(index){
  return data[index]?.gdp?.points.find(([year])=>year===2025)?.[1];
 }
 function display(value,figure){
  return value?figure(value.value)+(value.unit==='%'?'%':' <span>'+value.unit+'</span>'):'暂无数据';
 }
 function metricTrend(entry,graph){
  const points=entry.points??[entry];
  const values=points.map(point=>point.value);
  const high=Math.max(...values),low=Math.min(...values);
  const pad=Math.max((high-low)*.14,Math.abs(high)*.012,.01);
  return graph([values],high+pad,points.map(point=>point.year),points.length-1,low-pad,entry.unit,points.map(point=>point.estimated));
 }
 function auxiliaryTile(label,entry,figure,graph){
  if(!entry)return `<div class="capRail">${label}</div><div class="metricRail">暂无数据</div>`;
  return `<div class="capRail">${label}<span>${entry.year} 年</span></div>
  <div class="metricRail">${display(entry,figure)}</div>${metricTrend(entry,graph)}
  <div class="fineRail">年度指标面板</div>`;
 }
 function showMetrics(){
  const {index,card,info,stations,figure,graph}=current;
  const [,title,...labels]=categories[category];
  const [primary,...secondary]=metrics(index);
  const workbook=data[index]?.workbookMetrics;
  const workbookGDP=workbook?.groups[0][0];
  const comparisons=new Map();
  for(const [i,station] of stations.entries()){
   const [value]=metrics(i);
   const city=(category===0&&value?.year===2025?data[i]?.gdp?.city:data[i]?.workbookMetrics?.city)??station[1];
   if(value&&primary&&value.year===primary.year)comparisons.set(city,value);
  }
  const ranked=[...comparisons].sort((a,b)=>b[1].value-a[1].value);
  const selectedCity=(category===0&&primary?.year===2025?data[index]?.gdp?.city:workbook?.city)??stations[index][1];
  const selectedIndex=ranked.findIndex(([city])=>city===selectedCity);
  const selectedRank=primary?1+ranked.filter(([,value])=>value.value>primary.value).length:0;
  const peers=ranked.slice(0,5);
  if(selectedIndex>=5)peers.push(ranked[selectedIndex]);
  const maximum=peers[0]?.[1].value||1;
  info.querySelector('[data-primary]').innerHTML=`<div class="capRail">${title}<span>${primary?primary.year+' 年':''}</span></div>
  <div class="metricRail">${display(primary,figure)}</div>
  <div class="barsRail">${peers.map(([city,value],i)=>{
   const active=city===selectedCity;
   const appended=active&&selectedIndex>=5;
   return `<div class="gdp-comparison${active?' is-current':''}${appended?' is-appended':''}"${active?' aria-current="true"':''}><span>${city}</span><i style="width:${value.value/maximum*100}%;--j:${i}"></i><b>${format.format(value.value)}</b>${appended?`<small class="comparison-rank">第 ${selectedRank} 名</small>`:''}</div>`;
  }).join('')}</div>
  ${primary?`<div class="fineRail">${selectedCity} · ${primary.unit}${category===0&&primary.year===2025?' · 初步核算':''}</div>`:''}
  ${category===0&&workbookGDP?`<details class="fineRail"><summary>${workbook.city} · 年度面板 GDP</summary>
  <div>${workbookGDP.year} 年 · ${format.format(workbookGDP.value)} 亿元</div>
  ${metricTrend(workbookGDP,graph)}</details>`:''}`;

  card.querySelector('[data-first-aux]').innerHTML=auxiliaryTile(labels[0],secondary[0],figure,graph);
  info.querySelector('[data-secondary]').innerHTML=auxiliaryTile(labels[1],secondary[1],figure,graph);
 }
 window.stationData={
  render(index,card,info,stations,figure,graph,onReplay,onPulse){
   current={index,card,info,stations,figure,graph};
   growthStart=performance.now();
   info.innerHTML=`<div class="wing">
   <div class="tile"><div class="station-metric-picker" role="group" aria-label="城市数据类别">${categories.map(([label],i)=>`<button type="button" aria-pressed="${i===category}">${label}</button>`).join('')}</div><div data-primary></div></div>
   <div class="tile" data-secondary></div>
   <div class="railActions"><button id="cityReplay">↻ 重播</button><button id="viewPulse">城市脉动 ↗</button></div></div>`;
   const buttons=[...info.querySelectorAll('.station-metric-picker button')];
   buttons.forEach((button,i)=>{
    button.onclick=()=>{
     if(category===i)return;
     category=i;
     buttons.forEach((option,j)=>option.setAttribute('aria-pressed',String(i===j)));
     showMetrics();
    };
   });
   info.querySelector('#cityReplay').onclick=onReplay;
   info.querySelector('#viewPulse').onclick=onPulse;
   showMetrics();
  },
  drawGDP(ctx,hits,focus,width,height,time){
   ctx.save();
   let label;
   for(const {i,x,y} of hits){
    const value=gdp2025(i);
    if(!value||x<0||x>width||y<0||y>height)continue;
    const active=i===focus;
    const progress=active&&!reducedMotion.matches?Math.min(1,Math.max(0,(time-growthStart)/1050)):1;
    const growth=1-(1-progress)**3;
    if(growth<.005)continue;
    const length=Math.min(height*.23,width*.27)*Math.sqrt(value/gdpMax)*growth;
    const tip=y-length;
    const base=Math.min(active?22:13,length*.26);
    const shade=ctx.createLinearGradient(x,y,x,tip);
    shade.addColorStop(0,active?'#ed712000':'#b9682400');
    shade.addColorStop(.19,active?'#ef821f92':'#ba722a50');
    shade.addColorStop(.56,active?'#ffae26e8':'#dc943587');
    shade.addColorStop(1,active?'#fff8ba':'#efd49cb8');
    if(active){
     const halo=ctx.createRadialGradient(x,y,0,x,y,base*1.8);
     halo.addColorStop(0,'#ff9d324d');
     halo.addColorStop(1,'#ff9d3200');
     ctx.fillStyle=halo;
     ctx.fillRect(x-base*1.8,y-base*1.8,base*3.6,base*3.6);
    }
    ctx.fillStyle=shade;
    ctx.beginPath();
    ctx.moveTo(x-base,y);
    ctx.bezierCurveTo(x-base*.93,y-length*.22,x-base*.23,y-length*.18,x,tip);
    ctx.bezierCurveTo(x+base*.23,y-length*.18,x+base*.93,y-length*.22,x+base,y);
    ctx.closePath();ctx.fill();
    ctx.fillStyle=active?'#fff8ca':'#e2c897';
    ctx.beginPath();ctx.arc(x,tip,active?1.8:1,0,Math.PI*2);ctx.fill();
    if(active&&progress>.45)label={x,tip,value,city:data[i].gdp.city};
   }
   ctx.restore();
   return label;
  },
  drawGDPLabel(ctx,label,width,height){
   if(label){
    ctx.save();
    const x=Math.max(8,Math.min(width-130,label.x+12));
    const y=Math.max(8,Math.min(height-46,label.tip-4));
    ctx.fillStyle='#151413';ctx.fillRect(x,y,122,38);
    ctx.fillStyle='#ffae33';ctx.fillRect(x,y,2,38);
    ctx.textAlign='left';ctx.textBaseline='top';
    ctx.font='10px sans-serif';ctx.fillStyle='#d9c6aa';
    ctx.fillText('2025 GDP · '+label.city,x+8,y+5);
    ctx.font='600 13px sans-serif';ctx.fillStyle='#ffdf9e';
    ctx.fillText(format.format(label.value)+' 亿元',x+8,y+19);
    ctx.restore();
   }
  }
 };
})();
