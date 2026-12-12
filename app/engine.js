"use strict";
const Engine = (() => {
  const linear = Array.from({length:256}, (_,n) => {
    const u = n / 255;
    return u <= 0.04045 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4;
  });
  // OKLab coordinates for the sRGB samples and swatches.
  function lab(R,G,B) {
    const r=linear[R], g=linear[G], b=linear[B];
    const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
    const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
    const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return [.2104542553*l+.793617785*m-.0040720468*s,
      1.9779984951*l-2.428592205*m+.4505937099*s,
      .0259040371*l+.7827717662*m-.808675766*s];
  }
  function delta(a,b) {
    return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
  }
  function swatch([code,hex]) {
    const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
    const light=rgb.reduce((v,c,i)=>v+linear[c]*[.2126,.7152,.0722][i],0);
    return {code,hex,lab:lab(...rgb),ink:light>.18?'#171519':'#FFFFFF'};
  }
  function nearest(point,colors,matchHue=false) {
    let best, d=Infinity;
    const chroma=matchHue?Math.hypot(point[1],point[2]):0;
    for(const c of colors) {
      let e=delta(point,c.lab);
      // After reduction, discourage a vivid accent from replacing neighbouring
      // browns of similar lightness. Neutral colours carry no hue penalty.
      if(matchHue){
        const [,a,b]=c.lab;
        e+=4*(chroma*c.chroma-point[1]*a-point[2]*b);
      }
      if(e<d){d=e;best=c;}
    }
    return best;
  }
  // Only removal of a nearest neighbour invalidates a cached distance.
  function reduce(counts,limit) {
    const pairs=new Map();
    while(counts.size>limit){
      let min=Infinity,from,to;
      for(const [a,n] of counts) {
        let pair=pairs.get(a);
        if(!pair || !counts.has(pair.color)){
          pair={distance:Infinity};
          for(const b of counts.keys()){
            if(a===b) continue;
            const d=delta(a.lab,b.lab);
            if(d<pair.distance){pair.distance=d;pair.color=b;}
          }
          pairs.set(a,pair);
        }
        const cost=pair.distance*n;
        if(cost<min){min=cost;from=a;to=pair.color;}
      }
      counts.set(to,counts.get(to)+counts.get(from));
      counts.delete(from);
    }
    return [...counts.keys()];
  }
  function background(p,w,h,white) {
    const skip=new Uint8Array(w*h);
    const q=[];
    for(let i=0;i<skip.length;i++){
      if(p[4*i+3]<128) skip[i]=1;
    }
    if(!white) return skip;
    const seen=new Uint8Array(w*h);
    function visit(i){
      if(seen[i]) return;
      seen[i]=1;
      const o=i*4;
      if(skip[i] || Math.min(p[o],p[o+1],p[o+2])>=238){
        skip[i]=1;q.push(i);
      }
    }
    for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
    for(let i=0;i<q.length;i++){
      const j=q[i];
      if(j%w) visit(j-1);
      if(j%w<w-1) visit(j+1);
      if(j>=w) visit(j-w);
      if(j<w*(h-1)) visit(j+w);
    }
    return skip;
  }
  // In grid space, preserve hard boundaries while averaging similar neighbours.
  // Compute the empty cells from the original sample before changing any tones.
  function adjust(p,w,h,mask,{brightness=0,contrast=0,saturation=0,sharpness=0,optimize=false}){
    if(!optimize && !brightness && !contrast && !saturation && !sharpness) return p;
    const out=new Uint8ClampedArray(p.length);
    const sat=(1+saturation/100)*(optimize?1.1:1);
    const gain=1+contrast/100, offset=brightness*2.55;
    for(let i=0;i<w*h;i++){
      if(mask[i])continue;
      const k=i*4,x=i%w,y=(i/w)|0;
      let r=p[k],g=p[k+1],b=p[k+2];
      let y0=.2126*r+.7152*g+.0722*b, detail=0;
      if(optimize || sharpness){
        let sr=0,sg=0,sb=0,sw=0,sy=0,count=0;
        for(let v=Math.max(y-1,0);v<=Math.min(y+1,h-1);v++){
          for(let u=Math.max(x-1,0);u<=Math.min(x+1,w-1);u++){
            const j=v*w+u;
            if(j===i || mask[j])continue;
            const z=j*4,rr=p[z],gg=p[z+1],bb=p[z+2];
            const spatial=(x===u||y===v)?1:.5;
            sy+=spatial*(.2126*rr+.7152*gg+.0722*bb);count+=spatial;
            if(!optimize)continue;
            const d=(r-rr)**2+(g-gg)**2+(b-bb)**2;
            const weight=spatial*Math.exp(-d/1600);
            sr+=weight*rr;sg+=weight*gg;sb+=weight*bb;sw+=weight;
          }
        }
        const high=count?y0-sy/count:0;
        detail=high*sharpness/60;
        if(optimize){
          // Avoid sharpening subtle texture. Strengthen contrast across larger edges.
          const chroma=Math.max(r,g,b)-Math.min(r,g,b);
          const edgeGain=Math.min(1,Math.max(.08,(125-chroma)/55));
          detail+=Math.sign(high)*Math.min(38,Math.max(0,Math.abs(high)-6)*.82)*edgeGain;
          r=(r*1.6+sr)/(1.6+sw);g=(g*1.6+sg)/(1.6+sw);b=(b*1.6+sb)/(1.6+sw);
          y0=.2126*r+.7152*g+.0722*b;
        }
      }
      const vivid=Math.min(1,Math.max(0,(Math.max(r,g,b)-Math.min(r,g,b)-80)/50));
      const tone=optimize?255*(y0/255)**(1.18-.13*vivid):y0;
      const l=128+(tone+detail-128)*gain+offset;
      out[k]=l+sat*(r-y0);out[k+1]=l+sat*(g-y0);out[k+2]=l+sat*(b-y0);
      out[k+3]=p[k+3];
    }
    return out;
  }
  // Reward locally distinctive colour patches and dark lines in the merge cost.
  // This affects palette selection only, never the actual number of beads.
  function weightAccents(cells,w,h,hist){
    const boosts=new Map();
    for(let i=0;i<cells.length;i++){
      const p=cells[i];
      if(!p) continue;
      const [l,a,b]=p.coords,x=i%w,y=(i/w)|0;
      let light=0,ca=0,cb=0,n=0;
      for(let v=Math.max(y-2,0);v<=Math.min(y+2,h-1);v++){
        for(let u=Math.max(x-2,0);u<=Math.min(x+2,w-1);u++){
          const q=cells[v*w+u];
          if(!q || q===p)continue;
          light+=q.coords[0];ca+=q.coords[1];cb+=q.coords[2];n++;
        }
      }
      if(!n) continue;
      const chroma=Math.hypot(a,b),diff=Math.hypot(a-ca/n,b-cb/n);
      const color=Math.min(1,Math.max(0,(diff-.025)/.055))*Math.min(1,chroma/.12);
      const dark=Math.min(1,Math.max(0,(light/n-l-.12)/.25));
      const importance=Math.max(color*2.5,dark);
      if(importance>0)boosts.set(p.c,(boosts.get(p.c)||0)+importance**2);
    }
    for(const [c,value] of boosts){
      hist.set(c,hist.get(c)+Math.min(value*14,Math.max(8,w*h*.024)));
    }
  }
  function cleanSpecks(cells,w,h){
    const result=cells.map(pt=>pt?.c??null);
    for(let i=0;i<cells.length;i++){
      const p=cells[i];
      if(!p)continue;
      const x=i%w,y=(i/w)|0;
      const adjacent=[x&&cells[i-1],x<w-1&&cells[i+1],y&&cells[i-w],y<h-1&&cells[i+w]];
      if(adjacent.some(q=>q && q.c===p.c))continue;
      for(const q of adjacent){
        if(!q || delta(q.c.lab,p.coords)>.004)continue;
        if(adjacent.filter(a=>a && a.c===q.c).length>=3){result[i]=q.c;break;}
      }
    }
    return result;
  }
  function build(p,w,h,palette,settings={}) {
    const {white=false,mirror=false,limit=0,protect=true,optimize=false}=settings;
    const all=palette.colors.map(swatch);
    const mask=background(p,w,h,white);
    p=adjust(p,w,h,mask,settings);
    const points=new Map(), cells=Array(w*h).fill(null), hist=new Map();
    for(let i=0;i<cells.length;i++){
      if(mask[i]) continue;
      const k=i*4, id=(p[k]<<16)|(p[k+1]<<8)|p[k+2];
      let point=points.get(id);
      if(!point){
        const coords=lab(p[k],p[k+1],p[k+2]);
        point={coords,c:nearest(coords,all)};
        points.set(id,point);
      }
      hist.set(point.c,(hist.get(point.c)||0)+1);
      cells[i]=point;
    }
    if(limit>0 && hist.size>limit){
      if(protect)weightAccents(cells,w,h,hist);
      const keep=reduce(hist,limit);
      if(protect)for(const c of keep)c.chroma=Math.hypot(c.lab[1],c.lab[2]);
      for(const a of points.values()){
        if(!hist.has(a.c)) a.c=nearest(a.coords,keep,protect);
      }
    }
    const result=optimize?cleanSpecks(cells,w,h):cells.map(pt=>pt?pt.c:null);
    const grid=mirror?result.map((_,i)=>result[i+w-1-2*(i%w)]):result;
    const used=new Map();
    let total=0;
    for(const c of grid) if(c){used.set(c,(used.get(c)||0)+1);total++;}
    const list=[...used].sort((a,b)=>b[1]-a[1] || a[0].code.localeCompare(b[0].code,'zh-CN',{numeric:true}))
      .map(([c,n])=>({c,n}));
    return {w,h,grid,list,total,palette:palette.name,mirror};
  }
  function parse(text) {
    const seen=new Set(), colors=[];
    text.trim().split(/\r?\n/).forEach((line,i)=>{
      if(!line.trim()) return;
      const [code,hex,...extra]=line.split(/[,，\t]/).map(v=>v.trim().replace(/^"(.*)"$/,'$1').trim());
      if(!i && /^(code|色号)$/i.test(code)) return;
      if(extra.length||!/^[\p{L}0-9][\p{L}0-9._-]{0,7}$/u.test(code)||!/^#?[0-9a-f]{6}$/i.test(hex||'')) {
        throw Error('第 '+(i+1)+' 行格式有误，请按「色号,#RRGGBB」填写。');
      }
      if(seen.has(code)) throw Error('发现重复色号 '+code);
      seen.add(code);
      colors.push([code,'#'+hex.replace('#','').toUpperCase()]);
    });
    if(!colors.length) throw Error('色卡没有可用颜色');
    return colors;
  }
  return {build,parse};
})();
if(typeof module!=='undefined') module.exports=Engine;
