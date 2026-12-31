const device=/iPhone|iPod/.test(navigator.userAgent)?'iPhone':/iPad/.test(navigator.userAgent)?'iPad':/Android/.test(navigator.userAgent)?'Android':/Win/.test(navigator.platform)?'Windows':'Computador'
let storage,writing=false
const emptyStock=()=>({schema:15,version:0,items:[],sales:[],history:[],legacy:[],combos:[],imports:[]})
function validateStock(data){
 const fail=()=>{throw Error('Arquivo incompatível ou incompleto. Use um backup JSON do TechPlace Mania 2.2 ou 2.3 ou 2.4 ou 3.0.')}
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
function b64310(bytes){
 let s=''
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(s)
}
function bytes310(s){
 const raw=atob(s),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out
}
async function key310(password,salt){
 const base=await crypto.subtle.importKey('raw',enc310.encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal310(data,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key310(password,salt),enc310.encode(JSON.stringify(data)))
 return {format:'TechPlace-AES256-GCM-1',salt:b64310(salt),iv:b64310(iv),cipher:b64310(new Uint8Array(cipher))}
}
async function unseal310(data,password){
 if(data.format!=='TechPlace-AES256-GCM-1')throw Error('Formato desconhecido.')
 const iv=bytes310(data.iv),salt=bytes310(data.salt)
 if(iv.length!==12||salt.length!==16)throw Error('Arquivo inválido.')
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},await key310(password,salt),bytes310(data.cipher))
 return JSON.parse(new TextDecoder().decode(plain))
}
function vault310(value,source){
 const read=source!==undefined,d=document.createElement('dialog')
 d.style.cssText='width:min(92vw,400px);padding:22px;box-sizing:border-box'
 d.innerHTML='<form style="display:grid;gap:14px"><h2>'+(read?'Abrir backup':'Backup criptografado')+'</h2><small>'+(read?'Informe a senha usada ao criar a cópia.':'Use uma senha longa e única. Guarde-a em um gerenciador de senhas. Sem ela, não há como recuperar esta cópia.')+'</small><label>Senha<input type="password" required autocomplete="'+(read?'current':'new')+'-password" minlength="12" placeholder="Pelo menos 12 caracteres"></label>'+(read?'':'<label>Repita a senha<input type="password" required autocomplete="new-password"></label>')+'<span role="alert"></span><button class="primary" type="submit">'+(read?'Abrir e conferir':'Preparar arquivo')+'</button></form><div hidden></div><button type="button" style="margin-top:14px;width:100%">Cancelar</button>'
 document.body.append(d)
 const [form,output,cancel]=d.children,[first,second]=form.querySelectorAll('input'),msg=form.querySelector('span'),submit=form.querySelector('button')
 cancel.onclick=()=>d.close()
 d.onclose=()=>{form.reset();d.remove()}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled)return
  if(second&&first.value!==second.value){msg.textContent='As senhas estão diferentes.';return}
  submit.disabled=true
  msg.textContent='Aguarde…'
  try{
   if(read){
    const restored=await unseal310(value,first.value)
    if(!d.open)return
    d.close()
    await restoreStock(restored,source)
    return
   }
   const now=new Date(),version=value.version,current=value===db
   const sealed=await seal310({...value,export24:{device,time:now.toISOString()}},first.value)
   if(!d.open)return
   const file=new File([JSON.stringify(sealed)],'TechPlace-'+now.toISOString().slice(0,19).replaceAll(':','-')+'-v'+version+'.json',{type:'application/json'})
   form.reset();form.hidden=true;form.style.display='none'
   output.hidden=false
   output.innerHTML='<p>Arquivo protegido. No iPhone, escolha Salvar em Arquivos e selecione iCloud Drive ou No Meu iPhone.</p><button class="primary">Compartilhar ou salvar</button> <button>Baixar arquivo</button><p role="status"></p>'
   const [share,save]=output.querySelectorAll('button')
   share.hidden=!navigator.canShare?.({files:[file]})
   function logged(){
    output.lastChild.textContent='Confira se o arquivo foi salvo no destino escolhido.'
    if(current){
     const history=[{time:Date.now(),version},...(events302().protectedLog?.entries||[])].slice(0,5)
     record302('protectedLog',{entries:history})
     record302('exported',{version})
     document.querySelector('#reminder310')?.remove()
     if(view==='copies302')mania.paint()
    }
    cancel.textContent='Fechar'
   }
   share.onclick=async()=>{try{await navigator.share({files:[file]});logged()}catch(err){if(err.name!=='AbortError')output.lastChild.textContent='Tente Baixar arquivo.'}}
   save.onclick=()=>{saveFile(file,file.name);logged()}
  }catch(err){
   if(!d.open){alert(err.message);return}
   msg.textContent=read?'Senha incorreta ou arquivo danificado. Nenhum dado foi alterado.':'Não foi possível proteger a cópia. Confira o espaço disponível e a conexão HTTPS.'
   submit.disabled=false
  }
 }
 d.showModal()
}
function remind310(){
 const today=new Date().toDateString(),last=events302()
 if(!db.version||document.hidden||document.querySelector('dialog[open]')||document.querySelector('#reminder310')||[last.protectedLog,last.dismissed310].some(x=>x&&new Date(x.time).toDateString()===today))return
 const note=document.createElement('aside')
 note.id='reminder310'
 note.style.cssText='position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:99999;width:min(94vw,405px);box-sizing:border-box;background:#075936;color:white;padding:10px 14px;border-radius:18px;display:flex;gap:8px;align-items:center;box-shadow:0 3px 14px #0003'
 note.innerHTML='<strong style="flex:1;font-size:14px;color:white">Backup do dia</strong><button>Fazer agora</button><button>Depois</button>'
 note.firstElementChild.nextElementSibling.onclick=()=>{note.remove();mania.openPage('copies302')}
 note.lastChild.onclick=()=>{record302('dismissed310',{});note.remove()}
 document.body.append(note)
 setTimeout(()=>note.remove(),11000)
}
function exportStock(value){vault310(value)}
function plain310(){
 if(!confirm('Este JSON contém seus dados sem senha. Exportar para uso em uma versão antiga?'))return
 const value=db
 const data={...value,export24:{device,time:new Date().toISOString()}}
 const file=new Blob([JSON.stringify(data)],{type:'application/json'})
 if(file.size>128*1024*1024)alert('O arquivo ultrapassa o limite de 128 MB do programa Windows 2.3.')
 saveFile(file,'TechPlace-'+device+'-'+dateTime(new Date()).replaceAll(':','-')+'-v'+value.version+'.json')
 if(value===db){record302('exported',{version:value.version});if(view==='copies302')mania.paint()}
}
function stamp(value){
 const meta=value.export24||value.saved24
 return meta?meta.device+' · '+new Date(meta.time).toLocaleString('pt-BR'):'Origem e data desconhecidas'
}
function summary24(value){
 return (value.jobs||[]).length+' OS · '+(value.people||[]).length+((value.people||[]).length===1?' cliente · ':' clientes · ')+value.items.filter(p=>p.qty&&!p.trashedAt).length+' cadastros ativos · '+value.sales.filter(s=>!s.cancelled).length+' vendas · '+value.items.filter(p=>p.photo).length+' fotos'
}
async function restoreStock(value,source='Histórico local'){
 validateStock(value)
 const older=Date.parse(value.saved24?.time||value.export24?.time)<Date.parse(db.saved24?.time)
 const warning=older?'Atenção, esta cópia é mais antiga.\n':''
 
 if(!confirm(warning+stamp(value)+'\n'+summary24(value)+'\n\nSubstituir todos os dados deste aparelho, inclusive clientes, financeiro e serviços?\nEstoque atual · '+summary24(db)+'\nA versão anterior ficará no histórico local.'))return
 const meta302={source,count:summary24(value),origin:value.export24?.time||value.saved24?.time}
 value.theme=db.theme==='dark'?'dark':'light'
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
  restore.onclick=()=>restoreStock(structuredClone(value)).catch(e=>alert(e.message))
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
 $('welcome24').hidden=!!db.version
 mania.openPage('activity')
 $('backup').textContent='Criar backup criptografado'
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
