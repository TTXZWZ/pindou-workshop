"use strict";
const Render=(()=>{
  const font='"Segoe UI","Microsoft YaHei",sans-serif';
  function canvas(w,h){
    const el=document.createElement('canvas');
    el.width=Math.ceil(w);el.height=Math.ceil(h);
    return el;
  }
  function text(ctx,s,x,y,px,color='#322d2b',align='center',max=10000){
    ctx.fillStyle=color;
    ctx.font='600 '+px+'px '+font;
    ctx.textBaseline='middle'; ctx.textAlign=align;
    ctx.fillText(s,x,y,max);
  }
  const beads=new Map();
  function fusedBead(color){
    const key='fused'+color;
    if(beads.has(key))return beads.get(key);
    const el=canvas(96,96),ctx=el.getContext('2d');
    ctx.beginPath();
    ctx.roundRect(0,0,96,96,14);
    ctx.moveTo(55,48);ctx.arc(48,48,7,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill('evenodd');
    ctx.clip('evenodd');
    ctx.lineWidth=3;
    ctx.strokeStyle='#26120d2e';ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4,76);ctx.lineTo(4,15);ctx.quadraticCurveTo(4,4,15,4);ctx.lineTo(76,4);
    ctx.lineWidth=3;ctx.strokeStyle='#ffffff3a';ctx.stroke();
    if(beads.size>512)beads.clear();
    beads.set(key,el);
    return el;
  }
  function bead(color){
    if(beads.has(color)) return beads.get(color);
    const el=canvas(96,96),ctx=el.getContext('2d');
    ctx.translate(48,48);
    const ring=(outer,inner,fill,dy=0)=>{
      ctx.beginPath();ctx.arc(0,dy,outer,0,2*Math.PI);
      ctx.moveTo(inner,dy);ctx.arc(0,dy,inner,0,2*Math.PI,true);
      ctx.fillStyle=fill;ctx.fill();
    };
    ring(46,15,color,2);
    ring(46,15,'#2316234d',2);
    ring(46,19,color,-1);
    const shade=ctx.createLinearGradient(-20,-39,23,39);
    [[0,'#ffffff66'],[.14,'#ffffff10'],[.65,'#ffffff00'],[1,'#31181522']].forEach(([p,v])=>shade.addColorStop(p,v));
    ring(46,19,shade,-1);
    ring(46,44,'#43210022',-1);
    if(beads.size>512) beads.clear();
    beads.set(color,el);
    return el;
  }
  // x,y are absolute zero-based coordinates, even on cropped print pages.
  function draw(ctx,m,mode,size,focus=null,x=0,y=0,w=m.w,h=m.h,exporting=false){
    const plan=mode==='plan';
    const tr=ctx.getTransform();
    const clipX=-tr.e/tr.a, clipY=-tr.f/tr.d;
    const firstCol=Math.max(0,Math.floor(clipX/size));
    const firstRow=Math.max(0,Math.floor(clipY/size));
    const lastCol=Math.min(w,Math.ceil((clipX+ctx.canvas.width/tr.a)/size));
    const lastRow=Math.min(h,Math.ceil((clipY+ctx.canvas.height/tr.d)/size));
    // Align solid/fused neighbours to the same device pixel at fractional zoom.
    const snapX=x=>(Math.round(x*tr.a+tr.e)-tr.e)/tr.a;
    const snapY=y=>(Math.round(y*tr.d+tr.f)-tr.f)/tr.d;
    ctx.save();
    if(plan && !exporting){
      ctx.fillStyle='#fff';ctx.fillRect(-size,-size,(w+2)*size,(h+2)*size);
    }
    for(let i=firstRow;i<lastRow;i++)for(let j=firstCol;j<lastCol;j++){
      const c=m.grid[(y+i)*m.w+x+j];
      if(!c) continue;
      const left=j*size,top=i*size;
      ctx.globalAlpha=focus && c.code!==focus ? .13 : 1;
      if(!plan && (mode==='flat'||mode==='fused'||size<3)){
        const lx=snapX(left),ty=snapY(top),dw=snapX(left+size)-lx,dh=snapY(top+size)-ty;
        if(mode==='fused' && size>=3)ctx.drawImage(fusedBead(c.hex),lx,ty,dw,dh);
        else {ctx.fillStyle=c.hex;ctx.fillRect(lx,ty,dw,dh);}
      }else if(plan){
        ctx.fillStyle=c.hex;ctx.fillRect(left,top,size+.05,size+.05);
        if(exporting||size>=Math.max(12,4*c.code.length)){
          text(ctx,c.code,left+size/2,top+size/2,Math.max(8,size*.46),c.ink,'center',size*.89);
        }
      }else ctx.drawImage(bead(c.hex),left,top,size,size);
    }
    ctx.globalAlpha=1;
    if(plan){
      for(const horizontal of [true,false]){
        const n=horizontal?h:w,offset=horizontal?y:x;
        for(let k=0;k<=n;k++){
          const v=k*size,at=k+offset;
          const major=!(at%10)||k===0||k===n;
          ctx.lineWidth=major?Math.max(1,size*.045):Math.max(.4,size*.015);
          ctx.strokeStyle=major?'#28232baf':'#34304448';
          ctx.beginPath();
          ctx.moveTo(horizontal?0:v,horizontal?v:0);
          ctx.lineTo(horizontal?w*size:v,horizontal?v:h*size);
          ctx.stroke();
          if(k===n || (!exporting && size<24 && (at+1)%5 && k!==0)) continue;
          if(!exporting && size<6 && at%10!==9) continue;
          for(const side of [-.53,(horizontal?w:h)+.53]){
            const a=v+size/2,b=side*size;
            text(ctx,at+1,horizontal?b:a,horizontal?a:b,Math.min(size*.42,exporting?24:14),'#524943','center',size*.91);
          }
        }
      }
    }
    if(plan && !exporting && size>=15){
      const band=Math.min(32,size);
      const top=clipY>-band, left=clipX>-band;
      const px=Math.min(13,size*.41);
      ctx.fillStyle='#fbf3ed';
      if(top){
        ctx.fillRect(clipX,clipY,ctx.canvas.width/tr.a,band);
        for(let i=firstCol;i<lastCol;i++)
          text(ctx,i+1,(i+.5)*size,clipY+band/2,px,'#795442');
      }
      if(left){
        ctx.fillStyle='#fbf3ed';
        ctx.fillRect(clipX,clipY,band,ctx.canvas.height/tr.d);
        for(let i=firstRow;i<lastRow;i++){
          if(top && (i+.5)*size<clipY+band) continue;
          text(ctx,i+1,clipX+band/2,(i+.5)*size,px,'#795442','center',band*.9);
        }
      }
    }
    ctx.restore();
  }
  function surface(w,h,white){
    const el=canvas(w,h);
    const ctx=el.getContext('2d');
    if(white){ctx.fillStyle='white';ctx.fillRect(0,0,w,h);}
    return ctx;
  }
  function legend(ctx,m,top,width,columns,step,start=0,end=m.list.length){
    const col=(width-80)/columns;
    m.list.slice(start,end).forEach(({c,n},i)=>{
      const x=40+(i%columns)*col, y=top+Math.floor(i/columns)*step;
      ctx.strokeStyle='#37241429';ctx.lineWidth=1;
      ctx.strokeRect(x,y-step*.43,col-12,step*.86);
      ctx.fillStyle=c.hex;ctx.fillRect(x+10,y-16,32,32);
      ctx.strokeStyle='#0002';ctx.strokeRect(x+10,y-16,32,32);
      text(ctx,c.code,x+55,y,27,'#332f30','left',col-187);
      text(ctx,n+' 颗',x+col-25,y,25,'#413a38','right',104);
    });
  }
  function title(m){
    return m.palette+'    /    '+m.w+' × '+m.h+' 格    /    '+m.total+' 颗    /    '+m.list.length+' 色'+(m.mirror?'    /    已镜像':'');
  }
  function png(m,mode,white){
    if(mode!=='plan'){
      const size=Math.min(80,Math.ceil(3200/Math.max(m.w,m.h)));
      const ctx=surface(m.w*size,m.h*size,white);
      draw(ctx,m,mode,size);
      return ctx.canvas;
    }
    const size=Math.min(62,Math.floor(5700/Math.max(m.w,m.h)));
    const width=Math.max(1100,(m.w+2)*size+60);
    const cols=Math.floor((width-80)/270);
    const bottom=120+(m.h+2)*size;
    const ctx=surface(width,bottom+100+Math.ceil(m.list.length/cols)*54,white);
    text(ctx,'拼豆图纸    '+title(m),width/2,58,Math.min(48,width/34),'#302b2a','center',width-80);
    ctx.save();ctx.translate((width-m.w*size)/2,120+size);
    draw(ctx,m,'plan',size,null,0,0,m.w,m.h,true);
    ctx.restore();
    text(ctx,'用豆清单',40,bottom+32,27,'#302b2a','left');
    legend(ctx,m,bottom+87,width,cols,54);
    return ctx.canvas;
  }
  function printPages(m,side,container){
    container.replaceChildren();
    const width=1600,cols=Math.ceil(m.w/side),rows=Math.ceil(m.h/side);
    const size=Math.floor((width-20)/(Math.min(side,Math.max(m.w,m.h))+2));
    const page=(label)=>{
      const ctx=surface(width,2150,true);
      text(ctx,label,40,60,38,'#302b2a','left',1500);
      text(ctx,title(m),40,135,29,'#524943','left',1500);
      container.append(ctx.canvas);
      return ctx;
    };
    for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){
      const x=j*side,y=r*side,w=Math.min(m.w-x,side),h=Math.min(m.h-y,side);
      const ctx=page('拼豆图纸   '+(r*cols+j+1)+' / '+rows*cols+'       第 '+(y+1)+'–'+(y+h)+' 行     第 '+(x+1)+'–'+(x+w)+' 列');
      ctx.translate(10+size,230+size);
      draw(ctx,m,'plan',size,null,x,y,w,h,true);
      ctx.resetTransform();
      text(ctx,'空格不放豆    ·    每 10 格加粗    ·    坐标为整张图纸的行列号',40,1980,28,'#524943','left');
    }
    const pages=1+Math.ceil(Math.max(0,m.list.length-64)/108);
    let start=0;
    for(let k=0;k<pages;k++){
      const ctx=page('用豆清单    '+(k+1)+' / '+pages);
      if(!k){
        const unit=Math.min(1430/m.w,725/m.h);
        ctx.save();
        ctx.translate((width-unit*m.w)/2,195+(725-unit*m.h)/2);
        draw(ctx,m,'beads',unit);
        ctx.restore();
      }
      const end=start+(k?108:64);
      legend(ctx,m,k?245:995,width,4,69,start,end);
      start=end;
    }
  }
  return {draw,canvas,png,printPages};
})();
