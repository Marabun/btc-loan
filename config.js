'use strict';
export const venues={
  binance:{
    name:'Binance',init:78,m:85,l:91,weight:100,periods:525600,
    loanMax:6500000,pledgeMax:15000000,
    fixed:{init:72,m:77,l:91,weight:100,loanMin:50000,loanMax:150000000,pledgeMax:Infinity,terms:[30,90,180]},
    urls:['https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT','https://data-api.binance.vision/api/v3/ticker/price?symbol=BTCUSDT'],
    quote:data=>data.symbol==='BTCUSDT'?data.price:null
  },
  bybit:{
    name:'Bybit',init:80,m:85,l:95,weight:98,periods:8760,
    loanMax:Infinity,pledgeMax:Infinity,
    fixed:{terms:[7,14,30,60,90,180]},
    urls:['https://api.bybit.com/v5/market/tickers?category=spot&symbol=BTCUSDT'],
    quote:data=>data.retCode===0&&data.result?.category==='spot'?data.result.list.find(t=>t.symbol==='BTCUSDT')?.lastPrice:null
  }
};
export const profileKeys=['init','m','l','weight'];
export const conditions=(ex,product)=>product==='fixed'?{...venues[ex],...venues[ex].fixed}:venues[ex];
export function venueDefaults(ex,product){
  const market=conditions(ex,product);
  return Object.fromEntries(profileKeys.map(k=>[k,market[k]]));
}
export const presets={
  demo:{c:1.8,w:0.6,n:2,d:40000,stress:0.7,take:1.5},
  small:{c:0.25,w:0.1,n:0.3,ltv:0.48,stress:0.64,take:1.6}
};
export const defaultCosts={product:'flex',pad:5,rate:9,days:0,fee:0};
