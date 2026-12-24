import React from 'react';
import {ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ScatterChart, Scatter, ReferenceLine, Cell} from 'recharts';
import {MarketRow, compact, usd} from './types';
import {Card} from './ui';

export const median=(a:number[])=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y);const i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
export function grouped(rows:MarketRow[], key:keyof MarketRow, min=1){const m=new Map<string,number[]>();rows.forEach(r=>{const k=String(r[key]);m.set(k,[...(m.get(k)||[]),r.price])});return [...m].filter(([,v])=>v.length>=min).map(([name,v])=>({name,value:median(v),count:v.length})).sort((a,b)=>b.value-a.value)}
export function histogram(values:number[], bins=12, cap=false){if(!values.length)return [];const s=[...values].sort((a,b)=>a-b);const lo=s[0], hi=cap?s[Math.floor((s.length-1)*.99)]:s[s.length-1];const step=(hi-lo)/bins||1;const out=Array.from({length:bins},(_,i)=>({name:compact(lo+i*step),count:0,from:lo+i*step,to:lo+(i+1)*step}));values.forEach(v=>out[Math.min(bins-1,Math.max(0,Math.floor((v-lo)/step)))].count++);return out}
const axis={fontSize:11,fill:'var(--muted)',tickLine:false,axisLine:false};
const tooltip={background:'var(--card)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)',fontSize:12};
export function ChartCard({title,subtitle,children,className=''}:React.PropsWithChildren<{title:string;subtitle:string;className?:string}>){return <Card className={'chart-card '+className}><div className="chart-title"><h3>{title}</h3><p>{subtitle}</p></div>{children}</Card>}
export function Bars({data,horizontal=false,counts=false,height=250,valueLabel='Median price'}:{data:{name:string;value?:number;count?:number}[];horizontal?:boolean;counts?:boolean;height?:number;valueLabel?:string}){
 const key=counts?'count':'value';
 return <div style={{height,minWidth:0}}><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout={horizontal?'vertical':'horizontal'} margin={{top:8,right:12,left:0,bottom:4}} barCategoryGap={horizontal?'32%':'20%'}>
 <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" horizontal={!horizontal} vertical={horizontal}/>
 {horizontal?<><XAxis type="number" {...axis} tickFormatter={v=>counts?String(v):compact(Number(v))}/><YAxis type="category" dataKey="name" {...axis} width={92}/></>:<><XAxis dataKey="name" {...axis} interval="preserveStartEnd"/><YAxis {...axis} width={48} tickFormatter={v=>counts?String(v):compact(Number(v))}/></>}
 <Tooltip contentStyle={tooltip} cursor={{fill:'var(--tint)'}} formatter={v=>[counts?String(v):usd(Number(v)),counts?'Properties':valueLabel]}/>
 <Bar dataKey={key} fill="#10a779" radius={horizontal?[0,5,5,0]:[5,5,0,0]} maxBarSize={horizontal?18:34}/></BarChart></ResponsiveContainer></div>
}
export function ScatterPlot({data,x,y,xLabel,yLabel,residual=false}:{data:Record<string,number>[];x:string;y:string;xLabel:string;yLabel:string;residual?:boolean}) {
 return <div className="plot"><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{top:10,right:20,bottom:22,left:8}}><CartesianGrid stroke="var(--border)" strokeDasharray="3 4"/>
 <XAxis type="number" dataKey={x} name={xLabel} {...axis} tickFormatter={v=>compact(Number(v))} label={{value:xLabel,position:'bottom',fill:'var(--muted)',fontSize:11}}/>
 <YAxis type="number" dataKey={y} name={yLabel} {...axis} width={64} tickFormatter={v=>compact(Number(v))}/>
 <Tooltip contentStyle={tooltip} cursor={{strokeDasharray:'3 3'}} formatter={v=>usd(Number(v))}/>
 {residual&&<ReferenceLine y={0} stroke="#d97706"/>}<Scatter data={data} fill="#10a779" fillOpacity={.55} isAnimationActive={false}/></ScatterChart></ResponsiveContainer></div>
}
export function Heatmap({rows}:{rows:MarketRow[]}) {
 const keys=['price','sqft_living','sqft_lot','bedrooms','bathrooms','condition','waterfront','view'] as const;
 const labels=['Price','Living','Lot','Beds','Baths','Condition','Waterfront','View'];
 const means=keys.map(k=>rows.reduce((s,r)=>s+r[k],0)/(rows.length||1));
 const corr=(i:number,j:number)=>{let a=0,b=0,c=0;rows.forEach(r=>{const x=r[keys[i]]-means[i],y=r[keys[j]]-means[j];a+=x*y;b+=x*x;c+=y*y});return b*c?a/Math.sqrt(b*c):0};
 return <div className="heatmap"><div/><>{labels.map(l=><span className="heat-label" key={l}>{l}</span>)}</>{labels.map((l,i)=><React.Fragment key={l}><span className="heat-label">{l}</span>{keys.map((_,j)=>{const v=corr(i,j);return <span key={j} title={labels[i]+' / '+labels[j]+': '+v.toFixed(2)} style={{background:v<0?'rgba(217,119,6,'+Math.min(.8,Math.abs(v)*.8+.06)+')':'rgba(16,150,110,'+(Math.abs(v)*.8+.06)+')',color:Math.abs(v)>.65?'white':'var(--text)'}}>{v.toFixed(2)}</span>})}</React.Fragment>)}</div>
}
