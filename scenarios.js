import {venues,venueDefaults,defaultCosts,profileKeys,examples} from './config.js';
import {engine,roundBtc,flexFactor} from './engine.js';
import {$,icon,fmt,money,coin,exact,pc,gapText,parse,setText,setHTML,openModal,moveLoanForm} from './ui.js';

export function initScenarios(openQuote,position,setFlex){
const fields={
  c:['В залоге','BTC'],w:['На кошельке','BTC'],d:['Долг','USDT'],n:['Цель возврата','BTC'],
  s:['При падении до','$'],exit:['При выходе по','$'],
  rate:['Средняя годовая','%'],days:['Период прогноза','дн.'],fee:['Расход на сделку','%'],pad:['Запас ниже падения','%'],
  init:['Выдача','%'],m:['Маржин-колл','%'],l:['Ликвидация','%'],weight:['Учёт залога','%']
};
let A={...defaultCosts,ex:'binance',p:null,...venueDefaults('binance')};
const baseInputs={c:'calc-btc',w:'calc-free',d:'calc-debt'};
let setup=true,submitted=false,customPrices=false,customGoal=false,active='base',own=null,model=null;
let status='wait',priceMode=null,refreshLevels=true;
const mobile=matchMedia('(max-width: 860px)');
const isTerm=k=>profileKeys.includes(k);
const inputs=k=>$(baseInputs[k]||'field-'+k);
const fixed=()=>A.product==='fixed';
let fixedProfiles={},flexDraft=null,beforeTerms=null;
const termsDialog=$('termsDialog');
const moneyUS=x=>fmt(x,2)+' USDT';
const interestTitle=()=>fixed()?'Удержат по новым займам':'Будущие проценты';
const rateLabel=()=>fmt(A.rate,4)+' % годовых';
const loanRates={flex:defaultCosts.rate,fixed:defaultCosts.rate};
let forecast=0,term=30;
function formatField(k,value){return fmt(value,['c','w','n'].includes(k)?8:4)}
function syncFields(keys){
  for(const k of keys){
    inputs(k).value=Number.isFinite(A[k])?formatField(k,A[k]):'';
    inputs(k).setCustomValidity('');
    inputs(k).removeAttribute('aria-invalid');
  }
}
function makeFields(){
  for(const [k,[name,unit]] of Object.entries(fields)){
    if(k in baseInputs)continue;
    const label=document.createElement('label');
    label.className='field';
    label.innerHTML='<span>'+name+'</span><span class="value"><input id="field-'+k+'" inputmode="decimal" autocomplete="off" enterkeyhint="done"><small>'+unit+'</small></span>';
    $(isTerm(k)?'thresholdFields':['s','exit'].includes(k)?'testFields':k==='n'?'goalField':['days','rate'].includes(k)?'rateFields':'riskFields').append(label);
    const el=inputs(k);
    if(k==='n')el.placeholder=examples.target;
    else if(k==='s'||k==='exit')el.placeholder='Цена BTC';
    else if(!isTerm(k))el.placeholder=formatField(k,defaultCosts[k]);
    if(k==='days')el.inputMode='numeric';
    el.addEventListener('focus',()=>el.select());
    el.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||e.isComposing)return;
      if(k==='n'&&setup)return start();
      if(el.closest('dialog'))$(el.closest('dialog').id.replace('Dialog','Done')).click();
      else el.blur();
    });
    el.addEventListener('input',()=>{
      if(k==='n')customGoal=true;
      if(k==='s'||k==='exit')customPrices=true;
      A[k]=parse(el,k==='n'?8:4);
      if(isTerm(k)){
        const values=Object.fromEntries(profileKeys.map(t=>[t,A[t]]));
        if(fixed())fixedProfiles[A.ex]=values;
        else flexDraft=values;
      }
      if(k==='rate')loanRates[A.product]=A.rate;
      if(k==='days')forecast=A.days;
      update();
    });
    el.addEventListener('blur',()=>{if(el.value.trim()&&Number.isFinite(A[k])&&el.getAttribute('aria-invalid')!=='true')el.value=formatField(k,A[k])});
  }
}
function priceLevels(){
  refreshLevels=!A.p;
  A.s=A.p?Math.round(A.p*70)/100:null;
  A.exit=A.p?Math.round(A.p*150)/100:null;
  for(const k of ['s','exit'])inputs(k).placeholder=A.p?formatField(k,A[k]):'Цена BTC';
  syncFields(['s','exit']);
}
function resetSteps(){
  active='base';own=null;model=null;customPrices=false;
  $('settings').open=$('testPrices').open=false;
  $('slider').value=50;switchTab('list',false);
  $('draft').replaceChildren();
  priceLevels();
}
function readBase(){
  const pos=position();
  A.c=pos.btc;A.w=pos.free;A.d=pos.debt;
  if(!customGoal&&pos.own!==A.n){
    A.n=pos.own;
    syncFields(['n']);
  }
  $('useOwn').hidden=!customGoal;
  setText('goalHint',customGoal?'Своя цель не меняет вложенные BTC.':'Цель равна количеству вложенных BTC.');
}
$('useOwn').onclick=()=>{
  customGoal=false;
  update();
  inputs('n').focus();
};
function clear(){
  resetSteps();
  refreshLevels=true;
  customGoal=false;A.n=null;
  syncFields(['n']);
  setup=true;submitted=false;
  moveForm();update();
}
function activate(){
  const pos=position();
  if(!fixed()&&pos.ex===A.ex)applyVenue(pos.ex);
  readBase();
  setup=!(A.c>0&&A.d>0&&A.n>0);
  submitted=!setup;
  moveForm();
}
function start(){
  submitted=true;update();
  if(!A.p)return openQuote();
  if(!model)return $('resolve').click();
  setup=false;moveForm();renderVisible();
  window.scrollTo(0,0);
  $('selected').tabIndex=-1;
  $('selected').focus({preventScroll:true});
}
$('start').onclick=start;
function validation(){
  let msg='',termsMsg='';
  const maxima={c:10000,w:10000,n:10000,fee:10,rate:100,days:3650,pad:60,init:100,m:100,l:100,weight:100};
  const badBase=$('baseFields').querySelector('input:invalid:not(#calc-entry)');
  if(badBase)msg=badBase.validationMessage;
  for(const [k,[name]] of Object.entries(fields)){
    const field=k==='n'&&!customGoal?$('calc-own'):inputs(k);
    const v=A[k],isBtc=['c','w','n'].includes(k);
    const low=['w','rate','days','fee','pad'].includes(k)?0:(isBtc?1e-8:0.0001);
    let issue=field.validationMessage;
    if(!issue){
      if(v==null&&['c','d','n'].includes(k))issue={c:'Укажите залог в BTC.',d:'Укажите долг в USDT.',n:'Укажите вложенные BTC или задайте цель возврата.'}[k];
      else if(k==='d'&&v===0)issue='Для сценариев нужен долг больше нуля.';
      else if(!Number.isFinite(v)||v<low||v>(maxima[k]??1e9))issue=name+' — '+(Number.isFinite(maxima[k])?'от '+fmt(low,8)+' до '+fmt(maxima[k]):'нужно положительное число')+'.';
      else if(k==='days'&&!Number.isInteger(v))issue='Укажите целое число дней для прогноза.';
      else if(isBtc&&roundBtc(v)!==v)issue='В BTC допустимо до 8 знаков после запятой.';
      else if(!isBtc&&Math.round(v*1e4)/1e4!==v)issue=name+' — до 4 знаков после запятой.';
    }
    const terms=termsDialog.contains(field);
    field.setAttribute('aria-invalid',String(!!issue&&(terms||submitted||!field.validity.valid)));
    if(k==='n'&&$(customGoal?'calc-own':'field-n').validity.valid)$(customGoal?'calc-own':'field-n').removeAttribute('aria-invalid');
    if(terms){if(!termsMsg)termsMsg=issue}
    else if(!msg)msg=issue;
  }
  if(!termsMsg&&!(A.init<A.m&&A.m<A.l)){termsMsg='Порог выдачи должен быть ниже маржин-колла, а маржин-колл ниже ликвидации.';inputs('m').setAttribute('aria-invalid','true')}
  if(!msg&&A.p&&A.s>=A.p){msg='Цена падения должна быть ниже курса '+money(A.p)+'.';inputs('s').setAttribute('aria-invalid','true')}
  return {msg,termsMsg,badBase};
}
function applyVenue(key){
  A.ex=key;
  const defaults=venueDefaults(key,A.product);
  for(const k of profileKeys)inputs(k).placeholder=formatField(k,defaults[k]);
  const profile=fixed()?fixedProfiles[key]:(flexDraft||position().flex);
  Object.assign(A,profile||defaults);
  const terms=venues[key].fixed.terms;
  if(!terms.includes(term))term=30;
  A.days=fixed()?term:forecast;
  A.rate=loanRates[A.product];
  syncFields([...profileKeys,'days','rate']);
  $('loanType').value=A.product;
  $('termField').hidden=!fixed();
  inputs('days').closest('label').hidden=fixed();
  inputs('rate').closest('label').firstElementChild.textContent=fixed()?'Ставка в год':'Средняя годовая';
  $('fixedTerm').replaceChildren(...terms.map(d=>new Option(d+' дн.',String(d))));
  $('fixedTerm').value=String(term);
  const unit=key==='bybit'?'каждый час':'каждую минуту';
  setText('typeHint',fixed()?'Ставку задайте по заявке. Проценты за весь срок удерживаются при выдаче. Введите долг к погашению.':
    'Ставка меняется '+unit+'. Для прогноза задайте среднюю ставку. Ноль дней означает расчёт на сегодня.');
  $('termsHint').textContent=(fixed()?'':'Пороги Flex общие для обоих разделов. ')+(key==='bybit'?'Укажите весь залог в BTC и общий долг по криптозаймам. При стандартных условиях Bybit с 93 % LTV возможна отсрочка до 24 часов.':fixed()?'Минимум для новой заявки Binance — 50 000 USDT. Срок и доступность уточните по предложению биржи.':'Пороги Binance Flexible Loan. Проверьте ставку и лимиты своего займа.');
}
function periodText(d){
  if(fixed())return 'На '+d+' дн.';
  return ({0:'Сейчас',365:'Через год',730:'Через 2 года',1095:'Через 3 года',1825:'Через 5 лет'})[d]||'Через '+fmt(d)+' дн.';
}
function setPeriod(d){
  if(fixed()){term=d;$('fixedTerm').value=String(d)}
  else forecast=d;
  A.days=d;syncFields(['days']);update();
}
function openTerms(custom=false){
  beforeTerms={product:A.product,fee:A.fee,pad:A.pad,forecast,term,rates:{...loanRates},fixed:{...fixedProfiles}};
  openModal(termsDialog);
  if(model)renderEstimate();else update();
  const target=custom?inputs('days'):$('loanType');
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest'});
}
function focusField(el){
  if(!el)return;
  if($('termsDialog').contains(el)){
    if(!termsDialog.open)openTerms();
  }else if(!setup&&mobile.matches&&!$('loanDialog').open)openModal($('loanDialog'));
  const details=el.closest('details');
  if(details)details.open=true;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
}
function renderTerms(){
  const label=fixed()?'Фикс. · '+A.days+' дн.':'Flex · бессрочно';
  const defaults=venueDefaults(A.ex,A.product);
  const custom=profileKeys.some(k=>A[k]!==defaults[k]);
  setText('termsTitle','Пороги '+venues[A.ex].name+(custom?' · изменены':''));
  $('defaults').hidden=!custom;
  setText('startRate',label+' · '+rateLabel()+(!fixed()&&A.days?' · '+periodText(A.days).toLowerCase():''));
  setText('checkLevels',(customGoal?'Своя цель '+exact(A.n)+' · ':'')+(A.s&&A.exit?'Падение '+money(A.s)+' · выход '+money(A.exit):'Укажите цены падения и выхода'));
  setText('rateSummary',(fixed()?'Фикс.':'Flex')+' · '+rateLabel());
  $('editTerms').setAttribute('aria-label',label+' · '+rateLabel()+'. Изменить условия займа');
  const select=$('period');
  select.setAttribute('aria-label',fixed()?'Срок фиксированного займа':'Период прогноза');
  const periods=fixed()?venues[A.ex].fixed.terms:[0,7,30,90,180,365,730,1095,1825];
  const values=periods.includes(A.days)||!Number.isInteger(A.days)?periods:[...periods,A.days].sort((a,b)=>a-b);
  const key=A.product+values.join('-');
  if(select.dataset.options!==key){
    select.replaceChildren(...values.map(d=>new Option(periodText(d),String(d))));
    if(!fixed())select.add(new Option('Свой период…','other'));
    select.dataset.options=key;
  }
  if(select.value!==String(A.days))select.value=String(A.days);
}
function renderEstimate(){
  const base=model.paths[0];
  const cost=d=>moneyUS(A.d*(flexFactor(A.rate,d,venues[A.ex].periods)-1));
  const upfront=A.d*model.prepaid;
  const below=fixed()&&A.d<model.market.loanMin;
  setHTML('estimate',fixed()?'<small>При выдаче '+moneyUS(A.d)+'</small>'+
    detailLine('Удержат сразу',moneyUS(upfront))+detailLine('На руки',moneyUS(A.d-upfront))+
    (below?'<p class="hint warn">Сумма ниже минимума новой заявки Binance в 50 000 USDT.</p>':''):
    A.days?'<small>По текущему долгу без докупок</small>'+detailLine('Проценты за '+fmt(A.days)+' дн.',moneyUS(base.interest))+detailLine('К погашению',moneyUS(base.D)):
    '<small>Прогноз процентов по текущему долгу</small>'+detailLine('За 30 дней',cost(30))+detailLine('За год',cost(365)));
  $('estimate').hidden=false;
}
$('startTerms').onclick=$('editTerms').onclick=()=>openTerms();
$('period').onchange=e=>{
  if(e.target.value==='other'){e.target.value=String(A.days);openTerms(true)}
  else setPeriod(Number(e.target.value));
};
$('fixedTerm').onchange=e=>setPeriod(Number(e.target.value));
$('loanType').onchange=e=>{
  A.product=e.target.value;
  applyVenue(A.ex);update();
};
$('defaults').onclick=()=>{
  if(fixed())delete fixedProfiles[A.ex];
  else flexDraft=venueDefaults(A.ex,'flex');
  applyVenue(A.ex);update();
  $('settings').querySelector('summary').focus();
};
function cancelTerms(){
  if(!beforeTerms)return;
  const {product,fee,pad,rates,fixed:profiles,forecast:days,term:duration}=beforeTerms;
  Object.assign(A,{product,fee,pad});
  Object.assign(loanRates,rates);
  fixedProfiles=profiles;forecast=days;term=duration;
  beforeTerms=flexDraft=null;
  applyVenue(A.ex);syncFields(['fee','pad']);
  update();
}
termsDialog.addEventListener('close',cancelTerms);
function moveForm(){
  $('scenarioPane').classList.toggle('setup',setup);
  const compact=mobile.matches&&!setup;
  moveLoanForm($('loanForm'),$('dock'),$('loanSlot'),$('loanDialog'),$('openLoan'),compact);
  if(compact)$('loanDone').before($('inputError'));
  else $('loanNow').before($('inputError'));
}
mobile.addEventListener('change',moveForm);
$('openLoan').onclick=()=>openModal($('loanDialog'));
$('metrics').onclick=e=>{
  const target=e.target.closest('button[data-edit]');
  if(target)focusField(inputs(target.dataset.edit));
};
for(const id of ['loan','terms'])$(id+'Done').onclick=()=>{
  const dialog=$(id+'Dialog');
  const bad=dialog.querySelector('[aria-invalid=true]');
  if(bad)return focusField(bad);
  if(dialog===termsDialog){
    if(!fixed()&&flexDraft)setFlex(flexDraft);
    beforeTerms=flexDraft=null;
  }
  dialog.close();
};
function update(){
  readBase();
  const noQuote=!A.p;
  const {msg,termsMsg,badBase}=validation();
  const issue=msg||termsMsg;
  setText('inputError',issue);$('inputError').hidden=!issue||(!submitted&&!badBase)||noQuote;
  setText('termsError',termsMsg);$('termsError').hidden=!termsMsg;
  renderTerms();
  $('blank').hidden=!(issue||noQuote);
  $('results').hidden=!!issue||noQuote;
  if(issue||noQuote){
    model=null;$('estimate').hidden=true;
    if($('editDialog').open)previewDraft();
    setText('blankTitle',issue?'Проверьте позицию':status==='error'?'Нет связи с биржей':'Получаем курс BTC');
    setText('blankCopy',issue||'Можно задать цену вручную или выбрать другую биржу.');
    setText('resolve',issue?'Исправить':'Указать цену');
    setText('loanSummary',issue||'Нет цены для расчёта');
    setHTML('loanNow','');setText('miniRisk','');
    if($('compareDialog').open)$('compareDialog').close();
    return;
  }
  if(setup&&!submitted&&!termsDialog.open){model=null;return}
  model=engine(A);
  if(own)model.paths.push(model.simulate('own','Свой сценарий',own,'Учитываются только введённые покупки и переводы. Недостающий залог не добавляется автоматически.'));
  if($('editDialog').open)previewDraft();
  if(!model.paths.some(t=>t.id===active))active='base';
  if(termsDialog.open)renderEstimate();
  if(!setup)renderVisible();
}
function renderVisible(){
  renderNow();renderResult();renderTab();
  if($('compareDialog').open)renderCompare();
}
function renderTab(){
  if(!model||setup)return;
  if(!$('list').hidden)renderChoices();
  if(!$('steps').hidden)renderSteps();
  if(!$('pledge').hidden){
    renderPledge();
    if(variants.open)renderAmounts();
  }
}
$('resolve').onclick=()=>{
  if(!A.p)return openQuote();
  focusField($('loanForm').querySelector('[aria-invalid=true]')||$('termsDialog').querySelector('[aria-invalid=true]'));
};
const selected=()=>model.paths.find(v=>v.id===active);
const riskClass=v=>v.fail?'missing':v.status==='liq'?'danger':v.status==='ok'?'safe':'warn';
const riskWord=v=>v.fail?'Недоступно':v.status==='liq'?'Ликвидация':v.status==='grace'?'Отсрочка Bybit':v.status==='mc'?'Маржин-колл':v.status==='near'?'Малый запас':'Без маржин-колла';
const planResult=v=>v.over?'Ещё '+exact(v.planNeed):'Залога хватает';
const planWarning=v=>v.planNeed>v.free?'На кошельке только '+exact(v.free)+'.':
  (v.C+v.planNeed)*v.price>model.market.pledgeMax?'С этим переводом будет превышен лимит залога.':'';
function planLine(v){
  const warning=v.over&&planWarning(v);
  return detailLine('Для планки '+money(v.limit),planResult(v),v.over?'warn':'safe')+
    (warning?'<small class="danger">'+warning+'</small>':'');
}
const stressLine=v=>detailLine('При возврате к '+money(A.s),riskWord(v),riskClass(v));
const repeatNote=v=>v.multi?'<small class="warn">Нужны повторные займы по одной цене.</small>':'';
const detailLine=(key,value,cl='')=>'<div class="detailLine"><span>'+key+'</span><b class="'+cl+'">'+value+'</b></div>';
const val=(name,value)=>'<div><small>'+name+'</small><b>'+value+'</b></div>';
const note=(s,cl='warn')=>'<div class="notice '+cl+'">'+icon(cl==='safe'?'safe':'warn')+'<span>'+s+'</span></div>';
const actions=n=>n===1?'1 шаг':n>=2&&n<=4?n+' шага':n+' шагов';
function renderNow(){
  const v=model.now;
  const headline=gapText(v.gap);
  setText('loanSummary',coin(A.c)+' в залоге · долг '+fmt(A.d,2)+' USDT');
  const warning=A.p<=v.liq?'Зона ликвидации':A.p<=v.grace?'Отсрочка Bybit':v.gap<=0?'Порог маржин-колла пройден':'';
  setText('miniRisk',(warning||'До маржин-колла '+headline)+' · LTV '+pc(v.ltv));
  $('miniRisk').className='miniRisk '+(v.gap<=0?'danger':'');
  const more=v.grace?detailLine('Отсрочка Bybit',money(v.grace)):'';
  const need=model.need>0?note('До докупок для исходной планки '+money(model.cap)+(!fixed()&&A.days?' с процентами':'')+' нужно ещё '+exact(model.need)+' залога.'+(model.need>A.w?' На кошельке недостаточно BTC.':'')):'';
  setHTML('loanNow','<div class="sectionLabel">Риск сейчас</div>'+
    detailLine('Текущий LTV',pc(v.ltv))+detailLine('До маржин-колла',warning||headline,warning?'danger':'')+
    detailLine('Маржин-колл',money(v.mc))+more+detailLine('Ликвидация',money(v.liq))+need);
}
const editValue=(k,value)=>'<button class="editValue" data-edit="'+k+'" aria-label="Изменить значение «'+fields[k][0]+'» '+value+'">'+value+'</button>';
function riskScale(v){
  const high=Math.max(v.price,A.s,v.mc),low=Math.max(0,Math.min(v.liq,A.s,v.price));
  const pad=Math.max(1,(high-low)*.13),origin=Math.max(0,low-pad),end=high+pad;
  const scale=x=>((x-origin)/(end-origin)*100).toFixed(3)+'%';
  let tone=riskClass(v);
  const plan=v.customLimit||v.id==='own'?'<div class="stress planResult '+(v.over?'warn':'safe')+'">'+
    icon(v.over?'warn':'check')+'<span>Планка '+money(v.limit)+'</span><b>'+planResult(v)+'</b></div>':'';
  return '<div class="riskBox">'+
   plan+
   '<div class="stress '+tone+'">'+icon(tone==='safe'?'safe':'warn')+'<span>При падении до '+editValue('s',money(A.s))+'</span><b>'+riskWord(v)+'</b></div>'+
   '<div class="track" aria-hidden="true" style="--liq:'+scale(v.liq)+';--mc:'+scale(v.mc)+';--price:'+scale(v.price)+';--stress:'+scale(A.s)+'"><i class="marker"></i><i class="spot"></i></div>'+
   '<div class="riskLegend"><span><i class="low"></i>Ликвидация<b>'+money(v.liq)+'</b></span><span><i class="mid"></i>Маржин-колл<b>'+money(v.mc)+'</b></span><span><i class="high"></i>'+(v.rows.length?'Курс шага':'Курс BTC')+'<b>'+money(v.price)+'</b></span></div></div>';
}
const netAt=(v,price)=>price<=v.liq?'Ликвидация':price<=v.grace?'Отсрочка Bybit':coin(v.T-v.D/price/(1-A.fee/100));
function renderResult(){
  const v=selected(),idx=model.paths.indexOf(v);
  setText('selected',v.name);
  setText('counter','Сценарий '+(idx+1)+' из '+model.paths.length);
  setText('stepsText',v.rows.length&&!v.fail?actions(v.rows.length):'Подробнее');
  if(v.fail){
    setHTML('metrics','<div class="noResult">'+icon('warn')+'<strong>Сценарий недоступен</strong><p>'+v.errors.join(' ')+'</p></div>');
    return;
  }
  const diff=v.out-A.n;
  const enough=diff>=-0.000000005;
  const liveExit=A.exit>v.liq;
  const previous=model.paths[0].be;
  const change=Number.isFinite(previous)&&Number.isFinite(v.be)&&Math.abs(previous-v.be)>=1?
     (previous>v.be?'На '+money(previous-v.be)+' ниже':'На '+money(v.be-previous)+' выше')+', чем без изменений':'';
  const target=Number.isFinite(v.be)?money(v.be):'Нет';
  const desc=liveExit?(A.exit<=v.grace?'Отсрочка Bybit':A.exit<=v.mc?'Маржин-колл на выходе':Math.abs(diff)<.000000005?'Цель достигнута':(enough?'+':'−')+coin(Math.abs(diff))+' к цели'):'До выхода возможна ликвидация';
  const summary='<div class="keyMetrics"><div><small>Остаток при '+editValue('exit',money(A.exit))+'</small><strong>'+(liveExit?fmt(v.out,5)+' <em>BTC</em>':'—')+'</strong><span class="'+(enough&&A.exit>v.mc?'safe':'warn')+'">'+desc+'</span></div>'+
   '<div><small>'+(customGoal?'Своя цель ':'Возврат ')+editValue('n',coin(A.n))+'</small><strong>'+target+'</strong><span>'+(Number.isFinite(v.be)?change||'Цена безубытка в BTC':'Не хватает монет до цели')+'</span></div></div>';
  const missed=v.rows.findIndex(t=>t.over);
  const warning=v.errors[0]||(v.over&&planWarning(v))||
    (missed>=0&&missed<v.rows.length-1?'На шаге '+(missed+1)+' превышена планка маржин-колла.':
      v.status==='grace'?'LTV от 93 % может привести к отложенной ликвидации.':
      v.over&&!v.customLimit&&v.id!=='own'?'Маржин-колл выше заданной планки.':'');
  const notice=warning?'<p class="riskFoot">'+warning+'</p>':'';
  const cost=v.interest>0?'<div class="forecastCost">'+interestTitle()+' <b>'+moneyUS(v.interest)+'</b></div>':'';
  const editing=document.activeElement?.dataset.edit;
  setHTML('metrics',summary+cost+riskScale(v)+notice);
  if(editing)$('metrics').querySelector('[data-edit="'+editing+'"]')?.focus({preventScroll:true});
}
function choose(id,focus=false){
  if(!model)return;
  if(id!==active){
    const choices=$('choices');
    choices.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
    choices.querySelector('[data-key="'+id+'"]')?.setAttribute('aria-pressed','true');
    active=id;renderResult();
    if(!$('steps').hidden)renderSteps();
  }
  if(focus){
    if($('result').getBoundingClientRect().top<0)$('result').scrollIntoView({block:'start'});
    $('selected').setAttribute('tabindex','-1');$('selected').focus({preventScroll:true});
  }
}
function cycle(direction){
  if(!model)return;
  const idx=model.paths.indexOf(selected()),count=model.paths.length;
  choose(model.paths[(idx+direction+count)%count].id);
}
$('prev').onclick=()=>cycle(-1);
$('next').onclick=()=>cycle(1);
function pathGlyph(v){
  const prices=[A.p];
  for(const [price,,,,afterDip] of v.steps){
    if(afterDip)prices.push(A.s);
    prices.push(price);
  }
  if(prices.length<2)prices.push(A.p);
  const x=i=>3+i*42/(prices.length-1);
  const y=p=>Math.max(4,Math.min(28,16-36*(p/A.p-1)));
  const points=prices.map((p,i)=>x(i).toFixed(2)+','+y(p).toFixed(2)).join(' ');
  return '<svg class="pathGlyph" viewBox="0 0 48 32" aria-hidden="true"><polyline points="'+points+'"/>'+prices.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p)+'" r="2"/>').join('')+'</svg>';
}
const smallScreen=matchMedia('(max-width:620px)');
smallScreen.addEventListener('change',()=>{
  if(!smallScreen.matches&&model&&!$('list').hidden&&!$('scenarioPane').hidden)renderChoices();
});
function renderChoices(){
  setText('riskAt','Риск при '+money(A.s));
  const host=$('choices'),ids=model.paths.map(t=>t.id).join('-');
  if(host.dataset.ids!==ids){
    host.innerHTML=model.paths.map(v=>'<button class="choice" data-key="'+v.id+'"><span class="glyph"></span><span class="rowLabel"><b>'+v.name+'</b><small></small></span><span class="rowValue"><b></b><small></small></span><span class="radio">'+icon('check')+'</span></button>').join('');
    host.dataset.ids=ids;
  }
  [...host.children].forEach((el,i)=>{
    const v=model.paths[i];
    el.setAttribute('aria-pressed',String(active===v.id));
    const label=v.fail?'Проверить условия':v.rows.some(t=>t.underMin)?'Ниже минимума':v.breach?'Планка превышена':v.errors.length?'Проверить шаги':(v.buy?'+'+coin(v.buy):'Без покупки')+(v.steps.length?' · '+actions(v.steps.length):'');
    el.querySelector('.rowLabel small').textContent=label;
    el.querySelector('.rowValue b').textContent=v.fail?'—':money(v.be);
    const statusEl=el.querySelector('.rowValue small');
    statusEl.textContent=riskWord(v);statusEl.className=riskClass(v);
    if(!smallScreen.matches)setHTML(el.querySelector('.glyph'),pathGlyph(v));
  });
}
$('choices').onclick=e=>{const el=e.target.closest('button[data-key]');if(el)choose(el.dataset.key,true)};
function renderSteps(){
  const v=selected();
  setText('stepName',v.name);
  const dip=v.steps.some(step=>step[4])?' Перед отскоком проверяется падение до '+money(A.s)+'.':'';
  setText('stepNote',v.desc+dip);
  const errors=v.errors.slice();
  if(!v.fail){
    if(v.status==='liq')errors.push('При падении до '+money(A.s)+' возможна ликвидация до достижения цели.');
    if(v.need>1e-10&&(!v.rows.length||v.limit!==model.cap))errors.push('Для исходной планки '+money(model.cap)+' нужно ещё '+exact(v.need)+' залога.'+(v.need>v.free?' На кошельке только '+exact(v.free)+'.':''));
    if(v.rows.some(t=>t.P>=t.be))errors.push('На одном из уровней цель уже достигнута. Проверьте необходимость следующего шага.');
  }
  const summary=v.fail?'':'<div class="facts">'+val('Всего докупить',exact(v.buy))+val('Из кошелька',exact(v.trans))+val('В залоге',exact(v.C))+val('Свободно',exact(v.free))+val('К погашению',fmt(v.D,2)+' USDT')+val('При '+money(A.s),netAt(v,A.s))+'</div>'+
    (v.grace?detailLine('Отсрочка Bybit',money(v.grace)):'');
  const cards=v.rows.map((v,i)=>'<div class="step"><div class="sectionHead"><h3><span class="number">'+(i+1)+'</span>'+money(v.P)+'</h3><b class="buy">'+(v.q?'+'+exact(v.q):'Без покупки')+'</b></div>'+
    (v.afterDip?detailLine('Перед шагом падение до',money(A.s)):'')+
    detailLine('Перевести в залог',exact(v.move))+detailLine('Новый заём',moneyUS(v.borrowed))+
    (fixed()&&v.q?detailLine('Удержат сразу',moneyUS(v.borrowed*model.prepaid))+detailLine('На руки',moneyUS(v.borrowed*(1-model.prepaid))):'')+
    detailLine('К погашению',fmt(v.D,2)+' USDT')+detailLine('Цена возврата',money(v.be))+
    repeatNote(v)+
    '<div class="stepRisk">'+detailLine('Маржин-колл',money(v.mc)+' · '+(v.gap>0?'запас ':'')+gapText(v.gap))+
    planLine(v)+stressLine(v)+'</div></div>').join('');
  setHTML('stepsInfo',summary+(errors.length?note(errors.join(' ')):'')+cards);
}
function renderPledge(){
  if(!model)return;
  const fraction=+$('slider').value,p=A.p;
  const moved=roundBtc(A.w*fraction/100);
  const {rm:limit,stats:v,blocked,ok:ready}=model.pledge(moved);
  $('slider').style.setProperty('--pos',fraction+'%');
  $('slider').disabled=!A.w;
  setText('pledgeNote','От исходной позиции по '+money(p)+'. Исходная планка маржин-колла '+money(model.cap)+'.');
  setText('quantity',exact(moved));setText('free','Останется '+coin(A.w-moved));
  $('slider').setAttribute('aria-valuetext',fraction+' %, '+exact(moved));
  $('ticks').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.pct===fraction)));
  let status;
  if(blocked)status=note(p<=model.now.liq?'Исходная позиция уже в зоне ликвидации. Проверьте заём на бирже.':'Превышен принятый лимит обеспечения.');
  else if(!ready)status=note('Для заданного запаса не хватает '+exact(roundBtc(model.need-moved))+' залога.');
  else if(!v.buy)status=note('Залога хватает для планки. Докупка с заданным запасом недоступна.');
  else if(limit.belowMin)status=note('Только расчёт. При заданном запасе нет возможности оформить минимальный заём Binance на 50 000 USDT.');
  else status=note('Расчётный предел с запасом — '+exact(v.buy)+(v.buy>limit.one?' в несколько займов.':' за один заём.'),'safe');
  setHTML('limits',status+detailLine('Разово без учёта запаса',blocked?'—':exact(Math.floor(limit.one*10000)/10000))+
    detailLine('Максимум с запасом',ready?exact(v.buy):'—')+detailLine('К погашению',ready?fmt(v.D,2)+' USDT':'—')+
    detailLine('Цена возврата',ready?money(v.be):'—')+detailLine('Остаток при '+money(A.s),ready?netAt(v,A.s):'—')+
    '<p class="hint">Лимиты округлены вниз до 0,0001 BTC. Изменение цены и ставок влияет на объём.</p>');
}
const variants=$('amounts').closest('details');
variants.addEventListener('toggle',()=>{
  if(variants.open&&model)renderAmounts();
});
function renderAmounts(){
  setHTML('amounts',model.sizes().map(({a,rm,stats:t,ok,blocked})=>blocked?detailLine('В залог '+exact(a),'Недоступно'):'<div class="amountRow">'+detailLine('В залог '+exact(a),ok?money(t.be):'Мало залога')+
    (ok&&rm.belowMin?'<small>Ниже минимума Binance</small>':'')+
    '<small>Свободно '+coin(t.free)+' · Разово '+exact(Math.floor(rm.one*1e4)/1e4)+'</small>'+
    (ok?'<small>Купить до '+exact(t.buy)+' · Долг '+fmt(t.D)+' USDT</small><small>При '+money(A.s)+' останется '+netAt(t,A.s)+'</small>':'')+'</div>').join(''));
}
$('slider').oninput=renderPledge;
$('ticks').innerHTML=[0,25,50,75,100].map(t=>'<button data-pct="'+t+'">'+t+' %</button>').join('');
$('ticks').onclick=e=>{const t=e.target.closest('button');if(t){$('slider').value=t.dataset.pct;renderPledge()}};
function switchTab(id,scroll){
  for(const name of ['list','steps','pledge']){
    $(name).hidden=name!==id;
    const tab=$('tab-'+name);
    tab.tabIndex=name===id?0:-1;tab.setAttribute('aria-selected',String(name===id));
  }
  renderTab();
  if(scroll){
    $('explore').scrollIntoView({block:'start'});
    $('tab-'+id).focus({preventScroll:true});
  }
}
const tabs=[...document.querySelectorAll('[role=tab]')];
tabs.forEach((tab,i)=>{
  tab.onclick=()=>switchTab(tab.getAttribute('aria-controls'),false);
  tab.onkeydown=e=>{
    const idx=({ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2})[e.key];
    if(idx!=null){e.preventDefault();tabs[idx].focus();tabs[idx].click()}
  };
});
$('toSteps').onclick=()=>switchTab('steps',true);
function renderCompare(){
  if(!model)return;
  const pair=['pickA','pickB'].map(id=>model.paths.find(v=>v.id===$(id).value));
  if(!pair.every(Boolean))return;
  setText('nameA',pair[0].name);setText('nameB',pair[1].name);
  const row=(title,get,accent=false)=>'<div class="compareRow'+(accent?' highlight':'')+'"><small>'+title+'</small><div class="dual">'+pair.map(v=>'<b>'+(v.fail?'—':get(v))+'</b>').join('')+'</div></div>';
  const labels=pair.map(v=>'<span class="'+riskClass(v)+'">'+riskWord(v)+'</span>').join('');
  const warning=pair.some(v=>v.fail||v.status==='liq')?note('Цены возврата предполагают погашение до ликвидации. Недоступные варианты не рассчитываются.'):'';
  const minNote=pair.some(v=>v.rows.some(t=>t.underMin))?note('В сравнении есть шаги ниже минимального займа Binance в 50 000 USDT.'):'';
  setHTML('comparison','<small class="muted">'+(fixed()?'Фикс.':'Flex')+' · '+rateLabel()+' · '+periodText(A.days)+'</small>'+minNote+'<div class="hint">Риск при '+money(A.s)+'</div><div class="dual riskPair">'+labels+'</div>'+row('Цена возврата '+coin(A.n),v=>money(v.be),true)+
    row('Остаток при '+money(A.exit),v=>netAt(v,A.exit))+row('Остаток при '+money(A.s),v=>netAt(v,A.s))+
    row('К погашению, USDT',v=>fmt(v.D,2))+(A.days?row(interestTitle()+', USDT',v=>fmt(v.interest,2)):'')+row('Маржин-колл',v=>money(v.mc))+
    (pair.some(v=>v.customLimit||v.id==='own')?row('Планка в конце сценария',v=>money(v.limit))+row('Ещё залога до этой планки',v=>exact(v.planNeed)):'')+
    (model.now.grace?row('Отсрочка Bybit',v=>money(v.grace)):'')+row('Ликвидация',v=>money(v.liq))+
    row('Перевести из кошелька',v=>exact(v.trans))+row('Докупить на заём',v=>exact(v.buy))+
    row('Итого в залоге',v=>exact(v.C))+row('Свободный остаток',v=>exact(v.free))+warning);
}
$('compare').onclick=()=>{
  const options=model.paths.map(v=>'<option value="'+v.id+'">'+v.name+'</option>').join('');
  $('pickA').innerHTML=options;$('pickB').innerHTML=options;
  $('pickA').value=active;$('pickB').value=active==='base'?'bounce':'base';
  renderCompare();openModal($('compareDialog'));
};
for(const id of ['pickA','pickB'])$(id).onchange=renderCompare;
function numberDraft(){
  setText('draftError','');
  [...$('draft').children].forEach((el,i)=>{
    const label='Шаг '+(i+1);
    el.querySelector('b').textContent=label;
    el.setAttribute('aria-label',label);
    const dip=el.querySelector('.dip');
    if(dip){
      dip.hidden=i===0;
      if(!i)dip.querySelector('input').checked=false;
    }
    el.querySelector('button').setAttribute('aria-label','Удалить шаг '+(i+1));
  });
  previewDraft();
}
function addDraft(vals,rule,afterDip){
  const step=document.createElement('div');step.className='draftStep';
  step.setAttribute('role','group');
  step.innerHTML='<div class="flex"><b></b><button class="icon">'+icon('close')+'</button></div>';
  const grid=document.createElement('div');grid.className='editGrid';
  ['Курс, $','В залог, BTC','Купить, BTC'].forEach((s,i)=>{
    const label=document.createElement('label');
    label.textContent=s;
    const input=document.createElement('input');
    input.type='text';input.inputMode='decimal';input.autocomplete='off';input.enterKeyHint='done';
    input.placeholder=i?'0':examples.entry;
    input.value=vals[i]?fmt(vals[i],8):'';input.onfocus=()=>input.select();
    label.append(input);grid.append(label);
  });
  const control=document.createElement('div');control.className='limitField';
  control.innerHTML='<label class="picker"><select aria-label="Планка маржин-колла"><option value="base">Исходная планка</option><option value="price">Своя цена</option><option value="gap">Запас от курса</option></select>'+icon('down')+'</label>'+
    '<span class="baseCap"></span><label class="value"><input inputmode="decimal" autocomplete="off" enterkeyhint="done"><small></small></label>';
  const type=control.querySelector('select'),value=control.querySelector('input');
  const saved={gap:'',price:''};
  if(rule){type.value=rule.mode;saved[rule.mode]=fmt(rule.value,8)}
  function showRule(){
    const base=type.value==='base',gap=type.value==='gap';
    control.querySelector('.baseCap').hidden=!base;
    value.parentElement.hidden=base;
    value.setAttribute('aria-label',gap?'Запас от курса шага, %':'Планка маржин-колла, $');
    value.placeholder=gap?'20':model?fmt(model.cap,2):examples.entry;
    value.value=saved[type.value]||'';
    control.querySelector('small').textContent=gap?'%':'$';
  }
  showRule();
  type.onchange=()=>{showRule();previewDraft()};
  value.oninput=()=>{saved[type.value]=value.value};
  value.onfocus=()=>value.select();
  const preview=document.createElement('div');preview.className='draftRisk';
  if(afterDip){
    const dip=document.createElement('label');
    dip.className='dip';
    dip.innerHTML='<input type="checkbox" checked><span></span>';
    step.append(dip);
  }
  step.append(grid,control,preview);
  step.querySelector('button').onclick=()=>{step.remove();numberDraft();$('add').focus({preventScroll:true})};
  $('draft').append(step);
}
function previewDraft(){
  const steps=[...$('draft').children],arr=[];
  let issue=!model?'Проверьте цену и параметры позиции.':!steps.length?'Добавьте хотя бы один шаг.':'';
  let moved=0;
  for(const el of steps){
    if(issue)break;
    const numbers=[...el.querySelectorAll('.editGrid input')].map((input,i)=>i&&!input.value.trim()?0:parse(input));
    const [price,move]=numbers,mode=el.querySelector('select').value;
    const value=parse(el.querySelector('.limitField input'));
    const rule=mode==='base'?null:{mode,value};
    moved+=move;
    if(numbers.some(v=>!Number.isFinite(v)||v<0||v>1e9||roundBtc(v)!==v)||!price)issue='Укажите положительный курс и объёмы от нуля. Допустимо до 8 знаков после запятой.';
    else if(moved>A.w+1e-10)issue='Общая сумма переводов превышает остаток на кошельке.';
    else if(rule&&(!Number.isFinite(value)||value<=0||value>=(mode==='gap'?100:price)||roundBtc(value)!==value)){
      issue=mode==='gap'?'Укажите запас больше 0 и меньше 100 %.':'Укажите планку выше нуля и ниже курса шага.';
    }
    const afterDip=el.querySelector('.dip input')?.checked;
    if(!issue)arr.push([...numbers,rule,afterDip]);
  }
  const path=arr.length?model.simulate('own','',arr,''):null;
  setText('initialLimit',model?'Исходная планка '+money(model.cap)+' · проверка падения до '+money(A.s):'');
  steps.forEach((el,i)=>{
    const row=path?.rows[i];
    const dip=el.querySelector('.dip span');
    if(dip)dip.textContent='До этого шага цена падает до '+money(A.s);
    el.querySelector('.baseCap').textContent=model?'≤ '+money(model.cap):'—';
    const problem=i===arr.length?issue:path?.fail&&i===path.rows.length?path.errors.at(-1):'';
    const preview=el.querySelector('.draftRisk');
    const html=row?detailLine('Маржин-колл',money(row.mc))+planLine(row)+stressLine(row)+
      (row.before?'<small class="warn">'+row.before+'</small>':'')+repeatNote(row):
      problem?'<small class="bad">'+problem+'</small>':'';
    setHTML(preview,html);
  });
  return {arr,issue};
}
$('draft').oninput=e=>{
  setText('draftError','');
  if(e.target.matches('input'))previewDraft();
};
function edit(fresh=false){
  const v=selected();$('draft').replaceChildren();
  if(fresh||!v.steps.length)addDraft([A.p,0,0]);
  else v.steps.forEach(([p,a,q,rule,afterDip],i)=>addDraft([p,a,q??v.rows[i]?.q??0],rule,afterDip));
  numberDraft();
  openModal($('editDialog'));
}
$('editSteps').onclick=()=>edit();
$('create').onclick=()=>edit(true);
$('add').onclick=()=>{
  addDraft([A.p,0,0]);numberDraft();
  $('draft').lastElementChild.scrollIntoView({block:'nearest'});
};
$('save').onclick=()=>{
  const {arr,issue}=previewDraft();
  if(issue){
    setText('draftError',arr.length?'Шаг '+(arr.length+1)+'. '+issue:issue);
    ($('draft').children[arr.length]||$('draftError')).scrollIntoView({block:'nearest'});return;
  }
  own=arr;active='own';
  $('editDialog').close();model=null;switchTab('steps');update();$('result').scrollIntoView({block:'start'});
};
makeFields();
applyVenue(position().ex);
function onQuote(quote){
  const changed=quote.ex!==A.ex;
  if(changed){
    if(termsDialog.open){termsDialog.close();cancelTerms()}
    applyVenue(quote.ex);
  }else if(!fixed()&&!termsDialog.open){
    const flex=position().flex;
    if(profileKeys.some(k=>A[k]!==flex[k]))applyVenue(quote.ex);
  }
  if(changed||priceMode!==quote.mode||(quote.mode==='manual'&&A.p!==quote.p))refreshLevels=true;
  priceMode=quote.mode;
  A.p=quote.p;status=quote.status;
  if(!customPrices&&A.p&&refreshLevels)priceLevels();
  update();
}
return {
  activate,onQuote,update,clear,
  finish(){if(setup)start();else if($('loanDialog').open)$('loanDone').click();else $('calc-entry').blur()},
  help:()=>openModal($('helpDialog'))
};
}
