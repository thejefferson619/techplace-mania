const mania=(()=>{
const root=$('portal'),modal=$('osModal'),E=escapeText
const sections=['menu','activity','pending','debts','alerts','account','work','clients','money','stats','prefs','profile','copies302']
const stages=['Recebido','Em diagnóstico','Aguardando aprovação','Aguardando peça','Aguardando reparo terceirizado','Em manutenção','Pronto para retirada','Sem reparo','Entregue']
const colors=['#567699','#2773c4','#b27b00','#ce6109','#8057c7','#087544','#087544','#bc3947','#677782']
const lanes=['Recebidos','Em andamento','Prontos','Entregues']
const lane=o=>o.stage===8?3:o.stage>=6?2:o.stage?1:0
const today=()=>dateKey(new Date()),now=()=>dateTime(new Date()),fmt=s=>s?E(String(s).slice(0,10).split('-').reverse().join('/')):'—'
const plus=(d,n)=>{let a=new Date(d.slice(0,10)+'T12:00');a.setDate(a.getDate()+n);return dateKey(a)}
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
const phone=x=>String(x||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'')
const sum=(a,f)=>a.reduce((v,p)=>v+f(p),0)
const parts=o=>sum(o.used,p=>p.cost*p.qty)
const cost=o=>o.external+o.extra+o.pieces+parts(o)+(o.labor||0)+(o.delivery||0)+(o.isReturn?o.returnLoss||0:0)
const num=o=>'OS #'+String(o.id).padStart(4,'0')
const client=id=>db.people.find(p=>p.id===id)
const order=id=>db.jobs.find(o=>o.id===+id)
const paths={
 work:'M5 3h11v4H5z M5 5H3v16h15v-3 M9 11H6m3 4H6 M13 18l5-5a4 4 0 0 0 4-5l-3 3-2-2 3-3a4 4 0 0 0-5 5l-5 5z',
 home:'M3 7l9-5 9 5-9 5z M3 7v10l9 5 9-5V7M12 12v10M8 5l9 5v4',
 money:'M21 8H5a2 2 0 0 1 0-4h12v4 M3 6v12q0 2 2 2h16V8 M21 12h-5v4h5',
 clients:'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 20a7 6 0 0 1 14 0 M16 5a4 4 0 0 1 0 7 M18 15q4 1 4 5',
 stats:'M3 3v18h18 M7 16v-3m6 3V9m6 7V5 M7 8l5-5h-3m3 0v3',
 prefs:'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M15 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 device:'M6 2h12v20H6zM11 19h2'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const button=(a,t,id='',c='')=>'<button type="button" class="'+c+'" data-act="'+a+'" data-id="'+E(id)+'">'+t+'</button>'
const mCards=a=>'<div class="metrics">'+a.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'
let tab=-1,filter=-1,q='',person='',period='',draft=false
const get=()=>({tab,filter,q,person,period,shopping316,pendingDetail})
function openPage(v,id=''){
 enterPage();shopping316=false;pendingDetail='';managing=false;tab=filter=-1;q=period='';person=id;view=v;category=selected='';render();window.scrollTo(0,0);rememberPage()
}
function init(d){
 d.tasks??=[]
 if(!Array.isArray(d.tasks)||d.tasks.some(t=>!t||typeof t.text!=='string'||typeof t.done!=='boolean'||!/^[a-f0-9-]{36}$/.test(t.id)||!/^\d{4}-\d{2}-\d{2}$/.test(t.day)))throw Error('Lista de tarefas inválida.')
 validateDebts(d)
 initLists(d)
 for(let k of ['jobs','people','expenses']){d[k]??=[];if(!Array.isArray(d[k])||new Set(d[k].map(x=>x.id)).size!==d[k].length)throw Error('Registros 3.0 inválidos.')}
 const valid=x=>Number.isSafeInteger(x)&&x>=0
 for(let p of d.people)if(!/^[\w-]+$/.test(p.id)||typeof p.name!=='string'||typeof p.phone!=='string')throw Error('Cliente inválido.')
 for(let o of d.jobs)if(!valid(o.id)||!valid(o.stage)||o.stage>8||typeof o.device!=='string'||typeof o.start!=='string'||(o.stage===8&&!Number.isFinite(Date.parse(o.end)))||!Number.isFinite(Date.parse(o.start))||!Array.isArray(o.used)||o.used.some(x=>!valid(x.qty)||!valid(x.cost)||!valid(x.id))||!Array.isArray(o.photos)||o.photos.some(x=>!/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x))||![o.price,o.paid,o.labor??0,o.delivery??0,o.external,o.extra,o.pieces,o.days].every(valid)||(o.isReturn!=null&&typeof o.isReturn!=='boolean')||!valid(o.returnLoss??0)||o.paid>o.price||o.client&&!d.people.some(p=>p.id===o.client))throw Error('Ordem de serviço inválida.')
 for(let x of d.expenses)if(!valid(x.amount)||!Number.isFinite(Date.parse(x.date)))throw Error('Lançamento inválido.')
 return d
}
const dashTabs={menu:'Início',activity:'Checklist',pending:'Pendências',debts:'A receber',account:'Ajustes'}
const stroke={
 pending:'M4 6h16M4 12h16M4 18h10',
 debts:'M12 2v20M18 7c-2-4-12-4-12 1 0 5 12 2 12 8 0 5-10 5-12 1',
 menu:'M3 10l9-8 9 8v10q0 1-1 1h-5v-8H9v8H4q-1 0-1-1z',
 activity:'M8 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-2 M9 2h6q1 0 1 1v3H8V3q0-1 1-1z M8 11h8m-8 5h6',
 alerts:'M4 17h16q-2-2-2-8a6 6 0 0 0-12 0q0 6-2 8z M10 21q2 2 4 0 M12 2v1',
 account:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0z',
 work:'M21 4l-5 5-3-3 4-4A6 6 0 0 0 9 10L2.8 16.2a3.5 3.5 0 0 0 5 5L14 15a6.7 6.7 0 0 0 7-11z',
 money:'M12 2v20 M17 6.5C15 3 7 4 7 8c0 5 10 2 10 8 0 4-8 5-11 1',
 prefs:'M10 2h4l.6 2.5 2 .9L19 4l2 3-1.6 2.1.6 2.1 2 1v3l-2.6.6-1.1 1.9.6 2.1-3 1.8-1.9-1.9h-4l-1.9 1.9-3-1.8.6-2.1-1.1-1.9-2.6-.6v-3l2-1 .6-2.1L3 7l2-3 2.4 1.4 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 stats:'M4 20v-6h3v6zM11 20V9h3v11zM18 20V4h3v16z',
 device:paths.device,home:paths.home,clients:paths.clients,arrow:'M9 5l7 7-7 7'
}
const glyph=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+stroke[k]+'"/></svg>'
const figures=d=>[d.jobs.length,d.people.filter(x=>!x.archived).length,total(d.items.filter(p=>confirmed(p)&&!p.pcParts))]
function baseline(d){
 const prev=d.dashboardBase
 if(prev?.day===today()&&Array.isArray(prev.counts)&&prev.counts.every(Number.isSafeInteger))return prev
 return {day:today(),counts:figures(d)}
}
function workbench(){
 const jobs=db.jobs.filter(o=>lane(o)<3)
 const a=pending305(false).filter(t=>checklistIds.includes(t.list)),b=pending305(true)
 return '<aside class="desk"><h2>Minha bancada</h2>'+[0,1,2].map(i=>button('bench','<span>'+lanes[i]+'</span><b>'+jobs.filter(o=>lane(o)===i).length+'</b>',i)).join('')+'<h3>Atividades</h3>'+button('jump305','Tarefas do dia <b>'+a.length+'</b>',0)+button('jump305','Lista de compras <b>'+b.length+'</b>',1)+button('go','Backup e restauração <b>›</b>','copies302','localcopy')+'</aside>'
}
function home304(){
 const values=figures(db),base=baseline(db).counts
 const stats=['Ordens','Clientes','Itens'].map((s,i)=>{
  const old=base[i],v=values[i],pct=old?Math.round((v-old)*100/old):0
  const trend=old===0?(v?'+'+v:'—'):pct?(pct>0?'↑ ':'↓ ')+Math.abs(pct)+'%':'0%'
  return button('go','<span>'+glyph(['activity','clients','home'][i])+s+'</span><b>'+v+'</b><small title="Variação desde o início do dia" class="'+(pct<0?'down':'')+'">'+trend+'</small>',['work','clients','home'][i])
 }).join('')
 const rows=[
  ['work','Assistência Técnica','work'],['stockGamer','Estoque Gamer','home'],
  ['stockMobile','Estoque Mobile','device'],['money','Financeiro','money'],
  ['clients','Clientes','account'],['stats','Relatórios','stats']
 ]
 const tiles=rows.map(([key,label,art])=>button('go','<i>'+glyph(art)+'</i><strong>'+label+'</strong><span aria-hidden="true">↗</span>',key,'cube318 cube-'+key)).join('')
 return '<div class="homeDate318"><time id="clock"></time></div><div class="nums304">'+stats+'</div><div class="homeGrid318">'+tiles+'</div>'+workbench()

}
const defaultLists = [
 ['morning','Manhã','Hoje'],['afternoon','Tarde','Hoje'],['night','Noite','Hoje'],
 ['fortaleza','Fortaleza','Cidades'],['horizonte','Horizonte','Cidades'],['pacajus','Pacajus','Cidades'],
 ['urgent','Pendências urgentes','Pendências'],['later','Pendências não urgentes','Pendências'],['ideas','Ideias','Pendências'],
 ['stock-gamer','Estoque - TechPlace Gamer','TechPlace'],['stock-mobile','Estoque - TechPlace Mobile','TechPlace'],
 ['fortaleza-shopping','Compras em Fortaleza','TechPlace'],
 ['shop','Atividades da empresa','TechPlace'],['shopping','Lista de compras','TechPlace'],
 ['study','Estudos para aprofundar','Estudos e conhecimento'],['learn','Aprendizado técnico','Estudos e conhecimento'],['discover','Descobrir e pesquisar','Estudos e conhecimento']
].map(([id,name,group])=>({id,name,group}))

function initLists(data){
 data.lists ??= structuredClone(defaultLists)
 if(!Array.isArray(data.lists)) throw Error('Listas inválidas.')
 const ids = new Set()
 for(const list of data.lists){
  if(!list || typeof list.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(list.id)||ids.has(list.id)||
    typeof list.name!=='string'||!list.name.trim()||typeof list.group!=='string')throw Error('Categoria inválida.')
  ids.add(list.id)
 }
 for(const list of defaultLists)if(!ids.has(list.id)){
  data.lists.push({...list})
  ids.add(list.id)
 }
 if(data.tasks.some(t=>!t.list && t.kind!=='shopping')&&!ids.has('earlier')){
  data.lists.splice(3,0,{id:'earlier',name:'Tarefas anteriores',group:'Hoje'})
  ids.add('earlier')
 }
 for(const task of data.tasks){
  task.list ??= task.kind==='shopping'?'shopping':'earlier'
  if(!ids.has(task.list))throw Error('Tarefa sem lista correspondente.')
  task.kind = task.list==='shopping'?'shopping':'daily'
 }
}
const currentPeriod=()=>new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'night'
const expanded = new Set([currentPeriod()])
const notesDrafts = new Map()
let managing = false
const isBuy = task=>task.kind==='shopping'
const pending305 = buy=>tasks().filter(task=>isBuy(task)===buy&&!task.done)
function taskRow(task){
 return '<div class="noteRow"><label><input type="checkbox" aria-label="Concluir '+E(task.text)+'" data-task="'+task.id+'" '+(task.done?'checked':'')+'><span>'+E(task.text)+'</span></label>'+
 '<button data-act="editNote" data-id="'+task.id+'" aria-label="Editar tarefa">···</button></div>'
}
function listSection(list,items){
 const {id,name}=list
 const left=items.filter(t=>!t.done).length
 if(managing)return '<div class="manageLine">'+button('renameList',E(name),id)+button('upList','↑',id)+button('downList','↓',id)+'</div>'
 const open=expanded.has(id)
 return '<section class="notesList" id="list-'+id+'"><button class="noteTitle" data-act="foldNotes" data-id="'+id+'" aria-expanded="'+open+'">'+
 '<span>'+E(name)+'</span>'+(left?'<b>'+left+'</b>':'')+'<i>›</i></button>'+
 '<div class="noteBody" '+(open?'':'hidden')+'>'+items.map(taskRow).join('')+
 (stockLists.includes(id)?'':'<form data-inline="'+id+'"><input aria-label="Adicionar em '+E(name)+'" placeholder="Adicionar item" maxlength="4000" enterkeyhint="done" value="'+E(notesDrafts.get(id)||'')+'"><button aria-label="Adicionar item" type="submit">＋</button></form>')+
 (id==='shopping'?button('leave305','Ir embora','','leave305'):'')+'</div></section>'
}
const periods315=['morning','afternoon','night']
const skies315=[
 'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 8l3 2M21 8l-3 2',
 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z'
]
const cityLists = ['fortaleza','horizonte','pacajus']
const checklistGroups = [periods315,cityLists]
const checklistIds = checklistGroups.flat()
const stockLists = ['stock-gamer','stock-mobile']
const stockBranches = ['Gamer','Mobile']
let shopping316 = false
let pendingDetail = ''

function stockPending316(){
 const pending = stockLists.some(id=>db.tasks.some(t=>t.list===id&&!t.done))
 return '<section class="notesGroup stockPending316"><h3>TechPlace</h3><div class="box3"><h4>Pendências de estoque</h4>'+
 stockLists.map((id,i)=>listSection(db.lists.find(l=>l.id===id),db.tasks.filter(t=>t.list===id&&!t.done))).join('')+
 button('stockPending316','＋ Adicionar produto')+
 '<button type="button" class="createShopping316" data-act="createShopping316" '+(pending?'':'disabled')+'>Criar lista de produtos</button></div></section>'
}

function shoppingPage316(){
 const sources = new Map(db.tasks.filter(t=>stockLists.includes(t.list)).map(t=>[t.id,t]))
 const rows = db.tasks.filter(t=>t.list==='fortaleza-shopping'&&sources.has(t.stockSource))
 return '<section class="notes309 shopping316">'+button('backShopping316','‹ TechPlace')+'<h2>Compras em Fortaleza</h2>'+
 stockLists.map((id,i)=>{
  const items=rows.filter(t=>sources.get(t.stockSource).list===id)
  return '<div class="box3"><h3>TechPlace '+stockBranches[i]+'</h3>'+
   (items.length?items.map(t=>taskRow({...t,text:sources.get(t.stockSource).text})).join(''):'<p>Nenhum produto nesta lista.</p>')+'</div>'
 }).join('')+button('finishShopping316','Ir embora','','leave305')+'</section>'
}

function addStockPending316(task){
 const options=stockLists.map((id,i)=>'<option value="'+id+'" '+(task?.list===id?'selected':'')+'>TechPlace '+stockBranches[i]+'</option>').join('')
 const form=form3(task?'Editar pendência de estoque':'Adicionar pendência de estoque',
  '<label class="wide">Divisão<select name="branch">'+options+'</select></label>'+
  '<label class="wide">Produto<input name="product" required maxlength="160" value="'+E(task?.text||'')+'"></label>',
  (data,values)=>{
   const product=values.product.trim()
   if(!product||!stockLists.includes(values.branch))throw Error('Informe o produto e a divisão.')
   if(task)Object.assign(data.tasks.find(t=>t.id===task.id),{text:product,list:values.branch})
   else data.tasks.push(makeTask(product,values.branch))
   expanded.add(values.branch)
  })
 if(task){
  const remove=document.createElement('button')
  remove.type='button'
  remove.textContent='Excluir pendência'
  form.append(remove)
  remove.onclick=async()=>{
   if(!confirm('Excluir esta pendência de estoque?'))return
   await saveTasks(rows=>{
    for(let i=rows.length-1;i>=0;i--)if(rows[i].id===task.id||rows[i].stockSource===task.id)rows.splice(i,1)
   })
   if(!db.tasks.some(t=>t.id===task.id))modal.close()
  }
 }
 form.elements.product.focus()
}

async function createShopping316(){
 const data=structuredClone(db)
 const pending=data.tasks.filter(t=>stockLists.includes(t.list)&&!t.done)
 if(!pending.length)return
 const linked=new Set(data.tasks.map(t=>t.stockSource))
 for(const task of pending){
  if(!linked.has(task.id))data.tasks.push({...makeTask(task.text,'fortaleza-shopping'),stockSource:task.id})
 }
 await commitLocal(data,'Lista de compras de Fortaleza')
 enterPage()
 shopping316=true
 paint()
 window.scrollTo(0,0)
 rememberPage()
}

function sky315(all,ids=periods315){
 const city=ids===cityLists
 let body=''
 const buttons=ids.map((id,i)=>{
  const name=E(db.lists.find(l=>l.id===id).name)
  const rows=all.filter(t=>t.list===id).sort((a,b)=>Number(a.done)-Number(b.done))
  const done=rows.filter(t=>t.done).length,n=rows.length,open=expanded.has(id)
  const style='--tone:'+['#ffac58','#62eba7','#b69bff'][i]+';--pos:'+i*50+'%;--arc:'+(done/(n||1)*360)+'deg'
  if(open)body='<div class="sheet315" id="list-'+id+'" style="'+style+';--tip:'+((i+.5)*100/3)+'%"><div class="head315"><strong>'+name+'</strong><small aria-live="polite">'+done+' de '+n+' feitas</small></div>'+
   rows.map(taskRow).join('')+'<form data-inline="'+id+'"><button type="submit" aria-label="Adicionar tarefa em '+name+'">＋</button><input aria-label="Nova tarefa em '+name+'" placeholder="Nova tarefa · '+name+'" maxlength="4000" enterkeyhint="done" value="'+E(notesDrafts.get(id)||'')+'"></form></div>'
  return '<button type="button" data-act="period315" data-id="'+id+'" aria-expanded="'+open+'" aria-label="'+name+', '+done+' de '+n+' concluídas" style="'+style+'"><span class="ring315"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(city?'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0':skies315[i])+'"/></svg>'+((n&&done===n)?'✓':n)+'</span></span>'+name+'</button>'
 }).join('')
 return '<div class="day315'+(city?' city316':'')+'"><div class="sky315">'+buttons+'</div>'+body+'</div>'
}
const pendingTiles = [
 ['urgent','Urgentes','⚡'],
 ['later','Para depois','◷'],
 ['study','Estudos','📖'],
 ['ideas','Ideias','💡'],
 ['learn','Aprendizado técnico','🛠']
]
const featuredPendingLists = ['urgent','later','study','discover','ideas','learn','shop','shopping']

function pendingRows(id,all){
 return db.lists.filter(l=>l.id===id).map(list=>listSection(list,all.filter(t=>t.list===list.id))).join('')
}
function pendingMosaic(all){
 const stockCount=all.filter(t=>stockLists.includes(t.list)&&!t.done).length
 const stockLabel=stockCount===0?'Nenhum produto para repor':stockCount===1?'1 produto para repor':stockCount+' produtos para repor'
 const tiles=pendingTiles.map(([id,label,symbol])=>{
  const count=all.filter(t=>!t.done&&(t.list===id||(id==='study'&&t.list==='discover'))).length
  return button('pendingDetail','<span class="tileIcon317" aria-hidden="true">'+symbol+'</span><strong>'+label+'</strong>'+
   (count?'<span class="tileCount317" aria-label="'+count+' em aberto">'+count+'</span>':''),id,'pendingTile317 tile-'+id)
 }).join('')
 const hasOther=db.lists.some(l=>!featuredPendingLists.includes(l.id)&&!checklistIds.includes(l.id)&&!stockLists.includes(l.id)&&l.id!=='fortaleza-shopping')
 return '<section class="daily305 notes309 mosaic317"><h2>Pendências</h2>'+
  button('pendingDetail','<span><strong>TechPlace</strong><small>'+stockLabel+'</small></span><img src="parcel317.webp" alt="">','techplace','techHero317')+
  '<div class="pendingGrid317">'+tiles+'</div>'+
  (hasOther?button('pendingDetail','Outras listas <span aria-hidden="true">›</span>','other','other317'):'')+
  button('manageLists','Editar listas','','manage317')+'</section>'
}
function pendingDetailPage(all){
 if(pendingDetail==='techplace'){
  return '<section class="daily305 notes309 pendingDetail317">'+button('pendingDetail','‹ Pendências')+
   stockPending316()+(db.tasks.some(t=>t.list==='fortaleza-shopping')?button('openShopping316','Abrir compras em Fortaleza','','openShopping316'):'')+
   pendingRows('shop',all)+pendingRows('shopping',all)+'</section>'
 }
 const ids=pendingDetail==='other'?db.lists.map(l=>l.id).filter(id=>!featuredPendingLists.includes(id)&&!checklistIds.includes(id)&&!stockLists.includes(id)&&id!=='fortaleza-shopping'):
  pendingDetail==='study'?['study','discover']:[pendingDetail]
 const label=pendingTiles.find(([id])=>id===pendingDetail)?.[1]||'Outras listas'
 return '<section class="daily305 notes309 pendingDetail317">'+button('pendingDetail','‹ Pendências')+
  '<h2>'+label+'</h2>'+ids.map(id=>pendingRows(id,all)).join('')+'</section>'
}
function selectPendingDetail(id){
 enterPage()
 pendingDetail=id
 const lists=id==='study'?['study','discover']:id==='techplace'?stockLists:[id]
 for(const list of lists)expanded.add(list)
 paint()
 window.scrollTo(0,0)
 rememberPage()
}

function activity305(){
 const daily=view==='activity'
 if(!daily&&shopping316)return shoppingPage316()
 const all=tasks().filter(t=>!t.done||t.day===today()||!['morning','afternoon','night','shopping'].includes(t.list))
 if(!daily&&!managing)return pendingDetail?pendingDetailPage(all):pendingMosaic(all)
 const groups=[...new Set(db.lists.map(l=>l.group))]
 const content=groups.map(group=>{
  const lists=db.lists.filter(l=>l.group===group&&!stockLists.includes(l.id)&&l.id!=='fortaleza-shopping'&&(daily?managing&&checklistIds.includes(l.id):!checklistIds.includes(l.id)))
  if(!lists.length)return ""
  return '<section class="notesGroup"><h3>'+E(group)+'</h3>'+lists.map(list=>listSection(list,all.filter(t=>t.list===list.id))).join('')+'</section>'
 }).join('')
 return '<section class="daily305 notes309"><div class="noteTop"><div class="day303" data-day="'+today()+'" hidden></div>'+
 button('manageLists',managing?'Pronto':'Editar listas')+'</div>'+(managing?'':sky315(all)+'<h3 class="cityHeading316">Cidades</h3>'+sky315(all,cityLists))+'<div class="notesGroups">'+content+'</div>'+
 (managing?button('newList','＋ Nova categoria'):'<button class="add305" data-act="add305" aria-label="Adicionar tarefa">+</button>')+'</section>'
}
function makeTask(text,list){
 return {id:crypto.randomUUID(),day:today(),text,done:false,list,kind:list==='shopping'?'shopping':'daily'}
}
root.addEventListener('input',event=>{
 const id=event.target.form?.dataset.inline
 if(id)notesDrafts.set(id,event.target.value)
})
root.addEventListener('submit',async event=>{
 const id=event.target.dataset.inline
 if(!id)return
 event.preventDefault()
 const input=event.target.querySelector('input'), text=input.value.trim()
 if(!text||writing)return
 input.readOnly=true
 try{
  const data=structuredClone(db)
  data.tasks.push(makeTask(text,id))
  await commitLocal(data,'Nova tarefa')
  notesDrafts.delete(id)
  paint()
  $('list-'+id)?.querySelector('form input')?.focus({preventScroll:true})
 }catch(error){input.readOnly=false;alert(error.message)}
})
function add305(task){
 const choices=db.lists.filter(l=>!stockLists.includes(l.id)&&l.id!=='fortaleza-shopping'&&(view==='activity'?checklistIds.includes(l.id):!checklistIds.includes(l.id)))
 const list=task?.list||[...expanded].reverse().find(id=>choices.some(l=>l.id===id))||choices[0]?.id
 const form=form3(task?'Editar tarefa':'Adicionar tarefa',
  '<label class="wide">Categoria<select name="list">'+choices.map(l=>'<option value="'+E(l.id)+'" '+(l.id===list?'selected':'')+'>'+E(l.name)+'</option>').join('')+'</select></label>'+
  '<label class="wide">'+(task?'Tarefa':'Uma tarefa por linha')+'<textarea name="lines" required maxlength="4000" rows="3">'+E(task?.text)+'</textarea></label>'+
  (task?button('removeNote','Excluir tarefa'):''),
  (data,values)=>{
   const lines=values.lines.trim()
   if(!lines)throw Error('Digite a tarefa.')
   const dest=values.list
   if(task)Object.assign(data.tasks.find(t=>t.id===task.id),{text:lines,list:dest})
   else for(const text of lines.split(/\r?\n/).map(line=>line.trim()).filter(Boolean))data.tasks.push(makeTask(text,dest))
   checklistGroups.find(ids=>ids.includes(dest))?.forEach(k=>expanded.delete(k))
   expanded.add(dest)
  },task?'Salvar':'Adicionar')
 if(task)form.querySelector('[data-act=removeNote]').onclick=async()=>{
  if(!confirm('Excluir esta tarefa?'))return
  await saveTasks(rows=>rows.splice(rows.findIndex(t=>t.id===task.id),1))
  if(!db.tasks.some(t=>t.id===task.id))modal.close()
 }
 form.elements.lines.focus()
}
function editList(id){
 const list=db.lists.find(l=>l.id===id)
 const groups=[...new Set(db.lists.map(l=>l.group))]
 const form=form3(list?'Renomear categoria':'Nova categoria',
  field('title','Nome',list?.name||'','text','required maxlength="80"')+
  (list?'':'<label>Seção<select name="group">'+groups.map(g=>'<option>'+E(g)+'</option>').join('')+'</select></label>'),
  (data,v)=>{
   const name=v.title.trim()
   if(!name||data.lists.some(l=>l.id!==id&&norm(l.name)===norm(name)))throw Error('Use um nome diferente.')
   if(list)data.lists.find(l=>l.id===id).name=name
   else data.lists.push({id:crypto.randomUUID(),name,group:v.group})
  })
 form.elements.title.focus()
}
async function moveList(id,step){
 const data=structuredClone(db)
 const rows=data.lists
 const index=rows.findIndex(l=>l.id===id)
 let other=index+step
 while(rows[other]&&rows[other].group!==rows[index].group)other+=step
 if(!rows[other])return
 const item=rows[index]
 rows[index]=rows[other]
 rows[other]=item
 await commitLocal(data,'Ordem das listas')
 paint()
}
function leave305(){
 const missing=pending305(true)
 modal.innerHTML='<div class="row3"><h2>'+(missing.length?'Antes de ir embora':tasks().some(isBuy)?'Tudo conferido!':'Lista vazia')+'</h2></div>'+
 (missing.length?'<p>Confira '+missing.length+(missing.length===1?' item':' itens')+' na sua compra.</p><ul>'+missing.map(t=>'<li>'+E(t.text)+'</li>').join('')+'</ul>':tasks().some(isBuy)?'<p>Todos os itens da lista estão marcados como comprados.</p>':'<p>Não há itens para conferir.</p>')+
 button('close',missing.length?'Voltar à lista':'Fechar','','primary')
 modal.showModal();modal.scrollTop=0
}
const validDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const remaining=p=>p.amount-sum(p.paid,x=>x.amount)
const debtBalance=d=>sum(d.parts,remaining)
function validateDebts(d){
 d.debts??=[]
 const positive=n=>Number.isSafeInteger(n)&&n>0
 if(!Array.isArray(d.debts)||new Set(d.debts.map(x=>x.id)).size!==d.debts.length)throw Error('Lista de cobranças inválida.')
 for(const x of d.debts){
  if(typeof x.id!=='string'||!/^[-a-f0-9]{36}$/.test(x.id)||!d.people.some(p=>p.id===x.client)||!validDay(x.date)||typeof x.memo!=='string'||!Array.isArray(x.parts)||!x.parts.length||x.parts.length>120)throw Error('Cobrança inválida.')
  for(const [i,p] of x.parts.entries()){
   if(!positive(p.amount)||(p.due===null?x.parts.length!==1:(!validDay(p.due)||p.due<(x.parts[i-1]?.due||x.date)))||!Array.isArray(p.paid)||p.paid.some(a=>!positive(a.amount)||(a.date!==null&&(!validDay(a.date)||a.date<x.date))||typeof a.method!=='string')||remaining(p)<0)throw Error('Confira os valores e a ordem dos vencimentos.')
  }
 }
}
function monthDue(s,i){
 const d=new Date(s+'T12:00'),day=d.getDate()
 d.setDate(1);d.setMonth(d.getMonth()+i)
 const end=new Date(d);end.setMonth(end.getMonth()+1,0)
 d.setDate(Math.min(day,end.getDate()));return dateKey(d)
}
function schedule(total,n,first){
 if(!validDay(first)||!Number.isInteger(n)||n<1||n>120||!Number.isSafeInteger(total)||total<n)return []
 return Array.from({length:n},(_,i)=>({amount:Math.floor(total/n)+(i<total%n?1:0),due:monthDue(first,i),paid:[]}))
}
function debtForm(old){
 const locked=old?.parts.some(p=>p.paid.length)
 const options=db.people.filter(p=>!p.archived||p.id===old?.client).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>'<option value="'+E(p.id)+'" '+(old?.client===p.id?'selected':'')+'>'+E(p.name+' '+p.phone)+'</option>').join('')
 const f=form3(old?'Editar cobrança':'Nova cobrança',
 '<label class="wide">Cliente<select name="existing"><option value="">＋ Novo cliente</option>'+options+'</select></label>'+who()+
 field('date','Data da dívida',old?.date||today(),'date','required max="'+today()+'"')+
 field('memo','Descrição ou referência',old?.memo||'','text','maxlength="160" placeholder="Ex. PC gamer, OS 12"')+
 amount('total','Valor total',old&&sum(old.parts,p=>p.amount))+field('count','Parcelas',String(old?.parts.length||1),'number','required min="1" max="120"')+
 field('first','Primeiro vencimento',old?old.parts[0].due||'':today(),'date','')+
 '<div class="wide" id="plan312"></div>',(d,v)=>{
  const parts=schedule(cents(v.total),Number(v.count),v.first||v.date)
  if(!parts.length)throw Error('Informe o valor e confira as parcelas.')
  parts.forEach((p,i)=>{p.due=v['due'+i]||v.first||null;p.paid=old?.parts[i]?.paid||[]})
  const row={id:old?.id||crypto.randomUUID(),client:v.existing||saveClient(d,v),memo:v.memo.trim(),date:v.date,parts}
  if(old)d.debts[d.debts.findIndex(x=>x.id===old.id)]=row
  else d.debts.push(row)
  validateDebts(d);if(old)person=row.client;filter=-1;q=''
 })
 const a=f.elements
 function toggle(){for(const k of ['who','tel']){a[k].disabled=!!a.existing.value;a[k].parentElement.style.display=a[k].disabled?'none':''}}
 a.existing.onchange=toggle;toggle()
 a.total.required=true
 if(locked)for(const k of ['total','count','date'])a[k].readOnly=true
 function preview(initial){
  a.first.required=Number(a.count.value)>1
  const parts=schedule(cents(a.total.value),Number(a.count.value),a.first.value)
  $('plan312').innerHTML=parts.length?'<small>1ª parcela · '+cash(parts[0].amount)+'</small>'+parts.slice(1).map((p,i)=>field('due'+(i+1),(i+2)+'ª parcela · '+cash(p.amount),initial?old?.parts[i+1]?.due||p.due:p.due,'date','required')).join(''):'<small>Informe o valor para ver as parcelas.</small>'
 }
 for(const k of ['total','count','first'])a[k].oninput=()=>preview(false)
 preview(true)
}
function receiptForm(d,i){
 const p=d.parts[i]
 const f=form3('Registrar pagamento','<div class="wide">'+E(client(d.client).name)+' · Parcela '+(i+1)+' · Saldo '+cash(remaining(p))+'</div>'+amount('amount','Valor recebido',remaining(p))+field('date','Data do pagamento',today(),'date','required min="'+d.date+'" max="'+today()+'"')+'<label>Forma de pagamento<select name="method">'+['Pix','Dinheiro','Cartão','Transferência','Outro'].map(s=>'<option>'+s+'</option>').join('')+'</select></label>',(data,v)=>{
  const amount=cents(v.amount)
  if(!(amount>0&&amount<=remaining(p)))throw Error('Confira o valor recebido. O limite é o saldo da parcela.')
  data.debts.find(x=>x.id===d.id).parts[i].paid.push({amount,date:v.date,method:v.method})
 },'Confirmar pagamento')
 f.elements.amount.required=true
}
const overdue=p=>remaining(p)>0&&!!p.due&&p.due<today()
const daysLate314=x=>Math.max(0,(Date.parse(today())-Date.parse(x.due))/86400000)
const due314=x=>!x.due?'Sem vencimento':overdue(x)?daysLate314(x)+' dia(s) em atraso':x.due===today()?'Vence hoje':'Vence '+fmt(x.due)
function avatar314(p){
 const color=['#31785c','#7452a2','#996337','#37669b','#a74763'][p.name.charCodeAt(0)%5]
 return '<i class="av314" style="background:'+color+'">'+E(Array.from(p.name.trim())[0]?.toUpperCase()||'?')+'</i>'
}
function debtList(){
 const groups=new Map()
 for(const d of db.debts){
  const p=client(d.client)
  if(!groups.has(p))groups.set(p,[])
  groups.get(p).push(d)
 }
 return Array.from(groups,([p,rows])=>{
  const open=rows.filter(debtBalance),balance=sum(open,debtBalance)
  const next=open.flatMap(d=>d.parts).filter(remaining).sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))[0]
  return {p,rows,balance,next,active:open.length?open:rows}
 }).filter(({p,rows,balance,next})=>(filter===2?!balance:filter===1?next&&overdue(next):balance)&&norm([p.name,p.phone,...rows.map(d=>d.memo)].join(' ')).includes(norm(q)))
 .sort((a,b)=>b.balance-a.balance||a.p.name.localeCompare(b.p.name))
 .map(({p,balance,next,active})=>{
  const memo=active.length>1?active.length+' cobranças':active[0].memo.split('·')[0].trim()||'Cobrança'
  const alert=next&&next.due&&next.due<=today()
  return button('debtOpen',avatar314(p)+'<span><b>'+E(p.name)+'</b><small class="'+(alert&&overdue(next)?'late':'')+'">'+(alert?due314(next):E(memo))+'</small></span><b>'+cash(balance)+'</b><em>›</em>',p.id,'client314')
 }).join('')||'<p class="empty314">Nenhum cliente nesta lista.</p>'
}
function debtProfile314(p,rows){
 const parts=rows.flatMap(d=>d.parts),total=sum(parts,x=>x.amount),balance=sum(parts,remaining),paid=total-balance
 const pct=balance?Math.min(99,Math.round(100*paid/total)):100
 const done=parts.filter(x=>!remaining(x)).length
 const next=rows.flatMap(d=>d.parts.map((x,i)=>({x,i,d}))).filter(o=>remaining(o.x)).sort((a,b)=>(a.x.due||'z').localeCompare(b.x.due||'z'))[0]
 const steps=parts.length<=18?'<div class="steps314">'+parts.map(x=>'<i class="'+(!remaining(x)?'full':x.paid.length?'partial':'')+'">'+(!remaining(x)?'✓':'')+'</i>').join('')+'</div>':''
 const main=next?'<div class="next314"><small>Próxima parcela · '+(next.i+1)+' de '+next.d.parts.length+'</small><b class="'+(overdue(next.x)?'late':'')+'">'+due314(next.x)+'</b><strong>'+cash(remaining(next.x))+'</strong></div>'+button('debtPay','Registrar pagamento',next.d.id+':'+next.i,'receive312 pay314'):'<p class="mint314">Saldo quitado ✓</p>'
 return '<div class="ledger312">'+button('debtBack','‹ Todos os clientes','','back314')+
 '<div class="sheet314"><div class="who314">'+avatar314(p)+'<div><h2>'+E(p.name)+'</h2><small>'+E(p.phone||'')+'</small></div><div class="ring314" style="--pct:'+pct+'%"><b>'+pct+'%</b></div></div>'+
 '<p>'+E(rows.length===1?rows[0].memo:rows.length+' cobranças')+'</p><div class="pair314"><span>Saldo<b>'+cash(balance)+'</b></span><span>Pago<b class="mint314">'+cash(paid)+'</b></span></div>'+
 steps+'<small>'+done+' de '+parts.length+' parcelas quitadas · Total '+cash(total)+'</small>'+main+
 '<details class="debt312"><summary>Ver histórico e parcelas</summary>'+rows.map(d=>'<section><b>'+E(d.memo||'Cobrança')+' · '+fmt(d.date)+'</b><small>Total '+cash(sum(d.parts,x=>x.amount))+' · Saldo '+cash(debtBalance(d))+'</small>'+d.parts.map((x,i)=>{
 const rest=remaining(x),key=d.id+':'+i
 return '<div class="part312"><b>'+(i+1)+'/'+d.parts.length+' · '+(x.due?fmt(x.due):'Sem vencimento')+' · '+cash(x.amount)+'</b><small class="'+(overdue(x)?'late':'')+'">'+(rest?'Falta '+cash(rest)+(overdue(x)?' · '+daysLate314(x)+' dia(s) em atraso':x.due===today()?' · Vence hoje':''):'Quitada')+'</small>'+x.paid.map((a,j)=>'<small>'+(a.date?fmt(a.date):'Data não informada')+' · '+E(a.method)+' · '+cash(a.amount)+' '+button('debtUndo','Estornar',key+':'+j)+'</small>').join('')+(rest?button('debtPay','Registrar pagamento',key,'receive312'):'')+'</div>'
 }).join('')+button('debtEdit','Editar',d.id)+(d.parts.some(x=>x.paid.length)?'':button('debtDelete','Excluir',d.id))+'</section>').join('')+'</details></div></div>'
}
async function importDebts313(file){
 if(!file)return
 try{
  const pack=JSON.parse(await file.text())
  if(pack.format!=='techplace-receber-1'||!Array.isArray(pack.rows)||!pack.rows.length||pack.rows.length>100)throw Error('Selecione um arquivo de cobranças TechPlace.')
  const d=structuredClone(db),added=[]
  for(const row of pack.rows){
   if(d.debts.some(x=>x.id===row.id))continue
   if(typeof row.name!=='string'||!row.name.trim()||typeof row.memo!=='string')throw Error('Cadastro inválido.')
   const matches=d.people.filter(p=>norm(p.name)===norm(row.name))
   if(matches.length>1)throw Error('Há mais de um cliente com o nome '+row.name+'. Confira os cadastros.')
   let p=matches[0]
   if(!p){p={id:crypto.randomUUID(),name:row.name,phone:'',notes:'',since:today()};d.people.push(p)}
   else if(!confirm('Vincular a cobrança ao cliente existente '+p.name+' '+p.phone+'? Cancele para pular.'))continue
   p.archived=false
   const x={id:row.id,client:p.id,date:row.date,memo:row.memo,parts:row.parts}
   d.debts.push(x);validateDebts(d)
   added.push(p.name+' · '+cash(debtBalance(x)))
  }
  if(!added.length)return alert('Nenhuma cobrança nova para importar.')
  if(!confirm('Adicionar sem substituir os dados atuais?\n\n'+added.join('\n')+'\n\nConfira se já cadastrou alguma manualmente.'))return
  await commitLocal(d,'Importação de cobranças')
  q='';filter=-1;openPage('debts');paint()
 }catch(e){alert('Importação não realizada. '+e.message)}
}
function debtsPage(){
 const rows=db.debts.filter(d=>d.client===person)
 if(person&&rows.length)return debtProfile314(client(person),rows)
 person=''
 const all=db.debts.flatMap(d=>d.parts)
 return '<div class="ledger312"><div class="balance314">Saldo em aberto<b>'+cash(sum(all,remaining))+'</b></div><div class="search314">'+search('Buscar cliente')+'</div><div class="filters312">'+['Em aberto','Em atraso','Quitados'].map((s,i)=>button('debtFilter',s,i,Math.max(0,filter)===i?'selected312':'')).join('')+'</div><div id="debtResults">'+debtList()+'</div><details class="tools314"><summary>Resumo e importação</summary><p>Em atraso · '+cash(sum(all.filter(overdue),remaining))+'</p><p>Recebido · '+cash(sum(all,p=>p.amount-remaining(p)))+'</p><label class="stockLoad">Importar cobranças<input id="import313" hidden type="file" accept=".json,application/json"></label></details><button class="plus312" aria-label="Nova cobrança" data-act="debtNew">＋</button></div>'
}
async function debtAction(act,id){
 if(act==='debtOpen'){enterPage();person=id;paint();window.scrollTo(0,0);rememberPage();return}
 if(act==='debtBack'){history.back();return}
 if(act==='debtNew')return debtForm()
 if(act==='debtFilter'){filter=+id;paint();return}
 const [key,i,j]=id.split(':'),data=structuredClone(db),d=data.debts.find(x=>x.id===key)
 if(act==='debtEdit')return debtForm(d)
 if(act==='debtPay')return receiptForm(d,+i)
 if(act==='debtDelete'&&!d.parts.some(x=>x.paid.length)&&confirm('Excluir esta cobrança de '+client(d.client).name+'?'))data.debts.splice(data.debts.indexOf(d),1)
 else if(act==='debtUndo'&&confirm('Estornar o pagamento de '+cash(d.parts[i].paid[j].amount)+'?'))d.parts[i].paid.splice(+j,1)
 else return
 await commitLocal(data,'Ajuste de cobrança');paint()
}

function other304(){
 if(view==='debts')return debtsPage()
 const feed=(k,n,h)=>button('go','<b>'+E(n)+'</b><small>'+E(h)+'</small>',k,'feed304')
 if(view==='activity'||view==='pending')return activity305()
 if(view==='alerts'){
 const alerts=db.jobs.filter(late).map(o=>feed('work',num(o)+' · '+o.device,'Prazo vencido em '+fmt(o.due)))
 for(const buy of [false,true]){
  const n=pending305(buy).filter(t=>buy||checklistIds.includes(t.list)).length
  if(n)alerts.push(button('jump305','<b>'+(buy?'Dia de compras':'Tarefas de hoje')+'</b><small>'+n+' pendente(s)</small>',Number(buy),'feed304'))
 }
 const ready=db.jobs.filter(o=>lane(o)===2).length
 if(ready)alerts.push(feed('work','Aguardando retirada',ready+' equipamento(s)'))
 return alerts.join('')||'<p>Sem pendências de atendimento.</p>'
 }
 return settings()
}
function menuPage(){
 return '<div class="dash304"><div class="head304"><img src="icon192.png" alt=""><div>TechPlace Mania'+(view==='menu'?'':'<small>'+(dashTabs[view]||'Notificações')+'</small>')+'</div></div>'+(view==='menu'?home304():other304())+'<nav class="tabs304">'+Object.entries(dashTabs).map(([k,t])=>'<button data-act="go" data-id="'+k+'" '+(k===view?'aria-current="page"':'')+'>'+glyph(k==='account'?'prefs':k)+t+'</button>').join('')+'</nav></div>'
}
const search=placeholder=>'<input id="find3" type="search" placeholder="'+placeholder+'" value="'+E(q)+'">'
const nameOf=o=>client(o.client)?.name||'Serviço rápido'
const late=o=>lane(o)<2&&o.due&&o.due<today()
const pencil=id=>'<button type="button" data-act="edit" data-id="'+id+'" class="pen303" aria-label="Editar '+num(order(id))+'"><svg viewBox="0 0 24 24"><path d="M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4"/></svg></button>'
const tasks=()=>db.tasks.filter(t=>t.day<=today()||!t.done)
const popup=()=>'<div class="float303"><div id="pop303" hidden>'+button('new','＋ Adicionar serviço')+button('quick','ϟ Serviço rápido')+'</div><button data-act="pop" aria-expanded="false" aria-label="Novo atendimento">+</button></div>'
function work(){
 if(tab>=0)return '<div class="row3">'+button('tab','‹ Painel',-1)+'<strong>'+lanes[tab]+' · '+db.jobs.filter(o=>lane(o)===tab).length+'</strong></div>'+search('Cliente, aparelho ou OS')+
 (tab===1?'<div class="strip">'+[-1,1,2,3,4,5].map(i=>button('filter',stages[i]||'Todos',i,i===filter?'on':'')).join('')+'</div>':'')+
 '<div id="results3" class="cards3 jobs303"></div>'+popup()
 return '<div class="day303" data-day="'+today()+'" hidden></div><h3>Serviços</h3><div class="lane303">'+lanes.map((s,i)=>{
 const rows=db.jobs.filter(o=>lane(o)===i),delays=rows.filter(late).length
 return button('tab','<span style="--dot:'+colors[[0,5,6,8][i]]+'" class="status3">'+s+'</span><b>'+rows.length+'</b>'+(delays?'<small class="late">'+delays+' em atraso</small>':''),i)
 }).join('')+'</div>'+popup()
}
function showJob(o){
 const p=client(o.client)
 const section=(title,rows)=>{
 const body=rows.filter(x=>x[1]).map(([k,v])=>'<div><small>'+k+'</small>'+E(v)+'</div>').join('')
 return body?'<section><h3>'+title+'</h3>'+body+'</section>':''
 }
 modal.innerHTML='<div class="row3"><h2>'+num(o)+'</h2>'+pencil(o.id)+button('close','Fechar')+'</div><div class="read303"><strong>'+E(o.device)+'</strong><p class="status3" style="--dot:'+colors[o.stage]+'">'+stages[o.stage]+'</p>'+
 o.photos.map(src=>'<img src="'+src+'" alt="Foto do equipamento">').join('')+
 section('Atendimento',[['Cliente',p?.name],['WhatsApp',p?.phone],['Entrada',fmt(o.start)+' · '+o.start.slice(11,16)],['Previsão',o.due&&fmt(o.due)],['Entrega',o.end&&fmt(o.end)],['Garantia',o.end&&o.days?'Até '+fmt(plus(o.end,o.days)):''],['Equipamento',o.kind],['Número de série',o.serial],['Acessórios e conservação',o.access]])+
 section('Serviço',[['Relato',o.issue],['Diagnóstico',o.diagnosis],['Serviço realizado',o.service],['Retorno',o.isReturn?'Cliente retornou com problema':''],['Observações',o.notes]])+
 section('Peças',[['Peça necessária',o.part],['Fornecedor',o.vendor],['Chegada',o.arrival&&fmt(o.arrival)],['Rastreio',o.track],['Estoque',o.used.map(x=>x.qty+' × '+x.name).join(', ')]])+
 section('Terceirização',[['Parceiro',o.partner],['Item',o.sentItem],['Envio',o.sent&&fmt(o.sent)],['Retorno previsto',o.returnAt&&fmt(o.returnAt)],['Observações',o.thirdNote]])+
 section('Financeiro interno',[['Cobrado',cash(o.price)],['Recebido',cash(o.paid)],['Saldo',cash(o.price-o.paid)],['Peças do estoque',cash(parts(o))],['Peças externas',cash(o.pieces)],['Mão de obra',cash(o.labor||0)],['Entrega',cash(o.delivery||0)],['Terceirização',cash(o.external)],['Outros gastos',cash(o.extra)],['Prejuízo do retorno',o.isReturn?cash(o.returnLoss||0):''],['Lucro'+(o.stage===8?'':' estimado'),cash(o.price-cost(o))]])+'</div>'
 modal.showModal();modal.scrollTop=0
}
async function saveTasks(fn){
 try{const d=structuredClone(db);fn(d.tasks);await commitLocal(d,'Checklist diário');paint()}catch(e){alert(e.message);paint()}
}
root.addEventListener('change',e=>{
 const id=e.target.dataset.task
 if(id)saveTasks(rows=>{
  const task=rows.find(x=>x.id===id)
  const source=task.stockSource||id
  for(const row of rows){
   if(row.id===source||row.stockSource===source){
    row.done=e.target.checked
    row.day=today()
   }
  }
 })
})
function closePop(){
 const el=$('pop303')
 if(el){el.hidden=true;el.nextElementSibling.setAttribute('aria-expanded','false')}
}
document.addEventListener('click',e=>{if(!e.target.closest('.float303'))closePop()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop()})
function refreshDay(){
 const el=root.querySelector('.day303')
 if(el&&['work','activity','pending'].includes(view)&&el.dataset.day!==today()){
  expanded.clear()
  expanded.add(currentPeriod())
  paint()
 }
}
setInterval(refreshDay,30000)
document.addEventListener('visibilitychange',refreshDay)
function results(){
 const el=$('results3')
 if(!el)return
 const find=s=>norm(s).includes(norm(q))||phone(q).length>2&&phone(s).includes(phone(q))
 if(view==='clients'){
 el.innerHTML=db.people.filter(p=>!!p.archived===(filter===10)&&find(p.name+' '+p.phone)).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>button('profile',E(p.name)+'<small>'+E(p.phone||'Sem telefone')+' · '+db.jobs.filter(o=>o.client===p.id).length+' serviços</small>',p.id,'person3')).join('')||'<p>Nenhum cliente encontrado.</p>'
 return
 }
 const jobs=db.jobs.filter(o=>(tab<0?lane(o)!==3:lane(o)===tab)&&(filter<0||o.stage===filter)&&find([nameOf(o),client(o.client)?.phone,o.device,o.kind,num(o),o.issue,o.isReturn?'Retorno':''].join(' '))).sort((a,b)=>Number(!!late(b))-Number(!!late(a))||b.id-a.id)
 el.innerHTML=jobs.map(card).join('')||'<p class="empty3">Nenhum serviço nesta seleção.</p>'
}
function wa(p,text=''){
 const n=phone(p?.phone)
 return n?'<a target="_blank" rel="noopener" href="https://wa.me/'+(n.length<=11?'55':'')+n+'?text='+encodeURIComponent(text)+'">WhatsApp ↗</a>':''
}
function card(o){
 const p=client(o.client),age=Math.max(0,Math.floor((Date.parse(today())-Date.parse(o.start.slice(0,10)))/86400000))
 const info=o.stage===3?[o.part,o.vendor,o.arrival&&fmt(o.arrival),o.track]:o.stage===4?[o.partner,o.sentItem,o.returnAt&&fmt(o.returnAt)]:[o.diagnosis]
 const msg='Olá, '+p?.name+'! Aqui é da TechPlace. '+(lane(o)===2?'Seu equipamento '+o.device+' está disponível para retirada.':o.stage===2?'O orçamento para '+o.device+' ficou em '+cash(o.price)+'. Podemos prosseguir?':'Sobre '+o.device+' · '+num(o))
 return '<div class="box3"><div class="row3"><div class="pic3">'+(o.photos[0]?button('photo','<img src="'+o.photos[0]+'" alt="Ampliar foto">',o.id):icon('device'))+'</div><div><small>'+num(o)+' · '+(o.stage===8?fmt(o.end):age?'Há '+age+' dia(s)':'Hoje')+'</small><strong>'+E([o.kind,o.device].filter(Boolean).join(' · '))+'</strong>'+E(nameOf(o))+'</div></div><p>'+E(o.issue)+'</p><b style="--dot:'+colors[o.stage]+'" class="status3">'+stages[o.stage]+'</b><small>'+E(info.filter(Boolean).join(' · '))+'</small>'+
 (o.due&&o.stage!==8?'<small class="'+(late(o)?'late':'')+'">Entrega prevista em '+fmt(o.due)+'</small>':'')+
 (o.price?'<p>'+cash(o.price)+(o.price>o.paid?' · Falta '+cash(o.price-o.paid):' · Pago')+'</p>':'')+
 (o.isReturn?'<p class="returnTag317">Retorno · Prejuízo '+cash(o.returnLoss||0)+'</p>':'')+
 '<div class="row3">'+button('read','Visualizar',o.id)+wa(p,msg)+pencil(o.id)+'</div></div>'
}
function form3(title,html,save,label='Salvar'){
 modal.innerHTML='<form id="jobForm"><div class="row3"><h2>'+E(title)+'</h2>'+button('close','Fechar')+'</div><div class="grid3">'+html+'</div><button class="primary save3">'+label+'</button></form>'
 const f=$('jobForm')
 f.onsubmit=async e=>{
  e.preventDefault()
  if(draft)return
  draft=true;const btn=f.querySelector('.save3');btn.disabled=true
  try{
   const data=structuredClone(db),v=Object.fromEntries(new FormData(f))
   await save(data,v,f)
   if(!modal.open)return
   await commitLocal(data,title)
   modal.close();render()
  }catch(err){alert(err.message)}finally{btn.disabled=false;draft=false}
 }
 if(!modal.open)modal.showModal()
 return f
}
const field=(k,l,v='',type='text',attrs='')=>'<label>'+l+'<input name="'+k+'" type="'+type+'" value="'+E(v)+'" '+attrs+'></label>'
const amount=(k,l,v)=>field(k,l+' (R$)',v?(v/100).toFixed(2):'','number','min="0" step=".01" placeholder="0,00"')
const note=(k,l,v)=>'<label class="wide">'+l+'<textarea rows="2" name="'+k+'">'+E(v)+'</textarea></label>'
const fold=(l,s,open=false)=>'<details class="wide" '+(open?'open':'')+'><summary>'+l+'</summary><div class="grid3">'+s+'</div></details>'
const required='required maxlength="120"'
function saveClient(d,v,id){
 const name=v.who.trim(),n=phone(v.tel)
 if(!name)throw Error('Informe o cliente.')
 let p=d.people.find(p=>p.id===id)
 const match=n&&d.people.find(x=>phone(x.phone)===n&&x!==p)
 if(match){
  if(p)throw Error('Esse WhatsApp já está vinculado a '+match.name+'.')
  if(norm(name)!==norm(match.name)&&!confirm('Usar o cadastro de '+match.name+' com este WhatsApp?'))throw Error('Confira o número.')
  match.archived=false;return match.id
 }
 if(!p&&!n){
  const same=d.people.filter(x=>norm(x.name)===norm(name))
  if(same.length===1&&confirm('Vincular ao cadastro de '+same[0].name+'?')){same[0].archived=false;return same[0].id}
 }
 if(p&&(p.phone!==v.tel.trim()||p.name!==name)&&!confirm('Atualizar o cadastro de '+p.name+' em todos os atendimentos?'))throw Error('Confira os dados do cliente.')
 if(!p){p={id:crypto.randomUUID(),since:today()};d.people.push(p)}
 Object.assign(p,{name,phone:v.tel.trim(),notes:v.clientNote??p.notes??''})
 return p.id
}
const who=p=>field('who','Cliente',p?.name,'text',required+' autocomplete="off"')+field('tel','WhatsApp',p?.phone,'tel','autocomplete="off"')
function editClient(p){
 form3(p?'Editar cliente':'Novo cliente',who(p)+note('clientNote','Observações privadas',p?.notes),(d,v)=>saveClient(d,v,p?.id))
}
const base=()=>({id:Math.max(0,...db.jobs.map(o=>o.id))+1,start:now(),stage:0,used:[],photos:[],days:0,price:0,paid:0,external:0,pieces:0,extra:0})
function returnFields(o){
 return '<label class="wide returnCheck317"><input type="checkbox" name="isReturn" '+(o.isReturn?'checked':'')+'> Retorno</label>'+
  '<div class="wide returnLoss317" '+(o.isReturn?'':'hidden')+'>'+amount('returnLoss','Prejuízo do retorno',o.returnLoss)+'</div>'
}
function bindReturnFields(form){
 const check=form.elements.isReturn, loss=form.elements.returnLoss
 const toggle=()=>{
  loss.disabled=!check.checked
  form.querySelector('.returnLoss317').hidden=loss.disabled
 }
 check.addEventListener('input',toggle)
 toggle()
}
function returnValues(v){
 return {isReturn:!!v.isReturn,returnLoss:v.isReturn?cents(v.returnLoss||0):0}
}
const amounts=o=>amount('price','Valor cobrado',o.price)+amount('paid','Já recebido',o.paid)+button('full','Receber total')+amount('pieces','Peças compradas fora',o.pieces)+amount('labor','Custo da mão de obra',o.labor)+amount('delivery','Custo da entrega',o.delivery)+amount('extra','Outros gastos',o.extra)
const kinds306=['Celular','Notebook','Computador','Console','Tablet','Outros']
const type306=o=>'<label>Tipo de equipamento<select name="kind"><option value="">Não informado</option>'+kinds306.map(k=>'<option '+(o.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'
function wizard306(id){
 const o=base()
 let step=1,personId=id
 const f=form3('Adicionar serviço',`
 <div class="wide" id="step306"></div>
 <section class="wide" id="first306">
 <h3>Qual é o equipamento?</h3>
 <div class="types306">${kinds306.map((k,i)=>button('kind306','<span style="background-position:'+i%3*50+'% '+(i>2?100:0)+'%"></span>'+k,i)).join('')}</div></section>
 <section class="wide grid3" id="second306" hidden>
 ${who(client(id))}
 <div id="matches306" class="wide"></div>
 <label class="wide">Descrição ou modelo<input required name="device" maxlength="160" placeholder="Ex. Dell Inspiron 15"></label>
 <label class="wide">Fotos do equipamento<input type="file" name="image" multiple accept="image/*"></label>
 <div class="wide" id="preview306"></div>
 </section>
 <section class="wide grid3" hidden id="third306">
 ${field('serial','Número de série ou IMEI')+field('issue','Defeito relatado')+amount('price','Valor do serviço')+amount('pieces','Custo da peça')+amount('labor','Custo da mão de obra')+amount('delivery','Custo da entrega')}
 <small class="wide">Valores opcionais. Informe aqui apenas peças compradas fora. Peças do estoque e reparos terceirizados têm campos próprios na edição da OS.</small>
 <div id="net306" class="wide"></div>
 </section>
 <div class="wide nav306" hidden id="nav306">${button('prev306','‹ Voltar')+button('next306','Avançar ›','','primary')}</div>`,async(d,v)=>{
 if(step!==3||!o.kind||!v.device.trim())throw Error('Confira os dados do equipamento.')
 const x={...o,client:saveClient(d,v,personId),device:v.device.trim(),issue:v.issue.trim(),serial:v.serial.trim(),photos:[]}
 for(const k of ['price','pieces','labor','delivery'])x[k]=cents(v[k]||0)
 for(const file of a.image.files)x.photos.push(await encodePhoto(file))
 d.jobs.push(x)
 },'Salvar em Recebidos')
 const a=f.elements,submit=f.querySelector('.save3'),next=f.querySelector('[data-act=next306]')
 const urls=[]
 const release=()=>{while(urls.length)URL.revokeObjectURL(urls.pop())}
 modal.addEventListener('close',release,{once:true})
 a.image.onchange=()=>{
 release()
 for(const file of a.image.files)urls.push(URL.createObjectURL(file))
 $('preview306').innerHTML=urls.map(url=>'<img alt="Foto selecionada" src="'+url+'">').join('')
 }
 function show(n){
 step=n
 $('first306').hidden=n!==1;$('second306').hidden=n!==2;$('third306').hidden=n!==3
 $('nav306').hidden=n===1;next.hidden=n!==2;submit.hidden=n!==3;submit.disabled=n!==3
 $('step306').innerHTML='<b>Etapa '+n+' de 3 · '+['Equipamento','Identificação','Detalhes'][n-1]+'</b><progress max="3" value="'+n+'"></progress><small>'+num(o)+' · '+fmt(o.start)+' às '+o.start.slice(11,16)+(n>1?' · '+o.kind:'')+'</small>'
 modal.scrollTop=0
 if(n===2)(a.who.value?a.device:a.who).focus({preventScroll:true})
 }
 function advance(){
 for(const x of [a.who,a.device]){
 x.setCustomValidity(x.value.trim()?'':'Preencha este campo.')
 if(!x.reportValidity())return
 }
 show(3)
 }
 f.onkeydown=e=>{
 if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='file'){
 e.preventDefault()
 if(step===2){if(e.target===a.device)advance();else (e.target===a.who?a.tel:a.device).focus()}
 else if(step===3){const fields=[a.serial,a.issue,a.price,a.pieces,a.labor,a.delivery];(fields[fields.indexOf(e.target)+1]||submit).focus()}
 }
 }
 f.onclick=e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const {act,id}=b.dataset
 if(act==='kind306'){o.kind=kinds306[+id];show(2)}
 if(act==='prev306')show(step-1)
 if(act==='next306')advance()
 if(act==='pick306'){
 const p=client(id);personId=id;a.who.value=p.name;a.tel.value=p.phone;$('matches306').innerHTML='';a.device.focus()
 }
 }
 function calc(){
 const out=['pieces','labor','delivery'].reduce((s,k)=>s+cents(a[k].value||0),0)
 $('net306').innerHTML='<div>Custos <b>'+cash(out)+'</b></div><div>Lucro estimado <b>'+(a.price.value?cash(cents(a.price.value)-out):'—')+'</b></div>'
 }
 f.oninput=e=>{
 const el=e.target
 if(el.setCustomValidity)el.setCustomValidity('')
 if(el===a.who||el===a.tel){
 const s=el.value.trim()
 if(el===a.who)personId=null
 $('matches306').innerHTML=s?db.people.filter(p=>!p.archived&&(norm(p.name).includes(norm(s))||phone(s)&&phone(p.phone).includes(phone(s)))).slice(0,4).map(p=>button('pick306',E(p.name)+' · '+E(p.phone),p.id)).join(''):''
 }
 calc()
 }
 calc();show(1)
}

function quick(){
 const o=base()
 const f=form3('Serviço rápido',field('device','Serviço','','text',required+' list="common3"')+'<datalist id="common3">'+['Aplicação de película','Formatação','Limpeza','Instalação de programas','Troca de pasta térmica','Montagem de PC','Atendimento a domicílio'].map(x=>'<option>'+x+'</option>').join('')+'</datalist>'+amount('received','Recebido')+amount('spent','Custo total'),(d,v)=>{
  if(!v.device.trim()||!v.received)throw Error('Informe o serviço e o valor recebido.')
  d.jobs.push({...o,device:v.device.trim(),issue:'Serviço rápido',quick:true,stage:8,end:now(),price:cents(v.received),paid:cents(v.received),extra:cents(v.spent)})
  filter=-1;q=''
 },'Registrar e concluir')
 f.elements.received.required=true
}
function edit(o=base(),finish=false,section=''){
 if(o.quick){
  const form=form3(num(o),field('device','Serviço',o.device,'text',required)+amount('received','Recebido',o.paid)+amount('spent','Custo total',o.extra)+returnFields(o),(d,v)=>{
   Object.assign(d.jobs.find(x=>x.id===o.id),{device:v.device,paid:cents(v.received),price:cents(v.received),extra:cents(v.spent)},returnValues(v))
  })
  bindReturnFields(form)
  return form
 }
 const exists=!!order(o.id),p=client(o.client)
 let selectedId=p?.id,used=structuredClone(o.used),photos=o.photos.slice()
 const info=note('access','Acessórios e estado de conservação',o.access)+field('serial','Número de série',o.serial)+field('due','Previsão de entrega',o.due,'date')+note('notes','Observações',o.notes)
 const piece=field('part','Peça necessária',o.part)+field('vendor','Fornecedor',o.vendor)+field('arrival','Chegada prevista',o.arrival,'date')+field('track','Rastreamento',o.track)
 const partner=field('partner','Técnico ou assistência',o.partner)+field('sentItem','Item encaminhado',o.sentItem)+field('sent','Data de envio',o.sent,'date')+field('returnAt','Retorno previsto',o.returnAt,'date')+amount('external','Reparo terceirizado',o.external)+note('thirdNote','Observações do envio',o.thirdNote)
 const inventory=db.items.filter(x=>!x.trashedAt&&!x.pcParts&&!x.comboId&&x.qty&&['Livre','Em mãos'].includes(x.status))
 const stock='<label class="wide">Peças avulsas disponíveis<select id="part3"><option value="">Selecionar peça do estoque</option>'+inventory.map(x=>'<option value="'+x.id+'">'+E(x.name)+' · '+x.qty+' un.</option>').join('')+'</select></label>'+button('use','＋ Usar 1 unidade')+'<div class="wide" id="used3"></div><small class="wide">A baixa ocorre ao salvar. Remover a peça devolve a unidade. Custos do estoque entram automaticamente.</small>'
 const f=form3(exists?(finish?'Entregar · ':'')+num(o):'Adicionar serviço',(exists&&o.stage!==8?'<label class="wide">Situação<select name="stage">'+stages.map((v,i)=>'<option value="'+i+'" '+(i===o.stage?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+who(p)+'<div id="matches3" class="wide"></div>'+type306(o)+field('device','Equipamento e modelo',o.device,'text',required)+field('issue','Defeito relatado',o.issue)+returnFields(o)+
 '<label class="wide">Fotos do equipamento<input type="file" accept="image/*" multiple name="photo"></label><div class="wide row3" id="photos3"></div>'+
 fold('Mais informações',info)+fold('Diagnóstico e serviço',note('diagnosis','Diagnóstico',o.diagnosis)+note('service','Serviço realizado',o.service))+
 fold('Peças e estoque',piece+stock,o.stage===3||section==='piece')+
 fold('Reparo terceirizado',partner,o.stage===4||section==='partner')+
 fold('Valores e pagamento',amounts(o)+'<strong class="wide" id="result3"></strong>',exists||finish)+
 (exists?field('days','Garantia em dias',o.days,'number','min="0" max="3650"')+'<small>Prazo contado a partir da entrega.</small>':'')+
 (exists?'<small class="wide">Entrada em '+fmt(o.start)+' às '+E(o.start.slice(11,16))+'</small>':''),
 async(d,v,f)=>{
  if(!v.device.trim())throw Error('Preencha o equipamento.')
  const x={...o,...returnValues(v),client:saveClient(d,v,selectedId),used,photos:[...photos]}
  for(let k of ['kind','device','issue','access','serial','due','notes','diagnosis','service','part','vendor','arrival','track','partner','sentItem','sent','returnAt','thirdNote'])x[k]=v[k].trim()
  for(let k of ['price','paid','external','pieces','extra','labor','delivery'])x[k]=cents(v[k]||0)
  if(x.paid>x.price)throw Error('O recebido é maior que o valor cobrado.')
  x.days=Number(v.days||0)
  for(const file of f.elements.photo.files)x.photos.push(await encodePhoto(file))
  for(const id of new Set([...o.used,...used].map(a=>a.id))){
   const delta=(used.find(a=>a.id===id)?.qty||0)-(o.used.find(a=>a.id===id)?.qty||0)
   if(!delta)continue
   const item=d.items.find(a=>a.id===id)
   if(!item||item.trashedAt||item.comboId||item.qty<delta)throw Error('Confira o saldo e a situação da peça no estoque.')
   item.qty-=delta
   if(!item.qty)item.status='Retirado'
   else if(['Retirado','Vendido'].includes(item.status))item.status='Em mãos'
   logItem(d,item,num(o)+' · '+(delta>0?'Uso de peça −':'Devolução +')+Math.abs(delta))
  }
  if(v.stage!=null)x.stage=Number(v.stage)
  if(x.stage===8&&!o.end){if(!confirm('Confirmar entrega de '+o.device+'? Saldo pendente de '+cash(x.price-x.paid)))return Promise.reject(Error('Entrega não registrada.'));x.end=now()}
  if(exists)d.jobs[d.jobs.findIndex(a=>a.id===o.id)]=x
  else d.jobs.push(x)
  if(!exists||finish){filter=-1;q=''}
 },finish?'Confirmar entrega':exists?'Salvar alterações':'Salvar em Recebidos')
 const a=f.elements
 bindReturnFields(f)
 if(a.stage)a.stage.onchange=()=>{const i=Number(a.stage.value);if(i===3||i===4)a[i===3?'part':'partner'].closest('details').open=true}
 function preview(){
  $('used3').innerHTML=used.map(x=>'<div>'+E(x.name)+' × '+x.qty+' · '+cash(x.cost*x.qty)+' '+button('remove','− 1',x.id)+'</div>').join('')
  $('photos3').innerHTML=photos.map((src,i)=>button('removePhoto','<img src="'+src+'" alt="Foto '+(i+1)+'"> ×',i)).join('')
  const read=k=>cents(a[k].value||0)
  $('result3').textContent='Lucro estimado '+cash(read('price')-read('pieces')-read('external')-read('extra')-read('labor')-read('delivery')-(a.isReturn.checked?read('returnLoss'):0)-parts({used}))+' · A receber '+cash(read('price')-read('paid'))
 }
 f.oninput=e=>{
  if([a.who,a.tel].includes(e.target)){
   const s=e.target.value.trim()
   if(e.target===a.who)selectedId=null
   $('matches3').innerHTML=s?db.people.filter(p=>!p.archived).filter(p=>norm(p.name).includes(norm(s))||phone(s)&&phone(p.phone).includes(phone(s))).slice(0,5).map(p=>button('choose',E(p.name)+' · '+E(p.phone),p.id)).join(''):''
  }
  preview()
 }
 f.onclick=e=>{
  const b=e.target.closest('[data-act]');if(!b)return
  const {act,id}=b.dataset
  if(act==='choose'){const p=client(id);selectedId=p.id;a.who.value=p.name;a.tel.value=p.phone;$('matches3').innerHTML=''}
  if(act==='full')a.paid.value=a.price.value
  if(act==='removePhoto'&&confirm('Retirar a foto desta OS?'))photos.splice(+id,1)
  if(act==='remove'){const x=used.find(x=>x.id===+id);x.qty--;used=used.filter(x=>x.qty)}
  if(act==='use'){
   const p=inventory.find(p=>p.id===+$('part3').value)
   if(!p)return alert('Escolha uma peça.')
   if(p.cost==='')return alert('Preencha o custo no estoque antes de usar a peça.')
   const x=used.find(x=>x.id===p.id)
   if((x?.qty||0)>=(o.used.find(x=>x.id===p.id)?.qty||0)+p.qty)return alert('Saldo insuficiente.')
   if(x)x.qty++;else used.push({id:p.id,name:p.name,cost:cents(p.cost)+cents(p.repair||0),qty:1})
  }
  preview()
 }
 preview()
 if(section)f.querySelector('input[name="'+(section==='piece'?'part':'partner')+'"]').scrollIntoView({block:'center'})
}
function profile(){
 const p=client(person)
 if(!p)return 'Cliente indisponível.'
 const jobs=db.jobs.filter(o=>o.client===person).reverse(),sales=db.sales.filter(s=>!s.cancelled&&s.clientId===person)
 const paid=sum(jobs,o=>o.paid)+sum(sales,s=>s.received),due=sum(jobs,o=>o.price-o.paid)+sum(sales,s=>metrics(s).due)
 return '<div class="box3"><strong>'+E(p.name)+'</strong>'+E(p.phone)+' · Desde '+fmt(p.since)+'<p>'+E(p.notes)+'</p><div class="row3">'+wa(p)+button('client','Editar',p.id)+button('delete302',p.archived?'Reativar':'Apagar cliente',p.id,p.archived?'':'danger302')+button('new','＋ Adicionar serviço',p.id,'primary')+'</div></div>'+mCards([['Serviços',jobs.length],['Compras',sales.length],['Pago',cash(paid)],['Pendente',cash(due)]])+'<h3>Histórico e garantias</h3>'+jobs.map(o=>button('read',num(o)+' · '+E(o.device)+' · '+stages[o.stage]+' · '+cash(o.price)+'<small>'+fmt(o.start)+(o.end&&o.days?' · Garantia até '+fmt(plus(o.end,o.days)):'')+'</small>',o.id,'person3')).join('')+sales.map(s=>'<p>'+fmt(s.date)+' · '+E(s.name)+' · '+cash(metrics(s).revenue)+'</p>').join('')
}
function finance(stats){
 const valid=d=>!period||d.startsWith(period)
 const sales=db.sales.filter(s=>!s.cancelled&&valid(s.date)),t=totals(sales)
 const jobs=db.jobs.filter(o=>valid(o.end||o.start)),done=jobs.filter(o=>o.stage===8)
 const expenses=db.expenses.filter(x=>valid(x.date))
 const svc=sum(done,o=>o.price),profit=svc-sum(done,cost),spent=sum(expenses,x=>x.amount)
 const cards=[['Resultado'+(t.missing?' parcial':''),cash((t.profit||0)+profit-spent)],['Lucro de serviços',cash(profit)],['Lucro de produtos',cash(t.profit)],['Despesas gerais',cash(spent)],['Serviços entregues',cash(svc)],['Vendas',cash(t.revenue)],['Recebido',cash(t.revenue-t.due+sum(jobs,o=>o.paid))],['A receber',cash(t.due+sum(jobs,o=>o.price-o.paid))]]
 return '<div class="row3"><input aria-label="Mês" type="month" id="period3" value="'+E(period)+'">'+button('all','Todo o período')+(stats?'':button('expense','＋ Despesa','','primary'))+'</div>'+mCards(cards)+'<small>Lucro de serviços na entrega. Recebimentos e saldos agrupados pela data da venda ou da entrega, ou pela entrada nas OS abertas. '+(t.missing?'Vendas sem custo ficam fora do lucro.':'')+'</small>'+
 (stats?'<h3>Produtos mais vendidos</h3><div class="box3">'+ranking(sales,false)+'</div><h3>Serviços entregues</h3>'+done.map(o=>'<p>'+fmt(o.end)+' · '+E(o.service||o.issue&& !o.quick&&o.issue||o.device)+' · '+cash(o.price-cost(o))+' de lucro</p>').join('')+'<h3>Vendas por divisão</h3>'+mCards(['Gamer','Mobile'].map(k=>[k,cash(totals(sales.filter(s=>s.division===k)).revenue)])):
 '<div class="row3">'+button('go','Vendas','sales')+button('go','Resumo de produtos','summary')+'</div><h3>Serviços e pagamentos</h3>'+jobs.slice().reverse().map(o=>button('read',num(o)+' · '+E(o.device)+'<small>'+E(nameOf(o))+' · '+cash(o.paid)+' recebidos · '+cash(o.price-o.paid)+' pendentes</small>',o.id,'person3')).join('')+'<h3>Despesas gerais</h3>'+expenses.map(x=>button('expense',fmt(x.date)+' · '+E(x.name)+' · '+cash(x.amount),x.id,'person3')).join(''))
}
const layoutKey = 'techplace.layout'
const layouts = {auto:'Automático', iphone:'iPhone', tablet:'Tablet', pc:'PC'}
let preference = 'auto'
try {
 const saved = localStorage.getItem(layoutKey)
 if (Object.hasOwn(layouts, saved)) preference = saved
} catch {}

function applyLayout(){
 const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches
 const shortSide = Math.min(screen.width, screen.height)
 const phone = /iPhone|iPod/.test(navigator.userAgent) || (touch && shortSide < 600)
 const automatic = phone || innerWidth < 600 ? 'iphone' : touch || innerWidth < 940 ? 'tablet' : 'pc'
 const current = preference === 'auto' ? automatic : preference
 document.documentElement.dataset.layout = current
 const status = document.getElementById('layoutStatus')
 if(status) status.textContent = layouts[current] + ' · Neste navegador'
}
applyLayout()
window.addEventListener('resize', applyLayout)
window.addEventListener('storage', event => {
 if(event.key !== layoutKey) return
 preference = Object.hasOwn(layouts,event.newValue) ? event.newValue : 'auto'
 applyLayout()
 const picker = document.getElementById('layoutPicker')
 if(picker) picker.value = preference
})

function layoutPicker(){
 const options = Object.entries(layouts).map(([key,label]) =>
  '<option value="'+key+'" '+(key===preference?'selected':'')+'>'+label+'</option>'
 ).join('')
 return '<label class="settingsRow319 settingsLayout319">'+settingsIcon319('device')+
  '<span class="settingsText319"><strong>Layout</strong><small id="layoutStatus" aria-live="polite">'+
  layouts[document.documentElement.dataset.layout]+' · Neste navegador</small></span>'+
  '<select aria-label="Layout" id="layoutPicker">'+options+'</select></label>'
}
async function loadStock(file){
 if(!file)return
 try{
  const incoming=validateStock(JSON.parse(await file.text()))
  if(incoming.stockSnapshot!=='31/12/2026'||!incoming.items.length||!Array.isArray(incoming.stockReview))throw Error('Use o arquivo de estoque TechPlace. Para backups completos, use Restaurar arquivo.')
  if(db.stockSnapshot===incoming.stockSnapshot)throw Error('Esta lista já foi carregada.')
  if(db.items.length||db.sales.length||db.combos.length||db.jobs.some(o=>o.used.length))throw Error('Já existem cadastros de estoque vinculados a esta base. Use a lista numa instalação com estoque vazio para evitar duplicações.')
  if(!confirm('Carregar estoque de '+incoming.stockSnapshot+'? Suas tarefas, clientes e serviços serão mantidos.'))return
  const data=structuredClone(db)
  data.items=incoming.items
  data.history.push(...incoming.history)
  data.stockSnapshot=incoming.stockSnapshot
  data.stockReview=incoming.stockReview
  for(const task of incoming.tasks){
   if(!data.tasks.some(row=>row.id===task.id||row.text===task.text))data.tasks.push(task)
  }
  await commitLocal(data,'Importação de estoque')
  openPage('home')
 }catch(error){alert(error.message)}
}
root.addEventListener('change',event=>{
 if(event.target.id==='loadStock309'){
  const file=event.target.files[0]
  event.target.value=''
  loadStock(file)
 }
})

function settingsIcon319(kind){
 return '<span class="settingsIcon319" aria-hidden="true">'+glyph(kind)+'</span>'
}
function settingsRow319(action,id,kind,title,hint='',more=true){
 const description=hint?'<small>'+E(hint)+'</small>':''
 return button(action,settingsIcon319(kind)+'<span class="settingsText319"><strong>'+E(title)+'</strong>'+description+'</span>'+
  (more?'<span class="settingsArrow319" aria-hidden="true">›</span>':''),id,'settingsRow319')
}
function settingsGroup319(title,rows){
 return '<section class="settingsGroup319"><h3>'+E(title)+'</h3><div class="settingsList319">'+rows+'</div></section>'
}
const settingsDate319=value=>value?new Date(value).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''
function settings(){
 const last=settingsDate319(events302().exported?.time)
 return '<div class="settings319">'+
 settingsGroup319('Backup',settingsRow319('go','copies302','activity','Backup e restauração',last?'Última exportação · '+last:'Nenhuma exportação neste aparelho'))+
 settingsGroup319('Importação',settingsRow319('proxy','loadStock309','home','Carregar estoque','Para iniciar com um arquivo de estoque')+
  settingsRow319('proxy','kitImport','pending','Importar movimentações','Entradas e saídas pelo arquivo do KITT')+
  '<input hidden type="file" accept=".json,application/json" id="loadStock309">')+
 settingsGroup319('Aparência',layoutPicker())+
 '<small class="settingsFooter319">TechPlace Mania 3.1.9 · Dados locais</small></div>'
}
function backupPanel(){
 const events=events302(),restore=events.restore,exported=events.exported
 const format=value=>settingsDate319(value)||'Sem registro neste aparelho'
 const pending=exported&&db.version>exported.version?db.version-exported.version:0
 const line=(label,value,note='')=>'<div class="settingsRow319 settingsInfo319"><span class="settingsText319"><strong>'+E(label)+'</strong><small>'+E(value)+'</small>'+
  (note?'<small>'+E(note)+'</small>':'')+'</span></div>'
 return '<div class="settings319">'+settingsGroup319('Cópias de segurança',
  settingsRow319('proxy','backup','activity','Efetuar backup completo','Salvar uma cópia em arquivo',false)+
  settingsRow319('proxy','restore','home','Restaurar arquivo','Recuperar dados de um backup',false)+
  settingsRow319('proxy','versions','pending','Histórico de cópias automáticas'))+
 settingsGroup319('Histórico',
  line('Última exportação solicitada',format(exported?.time),pending?pending+' gravações após a exportação':'')+
  line('Última restauração concluída',format(restore?.time),restore?.source||'')+
  (restore?line('Conteúdo restaurado',restore.count,'Cópia de '+format(restore.origin)):'')+
  line('Dados incluídos na cópia',format(db.saved24?.time),summary24(db))+
  line('Aplicativo aberto em',format(opened302)))+
 '<small class="settingsFooter319">O backup inclui os dados de todas as áreas. Guarde o arquivo em local privado. Restaurar substitui os dados atuais e preserva o tema e o layout do aparelho.</small></div>'
}

function paint(){
 const active=sections.includes(view)
 const dashboard=Object.hasOwn(dashTabs,view)||view==='alerts'
 document.documentElement.classList.toggle('ios304',dashboard)
 document.querySelector('meta[name=theme-color]').content=db.theme==='dark'?'#000000':'#f5f6f7'
 document.documentElement.classList.toggle('portal3',active)
 root.hidden= !active
 $('more24').hidden=active
 $('fast242').hidden=active
 $('menu3').hidden=active
 if(!active)return false
 if(dashboard){root.innerHTML=menuPage();if(view==='menu')clock();return true}
 const title={work:'Assistência Técnica',clients:'Clientes',money:'Financeiro',stats:'Relatórios',prefs:'Ajustes',copies302:'Backup',profile:'Ficha do cliente'}
 const start=view==='menu'?'':'<div class="row3 nav3">'+button('go','‹ Menu','menu')+(view==='copies302'?button('go','‹ Ajustes','account'):'')+(view==='profile'?button('go','Clientes','clients'):'')+'<h2>'+title[view]+'</h2></div>'
 root.innerHTML=start+({menu:menuPage,work,clients:()=>'<div class="row3">'+search('Nome ou WhatsApp')+button('client','＋ Cliente','','primary')+button('filter',filter===10?'Ativos':'Arquivados',filter===10?-1:10)+'</div><div class="cards3" id="results3"></div>',profile,money:()=>finance(false),stats:()=>finance(true),prefs:settings,copies302:backupPanel})[view]()
 results()
 return true
}
root.oninput=e=>{if(e.target.id==='find3'){q=e.target.value;if(view==='debts')$('debtResults').innerHTML=debtList();else results()}}
root.onchange=e=>{
 if(e.target.id==='import313'){const file=e.target.files[0];e.target.value='';importDebts313(file);return}
 if(e.target.id==='layoutPicker'){
  preference = e.target.value
  applyLayout()
  try { localStorage.setItem(layoutKey,preference) }
  catch { $('layoutStatus').textContent = 'Ativo só nesta sessão' }
  return
 }
 if(e.target.id==='period3'){period=e.target.value;paint()}}
modal.onclick=e=>{const btn=e.target.closest('[data-act=edit]');if(btn){modal.close();edit(order(btn.dataset.id));return}if(e.target.closest('[data-act="close"]')&&!draft)modal.close()}
root.onclick=async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||writing)return
 const {act,id}=b.dataset
 try{
 if(act==='bench'){openPage('work');tab=+id;paint();rememberPage();return}
 if(act==='go'){if(id===view){if(view==='debts'&&person)history.back();return}
  if(sections.includes(id)){openPage(id);if(id==='stats'){period=today().slice(0,7);paint()}return}
  if(id==='sales')saleFilters.division='Todas'
  if(id==='home'||id==='stockGamer'||id==='stockMobile')return switchDivision(id==='stockMobile'?'Mobile':'Gamer')
  return navigate(id)
 }
 if(act.startsWith('debt'))return await debtAction(act,id)
 if(act==='proxy'){$(id).click();return}
 if(act==='tab'){enterPage();tab=+id;filter=-1;q='';paint();window.scrollTo(0,0);rememberPage();return}
 if(act==='read')return showJob(order(id))
 if(act==='period315'){
  const open=expanded.has(id)
  checklistGroups.find(ids=>ids.includes(id))?.forEach(k=>expanded.delete(k))
  if(!open)expanded.add(id)
  paint()
  root.querySelector('[data-act=period315][data-id="'+id+'"]')?.focus({preventScroll:true})
  if(!open&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('list-'+id)?.animate?.([{opacity:0,transform:'translateY(-10px)',clipPath:'inset(0 0 88% 0)'},{opacity:1,transform:'none',clipPath:'inset(0)'}],{duration:260,easing:'ease-out'})
  return
 }
 if(act==='foldNotes'){
  const section=$('list-'+id)
  if(expanded.has(id))expanded.delete(id)
  else expanded.add(id)
  b.setAttribute('aria-expanded',String(expanded.has(id)))
  section.querySelector('.noteBody').hidden=!expanded.has(id)
  return
 }
 if(act==='pendingDetail')return selectPendingDetail(id)
 if(act==='manageLists'){managing=!managing;paint();return}
 if(act==='newList')return editList()
 if(act==='renameList')return editList(id)
 if(act==='upList'||act==='downList')return await moveList(id,act==='upList'?-1:1)
 if(act==='stockPending316')return addStockPending316()
 if(act==='createShopping316')return await createShopping316()
 if(act==='openShopping316'||act==='backShopping316'){
  enterPage()
  shopping316=act==='openShopping316'
  pendingDetail='techplace'
  paint()
  window.scrollTo(0,0)
  rememberPage()
  return
 }
 if(act==='finishShopping316'){
  const pending=db.tasks.filter(t=>t.list==='fortaleza-shopping'&&!t.done)
  if(!pending.length){shopping316=false;paint();return}
  modal.innerHTML='<h2>Antes de ir embora</h2><p>Ainda falta conferir:</p><ul>'+pending.map(t=>'<li>'+E(db.tasks.find(x=>x.id===t.stockSource)?.text||t.text)+'</li>').join('')+'</ul>'+button('close','Voltar à lista','','primary')
  modal.showModal()
  return
 }
 if(act==='editNote'){
  const task=db.tasks.find(t=>t.id===id)
  const source=task?.stockSource?db.tasks.find(t=>t.id===task.stockSource):task
  if(source&&stockLists.includes(source.list))return addStockPending316(source)
  if(task)return add305(task)
 }
 if(act==='jump305'){
  managing=false
  const target=+id?'shopping':pending305(false).find(t=>checklistIds.includes(t.list))?.list||currentPeriod()
  checklistGroups.find(ids=>ids.includes(target))?.forEach(k=>expanded.delete(k))
  expanded.add(target)
  openPage(checklistIds.includes(target)?'activity':'pending')
  if(target==='shopping')selectPendingDetail('techplace')
  $('list-'+target)?.scrollIntoView({block:'center'})
  return
 }

 if(act==='add305')return add305()
 if(act==='leave305')return leave305()
 if(act==='erase'&&confirm('Excluir este item da lista?'))return saveTasks(t=>{const i=t.findIndex(x=>x.id===id);if(i>=0)t.splice(i,1)})
 if(act==='pop'){const el=$('pop303');el.hidden=!el.hidden;b.setAttribute('aria-expanded',String(!el.hidden));return}
 closePop()
 if(act==='filter'){filter=+id;paint();return}
 if(act==='new')return wizard306(id)
 if(act==='quick')return quick()
 if(act==='profile')return openPage('profile',id)
 if(act==='delete302'){
  const d=structuredClone(db),p=d.people.find(x=>x.id===id)
  if(!p)return
  const linked=d.debts.some(x=>x.client===id)||d.jobs.some(x=>x.client===id)||d.sales.some(x=>x.clientId===id)
  const msg=p.archived?'Reativar o cadastro?':linked?'Este cliente possui histórico. Arquivar o cadastro e preservar as OS, garantias e vendas?':'Apagar o cadastro? As cópias anteriores continuarão no histórico de backups.'
  if(!confirm(p.name+' — '+msg))return
  if(p.archived||linked)p.archived=!p.archived
  else d.people=d.people.filter(x=>x.id!==id)
  await commitLocal(d,'Atualização de clientes')
  return openPage('clients')
 }
 if(act==='client')return editClient(client(id))
 if(act==='edit'||act==='finish')return edit(order(id),act==='finish')
 if(act==='all'){period='';return paint()}
 if(act==='photo'){
  modal.innerHTML=button('close','Fechar')+order(id).photos.map(x=>'<img style="width:100%" src="'+x+'">').join('')
  modal.showModal();return
 }
 if(act==='expense'){
  const x=db.expenses.find(x=>x.id===id)
  return form3('Despesa geral',field('label','Descrição',x?.name,'text',required)+amount('value','Valor',x?.amount)+field('date','Data',x?.date||today(),'date','required'),(d,v)=>{
   const row={id:id||crypto.randomUUID(),name:v.label,date:v.date,amount:cents(v.value)}
   if(id)d.expenses[d.expenses.findIndex(x=>x.id===id)]=row
   else d.expenses.push(row)
  })
 }
 }catch(err){alert(err.message)}
}
$('notifications316').onclick=()=>{if(db&&view!=='alerts')openPage('alerts')}
$('menu3').onclick=()=>openPage('menu')
return {baseline,init,paint,get,openPage,restore:s=>{if(s)({tab,filter,q,person,period,shopping316=false,pendingDetail=''}=s)}}
})()
