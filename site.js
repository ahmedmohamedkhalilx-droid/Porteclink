(function(){
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var b=$('.burger'),n=$('#nav');if(b&&n)b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
$$('.p4-nav a[href="#"]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault()})});
var hdr=$('.p4-hdr'),prog=$('.prog'),tt=$('.totop');
function onScroll(){var y=window.scrollY,h=document.documentElement.scrollHeight-innerHeight;
 if(hdr)hdr.classList.toggle('scrolled',y>40);if(prog)prog.style.transform='scaleX('+(h>0?y/h:0)+')';if(tt)tt.classList.toggle('on',y>800)}
addEventListener('scroll',onScroll,{passive:true});onScroll();
if(tt)tt.addEventListener('click',function(){scrollTo({top:0,behavior:reduce?'auto':'smooth'})});
var rv=$$('.rv');if(!rv.length)$$('main .content-block,main .certificates-list > *,main .news-block,main .vision-block').forEach(function(e){e.classList.add('rv');rv.push(e)});
var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.1});
rv.forEach(function(e){io.observe(e)});
/* drag rails: logos and product galleries */
function rail(el,pv,nx){
 function step(){var c=el.firstElementChild;return c?c.getBoundingClientRect().width+16:300}
 function upd(){if(pv)pv.disabled=el.scrollLeft<4;if(nx)nx.disabled=el.scrollLeft>el.scrollWidth-el.clientWidth-4}
 if(pv)pv.addEventListener('click',function(){el.scrollBy({left:-step(),behavior:'smooth'})});if(nx)nx.addEventListener('click',function(){el.scrollBy({left:step(),behavior:'smooth'})});
 el.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
 var down=false,sx=0,sl=0,moved=false;
 el.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;down=true;moved=false;sx=e.clientX;sl=el.scrollLeft});
 addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx;if(Math.abs(dx)>4){moved=true;el.classList.add('drag')}el.scrollLeft=sl-dx});
 addEventListener('pointerup',function(){if(!down)return;down=false;el.classList.remove('drag')});
 el.addEventListener('click',function(e){if(moved){e.preventDefault();moved=false}},true)}
$$('.railwrap').forEach(function(w){rail($('.rail',w),$('.rprev',w),$('.rnext',w))});
$$('.brand-prod-slider').forEach(function(el){rail(el)});
/* product tabs and read more */
$$('.sub_prod').forEach(function(t){t.addEventListener('click',function(e){e.preventDefault();
 $$('.sub_prod').forEach(function(x){x.classList.toggle('active',x===t)});
 var ti=$$('.sub_prod').indexOf(t);$$('.sub_prod_desc').forEach(function(p,k){p.classList.toggle('active',k===ti)})})});
$$('.sub_prod_desc').forEach(function(p){var a=$('.read_more_sub',p);if(!a)return;
 a.addEventListener('click',function(e){e.preventDefault();var o=p.classList.toggle('expanded');a.textContent=o?'Read less':'Read more'})});
/* contact form: opens the visitor's email app, with a visible confirmation */
var f=$('#contact-form'),btn=$('#send');
if(f&&btn){btn.addEventListener('click',function(){
 var el=f.elements,nm=el.name.value.trim(),em=el.email.value.trim(),ph=el.phone.value.trim(),ms=el.message.value.trim(),st=$('.fstatus',f);
 if(!st){st=document.createElement('div');st.className='fstatus';st.setAttribute('role','status');f.appendChild(st)}
 if(!nm||!em||!ph||!ms){st.textContent='Please fill in your name, email, phone number and message.';return}
 location.href='mailto:info@porteclink.ae?subject='+encodeURIComponent('Website enquiry from '+nm)+'&body='+encodeURIComponent(ms+'\n\n'+nm+' / '+em+' / '+ph);
 st.textContent='Your email app should open with the message ready. If nothing opens, send it to info@porteclink.ae.'})}

/* ---- motion and gestures ---- */
var fine=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
/* hero words */
var h1=$('.hero h1');if(h1&&!reduce){h1.innerHTML=h1.textContent.split(' ').map(function(w,i){return '<span class="wd" style="--i:'+i+'">'+w+'</span>'}).join(' ')}
var hv=$('.hero video'),heroEl=$('.hero');
if(heroEl&&!$('.scrollcue')){var sc=document.createElement('div');sc.className='scrollcue';sc.setAttribute('aria-hidden','true');heroEl.appendChild(sc)}
/* header hides on scroll down, returns on scroll up */
var lastY=0;addEventListener('scroll',function(){var y=scrollY,d=y-lastY;
 if(hdr&&Math.abs(d)>6){var keep=hdr.matches(':focus-within,:hover')||(n&&n.classList.contains('open'));hdr.classList.toggle('hide',d>0&&y>500&&!keep);lastY=y}},{passive:true});
/* scroll-linked: hero video, about photo */
var disc=$('.disc img'),tick=false;
function lin(){tick=false;var y=scrollY;
 if(hv&&y<innerHeight)hv.style.setProperty('--hs',(1.06-Math.min(y/innerHeight,1)*0.06).toFixed(3));
 if(disc){var r=disc.parentNode.getBoundingClientRect(),m=(r.top+r.height/2-innerHeight/2)/innerHeight;disc.style.setProperty('--py',(m*-28).toFixed(1)+'px')}}
if(!reduce){addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(lin)}},{passive:true});lin()}
/* stagger children */
$$('.tiles,.inds,.certificates-list,.clients-list,.news-section .row').forEach(function(c){c.classList.remove('rv');[].slice.call(c.children).forEach(function(k,i){k.classList.add('rv');k.style.setProperty('--d',Math.min(i,8)*70+'ms');io.observe(k)})});
/* count up */
$$('.stat b').forEach(function(el){var m=el.textContent.match(/\d+/);if(!m||reduce)return;var to=+m[0],pre=el.textContent.slice(0,m.index),suf=el.textContent.slice(m.index+m[0].length);
 new IntersectionObserver(function(es,o){if(!es[0].isIntersecting)return;o.disconnect();var t0=performance.now();
  (function f(t){var p=Math.min((t-t0)/1100,1),e=1-Math.pow(1-p,3);el.textContent=pre+Math.round(to*e)+suf;if(p<1)requestAnimationFrame(f)})(t0)},{threshold:.6}).observe(el)});
/* tilt on pointer */
if(fine&&!reduce)$$('.tile,.ind,.product-block,.pcard').forEach(function(el){el.classList.add('tilt');
 el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.setProperty('--rx',(-y*7).toFixed(2)+'deg');el.style.setProperty('--ry',(x*9).toFixed(2)+'deg')});
 el.addEventListener('pointerleave',function(){el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg')})});
/* logo rails: auto-advance and momentum */
$$('.rail.logos').forEach(function(el){if(reduce)return;var paused=false;
 /* continuous slide: the logos are repeated once and the track loops without a visible jump */
 [].slice.call(el.children).forEach(function(c){var k=c.cloneNode(true);k.setAttribute('aria-hidden','true');k.tabIndex=-1;if(k.querySelector('img'))k.querySelector('img').alt='';el.appendChild(k)});
 el.classList.add('marquee');
 (function slide(){
  if(!paused&&!document.hidden){var half=el.scrollWidth/2;el.scrollLeft+=.7;if(el.scrollLeft>=half)el.scrollLeft-=half}
  requestAnimationFrame(slide)})();
 ['pointerenter','pointerdown','focusin','touchstart'].forEach(function(ev){el.addEventListener(ev,function(){paused=true})});
 ['pointerleave','focusout'].forEach(function(ev){el.addEventListener(ev,function(){paused=false})});
 var vx=0,lx=0,lt=0,drag=false;
 el.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'){drag=true;lx=e.clientX;lt=performance.now();vx=0}});
 addEventListener('pointermove',function(e){if(!drag)return;var now=performance.now(),dt=now-lt||1;vx=(lx-e.clientX)/dt;lx=e.clientX;lt=now});
 addEventListener('pointerup',function(){if(!drag)return;drag=false;var v=vx*16;(function f(){if(Math.abs(v)<.4)return;el.scrollLeft+=v;v*=.93;requestAnimationFrame(f)})()})});
/* swipe between product tabs on touch */
var tabsEl=$$('.sub_prod');
if(tabsEl.length){var area=$('.content_sub_list'),sx0=null,sy0=0;
 area.addEventListener('pointerdown',function(e){if(e.pointerType==='touch'&&!e.target.closest('.brand-prod-slider')){sx0=e.clientX;sy0=e.clientY}});
 area.addEventListener('pointerup',function(e){if(sx0===null)return;var dx=e.clientX-sx0,dy=e.clientY-sy0;sx0=null;
  if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5){var c=tabsEl.findIndex(function(t){return t.classList.contains('active')});var nx=c+(dx<0?1:-1);if(tabsEl[nx])tabsEl[nx].click()}});
 tabsEl.forEach(function(t){t.addEventListener('click',function(){var p=$$('.sub_prod_desc')[tabsEl.indexOf(t)];if(p){p.classList.remove('swap');void p.offsetWidth;p.classList.add('swap')}})})}
/* mobile menu: stagger and swipe up to close */
if(n){$$('.p4-nav>ul>li',n).forEach(function(li,i){li.style.setProperty('--i',i)});var ny=null;
 n.addEventListener('pointerdown',function(e){if(e.pointerType==='touch')ny=e.clientY});
 n.addEventListener('pointerup',function(e){if(ny===null)return;if(e.clientY-ny<-60){n.classList.remove('open');b.setAttribute('aria-expanded','false')}ny=null})}
/* photo viewer */
var pics=$$('.brand-prod-slider img,.proj-img,.content-block img:not(.proj-img)').filter(function(i){return !i.closest('.disc')});
if(pics.length){pics.forEach(function(i){i.classList.add('zoomable');i.setAttribute('draggable','false')});
 var lb=document.createElement('div');lb.className='lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-label','Photo viewer');
 lb.innerHTML='<img alt=""><button class="x" aria-label="Close">&times;</button><button class="pv" aria-label="Previous photo">&larr;</button><button class="nx" aria-label="Next photo">&rarr;</button><div class="ct"></div>';document.body.appendChild(lb);
 var li=$('img',lb),ct=$('.ct',lb),idx=0,group=[];
 function show(i){idx=(i+group.length)%group.length;li.classList.remove('z');lb.style.setProperty('--z',1);li.src=group[idx].currentSrc||group[idx].src;ct.textContent=group.length>1?(idx+1)+' of '+group.length:''}
 function open(el){group=pics.filter(function(p){return p.closest('.brand-prod-slider')===el.closest('.brand-prod-slider')&&(el.closest('.brand-prod-slider')||p===el)});if(!group.length)group=[el];lb.classList.toggle('single',group.length<2);show(group.indexOf(el));lb.classList.add('on');lb.focus&&$('.x',lb).focus()}
 function close(){lb.classList.remove('on')}
 pics.forEach(function(p){p.addEventListener('click',function(e){if(e.defaultPrevented)return;open(p)})});
 $('.x',lb).addEventListener('click',close);$('.pv',lb).addEventListener('click',function(){show(idx-1)});$('.nx',lb).addEventListener('click',function(){show(idx+1)});
 lb.addEventListener('click',function(e){if(e.target===lb)close()});
 li.addEventListener('click',function(){var z=li.classList.toggle('z');lb.style.setProperty('--z',z?2:1)});
 document.addEventListener('keydown',function(e){if(!lb.classList.contains('on'))return;if(e.key==='Escape')close();if(e.key==='ArrowRight')show(idx+1);if(e.key==='ArrowLeft')show(idx-1)});
 var px=null;lb.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;px=e.clientX});
 lb.addEventListener('pointerup',function(e){if(px===null)return;var dx=e.clientX-px;px=null;if(Math.abs(dx)>60&&group.length>1)show(idx+(dx<0?1:-1))})}
})();
