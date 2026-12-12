const $=id=>document.getElementById(id);
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const fmt=(x,k=0)=>Number.isFinite(x)?x.toLocaleString('ru-RU',{useGrouping:'always',maximumFractionDigits:k}):'—';
const money=x=>Number.isFinite(x)?'$'+fmt(x,x>0&&x<100?2:0):'Нет';
const coin=x=>fmt(x,Math.abs(x)<0.001?8:5)+' BTC';
const exact=x=>fmt(x,8)+' BTC';
const pc=x=>fmt(x*100,1)+'\u00a0%';
const gapText=x=>x<=0?'Порог пройден':pc(x);
const parse=el=>{
  const val=el.value.trim().replace(/\s/g,'').replace(',','.');
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(val)?Number(val):NaN;
};
const setText=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text};
const setHTML=(id,val)=>{if($(id)._prev!==val){$(id)._prev=val;$(id).innerHTML=val}};
function openModal(id){
  const dialog=$(id);
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.modalBody').scrollTop=0;
}
document.addEventListener('input',e=>{
  const el=e.target;
  if(!e.isComposing&&el.matches('input[inputmode]')&&el.value&&!el.value.trim())el.value='';
});
document.addEventListener('click',e=>{
    const el=e.target.closest('dialog');
    if(!el)return;
    if(e.target.closest('[data-close]'))el.close();
    if(e.target===el){
      const r=el.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
    }
});
export {$,icon,fmt,money,coin,exact,pc,gapText,parse,setText,setHTML,openModal};
