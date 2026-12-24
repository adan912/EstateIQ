import React, {useEffect, useState} from 'react';
import {animate, useMotionValue, useReducedMotion, useTransform, motion} from 'framer-motion';
import {ArrowDownToLine, ArrowRight, BarChart3, Bookmark, Building2, Check, ChevronRight, Home, Info, MapPin, Minus, Plus, RotateCcw, SlidersHorizontal, Sparkles, SquareArrowOutUpRight} from 'lucide-react';
import {api, Metadata, Property, Result, usd} from './types';
import {Button, Card, HouseArt} from './ui';

export function sample(meta:Metadata, index=0):Property {
 const cities=Object.keys(meta.locations);const city=cities.includes('Seattle')&&index===0?'Seattle':cities[index%cities.length];
 return {city,statezip:meta.locations[city][0],bedrooms:3,bathrooms:2.25,sqft_living:1980,sqft_lot:7683,floors:1.5,waterfront:0,view:0,condition:3,sqft_basement:0,yr_built:1985,yr_renovated:0};
}
const labels=['','Poor','Fair','Average','Good','Excellent'];
function AnimatedPrice({value}:{value:number}){
 const reduced=useReducedMotion();const amount=useMotionValue(reduced?value:0);const formatted=useTransform(amount,n=>usd(n));
 useEffect(()=>{if(reduced){amount.set(value);return}const animation=animate(amount,value,{duration:.45,ease:'easeOut'});return()=>animation.stop()},[value,reduced,amount]);
 return <motion.span aria-label={usd(value)}>{formatted}</motion.span>;
}
function Field({label,hint,children}:React.PropsWithChildren<{label:string;hint?:string}>){return <label className="field"><span>{label} {hint&&<span className="hint" title={hint} tabIndex={0}><Info size={13}/></span>}</span>{children}</label>}
function NumberField({label,value,onChange,min=0,max,step=1,hint,steppers=false,disabled=false}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number;step?:number;hint?:string;steppers?:boolean;disabled?:boolean}) {
 return <Field label={label} hint={hint}><span className="number-control">{steppers&&<button type="button" aria-label={'Decrease '+label} onClick={()=>onChange(Math.max(min,Number((value-step).toFixed(2))))}><Minus size={14}/></button>}<input aria-label={label} type="number" required disabled={disabled} min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.value===''?0:Number(e.target.value))}/>{steppers&&<button type="button" aria-label={'Increase '+label} onClick={()=>onChange(Math.min(max??1e7,Number((value+step).toFixed(2))))}><Plus size={14}/></button>}</span></Field>
}
export function PredictionPage({meta,initial,onSave,notify,onCompare}:{meta:Metadata;initial:Property|null;onSave:(r:Result)=>void;notify:(s:string)=>void;onCompare:(r:Result[])=>void}) {
 const [form,setForm]=useState<Property>(()=>initial||sample(meta));
 const [result,setResult]=useState<Result|null>(null);
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [never,setNever]=useState(!form.yr_renovated);const [sampleIndex,setSampleIndex]=useState(0);
 const update=<K extends keyof Property>(key:K,value:Property[K])=>setForm(f=>({...f,[key]:value}));
 const submit=async(e?:React.FormEvent)=>{e?.preventDefault();setError('');if(!meta.locations[form.city]?.includes(form.statezip)){setError('Choose a city and ZIP code combination from the dataset.');return}if(form.sqft_basement>=form.sqft_living){setError('Basement area must be smaller than living area.');return}setBusy(true);try{setResult(await api<Result>('/predict',form));notify('Property estimate ready')}catch(err){setError((err as Error).message)}finally{setBusy(false)}};
 const reset=()=>{setForm(sample(meta));setNever(true);setResult(null);setError('')};
 const download=async(r:Result)=>{try{await downloadReport(r.property);notify('Report downloaded')}catch(e){notify((e as Error).message)}};
 return <><div className="page-heading"><div className="eyebrow"><span className="eyebrow-line"/> VALUATION WORKSPACE</div><h1>Estimate Your Property Value</h1><p>Enter your property details to generate a data-driven price estimate.</p></div>
 <div className="prediction-layout"><form onSubmit={submit} className="form-stack">
 <Card className="form-card"><div className="form-title"><span className="section-icon"><MapPin size={18}/></span><div><h2>Location</h2><p>Choose a location covered by the historical dataset.</p></div></div>
 <div className="field-grid"><Field label="City"><input list="city-options" value={form.city} required onChange={e=>{const city=e.target.value;setForm(f=>({...f,city,statezip:meta.locations[city]?.[0]||''}))}}/><datalist id="city-options">{Object.keys(meta.locations).map(c=><option key={c} value={c}/>)}</datalist></Field>
 <Field label="ZIP code"><input list="zip-options" value={form.statezip} required onChange={e=>update('statezip',e.target.value)}/><datalist id="zip-options">{(meta.locations[form.city]||[]).map(z=><option key={z} value={z}/>)}</datalist></Field></div></Card>
 <Card className="form-card"><div className="form-title"><span className="section-icon"><Home size={18}/></span><div><h2>Property details</h2><p>Enter the home's main dimensions and layout.</p></div></div>
 <div className="field-grid"><NumberField label="Bedrooms" value={form.bedrooms} min={1} max={30} steppers onChange={v=>update('bedrooms',v)}/><NumberField label="Bathrooms" value={form.bathrooms} min={.25} max={30} step={.25} steppers onChange={v=>update('bathrooms',v)}/>
 <NumberField label="Living area (sq. ft.)" value={form.sqft_living} min={100} max={100000} onChange={v=>update('sqft_living',v)}/><NumberField label="Lot area (sq. ft.)" value={form.sqft_lot} min={100} max={10000000} onChange={v=>update('sqft_lot',v)}/>
 <NumberField label="Floors" value={form.floors} min={1} max={10} step={.5} steppers onChange={v=>update('floors',v)}/></div></Card>
 <Card className="form-card"><div className="form-title"><span className="section-icon"><Building2 size={18}/></span><div><h2>Construction</h2><p>Specify the building's age and floor areas.</p></div></div>
 <div className="field-grid"><NumberField label="Year built" value={form.yr_built} min={1700} max={2014} onChange={v=>update('yr_built',v)}/>
 <NumberField label="Year renovated" value={never?0:form.yr_renovated} disabled={never} min={never?0:form.yr_built} max={2014} onChange={v=>update('yr_renovated',v)} hint="Historical coverage ends in 2014."/>
 <NumberField label="Basement (sq. ft.)" value={form.sqft_basement} min={0} max={form.sqft_living-1} onChange={v=>update('sqft_basement',v)}/>
 <Field label="Above ground (sq. ft.)" hint="Living area minus basement area."><input value={Math.max(0,form.sqft_living-form.sqft_basement)} readOnly/></Field></div>
 <label className="check"><input type="checkbox" checked={never} onChange={e=>{setNever(e.target.checked);update('yr_renovated',e.target.checked?0:Math.max(form.yr_built,2000))}}/> Never renovated</label></Card>
 <Card className="form-card"><div className="form-title"><span className="section-icon"><SlidersHorizontal size={18}/></span><div><h2>Features & condition</h2><p>Describe amenities and the property's condition.</p></div></div>
 <div className="field-grid"><div className="field"><span>Waterfront</span><div className="segments" role="group" aria-label="Waterfront">{['No','Yes'].map((v,i)=><button type="button" aria-pressed={form.waterfront===i} className={form.waterfront===i?'selected':''} key={v} onClick={()=>update('waterfront',i)}>{v}</button>)}</div></div>
 <div className="field"><span>View quality</span><div className="segments" role="group" aria-label="View quality">{['None','1','2','3','4'].map((v,i)=><button type="button" aria-pressed={form.view===i} className={form.view===i?'selected':''} key={v} onClick={()=>update('view',i)}>{v}</button>)}</div></div></div>
 <div className="field"><span>Property condition</span><div className="segments" role="group" aria-label="Property condition">{labels.slice(1).map((v,i)=><button type="button" aria-pressed={form.condition===i+1} className={form.condition===i+1?'selected':''} key={v} onClick={()=>update('condition',i+1)}>{v}</button>)}</div></div></Card>
 {error&&<div className="error-box" role="alert">{error}</div>}
 <div className="form-actions"><Button type="submit" disabled={busy}><Sparkles size={17}/>{busy?'Estimating…':'Estimate Property Value'}<ArrowRight size={16}/></Button><Button type="button" variant="outline" onClick={reset}><RotateCcw size={15}/> Reset Form</Button><Button type="button" variant="ghost" onClick={()=>{const n=sampleIndex+1;setSampleIndex(n);setForm(sample(meta,n));setNever(true);setError('');notify('Sample property loaded')}}>Load Sample Property</Button></div>
 </form>
 <div className="result-column"><div className="sticky-result">
 {!result?<Card className="result-empty"><div className="result-art"><HouseArt large/></div><div className="result-empty-copy"><span className="eyebrow">VALUATION RESULT</span><h2>Your estimate awaits</h2><p>Your property estimate will appear here after you submit the form.</p></div></Card>:<>
 <Card className="price-result"><div className="result-kicker"><Sparkles size={15}/> ESTIMATED PROPERTY VALUE</div><div className="big-price"><AnimatedPrice value={result.price}/></div><div className="price-divider"/><span>Estimated price per sq. ft.</span><strong>{usd(result.price_per_sqft,2)}</strong></Card>
 <Card className="summary-card"><h3>Property summary</h3><dl>{[['Location',result.property.city+' · '+result.property.statezip],['Bedrooms',result.property.bedrooms],['Bathrooms',result.property.bathrooms],['Living area',result.property.sqft_living.toLocaleString()+' sq. ft.'],['Age in 2014',(2014-result.property.yr_built)+' years'],['Condition',labels[result.property.condition]]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Card>
 <Card className="summary-card"><h3>Historical comparison</h3><p>Closest homes in the same ZIP by size and layout.</p><div className="comparison-bars">{[['Comparable median',result.comparables.median],['Your estimate',result.price]].map(([label,value])=><div key={label}><span>{label}<b>{usd(Number(value))}</b></span><i style={{width:Math.max(2,Number(value)/Math.max(result.price,result.comparables.median,1)*100)+'%'}}/></div>)}</div><dl><div><dt>Compared homes</dt><dd>{result.comparables.count}</dd></div><div><dt>Difference</dt><dd>{result.comparables.median?((result.price/result.comparables.median-1)*100).toFixed(1)+'%':'—'}</dd></div></dl></Card>
 <Card className="summary-card"><h3>Price influencing factors</h3><p>Sequential changes from a reference home ({usd(result.reference_price)}). Order affects contributions.</p>{result.contributions.map(c=><div className="factor" key={c.name}><div className="contribution"><span>{c.name}</span><b className={c.value>=0?'positive':'negative'}>{c.value>=0?'+':''}{usd(c.value)}</b></div><div className="factor-track"><i className={c.value>=0?'up':'down'} style={{width:Math.min(50,Math.abs(c.value)/Math.max(...result.contributions.map(x=>Math.abs(x.value)),1)*50)+'%'}}/></div></div>)}</Card>
 {result.warnings.length>0&&<div className="warning-box">{result.warnings.join(' ')}</div>}
 <div className="result-actions"><Button onClick={()=>onSave(result)}><Bookmark size={16}/> Save Prediction</Button><Button variant="outline" onClick={()=>download(result)}><ArrowDownToLine size={16}/> PDF Report</Button><Button variant="outline" onClick={()=>onCompare([result])}><BarChart3 size={16}/> Compare</Button><Button variant="ghost" onClick={reset}>New Prediction</Button></div>
 </>}
 <p className="disclaimer"><Info size={15}/> Machine learning estimates use historical data and do not replace a professional property appraisal.</p>
 </div></div></div>
 {result&&<Scenario original={result} notify={notify}/>}
 </>;
}
function Scenario({original,notify}:{original:Result;notify:(s:string)=>void}){
 const [form,setForm]=useState(original.property);const [value,setValue]=useState(original.price);const [busy,setBusy]=useState(false);
 useEffect(()=>{setForm(original.property);setValue(original.price)},[original]);
 useEffect(()=>{if(form.sqft_basement>=form.sqft_living||form.sqft_living<100||form.bedrooms<1||form.bathrooms<=0)return;const ctrl=new AbortController();const timer=setTimeout(()=>{setBusy(true);api<Result>('/predict',form,ctrl.signal).then(r=>setValue(r.price)).catch(e=>{if(e.name!=='AbortError')notify(e.message)}).finally(()=>{if(!ctrl.signal.aborted)setBusy(false)})},350);return()=>{clearTimeout(timer);ctrl.abort()}},[form,notify]);
 const change=(k:keyof Property,n:number)=>setForm(f=>({...f,[k]:n}));
 const delta=value-original.price;
 return <Card className="scenario"><div className="section-head"><div><div className="eyebrow">WHAT-IF ANALYSIS</div><h2>Explore Property Scenarios</h2></div><Button variant="outline" onClick={()=>setForm(original.property)}><RotateCcw size={15}/> Restore Original Values</Button></div>
 <p>Explore hypothetical changes using the same model. These estimates do not guarantee investment returns.</p>
 <div className="scenario-grid">{([['sqft_living','Living area',100],['bedrooms','Bedrooms',1],['bathrooms','Bathrooms',.25],['sqft_basement','Basement area',50]] as const).map(([k,l,s])=><NumberField key={k} label={l} value={form[k]} min={k==='sqft_basement'?0:k==='sqft_living'?100:k==='bathrooms'?.25:1} max={k==='sqft_basement'?form.sqft_living-1:undefined} step={s} onChange={v=>change(k,v)}/>)}
 <Field label="Condition"><select value={form.condition} onChange={e=>change('condition',+e.target.value)}>{labels.slice(1).map((v,i)=><option value={i+1} key={v}>{v}</option>)}</select></Field>
 <Field label="Renovation"><select value={form.yr_renovated?1:0} onChange={e=>change('yr_renovated',+e.target.value?2014:0)}><option value={0}>Never renovated</option><option value={1}>Renovated by 2014</option></select></Field></div>
 <div className="scenario-results"><div><span>Original estimate</span><strong>{usd(original.price)}</strong></div><div><span>Updated estimate {busy?'· updating':''}</span><strong>{usd(value)}</strong></div><div><span>Change</span><strong className={delta>=0?'positive':'negative'}>{delta>=0?'+':''}{usd(delta)} ({(delta/original.price*100).toFixed(1)}%)</strong></div></div></Card>
}
export async function downloadReport(p:Property){const r=await fetch('/api/generate-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});if(!r.ok)throw new Error('Could not generate the report.');const url=URL.createObjectURL(await r.blob());const a=document.createElement('a');a.href=url;a.download='estateiq-estimate.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
