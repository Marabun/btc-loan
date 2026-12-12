import {conditions} from './config.js';

export const roundBtc=x=>Math.round(x*1e8)/1e8;
export const ceilBtc=x=>Math.ceil(x*1e8)/1e8;
export const flexFactor=(rate,days,periods)=>Math.exp(Math.log1p(rate/100/periods)*days*(periods/365));
export function engine(A){
  const {p,c,w,d,n,s,pad,rate,days,fee,init,m,l,weight,exit}=A;
  const market=conditions(A.ex,A.product),fixed=A.product==='fixed';
  const grow=fixed?1:flexFactor(rate,days,market.periods);
  const prepaid=fixed?rate/100*days/365:0;
  const u=1/(1-fee/100),fund=u/(1-prepaid);
  const principal=(qty,price)=>qty*price*fund;
  const graceOn=A.ex==='bybit' && m<93 && l===market.l;
  const K=init*weight/10000,M=m*weight/10000,L=l*weight/10000;
  const cap=s*(1-pad/100),floorLot=x=>Math.floor((x+1e-12)*10000)/10000;
  const need=Math.max(0,d*grow/M/cap-c);
  function state(trans,buy,spent,price,g=grow){
    const C=c+trans+buy,T=c+w+buy,D=(d+spent)*g;
    const mc=D/(C*M),liq=D/(C*L);
    const grace=graceOn?D/(C*weight/100*0.93):0;
    const net=P=>T-D*u/P;
    const interest=fixed?spent*prepaid:(d+spent)*(g-1);
    return {C,T,D,buy,spent,trans,price,mc,liq,grace,interest,free:roundBtc(w-trans),ltv:D/(C*price*weight/100),
      gap:1-mc/price,be:T>n+1e-10?D*u/(T-n):Infinity,stress:net(s),out:net(exit),
      need:Math.max(0,D/(M*cap)-C),status:s<=liq?'liq':s<=grace?'grace':s<=mc?'mc':mc>cap+1e-6?'near':'ok'};
  }
  const now=state(0,0,0,p,1);
  function room(P,trans,buy,spent,limit=cap){
    const v=limit*M/grow;
    const per=P*fund,free=K*P*(c+trans+buy)-(d+spent)*grow;
    const headroom=Math.max(0,Math.min((market.loanMax-(d+spent)*grow)/(grow*per),market.pledgeMax/P-c-trans-buy));
    const once=Math.max(0,free/per);
    const one=Math.min(headroom,once);
    const several=once/(1-K/fund);
    const cash=v*(c+trans+buy)-d-spent;
    const allowed=v>=per?0:Math.max(0,cash/(per-v));
    const max=Math.max(0,floorLot(Math.min(several-1e-8,allowed,headroom)));
    const min=market.loanMin||0;
    return {one,several,allowed,max,belowMin:min>0&&Math.min(one,max)*per<min};
  }
  function simulate(id,name,steps,desc,drift=0){
    let trans=0,buy=0,spent=0,rows=[],errors=[],fail=false;
    for(const [P,move,asked] of steps){
      if(!Number.isFinite(P)||P<=0||move<0||asked<0||trans+move>w+1e-10){
        errors.push('Не хватает монет на кошельке или указаны неверные данные.');fail=true;break;
      }
      const prev=state(trans,buy,spent,P);
      if(P<=prev.liq){errors.push('Цена шага находится в зоне ликвидации предыдущего состояния.');fail=true;break}
      if(P<=prev.grace)errors.push('Цена шага находится в зоне отсрочки Bybit.');
      else if(P<=prev.mc)errors.push('До внесения залога на одном из шагов уже возможен маржин-колл.');
      trans=roundBtc(trans+move);
      const limit=drift?P*(1-drift):cap;
      const {one,several,max}=room(P,trans,buy,spent,limit);
      const q=asked==null?max:asked;
      const multi=q>one+1e-7;
      const borrowed=principal(q,P);
      if(q>0&&(q>=several-1e-8||(borrowed+spent+d)*grow>market.loanMax)){
        errors.push('Размер займа превышает расчётный лимит или доступный залог.');fail=true;break;
      }
      const underMin=q>0&&market.loanMin>0&&Math.min(borrowed,principal(one,P))<market.loanMin;
      if(underMin)errors.push('Только расчёт. Новый заём на одном из шагов меньше минимума Binance в 50 000 USDT.');
      else if(multi&&market.loanMin)errors.push('Проверьте, что каждый отдельный заём составляет не менее 50 000 USDT.');
      buy=roundBtc(buy+q);spent+=borrowed;
      const st=state(trans,buy,spent,P);
      if(st.C*P>market.pledgeMax){errors.push('Превышен принятый лимит обеспечения.');fail=true;break}
      rows.push({...st,P,move,q,borrowed,underMin,multi,max,one,limit,over:st.mc>limit+1e-6});
    }
    const last=rows.at(-1)??state(0,0,0,p);
    if(['bounce','fast','wait'].includes(id)&&rows.length>1){
      if(rows[0].liq>=s){errors.push('До отскока возможна ликвидация при снижении к стрессовой цене.');fail=true}
      else if(rows[0].grace>=s)errors.push('До отскока возможна отложенная ликвидация на Bybit.');
      else if(rows[0].mc>=s)errors.push('До отскока возможен маржин-колл.');
    }
    const breach=rows.some(t=>t.over);
    return {...last,id,name,desc,steps,drift,rows,fail,errors:[...new Set(errors)],breach};
  }
  const transfer=roundBtc(w*0.3),half=roundBtc(transfer/2);
  const lot=roundBtc(c*0.05),first=[p,transfer,lot];
  const level=fraction=>Math.round((s+(p-s)*fraction)*1e8)/1e8;
  const rebound=level(0.25),middle=level(0.5),high=level(0.75);
  const rates=[1.1,1.2,1.3].map(ratio=>[Math.round(p*ratio*1e8)/1e8,0,null]);
  const guard=ceilBtc(need),reserve=Math.min(w,Math.max(guard,transfer));
  const later=roundBtc(Math.max(0,2*transfer-reserve));
  const paths=[
    simulate('base','Без изменений',[],fixed?'По текущему долгу проценты уже удержаны при выдаче. Погашение предполагается до конца срока.':days?'Новых займов нет. На текущий долг начисляются проценты за выбранный период.':'Используется текущий долг. Чтобы учесть будущие проценты, выберите период вместо «Сейчас».'),
    simulate('guard','Только залог',[[p,guard,0]],'Из кошелька переводится сумма, необходимая для заданного запаса. Общее число монет сохраняется.'),
    simulate('first','Первый шаг',[first],'Из кошелька в залог переходит 30 % монет. Покупка на заём составляет 5 % от исходного залога.'),
    simulate('spot','По исходной цене',[first,[p,transfer,2*lot],[p,0,2*lot]],'Три покупки по одной цене. После каждой покупки новые BTC поступают в залог.'),
    simulate('bounce','После отскока',[first,[rebound,transfer,2*lot],[middle,0,2*lot],[high,0,lot]],'После первого шага цена снижается до стрессовой. Следующие покупки происходят при восстановлении на четверть, половину и три четверти пройденного расстояния.'),
    simulate('fast','Отскок в одном диапазоне',[first,[rebound,transfer,2*lot],[rebound,0,2*lot],[rebound,0,2*lot]],'Три повторные покупки проходят по одной цене после восстановления четверти падения. Изменение цены между сделками здесь не учитывается.'),
    simulate('wait','Ждать отскока',[[p,reserve,0],[rebound,later,null]],'До снижения меняется только залог. После отскока рассчитывается предельная докупка с заданным запасом до маржин-колла.'),
    simulate('up','Рост без отката',[first,[rates[0][0],half,2*lot],[rates[1][0],roundBtc(transfer-half),2*lot]],'После первой покупки цены следующих двух шагов на 10 % и 20 % выше исходной. Покупки после падения сюда не входят.'),
    simulate('v20','Запас 20 % на росте',[first,...rates],'При росте на 10 %, 20 % и 30 % от исходного курса запас до маржин-колла составляет не менее 20 %. Ограничение по стрессовой цене снимается. Это проверка риска.',.2),
    simulate('v15','Запас 15 % на росте',[first,...rates],'При росте на 10 %, 20 % и 30 % от исходного курса запас до маржин-колла составляет не менее 15 %. При возврате к стрессовой цене возможна ликвидация.',.15)
  ];
  const amounts=Array.from({length:11},(_,i)=>roundBtc(w*i/10));
  const sizes=[...new Set(amounts)].map(a=>{
    const rm=room(p,a,0,0);
    return {a,rm,stats:state(a,rm.max,principal(rm.max,p),p),ok:a>=need-1e-10};
  });
  return {paths,sizes,need,cap,now,grow,room,simulate,state,principal,prepaid,market};
}
