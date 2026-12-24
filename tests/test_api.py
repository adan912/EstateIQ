from fastapi.testclient import TestClient
import pytest
from backend.main import app

@pytest.fixture(scope='module')
def client():
    with TestClient(app) as c:
        yield c

@pytest.fixture
def home(client):
    locations = client.get('/metadata').json()['locations']
    city = next(iter(locations))
    return dict(city=city, statezip=locations[city][0], bedrooms=3, bathrooms=2.25,
                sqft_living=1980, sqft_lot=7683, floors=1.5, waterfront=0,
                view=0, condition=3, sqft_basement=0, yr_built=1985, yr_renovated=0)

def test_health_and_metadata(client):
    assert client.get('/health').json()['status'] == 'ok'
    data = client.get('/metadata').json()
    assert data['locations'] and data['samples'] > 0

def test_prediction_and_explanation(client, home):
    r = client.post('/predict', json=home)
    assert r.status_code == 200, r.text
    result = r.json()
    assert result['price'] > 0
    assert result['price_per_sqft'] == pytest.approx(result['price'] / home['sqft_living'])
    assert result['reference_price'] + sum(c['value'] for c in result['contributions']) == pytest.approx(result['price'])
    assert result['comparables']['count'] > 0

def test_invalid_inputs(client, home):
    for change in [dict(city='Unsupported City'), dict(sqft_basement=2000),
                   dict(bedrooms=0), dict(yr_renovated=1900), dict(condition=8)]:
        assert client.post('/predict', json={**home, **change}).status_code == 422

def test_compare_and_report(client, home):
    r = client.post('/compare', json={'properties':[home, {**home, 'bedrooms':4}]})
    assert r.status_code == 200 and len(r.json()) == 2
    assert client.post('/compare', json={'properties':[home]*4}).status_code == 422
    pdf = client.post('/generate-report', json=home)
    assert pdf.status_code == 200
    assert pdf.headers['content-type'].startswith('application/pdf')
    assert pdf.content.startswith(b'%PDF')

def test_market_and_evaluation(client, home):
    r = client.get('/market-insights', params={'city':home['city'], 'zip':home['statezip']})
    assert r.status_code == 200 and r.json()['rows']
    assert all(x['city'] == home['city'] for x in r.json()['rows'])
    assert client.get('/market-insights', params={'city':'No such city'}).json()['rows'] == []
    e = client.get('/model-performance').json()
    assert e['feature_importance'] and e['holdout'] and e['models']
