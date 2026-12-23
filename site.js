'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
let en = false;
const choose = (kr,eng) => en ? eng : kr;
function syncButtons(selector, prop, selected){
  $$(selector).forEach(button=>button.setAttribute('aria-pressed',String(button.dataset[prop]===String(selected))));
}

// Show the same page extract at a larger scale. No data are replotted.
const viewer=$('#viewer'), port=$('.viewport'), full=$('#full-image');
let level=1;
function zoom(value){
  const centerX=(port.scrollLeft+port.clientWidth/2)/port.scrollWidth;
  const centerY=(port.scrollTop+port.clientHeight/2)/port.scrollHeight;
  level=Math.min(8,Math.max(1,value));
  const width=Math.min(port.clientWidth-20,(port.clientHeight-20)*Number(full.getAttribute('width'))/Number(full.getAttribute('height')));
  full.style.width=Math.max(1,Math.round(width*level))+'px';
  port.scrollLeft=port.scrollWidth*centerX-port.clientWidth/2;
  port.scrollTop=port.scrollHeight*centerY-port.clientHeight/2;
  $('#minus').disabled=level<=1;
  $('#plus').disabled=level>=8;
  full.style.cursor=level===1?'zoom-in':'zoom-out';
}
$$('[data-zoom]').forEach(link=>link.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!viewer.showModal)return;
  event.preventDefault();
  const figure=link.closest('figure'), image=figure.querySelector('img');
  $('#viewer-title').textContent=image.alt;
  full.alt=image.alt;
  full.width=image.getAttribute('width');
  full.height=image.getAttribute('height');
  full.src=image.src;
  viewer.showModal();
  zoom(1);
}));
$('#plus').onclick=()=>zoom(level*1.5);
$('#minus').onclick=()=>zoom(level/1.5);
$('#fit').onclick=()=>zoom(1);
full.onclick=()=>zoom(level===1?2.5:1);
viewer.addEventListener('keydown',event=>{
  if(['+','=','-','0'].includes(event.key)&&!event.ctrlKey&&!event.metaKey){
    event.preventDefault();
    zoom(event.key==='0'?1:level*(event.key==='-'?1/1.5:1.5));
  }
});
window.addEventListener('resize',()=>{if(viewer.open)zoom(level)});

viewer.querySelector('[data-close]').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{
  const r=viewer.getBoundingClientRect();
  if(e.target===viewer && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) viewer.close();
});

function menu(open){
  $('#nav').classList.toggle('open',open);
  $('.menu').setAttribute('aria-expanded',String(open));
  $('.menu use').setAttribute('href',open?'#i-close':'#i-menu');
}
$('.menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('open')){menu(false);$('.menu').focus()}});
const subheads=$$('.local-index a');
function activeSection(){
  if (!subheads.length) return;
  let current=subheads[0];
  for(const a of subheads){
    if($(a.hash).getBoundingClientRect().top<=155)current=a;
  }
  if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)current=subheads.at(-1);
  for(const a of subheads){
    if(a===current)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',activeSection,{passive:true});
window.addEventListener('resize',activeSection);
document.addEventListener('toggle',activeSection,true);
const koreanTitle=document.title;
const englishTitle=$('title').dataset.enTitle;
const translations=$$('[data-en],[data-en-aria],[data-en-alt]').map(el=>{
  const property=el.hasAttribute('data-en')?'text':el.hasAttribute('data-en-aria')?'aria-label':'alt';
  const kr=property==='text'?el.textContent:el.getAttribute(property);
  const english=el.dataset.en??el.dataset.enAria??el.dataset.enAlt;
  return {el,property,kr,english};
});
function language(lang){
  en=lang==='en';
  document.documentElement.lang=lang;
  document.title=en?englishTitle:koreanTitle;
  $('meta[property="og:title"]').content=document.title;
  translations.forEach(({el,property,kr,english})=>{
    if(property!=='text')el.setAttribute(property,choose(kr,english));
    else if(!en && el.matches('.intro h1')){
      const chunks=kr.split(/ (?=진폭 필터 기반|합성 데이터 자기)/);
      el.replaceChildren();
      chunks.forEach((chunk,i)=>{
        const span=document.createElement('span');
        span.textContent=chunk;
        if(i)el.append(' ');
        el.append(span);
      });
    }else el.textContent=choose(kr,english);
  });
  $$('[data-route]').forEach(a=>a.href=a.dataset.route+'.html'+(en?'?lang=en':''));
  syncButtons('[data-locale]','locale',lang);
  activeSection();
}
$$('[data-locale]').forEach(b=>b.onclick=()=>{
  const url=new URL(location.href);
  const lang=b.dataset.locale;
  if(lang==='en')url.searchParams.set('lang','en');else url.searchParams.delete('lang');
  language(lang);
  try{history.replaceState(null,'',url)}catch{}
});
language(new URLSearchParams(location.search).get('lang')==='en'?'en':'ko');
