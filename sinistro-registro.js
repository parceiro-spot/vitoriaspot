/* Registro de Sinistro — ficha local, documentos e portfólio navegável */
(function(){
  'use strict';
  const KEY='spot_sinistro_registros_v1';
  const FILES=new Map();
  const DEFAULT_DOCS=['BO principal','CNH do motorista','CRLV do veículo','GR do motorista','GR da placa','DANFE / Notas fiscais','Carta de punho do motorista','Contrato / vínculo do motorista','Demonstrativo de prejuízo','Outros documentos'];
  const HELPER_DOCS=['CNH do ajudante','RG do ajudante','Contrato / vínculo do ajudante','GR do ajudante'];
  const REGIONAL_NAMES={ES:'ESPÍRITO SANTO — SES / EBA',MG:'MINAS GERAIS — SMG / EMG',BA:'BAHIA — SBA',RJ:'RIO DE JANEIRO — ERJ / SRJ',SP:'SÃO PAULO — SSP',OUTRA:'OUTRA / NÃO INFORMADA'};
  const PHOTO={VUC:'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=1200&q=85',VAN:'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1200&q=85','3/4':'https://images.unsplash.com/photo-1601584115197-04ecc0da31d8?auto=format&fit=crop&w=1200&q=85',TOCO:'https://images.unsplash.com/photo-1616432043562-3671ea2e5242?auto=format&fit=crop&w=1200&q=85',TRUCK:'https://images.unsplash.com/photo-1586191582151-f73872dfd8b1?auto=format&fit=crop&w=1200&q=85',CARRETA:'https://images.unsplash.com/photo-1532634896-26909d0d4b0c?auto=format&fit=crop&w=1200&q=85',MOTO:'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=85',OUTRO:'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=85'};
  const $=id=>document.getElementById(id), qs=(s,r=document)=>r.querySelector(s), qsa=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const load=()=>{try{const x=JSON.parse(localStorage.getItem(KEY));return Array.isArray(x)?x.map(r=>({...r,documents:(r.documents||[]).filter(d=>!(/ficha preenchida via whatsapp/i.test(d.label||'')&&!(d.files||[]).length))})):[];}catch(e){return[];}};
  const save=items=>{try{localStorage.setItem(KEY,JSON.stringify(items));}catch(e){console.warn('Registros salvos sem anexos binários',e);}};
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  let records=load(), current=null, openMonthFolders=(()=>{try{return JSON.parse(localStorage.getItem('spot_sinistro_pastas_v1'))||{};}catch(e){return {};}})();
  const empty=()=>({id:uid(),driveName:'',regional:'SP',marketplace:'mercadolivre',whatsappNote:'',operation:'',routeId:'',route:'',driverId:'',phone:'',causa:'ROUBO',datetime:'',weekday:'',local:'',shipper:'MERCADO ENVIOS',carrier:'PARCEIRO SPOT SOLUÇÕES',sender:'MERCADO ENVIOS',origin:'',left:0,delivered:0,damaged:0,recovered:0,loss:'',invoices:0,driver:'',cpf:'',cnh:'',plate:'',vehicle:'VUC',model:'',vehiclePhoto:'',insuranceOpen:false,insuranceStatus:'PENDENTE',insuranceReason:'',hasHelper:false,helperName:'',helperCpf:'',helperRg:'',helperPhone:'',helperNote:'',documents:DEFAULT_DOCS.map(label=>({id:uid(),label,checked:false,files:[]})),createdAt:new Date().toISOString()});
  function setVal(id,v){if($(id))$(id).value=v??'';} function val(id){return String($(id)?.value||'').trim();}
  function dateLabel(v){if(!v)return '';const d=new Date(v);return isNaN(d)?v:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});}
  function inferRegional(text){const key=normalizeDocText(text);if(/\bssp\d*\b/.test(key))return 'SP';if(/\b(?:ses|eba)\d*\b/.test(key))return 'ES';if(/\b(?:smg|emg)\d*\b/.test(key))return 'MG';if(/\bsba\d*\b/.test(key))return 'BA';if(/\b(?:erj|srj)\d*\b/.test(key))return 'RJ';return '';}
  function updateRegional(){const text=[val('sr-drive-name'),val('sr-operation'),val('sr-route'),val('sr-whatsapp-note')].join(' ');const code=inferRegional(text);if(code)setVal('sr-regional',code);}
  function updateMarketplace(){const shopee=val('sr-marketplace')==='shopee';setVal('sr-shipper',shopee?'SHOPEE':'MERCADO ENVIOS');setVal('sr-carrier','PARCEIRO SPOT SOLUÇÕES');setVal('sr-sender',shopee?'SHOPEE':'MERCADO ENVIOS');}
  function monthKey(v){if(!v)return 'Sem data';const d=new Date(v);return isNaN(d)?'Sem data':d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}).replace(/^./,m=>m.toUpperCase());}
  function monthSortKey(label){const m=String(label||'').match(/(\d{4})/);const names=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];const n=names.findIndex(x=>String(label).toLowerCase().includes(x));return m?(Number(m[1])*100+(n+1)):999999;}
  function monthShortLabel(label){const names={janeiro:'JAN',fevereiro:'FEV',março:'MAR',abril:'ABR',maio:'MAI',junho:'JUN',julho:'JUL',agosto:'AGO',setembro:'SET',outubro:'OUT',novembro:'NOV',dezembro:'DEZ'};const lower=String(label||'').toLowerCase();const month=Object.keys(names).find(m=>lower.includes(m))||'';const year=lower.match(/(\d{4})/)?.[1]||'';return `${names[month]||'SEM DATA'}${year?' '+year.slice(-2):''}`;}
  function weekday(v){if(!v)return '';const d=new Date(v);return isNaN(d)?'':d.toLocaleDateString('pt-BR',{weekday:'long'}).replace(/^./,m=>m.toUpperCase());}
  function updateDate(){const v=val('sr-datetime');setVal('sr-weekday',weekday(v));}
  function renderFilters(){const select=$('sr-month-filter'), old=select.value;const months=[...new Set(records.map(r=>monthKey(r.datetime)))].sort((a,b)=>a.localeCompare(b,'pt-BR'));select.innerHTML='<option value="all">Todos os meses</option>'+months.map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('');select.value=months.includes(old)?old:'all';}
  function renderList(){
    renderFilters();
    const filter=$('sr-month-filter').value, search=val('sr-search').toLowerCase();
    const visible=records.filter(r=>(filter==='all'||monthKey(r.datetime)===filter)&&(`${r.driveName} ${r.driver} ${r.causa} ${r.vehicle} ${r.regional||''}`).toLowerCase().includes(search));
    $('sr-count').textContent=records.length;
    $('sr-list-hint').textContent=records.length?`${visible.length} exibido(s) em pastas mensais`:'Nenhum caso ainda';
    const months={};
    visible.forEach(r=>{const m=monthKey(r.datetime);const region=r.regional||'OUTRA';(months[m]??={total:0,regions:{}}).total++;(months[m].regions[region]??=[]).push(r);});
    const folders=Object.keys(months).sort((a,b)=>monthSortKey(b)-monthSortKey(a));
    $('sr-record-list').innerHTML=folders.map(m=>{
      const open=openMonthFolders[m]!==false;
      return `<section class="registro-month-folder ${open?'is-open':''}"><button type="button" class="registro-month-folder-head" data-toggle-month="${esc(m)}" aria-expanded="${open}"><span class="folder-icon">${open?'▾':'▸'}</span><span class="folder-name">${esc(monthShortLabel(m))}</span><span class="folder-count">${months[m].total}</span></button><div class="registro-month-folder-body" ${open?'':'hidden'}>${Object.keys(months[m].regions).sort((a,b)=>(REGIONAL_NAMES[a]||a).localeCompare(REGIONAL_NAMES[b]||b,'pt-BR')).map(region=>`<div class="registro-region"><div class="registro-region-label">${esc(REGIONAL_NAMES[region]||region)} <span>${months[m].regions[region].length}</span></div>${months[m].regions[region].map(r=>`<button type="button" class="registro-record ${current?.id===r.id?'selected':''}" data-record="${r.id}"><span class="record-cause">${esc(r.causa||'SINISTRO')}</span><strong>${esc(r.driveName||'Sem identificação')}</strong><small>${esc(r.driver||'Motorista não informado')} · ${esc(dateLabel(r.datetime)||'Sem data')}</small></button>`).join('')}</div>`).join('')}</div></section>`;
    }).join('')||'<p class="registro-empty">Crie o primeiro registro para começar.</p>';
  }
  function syncDocs(){const root=$('sr-doc-list');current.documents=qsa('.doc-row',root).map(row=>({id:row.dataset.id,label:qs('[data-doc-label]',row).value.trim()||'Documento sem nome',checked:qs('[data-doc-check]',row).checked,files:(current.documents.find(d=>d.id===row.dataset.id)||{}).files||[]}));}
  function ensureHelperDocuments(r=current){if(!r||!r.hasHelper)return;(r.documents||(r.documents=[]));HELPER_DOCS.forEach(label=>{if(!r.documents.some(d=>normalizeDocText(d.label)===normalizeDocText(label)))r.documents.push({id:uid(),label,checked:false,files:[]});});}
  function fileChips(d){if(!d.files?.length)return 'Nenhum arquivo anexado';return d.files.map((f,n)=>`<span class="file-chip"><span class="file-chip-name" title="${esc(f.name)}">${esc(f.name)}</span><select data-file-move data-doc="${d.id}" data-idx="${n}" aria-label="Mover arquivo para outro documento"><option value="">mover para…</option>${current.documents.filter(x=>x.id!==d.id).map(x=>`<option value="${x.id}">${esc(x.label)}</option>`).join('')}</select><button type="button" data-file-del data-doc="${d.id}" data-idx="${n}" aria-label="Remover arquivo" title="Remover arquivo">×</button></span>`).join('');}
  function renderDocs(){const root=$('sr-doc-list');root.innerHTML=current.documents.map(d=>`<div class="doc-row" data-id="${d.id}"><input data-doc-check type="checkbox" ${d.checked?'checked':''}><input data-doc-label value="${esc(d.label)}" aria-label="Nome do documento"><div class="doc-file-name">${fileChips(d)}</div><button type="button" class="doc-add" data-doc-add>Adicionar</button><input class="doc-file-picker" data-doc-file type="file" multiple hidden><button type="button" class="doc-delete" aria-label="Excluir documento">Excluir</button></div>`).join('');}
  function enableHelper(){current.hasHelper=true;const sel=$('sr-has-helper');if(sel)sel.value='sim';$('sr-helper-fields')?.classList.remove('hidden');ensureHelperDocuments(current);renderDocs();}
  function moveFile(fromId,n,toId){syncDocs();const from=current.documents.find(d=>d.id===fromId),to=current.documents.find(d=>d.id===toId);if(!from||!to||from===to)return;const f=(from.files||[]).splice(n,1)[0];if(!f)return;to.files=[...(to.files||[]),f];to.checked=true;if(!from.files.length)from.checked=false;if(/cnh|habilita/i.test(to.label)&&!f.previewData&&/pdf$/i.test(f.name))pdfPreview(f.data).then(pv=>{f.previewData=pv;});renderDocs();$('sr-save-state').textContent=`${f.name} movido para ${to.label}`;}
  function removeFile(docId,n){syncDocs();const d=current.documents.find(x=>x.id===docId);if(!d)return;const f=(d.files||[]).splice(n,1)[0];if(!f)return;if(!d.files.length)d.checked=false;renderDocs();$('sr-save-state').textContent=`${f.name} removido`;}
  function bindExtras(){const root=$('sr-doc-list');root.addEventListener('change',e=>{const sel=e.target.closest('[data-file-move]');if(sel&&sel.value)moveFile(sel.dataset.doc,+sel.dataset.idx,sel.value);});root.addEventListener('click',e=>{const b=e.target.closest('[data-file-del]');if(b)removeFile(b.dataset.doc,+b.dataset.idx);});}
  function fill(r){current=r;ensureHelperDocuments(r);setVal('sr-drive-name',r.driveName);setVal('sr-regional',r.regional||'');setVal('sr-marketplace',r.marketplace||'mercadolivre');setVal('sr-causa',r.causa);setVal('sr-datetime',r.datetime);setVal('sr-weekday',r.weekday||weekday(r.datetime));setVal('sr-whatsapp-note',r.whatsappNote||'');setVal('sr-local',r.local);['marketplace','operation','route-id','route','shipper','carrier','sender','origin','left','delivered','damaged','recovered','loss','invoices','driver','driver-id','cpf','cnh','phone','plate','vehicle','model','insurance-status','insurance-reason','helper-name','helper-cpf','helper-rg','helper-phone','helper-note'].forEach(k=>setVal('sr-'+k,r[k]));$('sr-insurance-open').checked=!!r.insuranceOpen;if(!r['helper-cpf']&&(r['helper-doc']||r.helperDoc))setVal('sr-helper-cpf',r['helper-doc']||r.helperDoc);setVal('sr-has-helper',r.hasHelper?'sim':'nao');$('sr-helper-fields').classList.toggle('hidden',!r.hasHelper);$('sr-form-title').textContent=r.driveName||'Novo sinistro';updateVehicle();renderDocs();$('sr-save-state').textContent='Registro carregado';renderList();}
  function read(){syncDocs();const r=current;r.driveName=val('sr-drive-name');r.regional=inferRegional([val('sr-drive-name'),val('sr-operation'),val('sr-route'),val('sr-whatsapp-note')].join(' '))||val('sr-regional')||'OUTRA';r.marketplace=val('sr-marketplace')||'mercadolivre';r.whatsappNote=val('sr-whatsapp-note');r.causa=val('sr-causa');r.datetime=val('sr-datetime');r.weekday=weekday(r.datetime);r.local=val('sr-local');['marketplace','operation','route-id','route','shipper','carrier','sender','origin','left','delivered','damaged','recovered','loss','invoices','driver','driver-id','cpf','cnh','phone','plate','vehicle','model','insurance-status','insurance-reason','helper-name','helper-cpf','helper-rg','helper-phone','helper-note'].forEach(k=>r[k]=val('sr-'+k));r.insuranceOpen=$('sr-insurance-open').checked;r.hasHelper=val('sr-has-helper')==='sim';return r;}
  function updateVehicle(){const type=val('sr-vehicle')||'VUC';$('sr-vehicle-caption').textContent=type+(val('sr-model')?' · '+val('sr-model'):'');$('sr-vehicle-image').src=vehicleIllustration(type);}
  function persist(msg='Ficha salva'){read();if(!current.driveName)current.driveName=`${current.causa||'SINISTRO'} ${dateLabel(current.datetime)||'SEM DATA'}`;if(!records.some(r=>r.id===current.id))records.unshift(current);save(records);$('sr-form-title').textContent=current.driveName;$('sr-save-state').textContent=`✓ ${msg}`;renderList();}
  function fileToData(file){return new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=reject;fr.readAsDataURL(file);});}
  function vehicleIllustration(type){return window.SpotVehicleArt?window.SpotVehicleArt(type):'';}
  function normalizeDocText(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  const FILE_TYPES=[['cnh',/\bcnh\b|habilita/],['rg',/\brg\b|identidade/],['gr',/\bgr\b|gerenciamento/],['contrato',/contrato|vinculo/],['danfe',/danfe|\bnotas?\b|\bnfe?s?\b/],['demonstrativo',/demonstrativo|prejuizo/],['bo',/\bbo\b|boletim|ocorrencia/],['crlv',/crlv|licenciamento/],['carta',/carta|punho/]];
  const isHelperLabel=l=>/ajudante/.test(normalizeDocText(l));
  const isHelperFile=name=>/\bajud\w*|\bajd\b/.test(normalizeDocText(name).replace(/[_\-.]+/g,' '));
  function findDocumentTarget(filename){
    const key=normalizeDocText(filename).replace(/\.[a-z0-9]{2,4}$/,'').replace(/[_\-.]+/g,' ');
    const helperFile=isHelperFile(filename);
    const all=current.documents;
    const pool=all.filter(d=>helperFile?isHelperLabel(d.label):!isHelperLabel(d.label));
    const found=FILE_TYPES.find(([,re])=>re.test(key));
    const hits=found?pool.filter(d=>found[1].test(normalizeDocText(d.label))):[];
    if(hits.length>1&&found[0]==='gr'){
      const plateValue=normalizeDocText(val('sr-plate')).replace(/[^a-z0-9]/g,'');
      const plate=hits.find(d=>/placa/.test(normalizeDocText(d.label))),driver=hits.find(d=>/motorista/.test(normalizeDocText(d.label)));
      if(plate&&(/placa/.test(key)||plateValue&&key.replace(/[^a-z0-9]/g,'').includes(plateValue)))return plate;
      return driver||hits[0];
    }
    if(hits.length)return hits[0];
    const stop=['motorista','ajudante','documento','documentos','pdf','jpg','jpeg','png'];
    const words=key.replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!stop.includes(w));
    const byWord=pool.find(d=>{const label=normalizeDocText(d.label);return words.some(w=>label.includes(w));});
    if(byWord)return byWord;
    return all.find(d=>!isHelperLabel(d.label)&&/outro/.test(normalizeDocText(d.label)))||all[all.length-1];
  }
  async function pdfPreview(data){try{if(!window.pdfjsLib)return '';const raw=atob(String(data).split(',')[1]||'');const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));const pdf=await window.pdfjsLib.getDocument({data:bytes}).promise;const page=await pdf.getPage(1);const viewport=page.getViewport({scale:1.5});const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;return canvas.toDataURL('image/jpeg',.86);}catch(e){console.warn('Não foi possível gerar prévia da CNH em PDF',e);return '';}}
  async function addFilesToDocument(docId,fileList){const files=Array.from(fileList||[]);if(!files.length)return;syncDocs();const target=current.documents.find(d=>d.id===docId);if(!target)return;for(const file of files){const data=await fileToData(file);const item={name:file.name,type:file.type||'application/octet-stream',data};if(/cnh|habilitacao|habilitação/i.test(target.label||'')&&/pdf$/i.test(file.name))item.previewData=await pdfPreview(data);target.files=[...(target.files||[]),item];target.checked=true;FILES.set(file.name,item);}renderDocs();$('sr-save-state').textContent=`${files.length} arquivo(s) adicionado(s) em ${target.label}`;}
  async function addFiles(fileList){const files=Array.from(fileList||[]);if(!files.length)return;syncDocs();const moves=[];for(const file of files){if(isHelperFile(file.name)&&!current.hasHelper)enableHelper();const target=findDocumentTarget(file.name);const data=await fileToData(file);const item={name:file.name,type:file.type||'application/octet-stream',data};if(/cnh|habilitacao|habilitação/i.test(target.label||'')&&/pdf$/i.test(file.name))item.previewData=await pdfPreview(data);target.files=[...(target.files||[]),item];target.checked=true;FILES.set(file.name,item);moves.push(`${file.name} → ${target.label}`);}renderDocs();$('sr-save-state').textContent=`${files.length} arquivo(s) direcionado(s): ${moves.join(' · ')}. Errou? Use "mover para…" no arquivo.`;}
  function parseWhatsAppNote(text){const lines=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);let title='Ficha preenchida via WhatsApp',entries=[];if(lines[0]&&!lines[0].includes(':'))title=lines.shift();lines.forEach(line=>{const match=line.match(/^(.*?)\s*:\s*(.*)$/);if(match){const label=match[1].replace(/^[^A-Za-zÀ-ÿ0-9]+/,'').replace(/\s+/g,' ').trim();entries.push({label:label||'Informação',value:match[2].trim()});}else if(entries.length){entries[entries.length-1].value+=' '+line;}});return {title,entries};}
  function applyWhatsAppToForm(){const parsed=parseWhatsAppNote(val('sr-whatsapp-note'));const find=(pattern)=>{const x=parsed.entries.find(e=>pattern.test(normalizeDocText(e.label)));return x?.value||'';};const put=(id,value)=>{if(value)setVal(id,value);};put('sr-operation',find(/operacao/));put('sr-route-id',find(/id da rota/));put('sr-route',find(/^rota$/));put('sr-shipper',find(/embarcador/));put('sr-carrier',find(/transportadora|transportador/));put('sr-sender',find(/remetente/));put('sr-causa',String(find(/causa|natureza do sinistro/)).toUpperCase());put('sr-driver',find(/^motorista$/));put('sr-driver-id',find(/id motorista/));put('sr-cpf',find(/^cpf$/));put('sr-cnh',find(/^cnh$/));put('sr-phone',find(/telefone/));put('sr-plate',find(/placa/));put('sr-vehicle',String(find(/veiculo$/)||'').toUpperCase());const hn=find(/^ajudante$|nome.*ajudante|ajudante.*nome/);if(hn){if(/^(nao|não|n\/a|sem|-+)$/i.test(hn.trim())){setVal('sr-has-helper','nao');}else{setVal('sr-has-helper','sim');put('sr-helper-name',hn);put('sr-helper-cpf',find(/cpf.*ajudante|ajudante.*cpf/));put('sr-helper-rg',find(/rg.*ajudante|ajudante.*rg/));put('sr-helper-phone',find(/(telefone|contato|celular).*ajudante|ajudante.*(telefone|contato|celular)/));}$('sr-helper-fields').classList.toggle('hidden',val('sr-has-helper')!=='sim');}updateRegional();put('sr-local',find(/local.*fato|endereco.*fato/));put('sr-left',find(/quantidade total|quantidade que saiu/).replace(/[^0-9]/g,''));put('sr-delivered',find(/quantidade entregues/).replace(/[^0-9]/g,''));put('sr-damaged',find(/quantidade sinistrado/).replace(/[^0-9]/g,''));put('sr-recovered',find(/quantidade recuperada/).replace(/[^0-9]/g,''));put('sr-loss',find(/valor do sinistro/));const date=find(/^data$/), time=find(/horario.*ocorrencia/);const dm=date.match(/(\d{2})\/(\d{2})\/(\d{4})/), tm=time.match(/(\d{1,2}):(\d{2})/);if(dm)setVal('sr-datetime',`${dm[3]}-${dm[2]}-${dm[1]}T${tm?tm[1].padStart(2,'0')+':'+tm[2]:'00:00'}`);updateDate();return parsed.entries.length;}
  function whatsappPortfolioHtml(r){const note=parseWhatsAppNote(r.whatsappNote);if(!note.entries.length)return '';const personal=/motorista|cpf|cnh|telefone|id motorista|ajudante|id do motorista/i,personalEntries=note.entries.filter(e=>personal.test(e.label)),workEntries=note.entries.filter(e=>!personal.test(e.label)&&! /destinatario/i.test(e.label));const cards=items=>items.map(e=>`<div class="whatsapp-field"><small>${esc(e.label)}</small><strong>${esc(e.value||'Não informado')}</strong></div>`).join('');return `<div class="section whatsapp-section"><div class="whatsapp-heading"><span>FICHA OPERACIONAL</span><h2>${esc(note.title)}</h2><small>Ficha operacional formatada</small></div>${personalEntries.length?`<h3 class="whatsapp-group-title">Dados pessoais</h3><div class="whatsapp-fields">${cards(personalEntries)}</div>`:''}${workEntries.length?`<h3 class="whatsapp-group-title">Ficha de Rota/Motorista</h3><div class="whatsapp-fields">${cards(workEntries)}</div>`:''}</div>`;}
  function driverPhotoFromRecord(r){const cnh=(r.documents||[]).find(d=>/cnh|habilitacao|habilitação/i.test(d.label||'')&&!/ajudante/i.test(d.label||''));const image=(cnh?.files||[]).find(f=>/^image\//i.test(f.type||'')||/\.(jpe?g|png|webp)$/i.test(f.name||'')||f.previewData);if(image?.data)return image.data;if(image?.previewData)return image.previewData;const initials=String(r.driver||'Motorista').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'CNH';return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width=900 height=520 viewBox="0 0 900 520"><rect width="900" height="520" fill="#eef6e9"/><circle cx="450" cy="190" r="88" fill="#b6d99a"/><path d="M260 480c20-115 95-170 190-170s170 55 190 170" fill="#6da22b"/><text x="450" y="70" text-anchor="middle" font-family="Arial" font-size="28" font-weight="700" fill="#416326">FOTO DA CNH</text><text x="450" y="455" text-anchor="middle" font-family="Arial" font-size="42" font-weight="700" fill="#fff">${initials}</text></svg>`);}
  function portfolioHtml(r,includeFiles){
    const has=v=>String(v??'').trim()!=='';const g=(a,b)=>r[a]??r[b];
    const ico={ok:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#5f9f1d"/><path d="M5.5 10.4l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',no:'<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#fff" stroke="#c5cbc3" stroke-width="1.6"/><path d="M7 7l6 6M13 7l-6 6" stroke="#a3ab9f" stroke-width="1.8" stroke-linecap="round"/></svg>'};
    const sec=(n,title,sub,body)=>`<section class="sec"><div class="sec-bar"><span class="sec-n">${n}</span><h2>${esc(title)}</h2>${sub?`<small>${esc(sub)}</small>`:''}</div><div class="sec-body">${body}</div></section>`;
    const grid=items=>{const f=items.filter(([,v])=>has(v));return f.length?`<dl class="kv">${f.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`:'<p class="muted">Sem informações preenchidas.</p>';};
    const vehicleName=[r.vehicle,r.model].filter(has).join(' · ');
    const personal=grid([['Motorista',r.driver],['CPF',r.cpf],['CNH',r.cnh],['Contato',r.phone]]);
    const route=grid([['Operação',r.operation],['ID da rota',g('route-id','routeId')],['Rota',r.route],['Transportadora',r.carrier],['Embarcador',r.shipper],['ID do motorista',g('driver-id','driverId')],['Veículo',vehicleName],['Placa',r.plate]]);
    const when=[dateLabel(r.datetime),r.weekday].filter(has).join(' · ');
    const helper=r.hasHelper?grid([['Ajudante',g('helper-name','helperName')],['CPF',g('helper-cpf','helperCpf')||g('helper-doc','helperDoc')],['RG',g('helper-rg','helperRg')],['Telefone',g('helper-phone','helperPhone')],['Observação',g('helper-note','helperNote')]]):'';
    const occ=grid([['Causa',r.causa],['Data e hora',when],['Local',r.local],['Saiu para rota',r.left||0],['Quantidade entregue',r.delivered||0],['Quantidade sinistrada',r.damaged||0],['Notas fiscais',has(r.invoices)&&+r.invoices?r.invoices:''],['Recuperados',+r.recovered?r.recovered:''],['Estimativa do prejuízo',has(r.loss)?'R$ '+r.loss:'']]);
    const occBody=occ;let secN=0;const S=(title,sub,body)=>sec(++secN,title,sub,body);
    const docs=r.documents||[];
    const isHelperDoc=d=>HELPER_DOCS.some(label=>normalizeDocText(label)===normalizeDocText(d.label));
    const helperDocs=r.hasHelper?docs.filter(isHelperDoc):[];
    const mainDocs=docs.filter(d=>!isHelperDoc(d));
    const okCount=docs.filter(d=>d.checked).length;
    const checkItems=items=>`<ul class="checks">${items.map(d=>`<li class="${d.checked?'ok':'no'}">${d.checked?ico.ok:ico.no}<span>${esc(d.label)}</span></li>`).join('')}</ul>`;
    const checklist=`${checkItems(mainDocs)}${r.hasHelper?`<h3 class="sub">Documentos do ajudante</h3>${checkItems(helperDocs)}`:''}`;
    const insurance=`<div class="ins"><span class="pill ${r.insuranceOpen?'on':''}">Seguro ${r.insuranceOpen?'aberto':'não aberto'}</span>${has(g('insurance-status','insuranceStatus'))?`<span class="pill">${esc(g('insurance-status','insuranceStatus'))}</span>`:''}${has(g('insurance-reason','insuranceReason'))?`<span class="ins-note">${esc(g('insurance-reason','insuranceReason'))}</span>`:''}</div>`;
    const linked=docs.filter(d=>(d.files||[]).length);
    const links=linked.length?linked.map(d=>`<div class="lk"><b>${esc(d.label)}</b><div>${d.files.map(f=>{const href=f.data||('documentos/'+safe(f.name));return `<a href="${esc(href)}" target="_blank" rel="noopener" download="${esc(f.name)}">${esc(f.name)}</a>`;}).join('')}</div></div>`).join(''):'<p class="muted">Nenhum arquivo anexado.</p>';
    const vehicleImg=r.vehiclePhoto||vehicleIllustration(r.vehicle||'VUC');
    const mascot=window.SPOT_MASCOTE||'';
    const title=r.driveName||'Registro de sinistro';
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${portfolioCss()}</style><main>
<header><div><span class="eyebrow">PARCEIRO SPOT · PORTFÓLIO DE SINISTRO</span><h1>${esc(title)}</h1><p>${esc(r.causa)} · ${esc(dateLabel(r.datetime))} · ${esc(r.weekday)}</p></div><figure class="veh"><img src="${vehicleImg}" alt="Veículo ${esc(r.vehicle||'')}"><figcaption>${esc(vehicleName||'Veículo')}${has(r.plate)?' · '+esc(r.plate):''}</figcaption></figure></header>
<div class="band"><div class="band-metrics"><div><small>Quantidade sinistrada</small><b>${esc(r.damaged||0)}</b></div><div><small>Estimativa do prejuízo</small><b>R$ ${esc(r.loss||'0,00')}</b></div><div><small>Seguro</small><b>${r.insuranceOpen?'Aberto':'Não aberto'}</b></div><div><small>Documentos</small><b>${okCount}/${docs.length}</b></div></div>${mascot?`<img class="mascot" src="${mascot}" alt="Mascote Parceiro Spot">`:''}</div>
${S('Dados Pessoais do Motorista','Motorista',personal)}
${r.hasHelper?S('Dados Pessoais do Ajudante','Ajudante',helper):''}
${S('Ficha Rota / Motorista','Operação e veículo',route)}
${S('Ficha Sinistro','Ocorrência',occBody)}
${S('Documentos para Seguro','Conferência',insurance+checklist)}
${S('Acesso aos documentos','Links para abrir ou baixar',links)}
<footer><span>Parceiro Spot · Portfólio de sinistro</span><span>Gerado em ${new Date().toLocaleString('pt-BR')}</span></footer></main></html>`;
  }
  function factsHtml(items){return items.filter(([,v])=>String(v??'').trim()!=='').map(([a,b])=>fact(a,b)).join('')||fact('Informação','Não informado');}
  function fact(a,b){return `<div><small>${esc(a)}</small><strong>${esc(b||'Não informado')}</strong></div>`;} function safe(n){return String(n).replace(/[^a-z0-9._ -]/gi,'_');} function portfolioCss(){return `*{box-sizing:border-box}body{margin:0;background:#eef1ed;color:#1c261b;font:14px/1.45 "Segoe UI",Arial,sans-serif}main{max-width:960px;margin:auto;padding:36px 32px 28px}header{display:flex;justify-content:space-between;gap:28px;align-items:center;border-bottom:4px solid #8bc53f;padding-bottom:24px}.eyebrow{font-size:11px;font-weight:700;letter-spacing:2px;color:#5c9024}h1{font-size:34px;margin:8px 0 6px;color:#14213d}header p{margin:0;color:#4b5848}.veh{margin:0;width:330px;flex:none}.veh img{display:block;width:100%;height:auto;border-radius:14px;border:1px solid #dbe2d8;background:#fff}.veh figcaption{margin-top:7px;text-align:center;font-size:12px;color:#5d695a;letter-spacing:.4px}.band{display:flex;align-items:center;justify-content:space-between;gap:18px;margin:22px 0 8px;background:#14213d;border-radius:14px;border-left:6px solid #8bc53f;padding:16px 18px 16px 22px;color:#fff}.band-metrics{display:grid;grid-template-columns:repeat(4,auto);gap:10px 34px}.band small{display:block;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#aebbd0}.band b{display:block;font-size:20px;margin-top:3px}.mascot{width:84px;height:84px;border-radius:50%;object-fit:cover;border:3px solid #fff;flex:none}.sec{margin:16px 0;background:#fff;border:1px solid #dbe2d8;border-radius:14px;overflow:hidden;break-inside:avoid}.sec-bar{display:flex;align-items:center;gap:12px;background:#f2f6ef;border-bottom:1px solid #dbe2d8;border-left:5px solid #8bc53f;padding:11px 18px}.sec-n{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#14213d;color:#fff;font-size:12px;font-weight:700}.sec-bar h2{margin:0;font-size:15px;letter-spacing:.8px;text-transform:uppercase;color:#14213d}.sec-bar small{margin-left:auto;color:#6d796a;font-size:12px}.sec-body{padding:16px 20px}.kv{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 22px;margin:0}.kv div{min-width:0}.kv dt{font-size:10.5px;font-weight:600;letter-spacing:.7px;text-transform:uppercase;color:#7a8777}.kv dd{margin:3px 0 0;font-size:15px;font-weight:600;color:#1c261b;overflow-wrap:anywhere}.sub{margin:18px 0 10px;padding-top:14px;border-top:1px dashed #d3dbd0;font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:#14213d}.ins{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}.pill{padding:4px 12px;border-radius:99px;background:#eef1ed;border:1px solid #d3dbd0;font-size:12px;font-weight:600;color:#4b5848}.pill.on{background:#e6f3d7;border-color:#b5d98a;color:#3e6d12}.ins-note{font-size:13px;color:#4b5848}.checks{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:8px 24px}.checks li{display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid #edf0eb}.checks svg{width:18px;height:18px;flex:none}.checks li.no span{color:#8a9487}.lk{padding:10px 0;border-bottom:1px solid #edf0eb}.lk:last-child{border:0}.lk b{display:block;font-size:12px;letter-spacing:.5px;text-transform:uppercase;color:#14213d;margin-bottom:6px}.lk a{display:inline-block;margin:0 8px 6px 0;padding:6px 12px;background:#eef7e6;color:#3e6d12;border:1px solid #cfe5b6;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px}.lk a:hover{background:#dff0cc}.muted{color:#7b867a;font-size:13px;margin:0}footer{display:flex;justify-content:space-between;gap:12px;margin-top:22px;padding-top:12px;border-top:1px solid #d3dbd0;font-size:11.5px;color:#7b867a}@media(max-width:760px){main{padding:20px 14px}header{flex-direction:column;align-items:stretch}.veh{width:100%}.band{flex-direction:column;align-items:flex-start}.band-metrics{grid-template-columns:repeat(2,auto)}.kv,.checks{grid-template-columns:1fr}}@media print{body{background:#fff}main{padding:0;max-width:none}.sec,.band{box-shadow:none}.band{-webkit-print-color-adjust:exact;print-color-adjust:exact}.sec-bar,.sec-n,.pill,.lk a{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;}
  function portfolioFileName(r){const cause=String(r.causa||'SINISTRO').trim().toUpperCase();let drive=String(r.driveName||'').trim();drive=drive.replace(new RegExp('^'+cause+'\\s*[-–:]?\\s*','i'),'').trim();return [cause,drive,r.driver].filter(v=>String(v||'').trim()).join(' - ')||'portfolio-sinistro';}
  function dataUrlToBytes(data){
    const value=String(data||'');
    const comma=value.indexOf(',');
    if(comma<0) throw new Error('arquivo anexado sem conteúdo válido');
    const meta=value.slice(0,comma), body=value.slice(comma+1);
    if(/;base64/i.test(meta)){
      const raw=atob(body.replace(/\s/g,''));
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
      return bytes;
    }
    return new TextEncoder().encode(decodeURIComponent(body));
  }
  async function downloadOne(r){
    if(!window.JSZip){alert('A biblioteca de ZIP não carregou. Verifique a internet e atualize a página.');return;}
    try{
      read();
      ensureHelperDocuments(r);
      const zip=new JSZip();
      zip.file('ficha.html',portfolioHtml(r,true));
      let attached=0;
      for(const d of r.documents||[]) for(const f of d.files||[]){
        if(!f||!f.name||!f.data) continue;
        zip.file('documentos/'+safe(f.name),dataUrlToBytes(f.data));
        attached++;
      }
      if(!attached){alert('Nenhum documento válido foi encontrado para incluir no portfólio.');return;}
      const blob=await zip.generateAsync({type:'blob'});
      const url=URL.createObjectURL(blob), fileName=safe(portfolioFileName(r))+'.zip';
      const a=document.createElement('a');
      a.href=url;
      a.download=fileName;
      a.textContent='Baixar portfólio agora';
      a.className='portfolio-download-fallback';
      Object.assign(a.style,{position:'fixed',right:'18px',bottom:'18px',zIndex:'99999',padding:'14px 18px',borderRadius:'10px',background:'#5f9f1d',color:'#fff',font:'700 14px Arial',textDecoration:'none',boxShadow:'0 4px 16px rgba(0,0,0,.25)'});
      document.body.appendChild(a);
      a.click();
      setTimeout(()=>{
        if(a.isConnected) a.textContent='Clique aqui para baixar o portfólio';
        setTimeout(()=>{if(a.isConnected)a.remove();URL.revokeObjectURL(url);},30000);
      },500);
    }catch(e){
      console.error('Falha ao baixar portfólio',e);
      alert('Não foi possível gerar o portfólio. Verifique se os documentos anexados ainda estão disponíveis e tente novamente.');
    }
  }

  function saveBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(url);},4000);}
  async function portfolioCanvas(r){
    if(!window.html2canvas)throw new Error('Biblioteca de imagem não carregou. Verifique a internet e atualize a página.');
    const fr=document.createElement('iframe');fr.style.cssText='position:fixed;left:-12000px;top:0;width:1000px;height:1200px;border:0';document.body.appendChild(fr);
    try{
      await new Promise(res=>{fr.onload=res;fr.srcdoc=portfolioHtml(r,false);});
      const d=fr.contentDocument;
      d.querySelectorAll('.sec').forEach(sec=>{if(/acesso aos documentos/i.test(sec.querySelector('h2')?.textContent||''))sec.remove();});
      await Promise.all(Array.from(d.images).map(im=>im.complete?1:new Promise(ok=>{im.onload=im.onerror=ok;})));
      await new Promise(res=>setTimeout(res,250));
      const h=d.documentElement.scrollHeight;fr.style.height=h+'px';
      return await window.html2canvas(d.body,{scale:2,backgroundColor:'#eef1ed',useCORS:true,windowWidth:1000,windowHeight:h});
    }finally{fr.remove();}
  }
  async function downloadPortfolioPhoto(r){read();const canvas=await portfolioCanvas(r);const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));if(!blob)throw new Error('Não foi possível gerar a imagem.');saveBlob(blob,safe(portfolioFileName(r))+'.png');}
  async function downloadPortfolioPdf(r){
    if(!(window.jspdf&&window.jspdf.jsPDF))throw new Error('Biblioteca de PDF não carregou. Verifique a internet e atualize a página.');
    read();const canvas=await portfolioCanvas(r);const pdf=new window.jspdf.jsPDF({unit:'pt',format:'a4'});
    const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight(),sliceH=Math.floor(canvas.width*ph/pw);
    for(let y=0,page=0;y<canvas.height;y+=sliceH,page++){
      const h=Math.min(sliceH,canvas.height-y),c=document.createElement('canvas');c.width=canvas.width;c.height=h;
      const ctx=c.getContext('2d');ctx.fillStyle='#eef1ed';ctx.fillRect(0,0,c.width,h);ctx.drawImage(canvas,0,y,canvas.width,h,0,0,canvas.width,h);
      if(page)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,pw,h*pw/canvas.width);
    }
    pdf.save(safe(portfolioFileName(r))+'.pdf');
  }
  function chooseFormat(r){
    document.querySelector('.portfolio-format-overlay')?.remove();
    const ov=document.createElement('div');ov.className='portfolio-format-overlay';
    ov.innerHTML='<div class="portfolio-format-box" role="dialog" aria-label="Baixar portfólio"><h3>Baixar portfólio como…</h3><button type="button" data-fmt="pdf">📄 PDF</button><button type="button" data-fmt="png">🖼️ FOTO (PNG)</button><button type="button" data-fmt="zip">📦 ZIP com ficha + documentos</button><button type="button" data-fmt="x" class="cancel">Cancelar</button></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click',async e=>{
      if(e.target===ov){ov.remove();return;}
      const b=e.target.closest('[data-fmt]');if(!b)return;const fmt=b.dataset.fmt;
      if(fmt==='x'){ov.remove();return;}
      ov.querySelectorAll('button').forEach(x=>x.disabled=true);b.textContent='Gerando…';
      try{if(fmt==='pdf')await downloadPortfolioPdf(r);else if(fmt==='png')await downloadPortfolioPhoto(r);else await downloadOne(r);}
      catch(err){console.error(err);alert(err.message||'Não foi possível gerar o portfólio.');}
      ov.remove();
    });
  }
  function printOne(r){read();const w=window.open('','_blank');if(!w){alert('Permita pop-ups para visualizar a ficha.');return;}w.document.write(portfolioHtml(r,false));w.document.close();w.focus();setTimeout(()=>w.print(),500);}
  function init(){if(!$('sr-save'))return;bindExtras();current=empty();fill(current);updateMarketplace();$('sr-datetime').addEventListener('input',updateDate);$('sr-marketplace').addEventListener('change',updateMarketplace);['sr-drive-name','sr-operation','sr-route','sr-whatsapp-note'].forEach(id=>$(id)?.addEventListener('input',updateRegional));$('sr-vehicle').addEventListener('change',updateVehicle);$('sr-model').addEventListener('input',updateVehicle);$('sr-vehicle-photo').addEventListener('change',async e=>{const f=e.target.files[0];if(f){current.vehiclePhoto=await fileToData(f);updateVehicle();$('sr-save-state').textContent='Foto real adicionada';}});$('sr-has-helper').addEventListener('change',e=>{const has=e.target.value==='sim';$('sr-helper-fields').classList.toggle('hidden',!has);if(has){current.hasHelper=true;ensureHelperDocuments(current);renderDocs();}});$('sr-format-whatsapp').addEventListener('click',()=>{$('sr-whatsapp-state').textContent=applyWhatsAppToForm()?'✓ Campos preenchidos — confira e edite se precisar':'Cole a ficha antes de preencher';});$('sr-month-filter').addEventListener('change',renderList);$('sr-search').addEventListener('input',renderList);$('sr-save').addEventListener('click',()=>persist());$('sr-portfolio').addEventListener('click',()=>{persist();chooseFormat(current);});$('sr-download').addEventListener('click',()=>{read();chooseFormat(current);});$('sr-print').addEventListener('click',()=>printOne(current));$('sr-new').addEventListener('click',()=>{current=empty();fill(current);updateMarketplace();});$('sr-delete').addEventListener('click',()=>{if(!current?.id)return;if(!confirm('Excluir este registro?'))return;records=records.filter(r=>r.id!==current.id);save(records);current=empty();fill(current);renderList();});const addCustomDoc=label=>{syncDocs();current.documents.push({id:uid(),label,checked:false,files:[]});renderDocs();};$('sr-add-doc').addEventListener('click',()=>addCustomDoc('Novo documento'));$('sr-add-other-doc').addEventListener('click',()=>addCustomDoc('Outros documentos — nome personalizado'));$('sr-doc-list').addEventListener('click',e=>{const row=e.target.closest('.doc-row');if(!row)return;if(e.target.matches('.doc-delete')){syncDocs();current.documents=current.documents.filter(d=>d.id!==row.dataset.id);renderDocs();}else if(e.target.matches('[data-doc-add]')){qs('[data-doc-file]',row).click();}});$('sr-doc-list').addEventListener('change',e=>{if(e.target.matches('[data-doc-file]'))addFilesToDocument(e.target.closest('.doc-row').dataset.id,e.target.files);});const drop=$('sr-bulk-drop'), input=$('sr-bulk-files');drop.addEventListener('click',()=>input.click());input.addEventListener('change',e=>addFiles(e.target.files));['dragover','dragenter'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('dragging');}));['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('dragging');if(ev==='drop')addFiles(e.dataTransfer.files);}));$('sr-record-list').addEventListener('click',e=>{const b=e.target.closest('[data-record]');if(b){const r=records.find(x=>x.id===b.dataset.record);if(r)fill(r);}});if(records[0])fill(records[0]);else renderList();}
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
