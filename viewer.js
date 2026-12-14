(function(){
var links=[].slice.call(document.querySelectorAll('.work .shot'));
if(!links.length||!window.HTMLDialogElement)return;

var items=links.map(function(a){
  var work=a.closest('.work'),img=a.querySelector('img'),site=work.querySelector('a.btn');
  return {src:a.getAttribute('href'),w:+img.getAttribute('width'),h:+img.getAttribute('height'),
    title:work.querySelector('h3').textContent,alt:img.alt,site:site&&site.href};
});

var d=document.createElement('dialog');
d.className='pv';d.setAttribute('aria-label','Просмотр работ');
d.innerHTML='<div class="pv-bg"></div><div class="pv-stage"><img class="pv-img" alt="" draggable="false"></div>'+
 '<div class="pv-ui pv-top"><span class="pv-count" aria-live="polite"></span><button type="button" class="pv-close" aria-label="Закрыть">×</button></div>'+
 '<button type="button" class="pv-nav pv-prev" aria-label="Предыдущая">‹</button><button type="button" class="pv-nav pv-next" aria-label="Следующая">›</button>'+
 '<div class="pv-ui pv-bottom"><p class="pv-cap"></p><div class="pv-thumbs"></div></div>';
document.body.appendChild(d);
function q(c){return d.querySelector(c)}
var stage=q('.pv-stage'),img=q('.pv-img'),bg=q('.pv-bg'),thumbs=q('.pv-thumbs');

var i=0,s=1,x=0,y=0,fit={w:0,h:0},pts=new Map(),start=null,lastTap=0,tapTimer,pushed=false;

items.forEach(function(it,n){
  var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',it.title);
  var t=document.createElement('img');t.src=it.src;t.alt='';b.appendChild(t);
  b.onclick=function(){show(n)};thumbs.appendChild(b);
});

function draw(anim){
  img.style.transition=anim?'transform .22s ease':'none';
  img.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';
  img.classList.toggle('z',s>1.01);
}
function clamp(){
  var W=stage.clientWidth,H=stage.clientHeight,w=fit.w*s,h=fit.h*s;
  x=w<=W?(W-w)/2:Math.min(0,Math.max(W-w,x));
  y=h<=H?(H-h)/2:Math.min(0,Math.max(H-h,y));
}
function reset(anim){
  var W=stage.clientWidth,H=stage.clientHeight,it=items[i],k=Math.min(W/it.w,H/it.h);
  fit={w:it.w*k,h:it.h*k};img.style.width=fit.w+'px';img.style.height=fit.h+'px';
  s=1;bg.style.opacity=1;clamp();draw(anim);
}
function maxZoom(){return Math.max(4,items[i].w/fit.w*2,stage.clientHeight/fit.h)}
function zoom(to,cx,cy,anim){
  to=Math.min(maxZoom(),Math.max(1,to));
  x=cx-(cx-x)*to/s;y=cy-(cy-y)*to/s;s=to;clamp();draw(anim);
}
function toggleZoom(cx,cy){
  zoom(s>1.01?1:Math.max(2.5,Math.min(stage.clientHeight/fit.h,maxZoom())),cx,cy,true);
}
function show(n){
  i=(n+items.length)%items.length;var it=items[i];
  img.src=it.src;img.alt=it.alt;
  q('.pv-count').textContent=(i+1)+' из '+items.length;
  var cap=q('.pv-cap');cap.textContent=it.title;
  if(it.site){var a=document.createElement('a');a.href=it.site;a.textContent='Открыть сайт';cap.appendChild(a)}
  [].forEach.call(thumbs.children,function(b,k){b.setAttribute('aria-current',k===i)});
  reset(false);
}
function open(n){
  d.classList.remove('bare');d.showModal();document.documentElement.style.overflow='hidden';
  show(n);
  history.pushState({pv:1},'');pushed=true; // кнопка «Назад» на телефоне закрывает просмотр
}
function finish(){
  if(!d.open)return;
  d.close();document.documentElement.style.overflow='';pts.clear();start=null;clearTimeout(tapTimer);
}
function close(){if(pushed){pushed=false;history.back()}finish()}

links.forEach(function(a,n){
  a.setAttribute('aria-label','Рассмотреть: '+items[n].title);
  a.addEventListener('click',function(e){
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();open(n);
  });
});
window.addEventListener('popstate',function(){pushed=false;finish()});
window.addEventListener('resize',function(){if(d.open)reset(false)});
d.addEventListener('cancel',function(e){e.preventDefault();close()});
q('.pv-close').onclick=close;
q('.pv-prev').onclick=function(){show(i-1)};
q('.pv-next').onclick=function(){show(i+1)};
d.addEventListener('keydown',function(e){
  var cx=stage.clientWidth/2,cy=stage.clientHeight/2;
  if(e.key==='ArrowLeft')show(i-1);
  else if(e.key==='ArrowRight')show(i+1);
  else if(e.key==='+'||e.key==='=')zoom(s*1.4,cx,cy,true);
  else if(e.key==='-')zoom(s/1.4,cx,cy,true);
});
stage.addEventListener('wheel',function(e){
  e.preventDefault();zoom(s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.002)),e.clientX,e.clientY,false);
},{passive:false});

function two(){var p=Array.from(pts.values());return {d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)||1,x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}}
function begin(multi){
  var p=pts.values().next().value;
  start={x:x,y:y,s:s,px:p.x,py:p.y,axis:null,moved:multi,multi:multi,two:pts.size>1?two():null,
    onImg:start?start.onImg:false};
}
stage.addEventListener('pointerdown',function(e){
  if(e.button>0)return;
  try{stage.setPointerCapture(e.pointerId)}catch(_){}
  var first=!pts.size;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(first)start=null;
  begin(!first);
  if(first)start.onImg=e.target===img;
});
stage.addEventListener('pointermove',function(e){
  if(!pts.has(e.pointerId))return;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size>1){
    var t=two(),o=start.two,to=Math.min(maxZoom(),Math.max(1,start.s*t.d/o.d));
    x=t.x-(o.x-start.x)*to/start.s;y=t.y-(o.y-start.y)*to/start.s;s=to;clamp();draw(false);return;
  }
  var dx=e.clientX-start.px,dy=e.clientY-start.py;
  if(!start.moved&&Math.hypot(dx,dy)<8)return;
  start.moved=true;
  if(s>1.01){x=start.x+dx;y=start.y+dy;clamp();draw(false);return}
  if(start.multi)return;
  if(!start.axis)start.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
  x=start.x+(start.axis==='x'?dx:0);y=start.y+(start.axis==='y'?dy:0);
  if(start.axis==='y')bg.style.opacity=Math.max(.2,1-Math.abs(dy)/400);
  draw(false);
});
function up(e){
  if(!pts.has(e.pointerId))return;
  pts.delete(e.pointerId);
  if(pts.size){begin(true);return}
  if(start.axis){
    var dx=e.clientX-start.px,dy=e.clientY-start.py;
    if(e.type==='pointerup'&&start.axis==='y'&&Math.abs(dy)>100)close();
    else if(e.type==='pointerup'&&start.axis==='x'&&Math.abs(dx)>60)show(i+(dx<0?1:-1));
    else reset(true);
    return;
  }
  if(start.moved||e.type!=='pointerup')return;
  var now=Date.now(),cx=e.clientX,cy=e.clientY;
  clearTimeout(tapTimer);
  if(now-lastTap<300){lastTap=0;toggleZoom(cx,cy);return}
  lastTap=now;
  var onImg=start.onImg,mouse=e.pointerType==='mouse';
  tapTimer=setTimeout(function(){
    if(!onImg)close();
    else if(mouse)toggleZoom(cx,cy);
    else d.classList.toggle('bare');
  },mouse&&onImg?0:300);
  if(mouse&&onImg)lastTap=0;
}
stage.addEventListener('pointerup',up);
stage.addEventListener('pointercancel',up);
})();
