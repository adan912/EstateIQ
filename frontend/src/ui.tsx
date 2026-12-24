import React from 'react';
import {X, House, LoaderCircle} from 'lucide-react';
import {Button} from './components/ui/button';
export {Button};
export function Card({children,className=''}:React.PropsWithChildren<{className?:string}>) {return <section className={'card '+className}>{children}</section>}
export function Logo({small=false}:{small?:boolean}) {return <span className={'brand '+(small?'brand-small':'')}><span className="brand-mark"><svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M7 19 20 8l13 11v14H7z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M13 27v-5m6 5v-9m6 9V15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg></span>{!small&&<span>Estate<span className="brand-iq">IQ</span></span>}</span>}
export function HouseArt({large=false}:{large?:boolean}) {return <svg className={'house-art '+(large?'large':'')} viewBox="0 0 360 210" fill="none" aria-hidden="true">
  <g stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round">
    <path d="M20 179 170 205 340 162 198 141z" opacity=".32"/><path d="m49 143 99 21 125-34-92-19z" opacity=".35"/>
    <path d="M69 101 151 119 151 175 69 156z" fill="currentColor" fillOpacity=".045"/><path d="m151 119 112-34v57l-112 33z" fill="currentColor" fillOpacity=".08"/>
    <path d="m61 101 69-55 83 17 58 24-120 36z" fill="currentColor" fillOpacity=".06"/><path d="m61 101 69-55 83 17-62 56z" fill="currentColor" fillOpacity=".07"/>
    <path d="m130 46 83 17 58 24-120 36M130 46l21 73M69 101l82 18 112-34"/>
    <path d="m97 120 24 5v43l-24-5zM166 133l25-8v23l-25 8zM206 121l35-11v22l-35 11z"/>
    <path d="m178 129 0 23m45-36v22M106 122v43M78 117l12 3v19l-12-3z"/>
    <path d="m201 60 0-18 13 3 0 19m-13-22 9-4 13 3-9 4m9-4v19l-9 4"/>
    <path d="m38 158 0-30m-9 12 9-19 9 19zm248 3 0-36m-12 18 12-25 12 25z" opacity=".6"/>
    <path d="m19 184 151 26m105-45 63-16M41 187l-17-3m283-38 23-6" opacity=".25"/>
    <path d="m86 89 54 12m-43-21 52 12m-39-22 49 11m-37-22 48 10" opacity=".35"/>
  </g></svg>}
export function Empty({title,description,children}:React.PropsWithChildren<{title:string;description:string}>) {return <div className="empty"><span className="empty-icon"><House size={21}/></span><strong>{title}</strong><p>{description}</p>{children}</div>}
export function Modal({title,onClose,children}:React.PropsWithChildren<{title:string;onClose:()=>void}>) {
  const ref=React.useRef<HTMLDivElement>(null);const close=React.useRef(onClose);close.current=onClose;
  React.useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const focusable=()=>Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')||[]);focusable()[0]?.focus();const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')close.current();if(e.key==='Tab'){const items=focusable();if(!items.length)return;if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus()}else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus()}}};window.addEventListener('keydown',fn);return()=>{window.removeEventListener('keydown',fn);previous?.focus()}},[]);
  return <div className="overlay" onMouseDown={onClose}><div ref={ref} className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e=>e.stopPropagation()}><div className="section-head"><h2>{title}</h2><Button variant="ghost" aria-label="Close dialog" onClick={onClose}><X size={18}/></Button></div>{children}</div></div>
}
export function Loading(){return <div role="status" aria-label="Loading workspace"><div className="skeleton skeleton-hero"/><div className="kpi-grid">{[0,1,2,3].map(n=><div className="skeleton skeleton-kpi" key={n}/>)}</div><div className="loading"><LoaderCircle size={18} className="spin"/> Loading workspace</div></div>}
