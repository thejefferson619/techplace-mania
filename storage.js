const device=/iPhone|iPod/.test(navigator.userAgent)?'iPhone':/iPad/.test(navigator.userAgent)?'iPad':/Android/.test(navigator.userAgent)?'Android':/Win/.test(navigator.platform)?'Windows':'Computador'
let storage,writing=false
const emptyStock=()=>({schema:15,version:0,items:[],sales:[],history:[],legacy:[],combos:[],imports:[]})
function validateStock(data){
 const fail=()=>{throw Error('Arquivo incompatível ou incompleto. Use um backup JSON do TechPlace Mania 2.2 ou 2.3 ou 2.4 ou 3.x.')}
 if(data?.schema!==15||!Array.isArray(data.items)||!Array.isArray(data.history))fail()
 if(data.version?.ok===true)data.version=1
 const integer=x=>Number.isSafeInteger(x)&&x>=0
 if(!integer(data.version))fail()
 for(const k of ['items','history','sales','legacy','combos','imports']){
  data[k]??=[]
  if(!Array.isArray(data[k])||data[k].some(x=>!x||typeof x!=='object'))fail()
 }
 const ids=new Set(), combos=new Set(),sales=new Set(),operations=new Set()
 for(const c of data.combos){
  if(!valid22(c.id)||combos.has(c.id)||!integer(c.paid)||!integer(c.suggested)||!c.suggested||typeof c.name!=='string'||!Number.isFinite(Date.parse(c.date)))fail()
  combos.add(c.id)
 }
 for(const p of data.items){
  if(!integer(p.id)||!p.id||ids.has(p.id)||!integer(p.qty)||typeof p.name!=='string'||!p.name.trim()||![...categories,'PC completo'].includes(p.category)||!statuses.includes(p.status))fail()
  ids.add(p.id)
  if(p.comboId&&(!combos.has(p.comboId)||p.qty>1))fail()
  for(const k of ['cost','price','repair']){
   p[k]??=''
   if(!Number.isFinite(Number(p[k]))||Number(p[k])<0)fail()
  }
  for(const k of ['brand','model','spec','notes','sub','pcGroup','specUrl'])if(p[k]!=null&&typeof p[k]!=='string')fail()
  if(p.target!=null){p.target=Number(p.target);if(!integer(p.target))fail()}
 }
 for(const p of data.items)if(p.pcParts||p.category==='PC completo'){
  if(!Array.isArray(p.pcParts)||!p.pcParts.length||p.qty>1||p.pcParts.some(x=>!ids.has(x.id)||x.id===p.id))fail()
 }
 for(const s of data.sales){
  if(!valid22(s.id)||sales.has(s.id)||!ids.has(s.product)||!Number.isFinite(Date.parse(s.date))||!s.units)fail()
  sales.add(s.id)
  for(const k of ['amount','received','expense','fees','units'])if(!integer(s[k]))fail()
  for(const k of ['cost','repair','suggested'])if(s[k]!=null&&!integer(s[k]))fail()
 }
 for(const b of data.imports){
  if(!valid22(b.lote)||!Array.isArray(b.ids)||!integer(b.version))fail()
  for(const id of b.ids){if(!valid22(id)||operations.has(id))fail();operations.add(id)}
 }
 for(const row of [...data.items,...data.sales]){
  if(row.photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(row.photo))fail()
  if(!row.photo)delete row.photoFile
  delete row.keepPhoto
 }
 return mania.init(data)
}
function readLocal(key){
 return new Promise((resolve,reject)=>{
  const req=storage.transaction('stock').objectStore('stock').get(key)
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
async function commitLocal(next,reason='Edição'){
 if(writing)throw Error('Aguarde a gravação atual.')
 writing=true
 try{
  const expected=db.version
  validateStock(next)
  next.dashboardBase=mania.baseline(reason==='Restauração'?next:db)
  next.version=expected+1
  next.saved24={device,time:new Date().toISOString(),reason}
  await new Promise((resolve,reject)=>{
   const tx=storage.transaction('stock','readwrite'),store=tx.objectStore('stock')
   let conflict=false
   tx.oncomplete=resolve
   tx.onabort=()=>reject(Error(conflict?'Outra janela alterou o estoque. Recarregue a página.':'Falha ao gravar. Confira o espaço disponível no aparelho.'))
   const read=store.get('current')
   read.onsuccess=()=>{
    const previous=read.result
    if((previous?.version??0)!==expected){conflict=true;tx.abort();return}
    try{
     if(previous||expected===0){
      store.put(previous||{...emptyStock(),saved24:{device,time:new Date().toISOString(),reason:'Primeiro acesso'}},expected)
      store.delete(IDBKeyRange.upperBound(expected-5))
     }
     store.put(next,'current')
    }catch{tx.abort()}
   }
  })
  db=next
 }finally{writing=false}
}
async function persist(next){
 await commitLocal(next)
 $('modal').close()
}
function saveFile(blob,name){
 const a=document.createElement('a')
 a.download=name
 a.href=URL.createObjectURL(blob)
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const opened302=Date.now()
function events302(){try{return JSON.parse(localStorage.getItem('tp302.events'))||{}}catch{return {}}}
function record302(k,data){
 try{localStorage.setItem('tp302.events',JSON.stringify({...events302(),[k]:{...data,time:Date.now()}}))}
 catch{alert('Não foi possível salvar o horário neste navegador.')}
}
const enc310=new TextEncoder()
function bytes310(s){
 const raw=atob(s),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out
}
async function key310(password,salt){
 const base=await crypto.subtle.importKey('raw',enc310.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function unseal310(data,password){
 if(data.format!=='TechPlace-AES256-GCM-1')throw Error('Formato desconhecido.')
 const iv=bytes310(data.iv),salt=bytes310(data.salt)
 if(iv.length!==12||salt.length!==16)throw Error('Arquivo inválido.')
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},await key310(password,salt),bytes310(data.cipher))
 return JSON.parse(new TextDecoder().decode(plain))
}
function vault310(value,source){
 const d=document.createElement('dialog')
 d.innerHTML='<form><h2>Backup antigo</h2><label>Senha usada nesta cópia<input type="password" required></label><p role="alert"></p><button class="primary">Abrir</button><button type="button">Cancelar</button></form>'
 document.body.append(d)
 d.onclose=()=>d.remove()
 d.querySelector('[type=button]').onclick=()=>d.close()
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  try{
   const decoded=await unseal310(value,d.querySelector('input').value)
   if(!d.open)return
   d.close();await restoreStock(decoded,source)
  }catch(err){if(d.open)d.querySelector('p').textContent='Senha incorreta ou arquivo danificado.';else alert(err.message)}
 }
 d.showModal()
}
function remind310(){
 const today=new Date().toDateString(),last=events302()
 if(!db.version||document.hidden||document.querySelector('dialog[open]')||document.querySelector('#reminder310')||[last.exported,last.dismissed310].some(x=>x&&new Date(x.time).toDateString()===today))return
 const note=document.createElement('aside')
 note.id='reminder310'
 note.style.cssText='position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:99999;width:min(94vw,405px);box-sizing:border-box;background:#075936;color:white;padding:10px 14px;border-radius:18px;display:flex;gap:8px;align-items:center;box-shadow:0 3px 14px #0003'
 note.innerHTML='<strong style="flex:1;font-size:14px;color:white">Backup do dia</strong><button>Fazer agora</button><button>Depois</button>'
 note.firstElementChild.nextElementSibling.onclick=()=>{note.remove();mania.openPage('copies302')}
 note.lastChild.onclick=()=>{record302('dismissed310',{});note.remove()}
 document.body.append(note)
 setTimeout(()=>note.remove(),11000)
}
const modules315=['items','sales','history','legacy','combos','imports','jobs','people','expenses','tasks','lists','debts']
function counts315(v){
 const parts=(v.debts||[]).flatMap(x=>x.parts)
 return {...Object.fromEntries(modules315.map(k=>[k,v[k]?.length||0])),
 pcs:v.items.filter(p=>p.pcParts).length,parts:parts.length,
 payments:parts.reduce((n,p)=>n+p.paid.length,0),
 photos:[...v.items,...(v.sales||[])].filter(p=>p.photo).length+(v.jobs||[]).reduce((n,j)=>n+j.photos.length,0)}
}
function full315(value){
 const copy=validateStock(structuredClone(value))
 let layout='auto'
 try{layout=localStorage.getItem('techplace.layout')||layout}catch{}
 copy.export24={device,time:new Date().toISOString(),app:'3.1.8',scope:'complete',layout,counts:counts315(copy)}
 return copy
}
async function exportStock(value){
 try{
 if(writing)throw Error('Aguarde terminar a gravação e tente novamente.')
 if(value===db){
  const latest=await readLocal('current')
  if(writing||value!==db||(latest?.version??0)!==value.version)throw Error('Dados alterados. Reabra o aplicativo antes de exportar.')
 }
 const data=full315(value)
 const file=new Blob([JSON.stringify(data)],{type:'application/json'})
 saveFile(file,'TechPlace-Completo-3.1.8-'+data.export24.time.slice(0,19).replaceAll(':','-')+'-v'+value.version+'.json')
 if(value===db){document.querySelector('#reminder310')?.remove();record302('exported',{version:value.version});if(view==='copies302')mania.paint()}
 }catch(e){alert('Backup não gerado. '+e.message)}
}
function stamp(value){
 const meta=value.export24||value.saved24
 return meta?('TechPlace '+(meta.app||'')+' · '+meta.device+' · '+new Date(meta.time).toLocaleString('pt-BR')):'Origem e data desconhecidas'
}
function summary24(value){
 const a=counts315(value)
 return a.items+' cadastros de estoque (inclui '+a.pcs+' PCs) · '+a.combos+' combos · '+a.sales+' vendas · '+a.history+' movimentações · '+a.jobs+' OS · '+a.people+' clientes · '+a.debts+' cobranças · '+a.parts+' parcelas · '+a.payments+' pagamentos de parcelas · '+a.expenses+' despesas · '+a.lists+' listas · '+a.tasks+' tarefas · '+a.photos+' fotos'
}
function check315(value,local){
 const meta=value?.export24
 if(!local&&!meta&&(value?.stockSnapshot||value?.stockReview))throw Error('Arquivo de estoque avulso. Use Carregar estoque do arquivo em Ajustes.')
 if(meta?.scope==='complete'){
  if(modules315.some(k=>!Array.isArray(value[k])))throw Error('Backup incompleto. Nenhum dado foi substituído.')
  if(Object.entries(counts315(value)).some(([k,n])=>meta.counts?.[k]!==n))throw Error('As quantidades divergem do resumo do backup. Confira o arquivo.')
 }
 const absent=modules315.filter(k=>!Array.isArray(value?.[k])&&db[k]?.length)
 validateStock(value)
 return absent.length?'Cópia antiga ou parcial. Áreas ausentes ficarão vazias ou voltarão ao padrão. Confira os totais antes de substituir.\n':''
}
async function restoreStock(value,source='Histórico local',local=false){
 const notice=check315(value,local)
 const older=Date.parse(value.saved24?.time||value.export24?.time)<Date.parse(db.saved24?.time)
 const warning=older?'Atenção, esta cópia é mais antiga.\n':''
 
 if(!confirm(notice+warning+stamp(value)+'\n'+summary24(value)+'\n\nSubstituir todos os dados deste aparelho, inclusive clientes, financeiro e serviços?\nNeste aparelho · '+summary24(db)+'\nA versão anterior ficará no histórico local.'))return
 const meta302={source,count:summary24(value),origin:value.export24?.time||value.saved24?.time}
 value.theme=db.theme
 delete value.export24
 await commitLocal(value,'Restauração')
 record302('restore',meta302)
 location.reload()
}
$('backup').onclick=()=>exportStock(db)
$('restore').onclick=()=>$('archive').click()
$('archive').onchange=async e=>{
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 try{
  const data=JSON.parse(await file.text())
  if(data?.format==='TechPlace-AES256-GCM-1')return vault310(data,file.name)
  if(data.items?.some?.(p=>p.keepPhoto&&!p.photo)&&!confirm('A cópia antiga possui referências a fotos ausentes. Importar mesmo assim?'))return
  await restoreStock(data,file.name)
 }catch(err){alert(err instanceof SyntaxError?'JSON inválido.':err.message)}
}
$('versions').onclick=async()=>{
 const list=$('copies')
 list.replaceChildren()
 for(let i=db.version-1;i>=Math.max(0,db.version-5);i--){
  const value=await readLocal(i)
  if(!value)continue
  const row=document.createElement('section')
  row.className='reportBox'
  row.textContent=stamp(value)+' · '+(value.saved24?.reason||'Original')
  const info=document.createElement('p')
  info.textContent=summary24(value)
  const download=document.createElement('button'),restore=document.createElement('button')
  download.textContent='Exportar'
  download.onclick=()=>exportStock(value)
  restore.textContent='Restaurar'
  restore.onclick=()=>restoreStock(structuredClone(value),'Histórico local',true).catch(e=>alert(e.message))
  row.append(info,download,restore)
  list.append(row)
 }
 if(!list.children.length)list.textContent='As cópias aparecem após as primeiras alterações.'
 $('versionsDialog').showModal()
}
const menu=$('actions')
function showMenu(open){
 menu.hidden=!open
 $('more24').setAttribute('aria-expanded',String(open))
 if(open)menu.scrollTop=0
}
$('more24').onclick=()=>showMenu(menu.hidden)
menu.addEventListener('click',e=>{if(e.target.closest('button'))showMenu(false)})
document.addEventListener('click',e=>{if(!menu.contains(e.target)&&!$('more24').contains(e.target))showMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)})
window.addEventListener('beforeunload',e=>{if(writing){e.preventDefault();e.returnValue=''}})
async function start24(){
 storage=await new Promise((resolve,reject)=>{
  const req=indexedDB.open('TechPlaceMania24',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('stock')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 const state=await readLocal('current')
 db=mania.init(state||emptyStock())
 if(!state){
  const old=localStorage.getItem('techplace_mania_state_v23')
  if(old){
   try{await commitLocal(JSON.parse(old),'Migração 2.3')}
   catch(e){alert('Falha ao migrar. '+e.message)}
  }
 }
 applyTheme()
 render()
 $('more24').disabled=false
 $('notifications316').disabled=false
 $('welcome24').hidden=!!db.version
 mania.openPage('menu')
 $('backup').textContent='Efetuar backup completo'
 setTimeout(remind310,2400)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)remind310()})
}

// Histórico do aplicativo. O Safari também pode assumir o gesto nativo.
const trail = new Map()
let currentPage = 0
let nextPage = 0
let swipe = null
let returning = false
const pageRoot = $('main')
function rememberPage(){
 trail.set(currentPage, {
  portal:mania.get(),view, category, selected, division, search:$('search').value,
  filter:$('filter').selectedIndex, scroll:window.scrollY, list:$('list').scrollTop
 })
}
function enterPage(){
 rememberPage()
 currentPage = ++nextPage
 history.pushState({techplace:currentPage},'')
}
function resetSwipe(){
 swipe=null
 pageRoot.style.transform=''
 pageRoot.style.boxShadow=''
}
function restorePage(id){
 const saved=trail.get(id)
 returning=false
 resetSwipe()
 if(!saved||!db)return
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 showMenu(false)
 currentPage=id
 mania.restore(saved.portal)
 view=saved.view
 division=saved.division
 category=saved.category
 selected=saved.selected
 $('search').value=saved.search
 $('filter').selectedIndex=saved.filter
 render()
 $('list').scrollTop=saved.list
 window.scrollTo(0,saved.scroll)
}
history.replaceState({techplace:0},'')
if('scrollRestoration' in history)history.scrollRestoration='manual'
window.addEventListener('popstate',e=>{
 const id=e.state?.techplace
 if(trail.has(id)){
  rememberPage()
  restorePage(id)
 }
})
window.addEventListener('pageshow',()=>{returning=false;resetSwipe()})
document.addEventListener('touchstart',event=>{
 resetSwipe()
 if(!db||!currentPage||returning||writing||event.touches.length!==1||
    document.querySelector('dialog[open]')||!menu.hidden||
    event.target.closest('input,select,textarea,[contenteditable]'))return
 const point=event.touches[0]
 if(point.clientX>32)return
 swipe={x:point.clientX,y:point.clientY,start:event.timeStamp,drag:false}
},{passive:true})
document.addEventListener('touchmove',event=>{
 if(!swipe)return
 if(event.touches.length!==1||!event.cancelable)return resetSwipe()
 const point=event.touches[0]
 const dx=point.clientX-swipe.x, dy=Math.abs(point.clientY-swipe.y)
 if(!swipe.drag){
  if(Math.max(Math.abs(dx),dy)<7)return
  if(dx<dy*1.4||dx<=0)return resetSwipe()
  swipe.drag=true
 }
 event.preventDefault()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  pageRoot.style.transform='translateX('+Math.max(0,Math.min(dx,innerWidth)*.55)+'px)'
  pageRoot.style.boxShadow='-8px 0 20px #0001'
 }
},{passive:false})
document.addEventListener('touchcancel',resetSwipe)
document.addEventListener('touchend',event=>{
 if(!swipe)return
 const dx=event.changedTouches[0].clientX-swipe.x
 const dy=Math.abs(event.changedTouches[0].clientY-swipe.y)
 const fast=dx>=56&&event.timeStamp-swipe.start<280
 const go=swipe.drag&&dx>1.3*dy&&(dx>=Math.min(innerWidth*.26,130)||fast)
 resetSwipe()
 if(!go||writing||!currentPage||returning)return
 if(event.cancelable)event.preventDefault()
 returning=true
 history.back()
},{passive:false})

const splash307=$('startup307')
const navigation307=performance.getEntriesByType('navigation')[0]
if(navigation307?.type==='navigate'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 splash307.addEventListener('animationend',event=>{
  if(event.target===splash307)splash307.remove()
 })
 splash307.classList.add('play307')
}else{
 splash307.remove()
}
start24().catch(e=>{
 splash307.remove()
 alert('Falha ao abrir o banco local. '+e.message)
})
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
  $('offline24').textContent='Disponível offline neste navegador'
 }).catch(()=>{$('offline24').textContent='Falha ao preparar acesso offline. Reabra com internet.'})
}
