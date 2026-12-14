'use strict';
const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav-links');
const mobile=matchMedia('(max-width: 720px)');
function syncMenu(){toggle.hidden=!mobile.matches;toggle.setAttribute('aria-expanded','false');nav.dataset.collapsed=String(mobile.matches);}
syncMenu();mobile.addEventListener('change',syncMenu);
toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.dataset.collapsed=String(open);});
nav.addEventListener('click',e=>{if(e.target.closest('a')&&mobile.matches)syncMenu();});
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
document.querySelectorAll('.site-preview img').forEach(img=>{img.addEventListener('error',()=>{img.hidden=true;const preview=img.closest('.site-preview');preview.querySelector('.preview-fallback').hidden=false;preview.classList.add('preview-unavailable');});});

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
