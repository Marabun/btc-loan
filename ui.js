const $=id=>document.getElementById(id);
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const formats=new Map();
function fmt(x,k=0){
  if(!Number.isFinite(x))return '—';
  if(!formats.has(k))formats.set(k,new Intl.NumberFormat('ru-RU',{useGrouping:'always',maximumFractionDigits:k}));
  return formats.get(k).format(x);
}
const money=x=>Number.isFinite(x)?'$'+fmt(x,x>0&&x<100?2:0):'Нет';
const coin=x=>fmt(x,Math.abs(x)<0.001?8:5)+' BTC';
const exact=x=>fmt(x,8)+' BTC';
const pc=x=>fmt(x*100,1)+'\u00a0%';
const gapText=x=>x<=0?'Порог пройден':pc(x);
// Одиночная запятая или точка всегда отделяет дробную часть.
function parse(el,digits=8){
  let raw=el.value.trim();
  if(/^\d{1,3}(,\d{3})+\.\d+$/.test(raw))raw=raw.replaceAll(',','');
  else if(/^\d{1,3}(\.\d{3})+,\d+$/.test(raw))raw=raw.replaceAll('.','');
  const valid=/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d*)?$|^[.,]\d+$/.test(raw);
  const decimal=raw.replace(/\s/g,'').replace(',','.');
  const value=Number(decimal);
  const error=!raw?'':!valid||!Number.isFinite(value)?'Введите число без знака и букв. Для тысяч используйте пробел.':
    (decimal.split('.')[1]?.length||0)>digits?'Допустимо до '+digits+' знаков после запятой.':'';
  el.setCustomValidity(error);
  return raw&&!error?value:NaN;
}
const setText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
function setHTML(target,val){
  const el=typeof target==='string'?$(target):target;
  if(el._prev!==val){el._prev=val;el.innerHTML=val}
}
function moveLoanForm(form,dock,slot,dialog,trigger,compact){
  const target=compact?slot:dock;
  if(form.parentNode===target)return;
  const active=document.activeElement;
  const editing=form.contains(active)||dialog.contains(active);
  const closing=!compact&&dialog.open;
  const focus=compact?trigger:form.contains(active)?active:form.querySelector('input');
  function restore(){
    if(document.activeElement===document.body||document.activeElement===trigger)
      focus?.focus({preventScroll:true});
  }
  if(closing){
    if(editing)dialog.addEventListener('close',restore,{once:true});
    dialog.close();
  }
  target.append(form);
  if(editing&&!closing)restore();
}
function openModal(dialog){
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.modalBody').scrollTop=0;
}
document.addEventListener('input',e=>{
  const el=e.target;
  if(!e.isComposing&&el.matches('input[inputmode]')&&el.value&&!el.value.trim())el.value='';
});
const nativeDismiss='closedBy' in HTMLDialogElement.prototype;
document.addEventListener('click',e=>{
    const el=e.target.closest('dialog');
    if(!el)return;
    if(e.target.closest('[data-close]'))el.close();
    if(!nativeDismiss&&e.target===el){
      const r=el.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
    }
});
export {$,icon,fmt,money,coin,exact,pc,gapText,parse,setText,setHTML,openModal,moveLoanForm};
