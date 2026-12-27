(function(){
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,canHover=matchMedia('(hover:hover)').matches,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* nav */
const nav=$('#nav');addEventListener('scroll',()=>nav.classList.toggle('sc',scrollY>40),{passive:true});nav.classList.toggle('sc',scrollY>40);
const menuBtn=$('#menu');
function setMenu(o){
  nav.classList.toggle('open',o);menuBtn.setAttribute('aria-expanded',String(o));menuBtn.textContent=o?'Close':'Menu';
  document.body.classList.toggle('menu-open',o);
  if(o&&!rm)$$('.links a').forEach((a,i)=>setTimeout(()=>scramble(a),150+i*80));
}
menuBtn.onclick=()=>setMenu(!nav.classList.contains('open'));
$$('.links a').forEach(a=>a.addEventListener('click',e=>{
  if(!nav.classList.contains('open'))return;
  const target=$(a.getAttribute('href'));
  if(!target||rm){setMenu(false);return}
  e.preventDefault();
  const g=a.parentElement,items=[...g.children];
  g.classList.add('has-hover');items.forEach(i=>i.classList.toggle('is-active',i===a));scramble(a);
  setTimeout(()=>{setMenu(false);g.classList.remove('has-hover');items.forEach(i=>i.classList.remove('is-active'));target.scrollIntoView({behavior:'smooth'})},320);
}));
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))setMenu(false)});

/* hover list effect (from the reference video):
   the hovered item scrambles its own letters and settles back, while its siblings fade out. */
const timers=new WeakMap();
function scramble(el){
  if(rm)return;
  const text=el.dataset.text||(el.dataset.text=el.textContent),chars=[...text];
  if(chars.length<2)return;
  clearInterval(timers.get(el));
  if(!el.style.minWidth){el.style.display='inline-block';el.style.minWidth=el.getBoundingClientRect().width+'px'}
  const total=Math.max(9,chars.length),step=55;let n=0;
  const id=setInterval(()=>{
    n++;const fixed=Math.floor(n/total*chars.length*1.0);
    if(n>=total){el.textContent=text;clearInterval(id);return}
    const head=chars.slice(0,Math.min(fixed,chars.length-1)),rest=chars.slice(head.length);
    let shuf=rest.slice(),tries=0;
    do{for(let i=shuf.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuf[i],shuf[j]]=[shuf[j],shuf[i]]}}while(shuf.join('')===rest.join('')&&shuf.length>1&&++tries<6);
    el.textContent=head.concat(shuf).join('');
  },step);
  timers.set(el,id);
}
function settle(el){clearInterval(timers.get(el));if(el.dataset.text)el.textContent=el.dataset.text}
$$('[data-hover-group]').forEach(group=>{
  const items=[...group.children];
  items.forEach(item=>{
    const on=()=>{group.classList.add('has-hover');items.forEach(i=>i.classList.toggle('is-active',i===item));const t=item.matches('[data-scramble]')?item:item.querySelector('[data-scramble]');if(t)scramble(t)};
    if(canHover)item.addEventListener('pointerenter',on);
    item.addEventListener('focusin',on);
  });
  const off=()=>{if(group._touch)return;group.classList.remove('has-hover');items.forEach(i=>i.classList.remove('is-active'))};
  group.addEventListener('pointerleave',off);group.addEventListener('focusout',e=>{if(!group.contains(e.relatedTarget))off()});
});

/* touch devices: the hover "focus" effect, driven by scrolling instead */
if(!canHover){
  const sk=$('.skill-rows');
  if(sk){
    sk._touch=true;const rows=[...sk.children];let cur=null,tick=false;
    const upd=()=>{tick=false;const mid=innerHeight*.5;let hit=null;
      rows.forEach(r=>{const b=r.getBoundingClientRect();if(b.top<=mid&&b.bottom>=mid)hit=r});
      if(hit===cur)return;cur=hit;sk.classList.toggle('has-hover',!!hit);
      rows.forEach(r=>r.classList.toggle('is-active',r===hit));
      if(hit){const h=hit.querySelector('h3');if(h)scramble(h)}};
    addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});upd();
  }
}
/* scroll progress bar on phones and tablets */
if(!canHover||innerWidth<=1100){
  const bar=document.createElement('div');bar.id='progress';document.body.appendChild(bar);
  const pr=()=>{const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')'};
  addEventListener('scroll',pr,{passive:true});addEventListener('resize',pr);pr();
}

/* degree / certificate viewer */
const dlg=$('#viewer'),vi=$('#vi'),vm=$('#vm'),vl=$('#vloading'),warmedDocs=new WeakSet();
let docRequest=0;
function warmDoc(el){
  if(warmedDocs.has(el))return;
  warmedDocs.add(el);
  const image=new Image();image.decoding='async';image.src=el.dataset.doc;
}
function openDoc(el){
  const src=el.dataset.doc,request=++docRequest;
  $('#vt').textContent=el.dataset.title;$('#vp').textContent=src;
  vi.hidden=true;vm.hidden=true;vl.hidden=false;vi.alt=el.dataset.title;
  vi.onload=()=>{
    if(request!==docRequest)return;
    const show=()=>{if(request===docRequest){vi.hidden=false;vl.hidden=true;vm.hidden=true}};
    if(vi.decode)vi.decode().then(show,()=>{if(request===docRequest){vl.hidden=true;vm.hidden=false}});
    else show();
  };
  vi.onerror=()=>{if(request===docRequest){vi.hidden=true;vl.hidden=true;vm.hidden=false}};
  vi.src=src;
  if(!dlg.open){dlg.showModal?dlg.showModal():dlg.setAttribute('open','');}
}
const docs=$$('.doc');
docs.forEach(el=>{
  el.addEventListener('click',()=>openDoc(el));
  el.addEventListener('keydown',e=>{if(el.tagName!=='BUTTON'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openDoc(el)}});
  el.addEventListener('pointerenter',()=>warmDoc(el),{once:true});
  el.addEventListener('focusin',()=>warmDoc(el),{once:true});
});
const docObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){warmDoc(entry.target);docObserver.unobserve(entry.target)}
}),{rootMargin:'600px 0px'});
docs.forEach(el=>docObserver.observe(el));
$('#vx').onclick=()=>dlg.close();dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

/* reveal on scroll */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);if(!canHover){const eb=e.target.querySelector(':scope>.eyebrow');if(eb&&!eb.children.length)setTimeout(()=>scramble(eb),150)}}}),{threshold:.12});$$('.rv').forEach(e=>io.observe(e));

/* contact form */
$('#send').onclick=()=>{const g=i=>document.getElementById(i).value.trim(),n=$('#f-note'),needMsg=document.getElementById('f-msg').offsetParent!==null;if(!g('f-name')||!g('f-email')||!g('f-sub')||(needMsg&&!g('f-msg'))){n.textContent=needMsg?'Please fill in name, email, subject and message.':'Please fill in name, email and subject.';return}
location.href='mailto:nauman114488@gmail.com?subject='+encodeURIComponent(g('f-sub'))+'&body='+encodeURIComponent((g('f-msg')||g('f-sub'))+'\n\nFrom: '+g('f-name')+' ('+g('f-email')+(g('f-phone')?', '+g('f-phone'):'')+')');n.textContent='Opening your email app with a draft for Nauman.'};
})();