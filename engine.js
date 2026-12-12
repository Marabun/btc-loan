import {conditions,venues} from './config.js';

export const roundBtc=x=>Math.round(x*1e8)/1e8;
export function ceilBtc(x){
  const sats=x*1e8;
  return Math.ceil(sats-Number.EPSILON*sats*4)/1e8;
}
export const flexFactor=(rate,days,periods)=>Math.exp(Math.log1p(rate/100/periods)*days*(periods/365));
export function risk({ex,m,l,weight},collateral,debt,price){
  const effective=collateral*weight/100;
  const at=level=>debt/(effective*level/100);
  const mc=m>0&&m<l?at(m):null;
  const grace=ex==='bybit'&&l===venues.bybit.l&&(!mc||m<93)?at(93):0;
  return {ltv:debt/(effective*price),mc,liq:at(l),grace};
}

// Лимиты биржи включают границу. Предел бесконечной серии займов недостижим.
export function loanLimits({init,weight},market,collateral,debt,price,cost=price){
  const credit=price*init*weight/10000;
  const free=Math.max(0,credit*collateral-debt);
  const headroom=Math.max(0,Math.min((market.loanMax-debt)/cost,market.pledgeMax/price-collateral));
  const one=Math.min(headroom,free/cost);
  const series=free/(cost-credit);
  const max=Math.min(Math.floor(headroom*1e8+1e-6)/1e8,Math.max(0,ceilBtc(series)-1e-8));
  return {one,max:roundBtc(max)};
}

export function engine(A){
  const {p,c,w,d,n,s,pad,rate,days,fee,m,weight,exit}=A;
  const market=conditions(A.ex,A.product),fixed=A.product==='fixed';
  const grow=fixed?1:flexFactor(rate,days,market.periods);
  const prepaid=fixed?rate/100*days/365:0;
  const u=1/(1-fee/100),fund=u/(1-prepaid);
  const principal=(qty,price)=>qty*price*fund;
  const M=m*weight/10000;
  const cap=s*(1-pad/100),floorLot=x=>Math.floor((x+1e-12)*10000)/10000;
  function extra(debt,collateral,limit){
    const required=ceilBtc(debt/(M*limit));
    return Math.max(0,roundBtc(required-collateral));
  }
  const need=extra(d*grow,c,cap);
  const stepLimit=(P,rule)=>!rule?cap:rule.mode==='gap'?P*(1-rule.value/100):rule.value;
  function state(trans,buy,spent,price,g=grow){
    const C=c+trans+buy,T=c+w+buy,D=(d+spent)*g;
    const {mc,liq,grace,ltv}=risk(A,C,D,price);
    const net=P=>T-D*u/P;
    const interest=fixed?spent*prepaid:(d+spent)*(g-1);
    const need=extra(D,C,cap);
    return {C,T,D,buy,trans,price,mc,liq,grace,interest,free:roundBtc(w-trans),ltv,
      gap:1-mc/price,be:T>n+1e-10?D*u/(T-n):Infinity,stress:net(s),out:net(exit),
      need,limit:cap,planNeed:need,status:s<=liq?'liq':s<=grace?'grace':s<=mc?'mc':need>0?'near':'ok'};
  }
  const now=state(0,0,0,p,1);
  function room(P,trans,buy,spent,limit=cap,atStep=1){
    const v=limit*M/grow;
    const per=P*fund;
    const capacity=loanLimits(A,market,c+trans+buy,(d+spent)*atStep,P,per);
    const cash=v*(c+trans+buy)-d-spent;
    const allowed=v>=per?0:Math.max(0,cash/(per-v));
    const max=floorLot(Math.min(capacity.max,allowed));
    const min=market.loanMin||0;
    return {one:capacity.one,capacity:capacity.max,max,belowMin:min>0&&Math.min(capacity.one,max)*per<min};
  }
  function simulate(id,name,steps,desc){
    let trans=0,buy=0,spent=0,rows=[],errors=[],fail=false;
    for(const [P,move,asked,rule,afterDip] of steps){
      if(!Number.isFinite(P)||P<=0||!Number.isFinite(move)||move<0||asked!=null&&(!Number.isFinite(asked)||asked<0)||trans+move>w+1e-10){
        errors.push('Не хватает монет на кошельке или указаны неверные данные.');fail=true;break;
      }
      const limit=stepLimit(P,rule);
      if(rule&&(!['price','gap'].includes(rule.mode)||!Number.isFinite(limit)||limit<=0||limit>=P)){
        errors.push('Планка должна быть выше нуля и ниже курса шага.');fail=true;break;
      }
      if(!rows.length&&p<=now.liq){errors.push('Исходная позиция уже в зоне ликвидации.');fail=true;break}
      // Перевод по текущему курсу предшествует прогнозу. Будущие шаги проверяем с процентами.
      const current=!rows.length&&P===p;
      const prev=current?now:state(trans,buy,spent,P);
      if(afterDip&&rows.length){
        const prior=rows.at(-1);
        if(prior.liq>=s){errors.push('До отскока возможна ликвидация при снижении к стрессовой цене.');fail=true;break}
        if(prior.grace>=s)errors.push('До отскока возможна отложенная ликвидация на Bybit.');
        else if(prior.mc>=s)errors.push('До отскока возможен маржин-колл.');
      }
      if(P<=prev.liq){errors.push('Цена шага находится в зоне ликвидации предыдущего состояния.');fail=true;break}
      const before=P<=prev.grace?'До перевода BTC возможна отсрочка Bybit.':
        P<=prev.mc?'До перевода BTC возможен маржин-колл.':'';
      if(before)errors.push('Шаг '+(rows.length+1)+'. '+before);
      trans=roundBtc(trans+move);
      const {one,capacity,max}=room(P,trans,buy,spent,limit,current?1:grow);
      const q=asked==null?max:asked;
      const multi=q>one+1e-10;
      const borrowed=principal(q,P);
      if(q>capacity){
        errors.push('Размер займа превышает расчётный лимит или доступный залог.');fail=true;break;
      }
      const underMin=q>0&&market.loanMin>0&&Math.min(borrowed,principal(one,P))<market.loanMin;
      if(underMin)errors.push('Только расчёт. Новый заём на одном из шагов меньше минимума Binance в 50 000 USDT.');
      else if(multi&&market.loanMin)errors.push('Проверьте, что каждый отдельный заём составляет не менее 50 000 USDT.');
      buy=roundBtc(buy+q);spent+=borrowed;
      const st=state(trans,buy,spent,P);
      if(st.C*P>market.pledgeMax){errors.push('Превышен принятый лимит обеспечения.');fail=true;break}
      const planNeed=extra(st.D,st.C,limit),over=planNeed>0;
      rows.push({...st,P,move,q,borrowed,underMin,multi,afterDip,limit,over,planNeed,before});
    }
    const last=rows.at(-1)??state(0,0,0,p);
    const breach=rows.some(t=>t.over);
    return {...last,id,name,desc,steps,customLimit:steps.some(step=>step[3]),rows,fail,errors:[...new Set(errors)],breach};
  }
  const transfer=roundBtc(w*0.3),half=roundBtc(transfer/2);
  const lot=roundBtc(c*0.05),first=[p,transfer,lot];
  const level=fraction=>Math.round((s+(p-s)*fraction)*1e8)/1e8;
  const rebound=level(0.25),middle=level(0.5),high=level(0.75);
  const rates=[1.1,1.2,1.3].map(ratio=>[Math.round(p*ratio*1e8)/1e8,0,null]);
  const withGap=value=>[first,...rates].map(step=>[...step,{mode:'gap',value}]);
  const reserve=Math.min(w,Math.max(need,transfer));
  const later=roundBtc(Math.max(0,2*transfer-reserve));
  const afterDip=(move,buy)=>[rebound,move,buy,null,true];
  const paths=[
    simulate('base','Без изменений',[],fixed?'По текущему долгу проценты уже удержаны при выдаче. Погашение предполагается до конца срока.':days?'Новых займов нет. На текущий долг начисляются проценты за выбранный период.':'Используется текущий долг. Чтобы учесть будущие проценты, выберите период вместо «Сейчас».'),
    simulate('guard','Только залог',[[p,need,0]],'Из кошелька переводится сумма, необходимая для заданного запаса. Общее число монет сохраняется.'),
    simulate('first','Первый шаг',[first],'Из кошелька в залог переходит 30 % монет. Покупка на заём составляет 5 % от исходного залога.'),
    simulate('spot','По исходной цене',[first,[p,transfer,2*lot],[p,0,2*lot]],'Три покупки по одной цене. После каждой покупки новые BTC поступают в залог.'),
    simulate('bounce','После отскока',[first,afterDip(transfer,2*lot),[middle,0,2*lot],[high,0,lot]],'После первого шага цена снижается до стрессовой. Следующие покупки происходят при восстановлении на четверть, половину и три четверти пройденного расстояния.'),
    simulate('fast','Отскок в одном диапазоне',[first,afterDip(transfer,2*lot),[rebound,0,2*lot],[rebound,0,2*lot]],'Три повторные покупки проходят по одной цене после восстановления четверти падения. Изменение цены между сделками здесь не учитывается.'),
    simulate('wait','Ждать отскока',[[p,reserve,0],afterDip(later,null)],'До снижения меняется только залог. После отскока рассчитывается предельная докупка с заданным запасом до маржин-колла.'),
    simulate('up','Рост без отката',[first,[rates[0][0],half,2*lot],[rates[1][0],roundBtc(transfer-half),2*lot]],'После первой покупки цены следующих двух шагов на 10 % и 20 % выше исходной. Покупки после падения сюда не входят.'),
    simulate('v20','Запас 20 % на росте',withGap(20),'Планка на 20 % ниже курса каждого шага. При росте на 10, 20 и 30 % рассчитана предельная докупка. Нажмите «Изменить», чтобы задать свои планки и покупки.'),
    simulate('v15','Запас 15 % на росте',withGap(15),'Планка на 15 % ниже курса каждого шага. При росте на 10, 20 и 30 % рассчитана предельная докупка. Нажмите «Изменить», чтобы задать свои планки и покупки.')
  ];
  function pledge(a){
    const rm=room(p,a,0,0);
    const blocked=p<=now.liq||(c+a)*p>market.pledgeMax;
    return {a,rm,stats:state(a,rm.max,principal(rm.max,p),p),blocked,ok:!blocked&&a>=need-1e-10};
  }
  function sizes(){
    const amounts=Array.from({length:11},(_,i)=>roundBtc(w*i/10));
    return [...new Set(amounts)].map(pledge);
  }
  return {paths,sizes,pledge,need,cap,now,room,simulate,state,principal,prepaid,market};
}
