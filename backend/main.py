import io, json, os
from contextlib import asynccontextmanager
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from .schemas import Property, Comparison
from .features import INPUTS, GROUPS

ROOT = Path(__file__).resolve().parent.parent
state = {}

@asynccontextmanager
async def lifespan(app):
    state['data'] = pd.read_csv(ROOT / 'data/data.csv')
    state['data'] = state['data'][state['data'].price > 0].copy()
    state['bundle'] = joblib.load(ROOT / 'artifacts/model.joblib')
    state['eval'] = json.loads((ROOT / 'artifacts/evaluation.json').read_text(encoding='utf-8'))
    yield
    state.clear()

app = FastAPI(title='EstateIQ API', version='1.0.0', lifespan=lifespan)
origins = os.getenv('ESTATEIQ_ORIGINS', 'http://127.0.0.1:5173,http://localhost:5173').split(',')
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=['GET','POST'], allow_headers=['Content-Type'])
router = APIRouter()

def checked(p):
    d = state['data']
    if not ((d.city == p.city) & (d.statezip == p.statezip)).any():
        raise HTTPException(422, detail='This city and ZIP combination is not supported by the dataset.')
    return p.model_dump()

def estimate(p):
    row = checked(p)
    bundle = state['bundle']
    model = bundle['pipeline']
    predict = lambda r: float(model.predict(pd.DataFrame([r], columns=INPUTS))[0])
    value = predict(row)
    ref = dict(bundle['reference'])
    prev = predict(ref)
    contributions = []
    # Sequential, grouped changes give an additive explanation relative to one training home.
    for label, keys in GROUPS.items():
        for k in keys: ref[k] = row[k]
        current = predict(ref)
        contributions.append({'name': label, 'value': current - prev})
        prev = current
    d = state['data']
    local = d[(d.city == p.city) & (d.statezip == p.statezip)].copy()
    local['distance'] = (local.sqft_living - p.sqft_living).abs() / max(p.sqft_living, 1) + (local.bedrooms - p.bedrooms).abs() * .15 + (local.bathrooms - p.bathrooms).abs() * .1
    comp = local.nsmallest(min(20, len(local)), 'distance')
    warnings = []
    for k in ['sqft_living','sqft_lot','bedrooms','bathrooms','floors']:
        lo, hi = d[k].quantile([.01,.99])
        if row[k] < lo or row[k] > hi: warnings.append(f'{k.replace("_", " ")} is outside the central 98% of historical observations.')
    return {'price': value, 'price_per_sqft': value / p.sqft_living, 'reference_price': predict(bundle['reference']), 'contributions': sorted(contributions, key=lambda x: abs(x['value']), reverse=True), 'comparables': {'median': float(comp.price.median()), 'count': len(comp)}, 'warnings': warnings, 'property': row}

@router.get('/health')
def health(): return {'status': 'ok', 'model': state['eval']['selected_model']}

@router.get('/metadata')
def metadata():
    d = state['data']
    locations = {str(city): sorted(group.statezip.unique().tolist()) for city,group in d.groupby('city')}
    return {'locations': locations, 'date_min': state['eval']['date_min'], 'date_max': state['eval']['date_max'], 'samples': len(d), 'model': state['eval']['selected_model'], 'r2': state['eval']['test']['r2']}

@router.post('/predict')
def predict(p: Property): return estimate(p)

@router.post('/compare')
def compare(body: Comparison): return [estimate(p) for p in body.properties]

@router.get('/market-insights')
def market(city: str | None = None, zip: str | None = None, min_price: float = 0, max_price: float = 1e10, bedrooms: float | None = None, bathrooms: float | None = None, condition: int | None = None, min_area: float = 0, max_area: float = 1e8):
    d = state['data']
    d = d[(d.price.between(min_price,max_price)) & d.sqft_living.between(min_area,max_area)]
    for col, val in [('city',city),('statezip',zip),('bedrooms',bedrooms),('bathrooms',bathrooms),('condition',condition)]:
        if val is not None and val != '': d = d[d[col] == val]
    cols = ['price','bedrooms','bathrooms','sqft_living','sqft_lot','waterfront','condition','view','yr_built','city','statezip']
    # No addresses are exposed. All records are returned for exact filtered aggregates.
    return {'rows': d[cols].to_dict('records'), 'date_min': state['eval']['date_min'], 'date_max': state['eval']['date_max']}

@router.get('/model-performance')
def performance(): return {k:v for k,v in state['eval'].items() if k != 'audit'}

@router.post('/generate-report')
def report(p: Property):
    result = estimate(p)
    out = io.BytesIO()
    pdf = canvas.Canvas(out, pagesize=letter)
    pdf.setFillColorRGB(.06,.09,.16); pdf.rect(0, 610, 612, 182, fill=1, stroke=0)
    pdf.setFillColorRGB(1,1,1); pdf.setFont('Helvetica-Bold',22); pdf.drawString(42,745,'EstateIQ | Property estimate')
    pdf.setFont('Helvetica-Bold',32); pdf.drawString(42,680,f"${result['price']:,.0f}")
    pdf.setFillColorRGB(.06,.09,.16); pdf.setFont('Helvetica',12)
    y=580
    lines=[f"{p.city} · {p.statezip}".replace('·','|'), f'{p.bedrooms} bedrooms | {p.bathrooms:g} bathrooms | {p.sqft_living:,} sq ft', f"Estimated price per sq ft: ${result['price_per_sqft']:,.2f}", f"Comparable median: ${result['comparables']['median']:,.0f} ({result['comparables']['count']} homes)", '', 'Model contributions relative to a reference home:']
    lines += [f"{c['name']}: {c['value']:+,.0f} USD" for c in result['contributions']]
    lines += ['', 'Historical machine learning estimate. Not a professional appraisal.', 'Contributions depend on the reference home and feature order.']
    for line in lines:
        pdf.drawString(42,y,line); y-=24
    pdf.showPage(); pdf.save(); out.seek(0)
    return StreamingResponse(out, media_type='application/pdf', headers={'Content-Disposition':'attachment; filename="estateiq-estimate.pdf"'})

app.include_router(router)
app.include_router(router, prefix='/api')
if (ROOT / 'frontend/dist').is_dir():
    app.mount('/', StaticFiles(directory=ROOT / 'frontend/dist', html=True), name='frontend')
