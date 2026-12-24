import React, {useCallback, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity, BarChart3, BookOpen, CheckCircle2, ChevronRight, CircleHelp, ClipboardList, House, LayoutDashboard, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X, ArrowRight, Download, Layers3} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'framer-motion';
import {api, Evaluation, MarketRow, Metadata, Property, Result, Saved, usd} from './types';
import {Button, Card, HouseArt, Loading, Logo, Modal} from './ui';
import {HistoryPage, MarketPage, Overview, PerformancePage} from './pages';
import {downloadReport, PredictionPage} from './prediction';
import './style.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';

type Page='Overview'|'Price Prediction'|'Market Insights'|'Model Performance'|'Prediction History';
const nav:{name:Page;icon:typeof House}[]=[{name:'Overview',icon:LayoutDashboard},{name:'Price Prediction',icon:House},{name:'Market Insights',icon:BarChart3},{name:'Model Performance',icon:Activity},{name:'Prediction History',icon:ClipboardList}];
function readSaved():Saved[]{try{const data=JSON.parse(localStorage.getItem('estateiq-history')||'[]');return Array.isArray(data)?data.filter(x=>x?.id&&x?.result?.property&&typeof x.result.price==='number'):[]}catch{return []}}
function App(){
 const [page,setPage]=useState<Page>('Overview');const [meta,setMeta]=useState<Metadata|null>(null);const [rows,setRows]=useState<MarketRow[]>([]);const [evaluation,setEvaluation]=useState<Evaluation|null>(null);
 const [error,setError]=useState('');const [attempt,setAttempt]=useState(0);
 const [dark,setDark]=useState(()=>localStorage.getItem('estateiq-theme')==='dark');
 const [collapsed,setCollapsed]=useState(false);const [mobile,setMobile]=useState(false);
 const [history,setHistory]=useState<Saved[]>(readSaved);const [initial,setInitial]=useState<Property|null>(null);const [formKey,setFormKey]=useState(0);
 const [dialog,setDialog]=useState<'help'|'about'|'view'|'compare'|null>(null);const [view,setView]=useState<Saved|null>(null);
 const [comparison,setComparison]=useState<Result[]>([]);const [compareIds,setCompareIds]=useState<string[]>([]);const [compareBusy,setCompareBusy]=useState(false);
 const [toast,setToast]=useState('');const timer=React.useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const notify=useCallback((message:string)=>{setToast(message);clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),3500)},[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('estateiq-theme',dark?'dark':'light')},[dark]);
 useEffect(()=>{localStorage.setItem('estateiq-history',JSON.stringify(history))},[history]);
 useEffect(()=>{const controller=new AbortController();setError('');Promise.all([api<Metadata>('/metadata',undefined,controller.signal),api<{rows:MarketRow[]}>('/market-insights',undefined,controller.signal),api<Evaluation>('/model-performance',undefined,controller.signal)]).then(([m,r,e])=>{setMeta(m);setRows(r.rows);setEvaluation(e)}).catch(e=>{if(e.name!=='AbortError')setError('Unable to connect to the EstateIQ API. Start the backend and retry.')});return()=>controller.abort()},[attempt]);
 const go=(p:Page)=>{setPage(p);setMobile(false);window.scrollTo({top:0,behavior:'instant'})};
 const newPrediction=(p:Property|null=null)=>{setInitial(p);setFormKey(k=>k+1);setDialog(null);go('Price Prediction')};
 const save=(r:Result)=>{setHistory(h=>[{id:crypto.randomUUID(),date:new Date().toISOString(),result:r},...h]);notify('Prediction saved to this browser')};
 const openCompare=(r:Result[])=>{setComparison(r);setCompareIds([]);setDialog('compare')};
 const openView=(s:Saved)=>{setView(s);setDialog('view')};
 const compare=async()=>{const properties=[...comparison.map(r=>r.property),...history.filter(s=>compareIds.includes(s.id)).map(s=>s.result.property)];setCompareBusy(true);try{const result=await api<Result[]>('/compare',{properties});setComparison(result);setCompareIds([])}catch(e){notify((e as Error).message)}finally{setCompareBusy(false)}};
 const reduced=useReducedMotion();
 return <div className={'app '+(collapsed?'collapsed ':'')+(mobile?'mobile-open':'')}>
 {mobile&&<button className="sidebar-backdrop" aria-label="Close navigation" onClick={()=>setMobile(false)}/>}
 <aside className="sidebar"><div className="sidebar-brand"><Logo small={collapsed}/><button className="collapse-button" title={collapsed?'Expand sidebar':'Collapse sidebar'} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen size={17}/>:<PanelLeftClose size={17}/>}</button><button className="mobile-close" aria-label="Close navigation" onClick={()=>setMobile(false)}><X size={19}/></button></div>
 <div className="sidebar-label">WORKSPACE</div><nav aria-label="Main navigation">{nav.map(({name,icon:Icon})=><button key={name} aria-label={name} title={name} className={'nav-item '+(page===name?'active':'')} aria-current={page===name?'page':undefined} onClick={()=>go(name)}><Icon size={19}/><span>{name}</span></button>)}</nav>
 <div className="sidebar-bottom"><div className="sidebar-label">GENERAL</div><button className="nav-item" onClick={()=>setDialog('about')} title="About the Project"><BookOpen size={19}/><span>About the Project</span></button><button className="nav-item" onClick={()=>setDark(!dark)} title="Toggle theme">{dark?<Sun size={19}/>:<Moon size={19}/>}<span>{dark?'Light mode':'Dark mode'}</span></button>
 <div className="sidebar-foot"><span className="status-dot"/><span>Historical data workspace</span></div></div></aside>
 <div className="workspace"><header className="topbar"><div className="crumb"><button className="mobile-menu" aria-label="Open navigation" onClick={()=>setMobile(true)}><Menu size={20}/></button><span className="crumb-root">Workspace</span><ChevronRight size={15}/><strong>{page}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Toggle theme" title="Toggle theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button><span className="top-separator"/><button className="help-button" onClick={()=>setDialog('help')}><CircleHelp size={18}/><span>Help</span></button></div></header>
 <main className="content">
 {error?<Card className="error-state"><h2>Workspace unavailable</h2><p>{error}</p><Button onClick={()=>setAttempt(a=>a+1)}>Retry connection</Button></Card>:!meta||!evaluation?<Loading/>:
 <AnimatePresence mode="wait"><motion.div key={page} initial={{opacity:0,y:reduced?0:5}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:reduced?0:.15}}>
 {page==='Overview'&&<Overview rows={rows} meta={meta} evaluation={evaluation} history={history} onPredict={()=>newPrediction()} onHistory={()=>go('Prediction History')} onView={openView}/>}
 {page==='Price Prediction'&&<PredictionPage key={formKey} meta={meta} initial={initial} onSave={save} notify={notify} onCompare={openCompare}/>}
 {page==='Market Insights'&&<MarketPage rows={rows} meta={meta}/>}
 {page==='Model Performance'&&<PerformancePage evaluation={evaluation}/>}
 {page==='Prediction History'&&<HistoryPage items={history} onView={openView} onDelete={id=>{setHistory(h=>h.filter(s=>s.id!==id));notify('Prediction deleted')}} onReload={s=>newPrediction(s.result.property)} onCompare={openCompare} onNew={()=>newPrediction()} notify={notify}/>}
 </motion.div></AnimatePresence>}
 </main></div>
 {toast&&<div className="toast" role="status"><CheckCircle2 size={17}/>{toast}<button aria-label="Dismiss notification" onClick={()=>setToast('')}><X size={15}/></button></div>}
 {dialog==='help'&&<Modal title="Workspace help" onClose={()=>setDialog(null)}><p>Use Price Prediction to estimate a home's value from its location and property details. Save a result to keep it in this browser.</p><p>Market Insights explores historical sales. Model Performance explains the evaluation and its limitations.</p><Button onClick={()=>{setDialog(null);newPrediction()}}>Start a prediction <ArrowRight size={16}/></Button></Modal>}
 {dialog==='about'&&<Modal title="About EstateIQ" onClose={()=>setDialog(null)}><div className="about-art"><HouseArt/></div><p><strong>Smarter insights. Better property decisions.</strong></p><p>EstateIQ is a machine learning workspace for exploring historical property sales and generating model-based estimates. It does not provide professional appraisals or live market valuations.</p><p>Historical coverage {meta?.date_min} to {meta?.date_max}. The selected model is {meta?.model}.</p></Modal>}
 {dialog==='view'&&view&&<Modal title="Saved prediction" onClose={()=>setDialog(null)}><div className="modal-price">{usd(view.result.price)}</div><p>{view.result.property.city} · {view.result.property.statezip}</p><dl className="detail-list"><div><dt>Bedrooms</dt><dd>{view.result.property.bedrooms}</dd></div><div><dt>Bathrooms</dt><dd>{view.result.property.bathrooms}</dd></div><div><dt>Living area</dt><dd>{view.result.property.sqft_living} sq. ft.</dd></div><div><dt>Saved</dt><dd>{new Date(view.date).toLocaleString()}</dd></div></dl><div className="inline-actions"><Button onClick={()=>newPrediction(view.result.property)}>Reload details</Button><Button variant="outline" onClick={()=>downloadReport(view.result.property).then(()=>notify('Report downloaded')).catch(e=>notify(e.message))}><Download size={16}/> Report</Button></div></Modal>}
 {dialog==='compare'&&<Modal title="Compare properties" onClose={()=>setDialog(null)}><p>Compare up to three estimates using the current trained model.</p><div className="compare-list">{comparison.map((r,i)=><div key={i}><span>{r.property.city} · {r.property.sqft_living} sq. ft.</span><strong>{usd(r.price)}</strong></div>)}</div>
 {comparison.length<3&&history.length>0&&<><h3>Add saved properties</h3>{history.filter(s=>!comparison.some(r=>JSON.stringify(r.property)===JSON.stringify(s.result.property))).map(s=><label className="check" key={s.id}><input type="checkbox" checked={compareIds.includes(s.id)} disabled={!compareIds.includes(s.id)&&compareIds.length>=3-comparison.length} onChange={e=>setCompareIds(a=>e.target.checked?[...a,s.id]:a.filter(x=>x!==s.id))}/>{s.result.property.city} · {s.result.property.sqft_living} sq. ft.</label>)}<Button disabled={!compareIds.length||compareBusy} onClick={compare}><Layers3 size={16}/> Add to comparison</Button></>}
 {comparison.length===1&&<p className="muted">Save another prediction to compare multiple properties.</p>}</Modal>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>);
