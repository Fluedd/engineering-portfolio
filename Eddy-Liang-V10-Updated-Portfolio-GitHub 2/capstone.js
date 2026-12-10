(() => {
  // Interface explorer: select a component and inspect its documented design dependencies.
  const byId = id => document.getElementById(id);
  const explorer = byId('architecture-explorer');
  const buttons = [...explorer.querySelectorAll('[data-interface]')];
  const panels = [...explorer.querySelectorAll('[data-detail]')];
  const edges = [...explorer.querySelectorAll('[data-edge]')];
  let selected = 0;
  function selectInterface(index) {
    selected = (index + buttons.length) % buttons.length;
    const active = buttons[selected];
    const key = active.dataset.interface;
    const number = String(selected + 1).padStart(2,'0');
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===active)));
    panels.forEach(p=>p.hidden=p.dataset.detail!==key);
    edges.forEach(e=>e.classList.toggle('interface-active',e.dataset.edge.split(' ').includes(key)));
    byId('arch-status').textContent=number+' / 06 — '+active.querySelector('strong').textContent.toUpperCase();
    byId('arch-progress').textContent=number+' / 06';
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>selectInterface(i)));
  byId('arch-prev').addEventListener('click',()=>selectInterface(selected-1));
  byId('arch-next').addEventListener('click',()=>selectInterface(selected+1));
  selectInterface(0);

  const filters = [...document.querySelectorAll('[data-filter]')];
  const reqs = [...document.querySelectorAll('.req-item')];
  filters.forEach(b => b.addEventListener('click',() => {
    filters.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    reqs.forEach(el=>el.hidden = b.dataset.filter!=='all' && el.dataset.category!==b.dataset.filter);
  }));
  const scoreInputs = ['perf','cost','compat'].map(byId);
  function score() {
    const v = scoreInputs.map(el=>Number(el.value));
    scoreInputs.forEach((el,i)=>document.querySelector('[data-score-label="'+el.id+'"]').textContent=v[i]);
    const result = Math.round((v[0]*35+v[1]*25+v[2]*40)/5);
    byId('score-result').textContent = result + ' / 100';
    byId('score-bar').style.width = result+'%';
  }
  scoreInputs.forEach(el=>el.addEventListener('input',score));
  byId('score-reset').addEventListener('click',()=>{scoreInputs.forEach(el=>el.value=3);score();});
  score();
  const riskButtons = [...document.querySelectorAll('.risk-pick')];
  riskButtons.forEach(b=>b.addEventListener('click',()=>{
    const target=byId('risk-'+b.dataset.risk);
    document.querySelectorAll('.risk-detail').forEach(el=>{el.open=el===target;});
    riskButtons.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    target.querySelector('summary').focus({preventScroll:true});
    const rect=target.getBoundingClientRect();
    if(rect.bottom>innerHeight || rect.top<90) target.scrollIntoView({behavior:'auto',block:'center'});
  }));
})();
