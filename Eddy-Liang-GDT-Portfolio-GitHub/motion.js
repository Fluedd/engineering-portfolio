(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggles = [...document.querySelectorAll('.motion-toggle')];
  let preference = 'auto';
  try { preference = localStorage.getItem('el-motion') || 'auto'; } catch {}
  // Reveal visual blocks, not entire sections: text, figures, cards, stats and
  // footer appear in reading order. Avoid nested reveal containers.
  const selectors = [
    '.drawing-register', '.hero-left > div', '.hero-main > .micro',
    '.hero-main > h1', '.topology-stage', '.hero-main > .bottom',
    '.hero-right > div', '.sectiontitle', '.sectionhead', '.profile .body > *',
    '.profile .info', '.experience', '.project-card', '.card',
    '.achievements > div', '.step', '.figure', '.stat', '.heroArt',
    '.project-hero > div:first-child > *', '.reflect > p', '.reflect > h1',
    '.reflect article > p', '.reflect > a', '.capstone-call', '.band',
    '.section > p', '.split > div > h3', '.split > div > p',
    '.barrow', '.checklist > li', '.section > .btn', '.contactblock > div:first-child',
    '.contact-actions', '.foot'
  ];
  const all = [...document.querySelectorAll(selectors.join(','))];
  const targets = all.filter(el => !all.some(other => other !== el && other.contains(el)));
  const detailSelectors = '.project-card figure > img, .project-card figcaption, .project-body > *, .project-card > details, .experience > div, .sectiontitle > *, .sectionhead > *, .card > *, .stat > *, .step > *, .info > div, .capstone-call > div > *, .capstone-call > svg, .band > *, .figure > svg, .figure > img, .figure > figcaption, .figure > h3, .figure > p, .checklist > li, .heroArt > svg, .heroArt > .artlabel, .hero-left > div > *, .hero-right > div > *, .contact-actions > a, .barfill, .foot > *';
  targets.forEach((el,index) => {
    const found = [...el.querySelectorAll(detailSelectors)].filter(child => child !== el);
    const children = found.filter(child => !found.some(other => other !== child && other.contains(child)));
    children.forEach((child,i) => {
      child.classList.add('motion-part');
      child.style.setProperty('--part-order', String(Math.min(i,5)));
    });
    el.classList.add('scroll-motion');
    el.style.setProperty('--lane',index%2===0?'1':'-1');
    if(el.matches('h1,h2,.sectiontitle,.sectionhead')) el.classList.add('title-reveal');
    if(el.matches('.figure,.heroArt,.project-card,.topology-stage')) el.classList.add('visual-reveal');
  });


  // Scrub the animation against actual viewport position, not a one-shot timer.
  // This means every frame is deterministic and reverses as scroll direction changes.
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  const panelSelector='.hero-left > div,.hero-right > div,.profile .info,.experience,.project-card,.card,.achievements > div,.step,.figure,.stat,.heroArt,.capstone-call,.band,.contactblock > div:first-child,.contact-actions';
  let panelIndex=0;
  const state=new Map(targets.map(el=>{
    const panel=el.matches(panelSelector);
    const lane=panel ? (panelIndex++%2===0?-1:1) : 0;
    if(panel)el.classList.add('horizontal-reveal');
    return [el,{dy:0,dx:0,key:'',panel,lane}];
  }));
  const header=document.querySelector('header');
  function motionEnabled(){return preference!=='off'&&!reduce.matches;}
  let scheduled=false;
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  function render(){
    scheduled=false;
    const vh=window.innerHeight, vw=document.documentElement.clientWidth, sy=window.scrollY;
    const max=Math.max(0,document.documentElement.scrollHeight-vh);
    root.style.setProperty('--page-progress',(max?clamp(sy/max):0).toFixed(4));
    if(!motionEnabled())return;
    const fixedTop=header?header.getBoundingClientRect().height:0;
    const active=document.activeElement;
    const compact=vw<700;
    // Geometry is read before writes. Subtract our previous translation from
    // the measured box so the effect depends only on the real layout position.
    const samples=targets.map(el=>{
      const r=el.getBoundingClientRect(), prev=state.get(el);
      const top=r.top-prev.dy, bottom=r.bottom-prev.dy;
      const left=r.left-prev.dx, center=left+r.width/2;
      const distance=Math.min(vh*.46,Math.max(compact?150:235,r.height*.75));
      const entry=top+sy<vh?1:ease((vh+52-top)/(distance+52));
      const exit=ease((bottom-fixedTop+28)/(Math.min(vh*.37,Math.max(145,distance*.82))+28));
      const fromBelow=entry<=exit;
      const visibleAtEnd=top+sy<max+vh&&bottom+sy>max+fixedTop;
      const endReveal=visibleAtEnd?ease(1-(max-sy)/distance):0;
      const focused=active&&el.contains(active)&&active!==document.body;
      const p=focused?1:Math.max(endReveal,Math.min(entry,exit));
      const q=1-p, sign=fromBelow?1:-1;
      // Paired cards enter from their respective screen edges. Full-width
      // panels alternate lanes; stacked mobile panels retain that rhythm.
      const lane=prev.panel&&r.width<vw*.73&&Math.abs(center-vw/2)>vw*.09
        ? (center<vw/2?-1:1) : prev.lane;
      const travel=compact?Math.min(vw*.62,235):Math.min(vw*.62,850);
      const dx=prev.panel?lane*q*travel:0;
      const dy=sign*q*(prev.panel?(compact?46:72):(el.classList.contains('visual-reveal')?112:80));
      return{el,p,dy,dx,fromBelow,lane};
    });
    for(const {el,p,dy,dx,fromBelow,lane} of samples){
      const prev=state.get(el),q=1-p;
      const key=[p.toFixed(4),dy.toFixed(2),dx.toFixed(2),fromBelow,lane].join('|');
      if(key===prev.key)continue;
      prev.key=key;prev.dy=dy;prev.dx=dx;
      el.style.setProperty('--p',p.toFixed(4));
      el.style.setProperty('--dy',dy+'px');
      el.style.setProperty('--dx',dx+'px');
      el.style.setProperty('--rise',(fromBelow?1:-1).toString());
      el.style.setProperty('--lane',String(lane));
      el.style.setProperty('--part-shift',(lane*q*48).toFixed(2)+'px');
      // Directional diagonal apertures open from the relevant viewport edge.
      const c=q*62, d=q*16;
      // A side-facing diagonal shutter reinforces the large horizontal slide.
      const mask=p>=.999?'none':lane<0
        ? 'polygon(0 0,'+(100-d)+'% 0,'+(100-c)+'% 100%,0 100%)'
        : lane>0
        ? 'polygon('+c+'% 0,100% 0,100% 100%,'+d+'% 100%)'
        : fromBelow
        ? 'polygon(0 0,100% 0,100% '+(100-c)+'%,0 '+(100-d)+'%)'
        : 'polygon(0 '+d+'%,100% '+c+'%,100% 100%,0 100%)';
      el.style.setProperty('--sweep-mask',mask);
      el.style.setProperty('--image-zoom',(1+q*.22).toFixed(4));
    }
  }
  function apply(){
    const enabled=motionEnabled();
    root.classList.toggle('motion-enabled',enabled);
    toggles.forEach(button=>{
      button.hidden=false;
      button.textContent=enabled?'Motion on':'Motion off';
      button.setAttribute('aria-pressed',String(enabled));
      button.setAttribute('aria-label',enabled?'Turn website animations off':'Turn website animations on');
      button.disabled=reduce.matches;
      button.title=reduce.matches?'Motion disabled by system accessibility preference':'Toggle website animations';
    });
    targets.forEach(el=>{
      const prev=state.get(el);prev.dx=0;prev.dy=0;prev.key='';
      for(const prop of ['--p','--dy','--dx','--rise','--sweep-mask','--image-zoom','--part-shift'])el.style.removeProperty(prop);
    });
    render();
  }
  toggles.forEach(button=>button.addEventListener('click',()=>{
    preference=motionEnabled()?'off':'on';
    try{localStorage.setItem('el-motion',preference);}catch{}
    apply();
  }));
  document.addEventListener('focusin',schedule);
  document.addEventListener('focusout',schedule);
  document.addEventListener('toggle',schedule,true);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('load',schedule);
  if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body);
  reduce.addEventListener?.('change',apply);
  apply();
})();
