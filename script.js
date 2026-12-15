'use strict';
document.querySelector('.brand').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(history.state, '', location.href.split('#')[0]);
  location.reload();
});
const filter=document.querySelector('#certFilter'),cards=[...document.querySelectorAll('.cert-card')],count=document.querySelector('#certCount');
filter.addEventListener('change',()=>{let visible=0;cards.forEach(c=>{c.hidden=filter.value!=='all'&&c.dataset.category!==filter.value;if(!c.hidden)visible++;});count.textContent=`${visible} credential${visible===1?'':'s'}`;});
const modal=document.querySelector('#opportunityModal'),opener=document.querySelector('#opportunityButton');
opener.addEventListener('click',()=>{modal.showModal();opener.setAttribute('aria-expanded','true');document.body.classList.add('dialog-open');});
modal.addEventListener('close',()=>{document.body.classList.remove('dialog-open');opener.setAttribute('aria-expanded','false');opener.focus();});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
document.querySelector('#year').textContent=new Date().getFullYear();

// Two identical groups provide a seamless, keyboard-pausable ticker loop.
document.querySelectorAll('.ticker-track').forEach(track=>{const clone=track.firstElementChild.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('a,button').forEach(el=>el.tabIndex=-1);track.append(clone);});
const headlines=[...document.querySelectorAll('.rotating-line')];
const slideButtons=[...document.querySelectorAll('.rotation-dot')];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let currentHeadline=0,paused=reducedMotion.matches,headlineTimer;
function showHeadline(index){currentHeadline=index;headlines.forEach((line,i)=>line.classList.toggle('is-active',i===index));slideButtons.forEach((button,i)=>{button.classList.toggle('active',i===index);button.setAttribute('aria-pressed',String(i===index));});}
function syncMotion(){clearInterval(headlineTimer);document.body.classList.toggle('motion-paused',paused);if(!paused)headlineTimer=setInterval(()=>showHeadline((currentHeadline+1)%headlines.length),6500);}
slideButtons.forEach((button,i)=>button.addEventListener('click',()=>{showHeadline(i);syncMotion();}));
reducedMotion.addEventListener('change',event=>{paused=event.matches;syncMotion();});
syncMotion();

// Keep image errors contained while preserving the working live-site link.
document.querySelectorAll('.site-preview img').forEach(img=>{img.addEventListener('error',()=>{img.hidden=true;const preview=img.closest('.site-preview');preview.querySelector('.preview-fallback').hidden=false;});});

// Track the reading position independently on each timeline.
const journeys = Array.from(document.querySelectorAll('.journey'), section => {
  const markers = [...section.querySelectorAll('.signal')];
  for (const marker of markers) {
    marker.addEventListener('animationend', () => marker.classList.remove('arrival'));
  }
  return {section, markers, previous:null};
});

function updateTimelines() {
  pendingFrame = false;
  const readingLine = window.innerHeight * .48;
  const offsets = journeys.map(({markers}) =>
    markers.map(marker => readingLine - marker.getBoundingClientRect().top));
  journeys.forEach((journey, i) => {
    const {section, markers, previous} = journey;
    if (reducedMotion.matches) {
      section.classList.remove('tracking');
      journey.previous = null;
      return;
    }
    const gaps = offsets[i];
    const distance = Math.max(0, Math.min(gaps[0], gaps[0] - gaps[gaps.length - 1]));
    section.style.setProperty('--distance', distance + 'px');
    section.classList.add('tracking');
    markers.forEach((marker, j) => {
      const reached = gaps[j] >= 0;
      marker.classList.toggle('reached', reached);
      if (previous && reached !== (previous[j] >= 0)) {
        marker.classList.add('arrival');
      }
    });
    journey.previous = gaps;
  });
}
let pendingFrame = false;
function scheduleTimelines() {
  if (pendingFrame) return;
  pendingFrame = true;
  requestAnimationFrame(updateTimelines);
}
window.addEventListener('scroll', scheduleTimelines, {passive:true});
window.addEventListener('resize', scheduleTimelines);
window.addEventListener('pageshow', scheduleTimelines);
reducedMotion.addEventListener('change', scheduleTimelines);
if ('ResizeObserver' in window) new ResizeObserver(scheduleTimelines).observe(document.body);
updateTimelines();

// Native scrolling also supports touch, trackpads and keyboard focus.
const rail = document.querySelector('#project-list');
const area = document.querySelector('#projects');
let stopped = reducedMotion.matches, hovering = false, touching = false;
let inView = true;
let frame = 0, lastTime = null, position = 0, lastWritten = 0, stride = 0;
function measureRail(){
  stride = rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left;
}
function glide(now){
  frame = requestAnimationFrame(glide);
  if(now < manualUntil){ lastTime=null; return; }
  if(lastTime === null || rail.scrollLeft !== lastWritten) position = rail.scrollLeft;
  const elapsed = lastTime === null ? 0 : Math.min(60, now-lastTime);
  lastTime = now;
  if(!stride || rail.scrollWidth <= rail.clientWidth) return;
  position += elapsed * 0.045;
  // Reuse each fully departed card, keeping the same five interactive items.
  while(position >= stride){
    rail.append(rail.firstElementChild);
    position -= stride;
  }
  rail.scrollLeft = position;
  lastWritten = rail.scrollLeft;
}
function scheduleRail(){
  cancelAnimationFrame(frame);
  lastTime = null;
  if(!inView || stopped || hovering || touching || document.hidden || modal.open ||
      area.querySelector('.flipped, :focus-visible')) return;
  frame = requestAnimationFrame(glide);
}
let manualUntil = 0;
function moveRail(direction){
  manualUntil = performance.now() + 800;
  measureRail();
  let left = rail.scrollLeft;
  if(direction < 0 && left < stride){
    rail.prepend(rail.lastElementChild);
    rail.scrollLeft = left + stride;
    left = rail.scrollLeft;
  } else if(direction > 0 && left + stride > rail.scrollWidth - rail.clientWidth && left >= stride){
    rail.append(rail.firstElementChild);
    rail.scrollLeft = left - stride;
    left = rail.scrollLeft;
  }
  rail.scrollTo({left:left+direction*stride,behavior:reducedMotion.matches?'instant':'smooth'});
  scheduleRail();
}
measureRail();
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{
    inView = entry.isIntersecting;
    scheduleRail();
  }).observe(rail);
}
window.addEventListener('resize',measureRail);
if('ResizeObserver' in window) new ResizeObserver(measureRail).observe(rail.firstElementChild);
rail.addEventListener('keydown',event=>{
  if(event.target!==rail) return;
  if(event.key==='ArrowLeft' || event.key==='ArrowRight'){
    event.preventDefault();
    moveRail(event.key==='ArrowLeft' ? -1 : 1);
  } else if(event.key===' ' && !event.repeat){
    event.preventDefault();
    stopped=!stopped;
    scheduleRail();
  }
});
const carousel = rail.closest('.project-carousel');
carousel.querySelector('.left').onclick = () => moveRail(-1);
carousel.querySelector('.right').onclick = () => moveRail(1);
carousel.onpointerenter = e => {if(e.pointerType !== 'touch'){hovering=true; scheduleRail();}};
carousel.onpointerleave = () => {hovering=false; scheduleRail();};
area.addEventListener('touchstart',()=>{touching=true; scheduleRail();},{passive:true});
for(const type of ['touchend','touchcancel']) area.addEventListener(type,()=>{touching=false; scheduleRail();});
area.addEventListener('focusin',scheduleRail);
area.addEventListener('focusout',()=>requestAnimationFrame(scheduleRail));
document.addEventListener('visibilitychange',scheduleRail);
modal.addEventListener('close',scheduleRail);
opener.addEventListener('click',scheduleRail);
reducedMotion.addEventListener('change',e=>{stopped=e.matches; scheduleRail();});
for(const front of rail.querySelectorAll('.open-project')){
  const back = document.getElementById(front.getAttribute('aria-controls'));
  const card = front.closest('.project-card');
  const description = back.querySelector('.synopsis');
  function flip(open){
    card.classList.toggle('flipped',open);
    front.setAttribute('aria-expanded',String(open));
    back.inert=!open;
    front.inert=open;
    back.setAttribute('aria-hidden',String(!open));
    if(open) back.querySelector('.synopsis').scrollTop=0;
    (open?description:front).focus({preventScroll:true});
    const box=card.getBoundingClientRect(), bounds=rail.getBoundingClientRect();
    if(box.right>bounds.right || box.left<bounds.left) rail.scrollBy({left:box.left-bounds.left,behavior:reducedMotion.matches?'instant':'smooth'});
    scheduleRail();
  }
  front.onclick=()=>flip(true);
  back.querySelector('.flip-icon').onclick=()=>flip(false);
  back.onclick=e=>{
    if(!e.target.closest('a,button') && !window.getSelection()?.toString()) flip(false);
  };
  back.onkeydown=e=>{if(e.key==='Escape' || (e.key==='Enter' && e.target===description)) flip(false);};
}
scheduleRail();

const navBar = document.getElementById('nav-links');
function updateEdges(){
  navBar.classList.toggle('has-left',navBar.scrollLeft>1);
  navBar.classList.toggle('has-right',navBar.scrollWidth-navBar.clientWidth-navBar.scrollLeft>1);
}
navBar.addEventListener('scroll',updateEdges,{passive:true});
window.addEventListener('resize',updateEdges);
updateEdges();
const tabs = [...navBar.querySelectorAll('a')];
const targets = tabs.map(link=>document.querySelector(link.hash))
  .sort((a,b)=>a.offsetTop-b.offsetTop);
const header = document.querySelector('.site-header');
function highlightSection(){
  const nearEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const current = targets.filter(el=>el.getBoundingClientRect().top <= header.offsetHeight + 70).pop();
  const id = nearEnd ? 'contact' : current?.id || 'about';
  for(const tab of tabs){
    if(tab.hash !== '#'+id) tab.removeAttribute('aria-current');
    else if(!tab.hasAttribute('aria-current')){
      tab.setAttribute('aria-current','location');
      const bar = tab.parentElement;
      if(bar.scrollWidth>bar.clientWidth) bar.scrollLeft += tab.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth-tab.offsetWidth)/2;
    }
  }
}
window.addEventListener('scroll',highlightSection,{passive:true});
window.addEventListener('resize',highlightSection);
highlightSection();

// Keep one row of organizations. Only move when the five logos do not fit.
const organizations = document.querySelector('.org-grid');
let logoFrame = 0, logoTime = null, logoOffset = 0, logoLast = 0;
let logoHover = false, logoTouch = false, logoVisible = true;
function tickLogos(now) {
  logoFrame = requestAnimationFrame(tickLogos);
  if (logoTime === null || organizations.scrollLeft !== logoLast) logoOffset = organizations.scrollLeft;
  logoOffset += Math.min(60, now - (logoTime ?? now)) * .023;
  logoTime = now;
  const first = organizations.firstElementChild;
  const step = organizations.children[1].getBoundingClientRect().left - first.getBoundingClientRect().left;
  if (step > 0 && logoOffset >= step) {
    organizations.append(first);
    logoOffset -= step;
  }
  organizations.scrollLeft = logoOffset;
  logoLast = organizations.scrollLeft;
}
function syncLogos(){
  cancelAnimationFrame(logoFrame);
  logoTime = null;
  const available = organizations.clientWidth;
  const gap = parseFloat(getComputedStyle(organizations).columnGap);
  const moving = available < 5 * 128 + 4 * gap && !reducedMotion.matches;
  organizations.classList.toggle('rolling',moving);
  if (moving && logoVisible && !document.hidden && !logoHover && !logoTouch &&
      !organizations.matches(':focus-visible') && !modal.open) logoFrame=requestAnimationFrame(tickLogos);
}
organizations.addEventListener('pointerenter',e=>{logoHover=e.pointerType!=='touch';syncLogos();});
organizations.addEventListener('pointerleave',()=>{logoHover=false;syncLogos();});
organizations.addEventListener('touchstart',()=>{logoTouch=true;syncLogos();},{passive:true});
for(const type of ['touchend','touchcancel']) organizations.addEventListener(type,()=>{logoTouch=false;syncLogos();});
for(const type of ['focus','blur']) organizations.addEventListener(type,syncLogos);
window.addEventListener('resize',syncLogos);
document.addEventListener('visibilitychange',syncLogos);
reducedMotion.addEventListener('change',syncLogos);
opener.addEventListener('click',syncLogos);
modal.addEventListener('close',syncLogos);
if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
  logoVisible=entry.isIntersecting;
  syncLogos();
}).observe(organizations);
syncLogos();

const resumePreview = document.getElementById('resume-preview');
document.getElementById('resume-open').addEventListener('click',event=>{
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !resumePreview.showModal) return;
  event.preventDefault();
  for(const img of resumePreview.querySelectorAll('[data-page]')){
    img.src=img.dataset.page;
    img.removeAttribute('data-page');
  }
  resumePreview.showModal();
  resumePreview.querySelector('.resume-pages').scrollTop=0;
});
resumePreview.addEventListener('click',event=>{
  if(event.target!==resumePreview) return;
  const rect=resumePreview.getBoundingClientRect();
  if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) resumePreview.close();
});
const topLink=document.querySelector('.to-top');
function syncTopLink(){topLink.hidden=window.scrollY<window.innerHeight*.55;}
window.addEventListener('scroll',syncTopLink,{passive:true});
window.addEventListener('resize',syncTopLink);
syncTopLink();
