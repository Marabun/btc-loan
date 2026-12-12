import {venues} from './config.js';
import {$,fmt,parse,setText,openModal} from './ui.js';

export function initMarket(change){
const A={ex:'binance',p:null};
let mode='live',status='wait',stamp=null,revision=0,request=null,retryTimer;
function notify(user=false){
  $(A.ex).checked=true;
  updateQuote();
  change({...A,mode,status},user);
}
function updateQuote(){
  const price=A.p!=null?'$'+fmt(A.p,2):status==='error'?'Указать цену':'—';
  setText('amount',price);
  $('price').setAttribute('aria-label','Цена BTC '+price+'. Изменить источник или ввести цену');
  const label={manual:'Вручную',live:'Онлайн',wait:'Загрузка',stale:'Старая цена',error:'Нет связи'}[status];
  setText('feed',label);$('feed').dataset.state=status;
  setText('feedHint',mode==='manual'?'Цена зафиксирована':'Спот · обновление каждые 5 с');
  setText('stamp',stamp?stamp.toLocaleTimeString('ru-RU'):'');
  const bad=status==='error'||status==='stale';
  $('feedError').hidden=!bad;
  if(bad)setText('feedError',status==='stale'?'Курс не обновился. Используется последняя цена '+venues[A.ex].name+' на '+$('stamp').textContent+'. Повторяем запрос.':'Нет котировки '+venues[A.ex].name+'. Можно ввести цену вручную или выбрать другую биржу.');
}
function stopPolling(){
  revision++;
  clearTimeout(retryTimer);request?.abort();request=null;
}
async function refresh(){
  if(mode!=='live'||document.hidden||request)return;
  const token=revision,venue=venues[A.ex],start=Date.now();
  let value;
  for(const url of venue.urls){
    const ac=new AbortController();
    request=ac;
    const timeout=setTimeout(()=>ac.abort(),4200);
    try{
      const data=await fetch(url,{signal:ac.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if(!data.ok)throw Error();
      const quote=venue.quote(await data.json());
      if((typeof quote==='string'||typeof quote==='number')&&Number.isFinite(+quote)&&+quote>=1&&+quote<=1e9){value=+quote;break}
    }catch{}finally{clearTimeout(timeout)}
    if(token!==revision)return;
  }
  if(token!==revision)return;
  request=null;
  if(value){
    status='live';stamp=new Date();A.p=value;
  }else status=A.p?'stale':'error';
  notify();schedule();
  function schedule(){retryTimer=setTimeout(refresh,Math.max(1000,5000-(Date.now()-start)))}
}
function startLive(user=true){
  stopPolling();mode='live';status='wait';stamp=null;A.p=null;
  notify(user);refresh();
}
function manual(){
  const p=parse($('manual'));
  if(!Number.isFinite(p)||p<1||p>1e9){setText('manualError','Введите цену от 1 до 1 000 000 000.');return}
  stopPolling();mode=status='manual';stamp=null;A.p=p;
  $('quoteDialog').close();
  notify(true);
}
function openQuote(){
  $('manual').value=A.p?fmt(A.p,2):'';
  setText('manualError','');
  setText('quoteHint','Спот BTC/USDT · '+venues[A.ex].name+'. Зафиксируйте цену или включите обновление каждые 5 секунд. Введённые суммы сохранятся.');
  openModal('quoteDialog');$('manual').focus();$('manual').select();
}
document.addEventListener('visibilitychange',()=>{
  if(mode!=='live')return;
  if(document.hidden){stopPolling();return}
  if(A.p){status='stale';notify()}
  refresh();
});
document.querySelectorAll('input[name="exchange"]').forEach(el=>{
  el.addEventListener('change',()=>{if(el.checked){A.ex=el.value;startLive()}});
});
$('manual').onkeydown=e=>{if(e.key==='Enter')manual()};
$('goLive').onclick=()=>{$('quoteDialog').close();startLive()};
$('applyPrice').onclick=manual;
$('price').onclick=openQuote;

function activate({ex,manual}){
  if(mode==='live'&&ex===A.ex&&!manual&&(request||A.p)){
    notify();
    return;
  }
  A.ex=ex;
  if(!manual)return startLive(false);
  stopPolling();mode=status='manual';stamp=null;A.p=manual;
  notify();
}
return {activate,openQuote,current:()=>({...A,status,mode})};
}
