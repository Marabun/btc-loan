import {markup} from './views.js';
import {initMarket} from './market.js';
import {initCalculator} from './calculator.js';
import {initScenarios} from './scenarios.js';
import {$,setText} from './ui.js';

document.body.insertAdjacentHTML('afterbegin',markup);
const urls={calculator:new URL('./',import.meta.url),scenarios:new URL('scenarios/',import.meta.url)};
const links={calculator:$('navCalculator'),scenarios:$('navScenarios')};
let current;
const calculator=initCalculator();
const scenarios=initScenarios(()=>market.openQuote(),calculator.position,calculator.setFlex);
const controllers={calculator,scenarios};
const market=initMarket((quote,user)=>{
  calculator.onQuote(quote,user);
  if(current==='scenarios')scenarios.onQuote(quote);
});
const base=$('baseFields');
base.addEventListener('input',event=>{
  if(current==='scenarios'&&event.target.id!=='calc-entry')scenarios.update();
});
base.addEventListener('keydown',e=>{
  if(e.target.id!=='calc-entry'||e.key!=='Enter'||e.isComposing)return;
  e.preventDefault();
  controllers[current].finish();
});
function describeSetup(){
  const {btc,debt,own}=calculator.position();
  setText('baseHint',current==='calculator'?'Введите залог и долг. Серые числа — подсказки.':
    btc>0&&debt>0&&!own?'Укажите вложенные BTC или задайте другую цель в разделе «Цель и цены».':
    'Введите залог, долг и вложенные BTC. Серые числа — подсказки.');
}
function clear(){
  calculator.clear();
  scenarios.clear();describeSetup();
  window.scrollTo(0,0);
  $('calc-btc').focus({preventScroll:true});
}
$('calc-clear').onclick=()=>{
  setText('clearCopy','Удалятся суммы в обоих разделах, пробная докупка, свои шаги и цель возврата. Биржа, курс и условия займа сохранятся.');
  $('clearDialog').showModal();
};
$('clearConfirm').onclick=()=>{$('clearDialog').close();clear()};
calculator.watch(empty=>{
  if(empty){
    document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
    scenarios.clear();
  }
  describeSetup();
  market.activate(calculator.source());
});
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
  const main=key==='calculator';
  $(main?'calc-loanForm':'loanForm').prepend(base);
  base.querySelectorAll('input:valid').forEach(el=>el.removeAttribute('aria-invalid'));
  describeSetup();
  calculator.activate(main);
  if(!main)scenarios.activate();
  market.activate(calculator.source());
  if(!first){
    window.scrollTo(0,0);
    if(document.activeElement!==links[key])links[key].focus({preventScroll:true});
  }
}
for(const help of document.querySelectorAll('#help,[data-guide]'))help.onclick=()=>controllers[current].help();
for(const [key,link] of Object.entries(links)){
  link.href=urls[key].href;
  link.onclick=e=>{
    if(e.button||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();display(key,'push');
  };
}
window.addEventListener('popstate',()=>display(route(),'back'));
display(route());
