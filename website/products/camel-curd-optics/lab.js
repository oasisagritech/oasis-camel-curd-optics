'use strict';
const $ = id=>document.getElementById(id);
const video=$('video'), overlay=$('overlay'), ctx=overlay.getContext('2d',{willReadFrequently:true});
let sourceName='', modeled=false, objectURL='', result=null, samples=[], refs=[], refName=null;
let active=false, generation=0, refGeneration=0, frameTicket=0, timeout=0;
const roiDefaults={surfaceX:74,surfaceY:48,markerX:12,markerY:44};
for(const [id,value] of Object.entries(roiDefaults)){
  const label=document.createElement('label');
  label.textContent=id.startsWith('marker')?'Marker ':'Surface ';
  label.append(id.endsWith('X')?'centre X (%)':'centre Y (%)');
  const input=document.createElement('input');
  Object.assign(input,{id,type:'number',min:0,max:100,step:.5,value});
  label.append(input);$('regions').append(label);
}
const numeric=id=>$(id).value.trim()===''?null:Number($(id).value);
const roi=()=>Object.fromEntries(Object.keys(roiDefaults).map(k=>[k,numeric(k)]));
function render(t=video.currentTime){
  if(video.readyState<2) return null;
  ctx.drawImage(video,0,0,320,180);
  const image=ctx.getImageData(0,0,320,180);
  const row={t,signature:Optics.signature(image.data)};
  for(const [key,w,h,color] of [['surface',7,21,'#81f7d2'],['marker',6,20,'#ffbf61']]){
    const x=numeric(key+'X')/100,y=numeric(key+'Y')/100;
    const pos=Optics.edgeSubpixel(image,x,y,w,h);
    row[key]=pos;ctx.strokeStyle=color;ctx.lineWidth=1;
    ctx.strokeRect(Math.round(x*320)-w-.5,Math.round(y*180)-h-.5,2*w+1,2*h+1);
    if(pos!=null){ctx.fillStyle='white';ctx.fillRect(Math.round(x*320)-w-4,Math.round(pos),2*w+8,1);}
  }
  const text=key=>row[key]==null?'unavailable':row[key].toFixed(1)+' px';
  const ref=refs.filter(r=>r.time_s<=t+.0001).at(-1);
  $('readout').textContent=t.toFixed(2)+' s  ·  surface '+text('surface')+'  ·  marker '+text('marker')+
    (ref?'  ·  reference '+(ref.storage_modulus_Pa!=null?ref.storage_modulus_Pa+' Pa':ref.firmness_N+' N')+' at '+ref.time_s+' s':'  ·  reference unavailable');
  return row;
}
function chart(){
  const c=$('chart'),g=c.getContext('2d'),w=c.width,h=c.height;
  g.fillStyle='#19172e';g.fillRect(0,0,w,h);
  const rows=result?.rows||[],ymax=Math.max(2,...rows.map(r=>Math.abs(r.relative_px||0)));
  const end=rows.at(-1)?.t||1, x=t=>55+(w-82)*t/end, y=p=>84-p*55/ymax;
  g.font='18px sans-serif';g.fillStyle='#d1cadd';g.strokeStyle='#51485e';g.lineWidth=1;
  for(const level of [ymax,0,-ymax]){
    g.beginPath();g.moveTo(52,y(level));g.lineTo(w-20,y(level));g.stroke();g.fillText(String(Math.round(level*10)/10),16,y(level)+5);
  }
  g.fillText('px',12,18);g.fillText('0 s',52,h-12);g.fillText(end.toFixed(2)+' s',w-85,h-12);
  if(!rows.length){g.fillText('Run analysis to draw the response.',85,72);return;}
  g.strokeStyle='#85edc6';g.lineWidth=3;g.beginPath();let joined=false;
  for(const row of rows){if(row.relative_px==null){joined=false;continue;} if(joined)g.lineTo(x(row.t),y(row.relative_px));else g.moveTo(x(row.t),y(row.relative_px));joined=true;}g.stroke();
  if(numeric('release')!=null){g.fillStyle='#ffbe69';g.fillRect(x(numeric('release')),18,2,126);}
}
function stop(){
  active=false;clearTimeout(timeout);
  if(frameTicket && video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(frameTicket);
  frameTicket=0;video.pause();video.controls=true;$('run').disabled=false;$('cancel').hidden=true;
}
function reset(message){
  stop();result=null;samples=[];
  $('status').textContent=message;$('caption').textContent='Marker-corrected vertical displacement (analysis px) against clip time (s). Positive points down.';chart();
}
function source(kind,file){
  generation++;refGeneration++;reset('Ready for analysis.');
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL='';refs=[];refName=null;$('reference').value='';$('score').selectedIndex=0;
  for(const k of ['sample','recipe','lag','cup','vat','method'])$(k).value='';
  for(const k in roiDefaults)$(k).value=roiDefaults[k];
  modeled=kind!=='upload'||/^modeled-/.test(file?.name||'');
  $('provenance').value=modeled?'modeled':'unknown';$('provenance').disabled=modeled;
  sourceName=file?.name||(kind==='upload'?'':'modeled-'+kind+'-v1.mp4');
  $('source').textContent=modeled?'Modeled demonstration · '+sourceName:'Local video · provenance supplied by operator';
  $('scale').value=kind==='upload'?'':'2.5';$('release').value=kind==='upload'?'':'0.55';
  $('refstate').textContent='Reference unavailable.';$('readout').textContent='Waiting for video.';
  $('decision').textContent='Cut recommendation withheld. Recipe-specific cup-to-vat calibration is unavailable.';
  ctx.clearRect(0,0,320,180);
  if(file){objectURL=URL.createObjectURL(file);video.src=objectURL;}
  else if(kind==='upload'){video.removeAttribute('src');video.load();$('status').textContent='Choose a short video.';}
  else {video.src='examples/'+sourceName;$('file').value='';}
}
$('mode').onchange=()=>source($('mode').value);
$('file').onchange=()=>{const f=$('file').files[0];if(f){$('mode').value='upload';source('upload',f);}};
video.onloadeddata=()=>{try{render();}catch{reset('Measurement unusable. Launch with the local server in the README.');}};
video.ontimeupdate=()=>{if(!active && video.readyState>=2)render();};
video.onseeked=()=>{if(!active && video.readyState>=2)render();};
video.onerror=()=>{if(video.getAttribute('src'))reset('Measurement unusable. The browser could not decode this clip. Try H.264 MP4.');};
function finish(){
  if(!active)return;
  stop();
  result=Optics.evaluate(samples,numeric('scale'),numeric('release')??NaN);
  $('status').textContent=result.state+(result.reasons.length?' · '+result.reasons.join('. '):' · '+result.rows.length+' frames analyzed.');
  $('caption').textContent=(modeled?'Modeled · ':'')+'Peak in first 2 s after release: '+(result.peak_px??'unavailable')+' analysis px'+(result.peak_mm!=null?' ('+result.peak_mm.toFixed(2)+' mm)':'')+'. Gold line marks the level-stop release. Baseline is the first readable frame.';
  $('decision').textContent=result.decision;chart();
}
video.onended=finish;
$('run').onclick=async()=>{
  const token=++generation;
  reset('Preparing recording…');
  if(!video.requestVideoFrameCallback||video.readyState<2||!Number.isFinite(video.duration)||video.duration>30){
    $('status').textContent='Measurement unusable. Supply a decodable clip up to 30 s in a browser with video frame callbacks.';return;
  }
  active=true;$('run').disabled=true;$('cancel').hidden=false;video.controls=false;
  try{
    if(video.currentTime>.0001)await new Promise((resolve,reject)=>{video.addEventListener('seeked',resolve,{once:true});video.addEventListener('error',()=>reject(new Error('The clip could not be decoded.')),{once:true});video.currentTime=0;});
    if(token!==generation||!active)return;
    const first=render(0);
    if(!first){reset('Measurement unusable. The first frame is not ready.');return;}
    samples=[first];video.playbackRate=1;
    const collect=(_,m)=>{
      if(!active||token!==generation)return;
      const r=render(m.mediaTime);
      if(r && r.t!==samples.at(-1)?.t)samples.push(r);
      frameTicket=video.requestVideoFrameCallback(collect);
    };
    frameTicket=video.requestVideoFrameCallback(collect);
    $('status').textContent='Analyzing decoded frames. Keep this window visible.';
    await video.play();
    if(active && token===generation)timeout=setTimeout(()=>reset('Measurement unusable. Playback stalled.'),1000*(video.duration+8));
  }catch(e){if(token===generation)reset('Measurement unusable. '+e.message);}
};
$('cancel').onclick=()=>{generation++;reset('Analysis cancelled.');};
for(const id of [...Object.keys(roiDefaults),'scale','release']){
  $(id).oninput=()=>{generation++;reset('Settings changed. Analyze the clip again.');if(video.readyState>=2)render();};
}
$('reference').onchange=async()=>{
  const token=++refGeneration,f=$('reference').files[0];refs=[];refName=null;
  if(!f)return;
  try{const readings=Optics.references(await f.text());if(token!==refGeneration)return;
    if(readings.some(r=>r.time_s>video.duration))throw Error('Reference time exceeds clip duration.');
    refs=readings;refName=f.name;$('refstate').textContent=(/^modeled-/i.test(f.name)?'Modeled reference · ':'')+refs.length+' timestamped readings ('+(refs[0].storage_modulus_Pa!=null?'Pa':'N')+') · '+f.name;
  }catch(e){if(token!==refGeneration)return;$('refstate').textContent='Reference unavailable. '+e.message;}
  render();
};
$('provenance').onchange=()=>{
  modeled=$('provenance').value==='modeled';
  $('source').textContent=$('provenance').selectedOptions[0].textContent+' · '+sourceName;
  if(result)finishCaption();
};
function finishCaption(){
  const cap=$('caption');
  cap.textContent=(modeled?'Modeled · ':'')+cap.textContent.replace(/^Modeled · /,'');
}
$('export').onclick=()=>{
  const score=$('score').value;
  const doc={software:'Camel Curd Optics',version:Optics.version,source:sourceName,modeled,provenance:$('provenance').selectedOptions[0].textContent,
    sample_id:$('sample').value||null,recipe_id:$('recipe').value||null,sampling_to_imaging_s:numeric('lag'),cup_C:numeric('cup'),vat_C:numeric('vat'),
    manual_observation:score,roi_center_percent:roi(),analysis_raster_px:[320,180],vertical_px_per_mm:numeric('scale'),release_s:numeric('release'),
    reference_file:refName,reference_method:$('method').value||null,reference_readings:refs,reference_provenance:refName&&/^modeled-/i.test(refName)?'modeled':refName?'operator supplied':'unavailable',
    optical_result:result,measurement_state:score==='Measurement unusable'?'Measurement unusable (manual)':result?.state||$('status').textContent,
    decision:'Cut recommendation withheld',recipe_calibration:null};
  const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=(modeled?'modeled-':'')+'curd-optics-observation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
source('weak');


function compare(){
  const t=Number($('compare').value);
  $('compareTime').value=t.toFixed(2)+' s';
  for(const id of ['compWeak','compShake'])if($(id).readyState>=1)$(id).currentTime=t;
}
$('compare').oninput=compare;
for(const id of ['compWeak','compShake'])$(id).onloadedmetadata=compare;
compare();
