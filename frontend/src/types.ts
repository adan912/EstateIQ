export type Property = {city:string; statezip:string; bedrooms:number; bathrooms:number; sqft_living:number; sqft_lot:number; floors:number; waterfront:number; view:number; condition:number; sqft_basement:number; yr_built:number; yr_renovated:number};
export type Result = {price:number; price_per_sqft:number; reference_price:number; contributions:{name:string;value:number}[]; comparables:{median:number;count:number}; warnings:string[]; property:Property};
export type Metadata = {locations:Record<string,string[]>; date_min:string; date_max:string; samples:number; model:string; r2:number};
export type MarketRow = {price:number; bedrooms:number; bathrooms:number; sqft_living:number; sqft_lot:number; waterfront:number; condition:number; view:number; yr_built:number; city:string; statezip:string};
export type Evaluation = {selected_model:string; test:{r2:number;mae:number;rmse:number}; training_samples:number; test_samples:number; cutoff:string; date_min:string; date_max:string; feature_importance:{name:string;mae_increase:number}[]; models:{name:string;cv_r2:number;train:{r2:number;mae:number;rmse:number};latency_ms:number;selected:boolean}[]; holdout:{actual:number;predicted:number}[]};
export type Saved = {id:string; date:string; result:Result};
export const usd = (n:number, decimals=0) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:decimals,minimumFractionDigits:decimals}).format(n);
export const compact = (n:number):string => n<0?'-'+compact(-n):n>=1e6 ? '$'+(n/1e6).toFixed(1).replace(/\.0$/,'')+'m' : n>=1000 ? '$'+Math.round(n/1000)+'k' : usd(n);
export async function api<T>(path:string, body?:unknown, signal?:AbortSignal):Promise<T> {
  const response=await fetch('/api'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal});
  if(!response.ok){let detail:unknown;try{detail=(await response.json()).detail}catch{};throw new Error(typeof detail==='string'?detail:'Request failed. Check your inputs and the API connection.')}
  return response.json() as Promise<T>;
}
