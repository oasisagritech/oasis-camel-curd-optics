const test=require('node:test');
const assert=require('node:assert/strict');
const optics=require('../website/products/camel-curd-optics/optics.js');
const rows=()=>Array.from({length:12},(_,i)=>({t:i*.05,signature:i,marker:78,surface:86+(i===4?6:0)}));
const run=(r,scale=2.5)=>optics.evaluate(r,scale,.1,.3);
test('measured feature retains pixel and physical units',()=>{const a=run(rows());assert.equal(a.peak_px,6);assert.equal(a.peak_mm,2.4);assert.deepEqual(a.reasons,[]);assert.match(a.decision,/withheld/);});
test('camera movement cancels a common translation and invalidates the clip',()=>{const r=rows().map((v,i)=>({...v,marker:78+i,surface:86+i}));const a=run(r);assert.equal(a.peak_px,0);assert.match(a.reasons.join(),/marker moved/);});
test('missing scale, missing samples, missing release and repeated images fail',()=>{assert.match(run(rows(),null).reasons.join(),/scale/);assert.match(run([]).state,/unusable/);assert.match(optics.evaluate(rows(),2,NaN).reasons.join(),/Release/);const r=rows();r[5].signature=4;assert.match(run(r).reasons.join(),/Repeated/);});
test('irregular time and disappearing edge are retained in diagnostics',()=>{const r=rows();r[4].t+=.19;r[5].surface=null;const a=run(r);assert.match(a.reasons.join(),/timing/);assert.match(a.reasons.join(),/lost/);assert.equal(a.rows[5].relative_px,null);});
test('flat images are rejected and a dark-to-light boundary is located',()=>{const f={width:50,height:50,data:new Uint8ClampedArray(10000)};assert.equal(optics.edge(f,.5,.5,3,10),null);f.data.fill(220,4*50*24);assert.equal(optics.edge(f,.5,.5,3,10),24);});
test('sub-pixel edge finds a boundary that falls inside a pixel',()=>{const f={width:50,height:50,data:new Uint8ClampedArray(10000)};assert.equal(optics.edgeSubpixel(f,.5,.5,3,10),null);f.data.fill(220,4*50*25);assert.equal(optics.edgeSubpixel(f,.5,.5,3,10),25);f.data.fill(110,4*50*24,4*50*25);assert.equal(optics.edgeSubpixel(f,.5,.5,3,10),24.5);});
test('timestamped references reject missing, repeated or nonnumeric readings',()=>{assert.equal(optics.references('time_s,firmness_N\n0,0.4')[0].firmness_N,.4);for(const s of ['0,','0,n/a','0,1\n0,2'])assert.throws(()=>optics.references('time_s,firmness_N\n'+s));});


test('rheometer readings retain Pa; truncated post-release window is flagged',()=>{assert.equal(optics.references('time_s,storage_modulus_Pa\n0,12')[0].storage_modulus_Pa,12);assert.match(optics.evaluate(rows(),2.5,.1).reasons.join(),/window/);});
