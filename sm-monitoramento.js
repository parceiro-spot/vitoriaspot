/* SM MONITORAMENTO — dados da planilha + checklist diário persistente */
(function initSMMonitoramento(){
  window.showSMMonitoramento=function(){
    document.querySelectorAll('.section').forEach(section=>section.classList.add('hidden'));
    document.getElementById('menu-overlay')?.classList.add('hidden');
    document.getElementById('sm-monitoramento')?.classList.remove('hidden');
    window.scrollTo({top:0,behavior:'smooth'});
    if(window.Game?.pause) window.Game.pause();
  };
  const STORAGE = 'spot_sm_monitoramento_v1';
  const CHECK_KEY = 'spot_sm_checklist_v1';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
  const today = () => new Date().toISOString().slice(0,10);
  const clean = v => String(v ?? '').trim();
  const esc = v => clean(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const digits = v => clean(v).replace(/\D/g,'');
  const formatPhone = v => {
    const d = digits(v); if (!d) return '—';
    const n = d.startsWith('55') ? d.slice(2) : d;
    return n.length === 11 ? `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}` : clean(v);
  };
  const routePart = v => clean(v).replace(/\s*-\s*/g,' ').replace(/\s+/g,' ');
  const routeOf = d => {
    const origin = routePart(d.origem), destination = routePart(d.destino);
    return origin && destination ? `${origin} x ${destination}` : `Base ${clean(d.base) || 'não informada'} • rota não informada`;
  };
  const initialDrivers = [
    {id:'cad-1',base:'ERJ6',placa:'AWG9D39',carreta:'TPU4H32',nome:'BRUNO DE SOUZA NASCIMENTO',cnh:'2128764194',telefone:'21996326362',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-2',base:'ERJ6',placa:'QQP9B44',carreta:'ACZ4A53',nome:'GILMAR ALVES DE OLIVEIRA',cnh:'452649012',telefone:'21982490749',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-3',base:'ERJ6',placa:'OVF1D46',carreta:'N/A',nome:'ELIAS CARDOSO DE OLIVEIRA',cnh:'50688836',telefone:'21999626436',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-4',base:'ERJ6',placa:'RJA5E41',carreta:'MKT6F52',nome:'JOSE MANOEL RODRIGUES',cnh:'43322946',telefone:'21964915282',origem:'SRJ1 - Cordovil',destino:'ERJ11 - Niteroi',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-5',base:'ERJ11',placa:'KQS8A49',carreta:'N/A',nome:'JANDERSON FREIRE DA SILVA',cnh:'4078248074',telefone:'21992317560',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-6',base:'ERJ6',placa:'LQV9925',carreta:'N/A',nome:'PEDRO PAULO FELIX TEIXEIRA',cnh:'3199152002',telefone:'21999146047',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-7',base:'ERJ6',placa:'FCR3J44',carreta:'UFE0B64',nome:'DIEGO LINHARES DOS SANTOS',cnh:'4273973234',telefone:'21986968786',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'},
    {id:'cad-8',base:'ERJ8',placa:'TUQ7J04',carreta:'N/A',nome:'DANILO CORREA SANTOS',cnh:'5163385011',telefone:'21 97648-8842',origem:'SRJ2 - Queimados',destino:'ERJ8 - São Cristovão',status:'Cadastrado',frota:'Própria'},
    {id:'cad-9',base:'ERJ8',placa:'TTA8H85',carreta:'N/A',nome:'ANDERSON BARBOSA RODRIGUES',cnh:'05986961506',telefone:'21 96785-7995',origem:'SRJ2 - Queimados',destino:'ERJ8 - São Cristovão',status:'Cadastrado',frota:'Própria'},
    {id:'cad-10',base:'ERJ11',placa:'TUD5H35',carreta:'—',nome:'ISAIAS DE OLIVEIRA AUGUSTO',cnh:'5327621204',telefone:'+55 21 97220-4019',origem:'SRJ1 - Cordovil',destino:'ERJ11 - Niteroi',status:'Cadastrado',frota:'Própria'},
    {id:'cad-11',base:'ERJ11',placa:'KQS8A49',carreta:'N/A',nome:'WALLAN MARCHON BORGES',cnh:'3572501560',telefone:'',origem:'SRJ8 - Itaborai',destino:'ERJ6 - Marica',status:'Cadastrado',frota:'Agregado'}
  ];
  let noTrackerSeed = [{id:'sem-1',base:'ERJ11',placa:'LLM2J20',carreta:'—',nome:'LEANDRO DE SOUZA FELIX',cnh:'5959388874',telefone:'21996326362',origem:'ERJ11 Cordovil',destino:'ERJ6 Niteroi',status:'Sem rastreamento',frota:'—'}];
  let extra = load(STORAGE, []);
  let drivers = [...initialDrivers, ...extra];
  let activeTab = 'cadastrados';
  let selectedDate = today();
  let query = '';
  let routeFilter = 'todas';
  let checks = load(CHECK_KEY, {});
  let importedBase = null;

  function load(key, fallback){ try { const x=JSON.parse(localStorage.getItem(key)); return x ?? fallback; } catch(e){ return fallback; } }
  function save(){ localStorage.setItem(STORAGE, JSON.stringify(extra)); localStorage.setItem(CHECK_KEY, JSON.stringify(checks)); }
  function checkKey(id){ return `${selectedDate}__${id}`; }
  function getCheck(id){ return checks[checkKey(id)] || {fez:false,rodou:false,h1:'',h2:''}; }
  function routes(list){ return [...new Set(list.map(routeOf))].sort((a,b)=>a.localeCompare(b,'pt-BR')); }
  function matches(d){ const q=query.toLowerCase(); return (!q || [d.nome,d.base,d.placa,d.telefone,routeOf(d)].join(' ').toLowerCase().includes(q)) && (routeFilter==='todas'||routeOf(d)===routeFilter); }
  function copy(value){ if(!value||value==='—') return; const done=()=>{const t=$('#toast');if(t){t.textContent='📋 Informação copiada!';t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),1600);}}; navigator.clipboard?.writeText(value).then(done).catch(()=>{const ta=document.createElement('textarea');ta.value=value;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();done();}); }
  function copyButton(value,label){return value&&value!=='—'?`<button class="sm-copy" type="button" data-copy="${esc(value)}" title="Copiar ${label}">⧉</button>`:'';}
  function driverCard(d, isNoTracker=false){
    const c=getCheck(d.id), status=c.fez&&c.rodou?'Feito':c.fez?'Monitorado':'Pendente';
    const normalizedPlate=clean(d.placa).toUpperCase().replace(/[^A-Z0-9]/g,'');
    const allDrivers=[...drivers,...noTrackerSeed];
    const samePlate=normalizedPlate&&normalizedPlate!=='NA'&&normalizedPlate!=='N/A' ? allDrivers.filter(x=>clean(x.placa).toUpperCase().replace(/[^A-Z0-9]/g,'')===normalizedPlate) : [d];
    const platePosition=Math.max(1,samePlate.findIndex(x=>x.id===d.id)+1);
    const plateCount=normalizedPlate&&normalizedPlate!=='NA'&&normalizedPlate!=='N/A'?samePlate.length:1;
    const plateBadge='<span class="sm-plate-count">'+platePosition+'/'+plateCount+'</span>';
    return `<article class="sm-driver-card ${isNoTracker?'sm-no-tracker':''}" data-driver-id="${esc(d.id)}">
      <div class="sm-driver-head"><div><span class="sm-route-label">${esc(routeOf(d))}</span><h3>${esc(d.nome)}</h3></div><span class="sm-status sm-status-${status.toLowerCase()}" data-status>${status}</span></div>
      <div class="sm-meta-grid"><div><small>BASE</small><strong>${esc(d.base||'—')}</strong></div><div><small>PLACA</small><strong>${esc(d.placa||'—')} ${plateBadge} ${copyButton(d.placa,'placa')}</strong></div><div><small>CNH</small><strong>${esc(d.cnh||'—')} ${copyButton(d.cnh,'CNH')}</strong></div><div><small>TELEFONE</small><strong>${esc(formatPhone(d.telefone))} ${copyButton(d.telefone,'telefone')}</strong></div></div>
      <div class="sm-checklist"><div class="sm-check-title"><strong>Checklist de ${selectedDate.split('-').reverse().join('/')}</strong><span>dois horários</span></div><label><input type="checkbox" data-check="fez" ${c.fez?'checked':''}> Fez o monitoramento</label><label><input type="checkbox" data-check="rodou" ${c.rodou?'checked':''}> Rodou no dia</label><div class="sm-times"><label>Horário 1<input type="time" data-check="h1" value="${esc(c.h1)}"></label><label>Horário 2<input type="time" data-check="h2" value="${esc(c.h2)}"></label></div></div>
    </article>`;
  }
  function render(){
    const tab=$('#sm-monitoramento'); if(!tab)return;
    const active=drivers.filter(d=>d.status==='Cadastrado'), missing=[...noTrackerSeed,...extra.filter(d=>d.status==='Sem rastreamento')];
    const list=activeTab==='cadastrados'?active:activeTab==='sem'?missing:active, visible=list.filter(matches);
    const allRoutes=routes(list);
    $('#sm-route-filter').innerHTML='<option value="todas">Todas as rotas</option>'+allRoutes.map(r=>`<option value="${esc(r)}" ${routeFilter===r?'selected':''}>${esc(r)}</option>`).join('');
    $('#sm-date').value=selectedDate; $('#sm-search').value=query;
    $('#sm-total').textContent=active.length; $('#sm-missing').textContent=missing.length;
    const done=active.filter(d=>{const c=getCheck(d.id);return c.fez&&c.rodou;}).length; $('#sm-done').textContent=done;
    $('#sm-pending').textContent=Math.max(active.length-done,0);
    $('#sm-drivers-list').innerHTML=visible.length?visible.map(d=>driverCard(d,activeTab==='sem')).join(''):`<div class="sm-empty"><strong>Nenhum motorista encontrado</strong><span>Ajuste a busca ou o filtro de rota.</span></div>`;
    $$('.sm-tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.smTab===activeTab));
    $('#sm-subtitle').textContent=activeTab==='cadastrados'?'Motoristas vinculados ao SM, agrupados por rota.':activeTab==='sem'?'Motoristas que precisam ser cadastrados no rastreamento.':'Marque fez ou não fez, se rodou no dia e registre os dois horários.';
  }
  function normalizeHeader(v){ return clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''); }
  function fromImportedRow(row, index, status){
    const pick=(...names)=>{for(const n of names){const key=normalizeHeader(n);const found=Object.keys(row).find(k=>normalizeHeader(k)===key);if(found&&row[found]!=null&&clean(row[found]))return clean(row[found]);}return '';};
    const nome=pick('Nome completo do motorista','Nome do motorista','Motorista'); if(!nome||nome.toLowerCase().includes('preencher')) return null;
    return {id:`import-${status}-${index}-${Date.now()}`,base:pick('Base'),placa:pick('Placa Cavalo','Placa'),carreta:pick('Placa Carreta')||'—',nome,cnh:pick('Número da CNH','CNH'),telefone:pick('Telefone do motorista','Telefone'),origem:pick('Origem da viagem','Origem'),destino:pick('Destino da viagem','Destino'),status,frota:pick('Frota'),observacoes:pick('Observações / status')};
  }
  async function importSpreadsheet(file){
    if(!file) return;
    if(!window.ExcelJS){alert('A biblioteca de planilhas ainda está carregando. Tente novamente em alguns segundos.');return;}
    const workbook=new ExcelJS.Workbook();
    try{
      const buffer=await file.arrayBuffer(); await workbook.xlsx.load(buffer);
      const active=[], missing=[];
      workbook.eachSheet((sheet, sheetIndex)=>{
        const rows=[]; let headerRow=0;
        sheet.eachRow({includeEmpty:false},(row,rowNumber)=>{const values=row.values.slice(1).map(v=>v?.text||v?.result||v); if(!headerRow && values.some(v=>normalizeHeader(v)==='base') && values.some(v=>{const h=normalizeHeader(v);return h.includes('nomecompletodomotorista')||h.includes('nomedomotorista')||(h.includes('nome')&&h.includes('motorista'));})){headerRow=rowNumber; rows.header=values;} else if(headerRow && rowNumber>headerRow) rows.push(values);});
        if(!headerRow) return;
        const h=rows.header; const isMissing=/sem|rastreador/i.test(sheet.name)||sheetIndex>1;
        rows.forEach((values,i)=>{const obj={};h.forEach((key,j)=>{obj[key]=values[j]});const d=fromImportedRow(obj,i,isMissing?'Sem rastreamento':'Cadastrado');if(d)(isMissing?missing:active).push(d);});
      });
      if(!active.length&&!missing.length){alert('Não encontrei dados preenchidos. Verifique se a planilha tem os cabeçalhos na linha 4.');return;}
      importedBase=active; drivers=[...importedBase,...extra]; noTrackerSeed=missing; activeTab='cadastrados'; query=''; routeFilter='todas'; render();
      localStorage.setItem('spot_sm_imported_v1',JSON.stringify({active:importedBase,missing:noTrackerSeed}));
      alert(`Planilha importada: ${active.length} cadastrados e ${missing.length} sem rastreamento.`);
    }catch(error){console.error(error);alert('Não foi possível ler a planilha. Confirme se o arquivo é XLSX válido.');}
  }
  function restoreImported(){ const saved=load('spot_sm_imported_v1',null); if(saved?.active?.length){importedBase=saved.active;drivers=[...importedBase,...extra];noTrackerSeed=saved.missing||[];} }
  function bind(){
    $$('.sm-tab-btn').forEach(b=>b.addEventListener('click',()=>{activeTab=b.dataset.smTab;routeFilter='todas';render();}));
    $('#sm-search').addEventListener('input',e=>{query=e.target.value;render();});
    $('#sm-route-filter').addEventListener('change',e=>{routeFilter=e.target.value;render();});
    $('#sm-date').addEventListener('change',e=>{selectedDate=e.target.value||today();render();});
    $('#sm-reset').addEventListener('click',()=>{query='';routeFilter='todas';selectedDate=today();render();});
    $('#sm-import-file').addEventListener('change',e=>importSpreadsheet(e.target.files[0]));
    $('#sm-monitoramento-btn')?.addEventListener('click',()=>{if(typeof openSection==='function')openSection('sm-monitoramento');});
    $('#sm-add-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget);const d={id:'extra-'+Date.now(),base:f.get('base'),placa:f.get('placa'),carreta:'—',nome:f.get('nome'),cnh:f.get('cnh'),telefone:f.get('telefone'),origem:f.get('origem'),destino:f.get('destino'),status:'Sem rastreamento',frota:'—'};extra.push(d);drivers=[...initialDrivers,...extra];e.currentTarget.reset();activeTab='sem';render();});
    $('#sm-add-driver-btn').addEventListener('click',()=>{document.querySelector('.sm-add-card')?.scrollIntoView({behavior:'smooth',block:'center'});document.querySelector('#sm-add-form input[name=nome]')?.focus();});
    $('#sm-drivers-list').addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(b)copy(b.dataset.copy);});
    $('#sm-drivers-list').addEventListener('change',e=>{const card=e.target.closest('[data-driver-id]');if(!card||!e.target.matches('[data-check]'))return;const id=card.dataset.driverId;const c=getCheck(id);c[e.target.dataset.check]=e.target.type==='checkbox'?e.target.checked:e.target.value;checks[checkKey(id)]=c;save();render();});
  }
  function start(){if(!$('#sm-monitoramento'))return;restoreImported();bind();render();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
