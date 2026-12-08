/* Shared browser and Node measurement functions. Coordinates use a 320 × 180 raster. */
const Optics = (() => {
  const version = '0.1.3';
  function edge(frame, cx, cy, halfWidth, halfHeight) {
    const {data, width, height} = frame;
    const left = Math.round(cx*width)-halfWidth, mid = Math.round(cy*height);
    if (left<0 || left+2*halfWidth>=width || mid-halfHeight<1 || mid+halfHeight>=height) return null;
    const row = y => {
      let sum = 0;
      for (let x=left;x<=left+2*halfWidth;x++) {
        const i=4*(y*width+x);
        sum+=(data[i]*.21+data[i+1]*.72+data[i+2]*.07);
      }
      return sum/(2*halfWidth+1);
    };
    let best=0, position=null, previous=row(mid-halfHeight-1);
    for(let y=mid-halfHeight;y<=mid+halfHeight;y++) {
      const current=row(y), contrast=current-previous;
      if(contrast>best) {best=contrast; position=y;}
      previous=current;
    }
    return best>=15 ? position : null;
  }
  /* Sub-pixel edge: the contrast-weighted centre of the best row and its two neighbours.
     Whole-pixel edges round each reading by up to half a pixel, enough on a small gel peak to
     fail the 5 % repeatability check on a steady jig (sim/README.md, finding 1). */
  function edgeSubpixel(frame, cx, cy, halfWidth, halfHeight) {
    const best=edge(frame,cx,cy,halfWidth,halfHeight);
    if(best==null) return null;
    const {data,width}=frame, left=Math.round(cx*width)-halfWidth;
    const row=y=>{
      let sum=0;
      for(let x=left;x<=left+2*halfWidth;x++){const i=4*(y*width+x);sum+=(data[i]*.21+data[i+1]*.72+data[i+2]*.07);}
      return sum/(2*halfWidth+1);
    };
    let num=0, den=0;
    for(let y=best-1;y<=best+1;y++){
      if(y-1<0||y>=frame.height) continue;
      const c=Math.max(0,row(y)-row(y-1)); num+=c*y; den+=c;
    }
    return den>0 ? num/den : best;
  }
  function signature(data) {
    let hash=2166136261;
    for(let i=0;i<data.length;i+=4) hash=Math.imul(hash^data[i],16777619);
    return hash>>>0;
  }
  function evaluate(samples, scale, release=0, window_s=2) {
    const reasons=[];
    const valid=samples.filter(r=>r.surface!=null && r.marker!=null);
    const baseline=valid[0];
    const rows=samples.map(r=>({...r, raw_px: baseline && r.surface!=null ? r.surface-baseline.surface:null,
      camera_px: baseline && r.marker!=null ? r.marker-baseline.marker:null,
      relative_px: baseline && r.surface!=null && r.marker!=null ? (r.surface-baseline.surface)-(r.marker-baseline.marker):null}));
    if(samples.length<8) reasons.push('Too few decoded frames');
    if(valid.length!==samples.length) reasons.push('Boundary or fixed marker lost');
    if(!Number.isFinite(scale)||scale<=0) reasons.push('Image scale missing');
    const intervals=samples.slice(1).map((r,i)=>r.t-samples[i].t);
    const median=[...intervals].sort((a,b)=>a-b)[Math.floor(intervals.length/2)];
    if(intervals.some(v=>v<=0||v>Math.max(.15,2.2*median))) reasons.push('Irregular frame timing or dropped frames');
    if(samples.some((r,i)=>i>0 && r.signature===samples[i-1].signature)) reasons.push('Repeated decoded image; verify timing witness');
    if(rows.some(r=>Math.abs(r.camera_px)>2)) reasons.push('Fixed marker moved more than 2 analysis pixels');
    const post=rows.filter(r=>r.relative_px!=null && r.t>=release && r.t<=release+window_s);
    if(!post.length || !Number.isFinite(release) || release<0 || !baseline || release<baseline.t-.06) reasons.push('Release outside measured interval');
    if(post.length && samples.at(-1).t+1e-6<release+window_s) reasons.push('Clip ends before the post-release window is complete');
    const peak=post.length?Math.max(...post.map(r=>Math.abs(r.relative_px))):null;
    return {version,rows,window_s,peak_px:peak,peak_mm:peak!=null && scale>0?peak/scale:null,reasons,
      state:reasons.length?'Measurement unusable':'Optical feature available', decision:'Cut recommendation withheld — no validated recipe-specific cup-to-vat calibration.'};
  }
  function references(csv){
    const lines=csv.trim().replace(/^\uFEFF/,'').split(/\r?\n/);
    const header=lines.shift();
    const field=header==='time_s,storage_modulus_Pa'?'storage_modulus_Pa':header==='time_s,firmness_N'?'firmness_N':null;
    if(!field || !lines.length) throw Error('Use time_s,storage_modulus_Pa or time_s,firmness_N with one or more readings.');
    let prev=-Infinity;
    return lines.map((line,i)=>{
      const cells=line.split(',');
      const [t,n]=cells.map(Number);
      if(cells.length!==2||cells.some(c=>!c.trim())||![t,n].every(Number.isFinite)||t<=prev||t<0||n<0) throw Error('Invalid reference reading on line '+(i+2));
      prev=t;return {time_s:t,[field]:n};
    });
  }
  return {version,edge,edgeSubpixel,signature,evaluate,references};
})();
if(typeof module!=='undefined') module.exports=Optics;

