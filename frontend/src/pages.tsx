import React, {useMemo, useState} from 'react';
import {Activity, ArrowRight, BarChart3, Building2, CircleDollarSign, Database, Download, House, MapPin, Maximize2, Plus, Ruler, Search, Target, Trash2, RotateCcw, Layers3} from 'lucide-react';
import {Button, Card, Empty, HouseArt} from './ui';
import {Bars, ChartCard, grouped, Heatmap, histogram, median, ScatterPlot} from './charts';
import {compact, Evaluation, MarketRow, Metadata, Result, Saved, usd} from './types';
import {downloadReport} from './prediction';

export function KPI({label,value,detail,icon:Icon}:{label:string;value:string;detail:string;icon:React.ComponentType<{size?:number}>}){return <Card className="kpi"><div className="kpi-top"><span>{label}</span><span className="kpi-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{detail}</small></Card>}
export function Overview({rows,meta,evaluation,history,onPredict,onHistory,onView}:{rows:MarketRow[];meta:Metadata;evaluation:Evaluation;history:Saved[];onPredict:()=>void;onHistory:()=>void;onView:(s:Saved)=>void}) {
 const prices=rows.map(r=>r.price);
 const cities=grouped(rows,'city',20).slice(0,6);
 return <>
 <section className="welcome"><div className="welcome-copy"><div className="eyebrow"><span className="eyebrow-line"/> ESTATEIQ WORKSPACE</div><h1>Property Intelligence Dashboard</h1><p>Explore historical market trends and estimate property values with machine learning.</p><Button onClick={onPredict}><Plus size={17}/> New Prediction <ArrowRight size={16}/></Button></div><div className="welcome-art"><HouseArt large/></div></section>
 <div className="kpi-grid">
 <KPI label="Total properties" value={rows.length.toLocaleString()} detail="Historical sales records" icon={Building2}/>
 <KPI label="Median property price" value={usd(median(prices))} detail="Across the dataset" icon={CircleDollarSign}/>
 <KPI label="Median price / sq. ft." value={usd(median(rows.map(r=>r.price/r.sqft_living)),2)} detail="Based on living area" icon={Ruler}/>
 <KPI label="Model R² score" value={evaluation.test.r2.toFixed(3)} detail="Chronological holdout" icon={Activity}/>
 </div>
 <div className="overview-charts"><ChartCard title="Property Price Distribution" subtitle="Number of historical sales by price band"><Bars data={histogram(prices,12,true)} counts height={260}/><div className="chart-note">Highest 1% grouped into the final band.</div></ChartCard>
 <ChartCard title="Median Price by City" subtitle="Highest medians · 20+ sales per city"><Bars data={cities} horizontal height={260}/></ChartCard></div>
 <Card className="table-card"><div className="section-head"><div><h2>Recent Predictions</h2><p>Your latest saved property estimates.</p></div>{history.length>0&&<Button variant="outline" onClick={onHistory}>View history <ArrowRight size={15}/></Button>}</div>
 {history.length?<HistoryTable items={history.slice(0,5)} onView={onView}/>:<Empty title="No saved predictions yet" description="Create your first estimate and save it to build your prediction history."><Button variant="outline" onClick={onPredict}>Create a prediction <ArrowRight size={15}/></Button></Empty>}</Card>
 <div className="footnote"><Database size={14}/> Historical coverage · {meta.date_min} to {meta.date_max}</div>
 </>;
}
function HistoryTable({items,onView,children}:{items:Saved[];onView:(s:Saved)=>void;children?:(s:Saved)=>React.ReactNode}) {
 return <div className="table-scroll"><table><thead><tr><th>Saved date</th><th>City</th><th>Bedrooms</th><th>Bathrooms</th><th>Living area</th><th>Estimate</th><th>Actions</th></tr></thead><tbody>{items.map(s=><tr key={s.id}><td>{new Date(s.date).toLocaleDateString()}</td><td>{s.result.property.city}</td><td>{s.result.property.bedrooms}</td><td>{s.result.property.bathrooms}</td><td>{s.result.property.sqft_living.toLocaleString()} sq. ft.</td><td className="table-price">{usd(s.result.price)}</td><td><div className="inline-actions"><Button variant="ghost" onClick={()=>onView(s)}>View</Button>{children?.(s)}</div></td></tr>)}</tbody></table></div>;
}
export function HistoryPage({items,onView,onDelete,onReload,onCompare,onNew,notify}:{items:Saved[];onView:(s:Saved)=>void;onDelete:(id:string)=>void;onReload:(s:Saved)=>void;onCompare:(r:Result[])=>void;onNew:()=>void;notify:(s:string)=>void}) {
 const [query,setQuery]=useState('');const [selected,setSelected]=useState<string[]>([]);
 const filtered=items.filter(s=>(s.result.property.city+' '+s.result.property.statezip+' '+new Date(s.date).toLocaleDateString()).toLowerCase().includes(query.toLowerCase()));
 const toggle=(id:string)=>setSelected(a=>a.includes(id)?a.filter(x=>x!==id):a.length<3?[...a,id]:a);
 return <><div className="page-heading"><div className="eyebrow"><span className="eyebrow-line"/> SAVED WORKSPACE</div><h1>Prediction History</h1><p>Review and compare estimates saved in this browser.</p></div>
 <Card className="table-card"><div className="section-head"><div className="search-box"><Search size={17}/><input placeholder="Search city or ZIP code" value={query} onChange={e=>setQuery(e.target.value)}/></div><Button variant="outline" disabled={selected.length<2} onClick={()=>onCompare(items.filter(s=>selected.includes(s.id)).map(s=>s.result))}><Layers3 size={16}/> Compare ({selected.length}/3)</Button></div>
 {filtered.length?<><p className="muted">Select up to three properties to compare.</p><HistoryTable items={filtered} onView={onView}>{s=><><input type="checkbox" aria-label={'Select '+s.result.property.city+' for comparison'} checked={selected.includes(s.id)} disabled={selected.length>=3&&!selected.includes(s.id)} onChange={()=>toggle(s.id)}/><Button variant="ghost" title="Reload property details" aria-label="Reload property details" onClick={()=>onReload(s)}><RotateCcw size={15}/></Button><Button variant="ghost" title="Download report" aria-label="Download report" onClick={()=>downloadReport(s.result.property).then(()=>notify('Report downloaded')).catch(e=>notify(e.message))}><Download size={15}/></Button><Button variant="ghost" title="Delete prediction" aria-label="Delete prediction" onClick={()=>{onDelete(s.id);setSelected(a=>a.filter(x=>x!==s.id))}}><Trash2 size={15}/></Button></>}</HistoryTable></>:<Empty title={query?'No matching predictions':'No saved predictions yet'} description={query?'Try another city or ZIP code.':'Save an estimate to see it here.'}><Button variant="outline" onClick={query?()=>setQuery(''):onNew}>{query?'Clear search':'New prediction'}</Button></Empty>}</Card></>;
}

export function MarketPage({rows,meta}:{rows:MarketRow[];meta:Metadata}) {
 const initial={city:'',zip:'',min:'',max:'',beds:'',baths:'',condition:'',areaMin:'',areaMax:''};
 const [f,setF]=useState(initial);
 const update=(k:keyof typeof f,v:string)=>setF(a=>({...a,[k]:v,...(k==='city'?{zip:''}:{})}));
 const filtered=useMemo(()=>rows.filter(r=>(!f.city||r.city===f.city)&&(!f.zip||r.statezip===f.zip)&&(!f.beds||r.bedrooms===+f.beds)&&(!f.baths||r.bathrooms===+f.baths)&&(!f.condition||r.condition===+f.condition)&&(!f.min||r.price>=+f.min)&&(!f.max||r.price<=+f.max)&&(!f.areaMin||r.sqft_living>=+f.areaMin)&&(!f.areaMax||r.sqft_living<=+f.areaMax)),[rows,f]);
 const options=(key:'bedrooms'|'bathrooms')=>[...new Set(rows.map(r=>r[key]))].sort((a,b)=>a-b);
 const select=(key:keyof typeof f,label:string,values:(string|number)[]) => <label className="field"><span>{label}</span><select value={f[key]} onChange={e=>update(key,e.target.value)}><option value="">All</option>{values.map(v=><option key={v} value={v}>{v}</option>)}</select></label>;
 const numeric=(key:keyof typeof f,label:string)=><label className="field"><span>{label}</span><input type="number" min="0" placeholder="No limit" value={f[key]} onChange={e=>update(key,e.target.value)}/></label>;
 const scatter=filtered.filter((_,i)=>i%Math.max(1,Math.ceil(filtered.length/450))===0).map(r=>({area:r.sqft_living,price:r.price}));
 const age=filtered.filter((_,i)=>i%Math.max(1,Math.ceil(filtered.length/450))===0).map(r=>({age:2014-r.yr_built,price:r.price}));
 return <><div className="page-heading"><div className="eyebrow"><span className="eyebrow-line"/> HISTORICAL ANALYTICS</div><h1>Market Insights</h1><p>Explore recorded sales from {meta.date_min} to {meta.date_max}. Prices reflect this historical dataset.</p></div>
 <Card className="filter-card"><div className="section-head"><h2>Explore filters</h2><Button variant="ghost" onClick={()=>setF(initial)}><RotateCcw size={15}/> Reset filters</Button></div><div className="filter-grid">
 {select('city','City',Object.keys(meta.locations))}{select('zip','ZIP code',f.city?meta.locations[f.city]:[...new Set(rows.map(r=>r.statezip))].sort())}{select('beds','Bedrooms',options('bedrooms'))}{select('baths','Bathrooms',options('bathrooms'))}{select('condition','Condition',[1,2,3,4,5])}
 {numeric('min','Min price ($)')}{numeric('max','Max price ($)')}{numeric('areaMin','Min area (sq. ft.)')}{numeric('areaMax','Max area (sq. ft.)')}</div><div className="chart-note">{filtered.length.toLocaleString()} matching properties</div></Card>
 {!filtered.length?<Card><Empty title="No matching properties" description="Adjust or reset your filters to see historical sales."><Button variant="outline" onClick={()=>setF(initial)}>Reset filters</Button></Empty></Card>:<div className="analytics-grid">
 <ChartCard title="Property Price Distribution" subtitle="Sales by price band · upper 1% grouped"><Bars data={histogram(filtered.map(r=>r.price),12,true)} counts/></ChartCard>
 <ChartCard title="Living Area vs. Price" subtitle="Living area in square feet and sale price"><ScatterPlot data={scatter} x="area" y="price" xLabel="Living area (sq. ft.)" yLabel="Price"/></ChartCard>
 <ChartCard title="Median Price by City" subtitle="Top cities by median historical sale price"><Bars data={grouped(filtered,'city').slice(0,8)} horizontal/></ChartCard>
 <ChartCard title="Price by Bedrooms" subtitle="Median price by bedroom count"><Bars data={grouped(filtered,'bedrooms').sort((a,b)=>+a.name- +b.name)}/></ChartCard>
 <ChartCard title="Waterfront Comparison" subtitle="Median sale price by waterfront status"><Bars data={grouped(filtered,'waterfront').map(v=>({...v,name:v.name==='1'?'Waterfront':'Non-waterfront'}))}/></ChartCard>
 <ChartCard title="Condition vs. Price" subtitle="Median price by recorded condition level"><Bars data={grouped(filtered,'condition').sort((a,b)=>+a.name- +b.name)}/></ChartCard>
 <ChartCard title="Property Age vs. Price" subtitle="Age at the 2014 reference year"><ScatterPlot data={age} x="age" y="price" xLabel="Age (years)" yLabel="Price"/></ChartCard>
 <ChartCard title="Feature Correlation" subtitle="Pearson correlation across filtered sales"><Heatmap rows={filtered}/></ChartCard>
 </div>}</>;
}
export function PerformancePage({evaluation:e}:{evaluation:Evaluation}) {
 const points=e.holdout.map(r=>({...r,residual:r.actual-r.predicted}));
 return <><div className="page-heading"><div className="eyebrow"><span className="eyebrow-line"/> MODEL EVALUATION</div><h1>Model Performance</h1><p>Evaluate the selected model on later sales held out from training.</p></div>
 <div className="kpi-grid"><KPI label="R² score" value={e.test.r2.toFixed(3)} detail="Chronological holdout" icon={Target}/><KPI label="Mean absolute error" value={compact(e.test.mae)} detail="Average absolute error" icon={Activity}/><KPI label="Root mean squared error" value={compact(e.test.rmse)} detail="Weights large errors more" icon={BarChart3}/><KPI label="Training samples" value={e.training_samples.toLocaleString()} detail={e.test_samples+' held-out sales'} icon={Database}/></div>
 <Card className="model-banner"><span className="section-icon"><Layers3 size={20}/></span><div><strong>{e.selected_model}</strong><p>Selected by grouped cross-validation on training data. Holdout begins {e.cutoff}.</p></div><span className="badge">Selected model</span></Card>
 <div className="analytics-grid"><ChartCard title="Actual vs. Predicted" subtitle="Held-out sale prices in USD"><ScatterPlot data={points} x="actual" y="predicted" xLabel="Actual price" yLabel="Predicted price"/></ChartCard>
 <ChartCard title="Residual Distribution" subtitle="Actual price minus predicted price"><Bars counts data={histogram(points.map(r=>r.residual),16,true)}/></ChartCard>
 <ChartCard title="Residuals vs. Predicted" subtitle="A zero residual indicates an exact estimate"><ScatterPlot data={points} x="predicted" y="residual" xLabel="Predicted price" yLabel="Residual" residual/></ChartCard>
 <ChartCard title="Feature Importance" subtitle="Increase in holdout MAE when each feature group is shuffled"><Bars data={(e.feature_importance||[]).map(r=>({name:r.name,value:r.mae_increase}))} horizontal height={250} valueLabel="MAE increase"/></ChartCard>
 <Card className="summary-card"><h2>Understanding the metrics</h2><dl className="definitions"><div><dt>R² score</dt><dd>Measures how much variation the model explains relative to predicting the mean. It can be negative.</dd></div><div><dt>MAE</dt><dd>The average absolute difference between predicted and actual prices.</dd></div><div><dt>RMSE</dt><dd>Highlights larger errors by squaring errors before averaging.</dd></div></dl></Card></div>
 <Card className="table-card"><h2>Model Comparison</h2><p>Grouped cross-validation keeps repeated addresses together. Training R² is measured on fitted data.</p><div className="table-scroll"><table><thead><tr><th>Model</th><th>CV R²</th><th>Training R²</th><th>Prediction latency</th></tr></thead><tbody>{e.models.map(m=><tr key={m.name}><td>{m.name} {m.selected&&<span className="badge">Selected</span>}</td><td>{m.cv_r2.toFixed(3)}</td><td>{m.train.r2.toFixed(3)}</td><td>{m.latency_ms.toFixed(1)} ms</td></tr>)}</tbody></table></div></Card>
 <div className="warning-box">Historical sales cover {e.date_min} to {e.date_max}. A very high-priced held-out record strongly affects R² and RMSE. The dataset alone cannot establish whether that price is correct. Estimates may not generalize to today's market.</div>
 </>;
}
