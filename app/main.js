"use strict";
const $=id=>document.getElementById(id);
const icons={
  spark:'M10 3l2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4z M19 2v6m-3-3h6',
  solid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  iron:'M3 17c0-4 3-7 8-7h8l2 7v2H3zM8 5h8a3 3 0 0 1 3 3v2M8 15h.1m3 0h.1m3 0h.1',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.83c-1 .37-1 1-1 2 M12 17v.1',
  download:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  upload:'M12 16V3M7 8l5-5 5 5 M4 15v5h16v-5',
  reset:'M3 4v6h6 M3.5 10a9 9 0 1 1 1 7',
  tune:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M5 5l14 14M5 19 19 5',
  bead:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  grid:'M3 3h18v18H3z M9 3v18M15 3v18M3 9h18M3 15h18',
  photo:'M3 4h18v16H3z M3 17l5-5 4 4 5-6 4 5 M8 8h1',
  expand:'M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l7-7',
  fit:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5 M8 8h8v8H8z',
  stack:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  pointer:'M5 3l15 9-7 1 5 6-3 2-5-6-4 5z'
};
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>';
});
const sample=sampleCat(),view=$('view'),ctx=view.getContext('2d');
let source=sample,name='围巾小橘猫',model,mode='beads',focusCode=null;
let scale=1,panX=0,panY=0,drag=null,request=0,toastTimer,frame;
function notify(s){
  const t=$('toast');
  ($('dialog').open?$('dialog'):document.body).append(t);
  t.textContent=s;t.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3500);
}
function resetView(readable=false){
  scale=1;panX=panY=0;drag=null;$('tip').hidden=true;
  if(readable && mode==='plan'){
    scale=Math.min(36,Math.max(1,26/geometry().size));
  }
}
function geometry(){
  const width=view.clientWidth,height=view.clientHeight-46;
  const border=mode==='plan'?2:0;
  const unit=Math.min((width-28)/(model.w+border),(height-26)/(model.h+border));
  const size=unit*scale;
  const dx=width/2,dy=height/2;
  panX=Math.min(model.w*size/2,Math.max(-model.w*size/2,panX));
  panY=Math.min(model.h*size/2,Math.max(-model.h*size/2,panY));
  return {size,dx,dy,left:dx-model.w*size/2+panX,top:dy-model.h*size/2+panY};
}
function paint(){
  frame=null;
  const dpr=devicePixelRatio||1;
  view.width=Math.round(view.clientWidth*dpr);view.height=Math.round(view.clientHeight*dpr);
  const {left,top,size}=geometry();
  ctx.setTransform(dpr,0,0,dpr,left*dpr,top*dpr);
  if(mode==='source'){
    ctx.imageSmoothingEnabled=source!==sample;
    ctx.drawImage(source,0,0,model.w*size,model.h*size);
  }else Render.draw(ctx,model,mode,size,focusCode);
  $('scale').textContent=Math.round(scale*100)+'%';
  $('hint').textContent=mode==='plan'&&size<24?'放大查看色号 · 悬停查单格':'滚轮缩放 · 拖动查看';
  $('minus').disabled=scale<=.5;
  $('plus').disabled=scale>=36;
  $('focus').hidden=!focusCode||mode==='source';
  $('focus').textContent=focusCode?'正在查看 '+focusCode+'　×':'';
}
function redraw(){if(!frame)frame=requestAnimationFrame(paint);}
function zoom(k,x,y){
  const {dx,dy}=geometry(),old=scale;
  scale=Math.min(36,Math.max(.5,scale*k));
  panX=panX*scale/old+((x??dx)-dx)*(1-scale/old);
  panY=panY*scale/old+((y??dy)-dy)*(1-scale/old);
  $('tip').hidden=true;redraw();
}
$('plus').onclick=()=>zoom(1.4);
$('minus').onclick=()=>zoom(1/1.4);
$('fit').onclick=()=>{resetView();redraw();};
view.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.16:1/1.16,e.offsetX,e.offsetY);};
view.onpointerdown=e=>{
  view.setPointerCapture(e.pointerId);
  drag={x:e.clientX-panX,y:e.clientY-panY};
  $('tip').hidden=true;
};
view.onlostpointercapture=()=>{drag=null;};
view.onpointerleave=()=>{$('tip').hidden=true;};
view.onpointermove=e=>{
  if(drag){panX=e.clientX-drag.x;panY=e.clientY-drag.y;redraw();return;}
  const {left,top,size}=geometry(),t=$('tip');
  const x=Math.floor((e.offsetX-left)/size),y=Math.floor((e.offsetY-top)/size);
  const band=mode==='plan' && size>=15?Math.min(32,size):0;
  if(mode==='source'||x<0||y<0||x>=model.w||y>=model.h||e.offsetX<band||e.offsetY<band){t.hidden=true;return;}
  const c=model.grid[y*model.w+x];
  t.textContent=(y+1)+' 行 · '+(x+1)+' 列　'+(c?c.code:'留空');
  t.hidden=false;
  t.style.left=Math.max(0,Math.min(e.offsetX+12,view.clientWidth-t.offsetWidth-6))+'px';
  t.style.top=(e.offsetY<48?e.offsetY+15:e.offsetY-42)+'px';
};
function setMode(v){
  const keepView=mode!=='plan' && v!=='plan';
  mode=v;
  for(const b of document.querySelectorAll('[data-mode]')){
    b.classList.toggle('on',b.dataset.mode===mode);
    b.setAttribute('aria-pressed',b.dataset.mode===mode);
  }
  if(!keepView) resetView(true);
  $('tip').hidden=true;redraw();
}
for(const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>setMode(b.dataset.mode);
$('expand').onclick=()=>{document.body.classList.toggle('full');resetView();redraw();};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('dialog').open){document.body.classList.remove('full');highlight(null);}
});
function highlight(code){
  focusCode=code===focusCode?null:code;
  for(const b of $('list').children)b.classList.toggle('on',b.dataset.code===focusCode);
  if(mode==='source'&&focusCode) setMode('flat');
  redraw();
}
$('focus').onclick=()=>highlight(null);
function inventory(){
  $('total').textContent=model.total.toLocaleString('en-US');
  $('count').textContent=model.list.length;
  $('list').replaceChildren();
  for(const {c,n} of model.list){
    const b=document.createElement('button');
    b.className='item';b.dataset.code=c.code;b.title=c.code+' · '+c.hex;
    b.innerHTML='<i class="chip"></i><b></b><span class="track"><i></i></span><span></span>';
    b.children[0].style.background=c.hex;
    b.children[1].textContent=c.code;
    const bar=b.children[2].firstChild;
    bar.style.width=(100*n/model.list[0].n)+'%';bar.style.background=c.hex;
    b.lastChild.textContent=n;
    b.onclick=()=>highlight(c.code);
    $('list').append(b);
  }
  $('save').disabled=$('csv').disabled=!model.total;
  if(!model.total) $('list').textContent='图纸为空，请检查透明区域或关闭去除白底。';
}
function current(){return PALETTES[Number($('palette').value)];}
const sliders=['brightness','contrast','saturation','sharpness'];
let pending=0,sampleCache;
function readAdjustments(){
  const result={};
  for(const key of sliders){
    const value=Number($(key).value);
    $(key+'Value').textContent=(value>0?'+':'')+value;
    result[key]=value;
  }
  $('adjustTab').classList.toggle('modified',sliders.some(k=>result[k]!==0)||!$('protect').checked);
  return result;
}
function samples(w,h){
  const pixel=$('pixel').checked;
  if(sampleCache && sampleCache.source===source && sampleCache.w===w && sampleCache.h===h && sampleCache.pixel===pixel){
    return sampleCache.data;
  }
  const small=Render.canvas(w,h).getContext('2d');
  small.imageSmoothingEnabled=!pixel;
  small.imageSmoothingQuality='high';
  small.drawImage(source,0,0,w,h);
  const data=small.getImageData(0,0,w,h).data;
  sampleCache={source,w,h,pixel,data};
  return data;
}
function convert(reset=false){
  cancelAnimationFrame(pending);pending=0;
  const long=Math.min(200,Math.max(4,Math.round(+$('size').value||40)));
  $('size').value=long;
  const ratio=long/Math.max(source.width,source.height);
  const w=Math.max(1,Math.round(source.width*ratio)),h=Math.max(1,Math.round(source.height*ratio));
  const limit=$('unlimited').checked?0:+$('limit').value;
  model=Engine.build(samples(w,h),w,h,current(),{
    white:$('white').checked,mirror:$('mirror').checked,limit,
    optimize:$('optimize').checked,protect:$('protect').checked,...readAdjustments()
  });
  focusCode=null;$('tip').hidden=true;
  $('limit').disabled=!limit;
  $('protect').disabled=!limit;
  $('protectNote').textContent=limit?'限制用色时，优先保留醒目的小色块和深色线条。':'当前不限色数，无需合并色号。';
  $('nColors').textContent=limit?limit+' 色':'不限';
  $('dims').textContent=w+' × '+h+' 格';
  $('info').textContent=current().name+'　·　'+w+' × '+h+(model.mirror?'　已镜像':'');
  for(const b of document.querySelectorAll('.presets button')) b.classList.toggle('on',+b.textContent===long);
  if(reset) resetView(true);
  inventory();redraw();
}
function useImage(image,label){
  if(source!==sample)source.close();
  source=image;name=label;
  const preview=Render.canvas(140,140),c=preview.getContext('2d');
  const k=140/Math.max(source.width,source.height);
  c.imageSmoothingEnabled=source!==sample;
  c.drawImage(source,(140-source.width*k)/2,(140-source.height*k)/2,source.width*k,source.height*k);
  $('thumb').src=preview.toDataURL();
  $('name').textContent=(image===sample?'示例 · ':'')+name;
  $('example').hidden=image===sample;
  setMode(source===sample?'beads':'flat');convert(true);
}
async function openImage(file){
  if(!file) return;
  const ticket=++request;
  try{
    const image=await createImageBitmap(file);
    if(ticket!==request){image.close();return;}
    useImage(image,file.name.replace(/\.[^.]*$/,'')||'我的图片');
  }catch{notify('无法打开这张图片，请使用 PNG、JPG 或 WebP 图片。');}
}
$('example').onclick=()=>{request++;useImage(sample,'围巾小橘猫');};
$('upload').onclick=()=>$('file').click();
$('file').onchange=e=>{openImage(e.target.files[0]);e.target.value='';};
document.addEventListener('paste',e=>{
  if(!$('dialog').open) openImage([...e.clipboardData.files].find(f=>f.type.startsWith('image/')));
});
document.ondragover=e=>{e.preventDefault();if(!$('dialog').open)$('drag').hidden=false;};
document.ondragleave=e=>{if(!e.relatedTarget)$('drag').hidden=true;};
document.ondrop=e=>{e.preventDefault();$('drag').hidden=true;if(!$('dialog').open)openImage(e.dataTransfer.files[0]);};
for(const [i,p] of PALETTES.entries()) $('palette').add(new Option(p.name,i));
for(const b of document.querySelectorAll('.presets button'))b.onclick=()=>{$('size').value=b.textContent;convert(true);};
for(const key of ['palette','white','mirror','pixel','size','unlimited','optimize','protect']) $(key).onchange=()=>{
  if(mode==='source')setMode('flat');
  convert(key==='size');
};
$('size').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
function panel(which){
  for(const id of ['pattern','adjust']){
    $(id+'Tab').setAttribute('aria-pressed',id===which);
    $(id+'Panel').hidden=id!==which;
  }
}
$('patternTab').onclick=()=>panel('pattern');
$('adjustTab').onclick=()=>panel('adjust');
function queueUpdate(){
  if(mode==='source')setMode('flat');
  readAdjustments();
  $('nColors').textContent=$('unlimited').checked?'不限':$('limit').value+' 色';
  if(!pending)pending=requestAnimationFrame(()=>convert());
}
function flushUpdate(){if(pending)convert();}
for(const key of [...sliders,'limit']){
  $(key).oninput=queueUpdate;
  $(key).onchange=flushUpdate;
  if(key!=='limit')$(key).ondblclick=()=>{$(key).value=0;queueUpdate();};
}
$('neutral').onclick=()=>{
  for(const key of sliders)$(key).value=0;
  queueUpdate();
};
$('reset').onclick=()=>{
  $('size').value=40;$('limit').value=16;$('palette').value=0;
  for(const key of sliders)$(key).value=0;
  for(const key of ['white','mirror','pixel','unlimited','optimize'])$(key).checked=false;
  $('protect').checked=true;
  setMode(source===sample?'beads':'flat');convert(true);
};
function dialog(id,title){
  for(const key of ['guide','exports','imports'])$(key).hidden=id!==key;
  $('title').textContent=title;$('dialog').showModal();
}
$('close').onclick=()=>$('dialog').close();
$('help').onclick=()=>dialog('guide','使用说明');
$('import').onclick=()=>dialog('imports','导入自己的色卡');
$('load').onclick=()=>$('custom').click();
$('custom').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  try{
    const colors=Engine.parse(await f.text());
    const label=f.name.replace(/\.[^.]+$/,'').slice(0,22)+' · '+colors.length+' 色';
    const i=PALETTES.push({name:label,colors})-1;
    $('palette').add(new Option(label,i));
    $('palette').value=i;convert();$('dialog').close();
    notify('已切换到 '+label);
  }catch(err){notify(err.message);}
};
function csvBlob(rows){
  const data=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  return new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'});
}
function download(blob,filename){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=filename.replace(/[\\/:*?"<>|]/g,'_');
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function prefix(m){
  return name.slice(0,65)+'_'+m.palette.replaceAll(' ','')+'_'+m.w+'x'+m.h+(m.mirror?'_镜像':'');
}
function saveList(){
  flushUpdate();
  const title=/^[=+@-]/.test(model.palette)?"'"+model.palette:model.palette;
  download(csvBlob([['色号体系','色号','HEX','数量（颗）'],...model.list.map(({c,n})=>[title,c.code,c.hex,n])]),prefix(model)+'_清单.csv');
}
$('template').onclick=()=>download(csvBlob([['色号','HEX'],...current().colors]),current().name+'_色卡.csv');
$('csv').onclick=saveList;
function exportInfo(){
  const kind=$('kind').value,side=+$('tile').value;
  $('back').hidden=kind==='print'||kind==='csv';
  $('tiles').hidden=kind!=='print';
  const pages=Math.ceil(model.w/side)*Math.ceil(model.h/side);
  $('exportNote').textContent=kind==='print'?'共 '+pages+' 页图纸，另附用豆清单。请关闭页眉和页脚，可选择另存为 PDF。':'导出完整图案，不受预览缩放或高亮状态影响。';
  $('download').lastChild.textContent=kind==='print'?'打开打印预览':'保存文件';
}
$('kind').onchange=$('tile').onchange=exportInfo;
$('save').onclick=()=>{
  flushUpdate();
  $('summary').textContent=model.palette+'　'+model.w+' × '+model.h+' 格　'+model.total+' 颗　'+model.list.length+' 色';
  exportInfo();dialog('exports','导出图纸');
};
$('download').onclick=async()=>{
  const kind=$('kind').value;
  $('dialog').close();
  try{
    if(kind==='print'){
      Render.printPages(model,+$('tile').value,$('printout'));
      window.print();
    }else if(kind==='csv') saveList();
    else{
      const white=$('bg').value==='white';
      const suffix={plan:'图纸',flat:'实心像素',beads:'拼豆效果',fused:'熨烫效果'};
      const file=prefix(model)+'_'+suffix[kind]+(white?'_白底':'_透明')+'.png';
      const png=Render.png(model,kind,white);
      const blob=await new Promise(resolve=>png.toBlob(resolve));
      if(!blob) throw Error('图片过大，请缩小尺寸或选择分页打印。');
      download(blob,file);
    }
  }catch(err){notify('保存失败，'+err.message);}
};
window.onbeforeprint=()=>{
  flushUpdate();
  if(!$('printout').childElementCount)Render.printPages(model,+$('tile').value,$('printout'));
};
window.onafterprint=()=>$('printout').replaceChildren();
useImage(sample,name);
new ResizeObserver(redraw).observe(view);
