import pandas as pd

INPUTS = ['city', 'statezip', 'bedrooms', 'bathrooms', 'sqft_living', 'sqft_lot', 'floors', 'waterfront', 'view', 'condition', 'sqft_basement', 'yr_built', 'yr_renovated']
NUMERIC = ['bedrooms', 'bathrooms', 'sqft_living', 'sqft_lot', 'floors', 'waterfront', 'view', 'condition', 'sqft_basement', 'sqft_above', 'age', 'renovated', 'years_since_renovation', 'basement_present', 'area_per_bedroom']
CAT = ['city', 'statezip']
GROUPS = {
    'Location': ['city', 'statezip'],
    'Living and lot area': ['sqft_living', 'sqft_lot', 'sqft_basement'],
    'Room layout': ['bedrooms', 'bathrooms', 'floors'],
    'Construction': ['yr_built', 'yr_renovated'],
    'Amenities and condition': ['waterfront', 'view', 'condition'],
}

def engineer(frame):
    d = pd.DataFrame(frame).copy()
    # Fixed reference year matches the historical dataset's coverage.
    d['sqft_above'] = d['sqft_living'] - d['sqft_basement']
    d['age'] = 2014 - d['yr_built']
    d['renovated'] = (d['yr_renovated'] > 0).astype(int)
    d['years_since_renovation'] = (2014 - d['yr_renovated']).where(d['renovated'] == 1, 0)
    d['basement_present'] = (d['sqft_basement'] > 0).astype(int)
    d['area_per_bedroom'] = d['sqft_living'] / d['bedrooms'].clip(lower=1)
    return d[NUMERIC + CAT]
