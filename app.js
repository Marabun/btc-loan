import {markup} from './views.js';
import {initMarket} from './market.js';
import {initCalculator} from './calculator.js';
import {initScenarios} from './scenarios.js';
import {venues} from './config.js';
import {$,openModal,setText,fmt,exact} from './ui.js';

document.body.insertAdjacentHTML('afterbegin',markup);
const urls={calculator:new URL('./',import.meta.url),scenarios:new URL('scenarios/',import.meta.url)};
const links={calculator:$('navCalculator'),scenarios:$('navScenarios')};
const controllers={};
let current;
const market=initMarket((quote,user)=>controllers[current].onQuote(quote,user));
function view(key){
  if(!controllers[key]){
    controllers[key]=key==='calculator'?initCalculator(transfer):initScenarios(market.openQuote);
  }
  return controllers[key];
}
function route(){
  return location.pathname.startsWith(urls.scenarios.pathname)?'scenarios':'calculator';
}
function display(key,action){
  if(current===key)return;
  document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
  for(const name of Object.keys(links)){
    if(key===name)links[name].setAttribute('aria-current','page');
    else links[name].removeAttribute('aria-current');
  }
  const first=!current;
  current=key;
  $('calculatorPane').hidden=key!=='calculator';
  $('scenarioPane').hidden=key!=='scenarios';
  document.title=links[key].textContent+' · Заём под BTC';
  if(action==='push')history.pushState(null,'',urls[key]);
  market.activate(view(key).source());
  if(!first){
    window.scrollTo(0,0);
    if(document.activeElement!==links[key])links[key].focus({preventScroll:true});
  }
}
function transfer(){
  const {btc,free,own,debt,ex,mc,liq,weight,buy,back,mine,src,manual}=view('calculator').position();
  const error=current==='calculator'&&!market.current().p?'Укажите цену BTC для расчёта.':
    !(btc>0&&debt>0&&own>0)?'Заполните залог, долг и количество вложенных BTC. Для сценариев нужны положительные значения.':
    !(mc>venues[ex].init&&liq>mc&&weight>0)?'Проверьте пороги займа и долю учёта залога на основном экране.':'';
  const lines=[
    ['Биржа',venues[ex].name+' · Flex'],['Цена BTC',src==='manual'?'$'+fmt(manual,2):'Живой курс'],['В залоге',exact(btc)],['На кошельке',exact(free)],
    ['Долг',fmt(debt,2)+' USDT'],['Цель возврата',exact(own)]
  ];
  setText('transferText',error||'Вложенные BTC станут целью возврата. Расчёт начнётся с текущего долга, без будущих процентов и комиссий.');
  $('transferSummary').replaceChildren();
  if(!error)for(const [title,text] of lines){
    const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('b');
    label.textContent=title;value.textContent=text;row.className='detailLine';
    row.append(label,value);$('transferSummary').append(row);
  }
  const notes=[];
  if(!Object.values(mine).every(Boolean))notes.push('Часть значений взята из примера.');
  if(buy>0||back)notes.push('Пробная докупка и перевод в залог останутся в калькуляторе.');
  if(controllers.scenarios?.hasChanges())notes.push('Прежние параметры и свои шаги в сценариях будут заменены.');
  $('transferWarning').hidden=!!error||!notes.length;
  setText('transferWarning',notes.join(' '));
  $('confirmTransfer').hidden=!!error;
  setText('cancelTransfer',error?'Закрыть':'Отмена');
  openModal('transferDialog');
}
$('confirmTransfer').onclick=()=>{
  const active=market.current(),source=controllers.calculator.source();
  const quote=source.manual?{mode:'manual',status:'manual',p:source.manual}:
    active.ex===source.ex&&active.mode==='live'?active:{mode:'live',status:'wait',p:null};
  const scenarios=view('scenarios');
  scenarios.loadPosition(controllers.calculator.position(),quote);
  if(current!=='scenarios')return display('scenarios','push');
  document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
  market.activate(scenarios.source());
  window.scrollTo(0,0);
};
$('importPosition').onclick=transfer;
$('help').onclick=()=>controllers[current].help();
for(const [key,link] of Object.entries(links)){
  link.href=urls[key].href;
  link.onclick=e=>{
    if(e.button||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();display(key,'push');
  };
}
window.addEventListener('popstate',()=>display(route(),'back'));
display(route());
