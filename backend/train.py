"""Train from the project root: python -m backend.train"""
import json, time
from pathlib import Path
import numpy as np
import pandas as pd
import joblib
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, OneHotEncoder, FunctionTransformer
from sklearn.compose import TransformedTargetRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor
from sklearn.model_selection import GroupKFold, cross_val_score, GridSearchCV
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
from .features import engineer, INPUTS, NUMERIC, CAT, GROUPS

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'artifacts'

def metrics(y, p):
    return {'r2': float(r2_score(y, p)), 'mae': float(mean_absolute_error(y, p)), 'rmse': float(np.sqrt(mean_squared_error(y, p)))}

def pipeline(model):
    prep = ColumnTransformer([('numeric', StandardScaler(), NUMERIC), ('location', OneHotEncoder(handle_unknown='ignore', sparse_output=False), CAT)])
    return Pipeline([('features', FunctionTransformer(engineer, validate=False)), ('preprocess', prep), ('model', model)])

def main():
    ART.mkdir(exist_ok=True)
    raw = pd.read_csv(ROOT / 'data/data.csv')
    d = raw.drop_duplicates().copy()
    d['date'] = pd.to_datetime(d['date'], errors='coerce')
    audit = {'rows': len(raw), 'missing': int(raw.isna().sum().sum()), 'duplicates': int(raw.duplicated().sum()), 'nonpositive_price': int((raw.price <= 0).sum()), 'zero_bedrooms': int((raw.bedrooms <= 0).sum()), 'inconsistent_area': int((raw.sqft_living != raw.sqft_above + raw.sqft_basement).sum()), 'price_p99': float(raw.price.quantile(.99)), 'numeric_correlation': raw.select_dtypes('number').corr().round(3).fillna(0).to_dict()}
    d = d.dropna(subset=INPUTS + ['date', 'price', 'street'])
    d = d[(d.price > 0) & (d.bedrooms > 0) & (d.bathrooms > 0) & (d.sqft_living == d.sqft_above + d.sqft_basement) & (d.sqft_basement >= 0)]
    d['property_id'] = (d.street.str.strip().str.lower() + '|' + d.statezip.str.strip().str.lower())
    # Reproduce the notebook's random split and scaling behavior on its cleaned data.
    from sklearn.model_selection import train_test_split
    b = raw[(raw.price > 0) & (raw.bedrooms > 0) & (raw.bathrooms > 0)].copy()
    b = b[b.price < b.price.quantile(.99)].drop_duplicates()
    b['date'] = pd.to_datetime(b.date)
    b['year'] = b.date.dt.year
    b['month'] = b.date.dt.month
    b['house_age'] = 2014 - b.yr_built
    b['is_renovated'] = (b.yr_renovated > 0).astype(int)
    bx = pd.get_dummies(b.drop(columns=['price','date','street','country','yr_built','yr_renovated','sqft_above']), columns=['city','statezip'], drop_first=True, dtype=int)
    xt, xv, yt, yv = train_test_split(bx, b.price, test_size=.2, random_state=42)
    sc = StandardScaler()
    bt = sc.fit_transform(xt)
    base = LinearRegression().fit(bt, yt)
    baseline = metrics(yv, base.predict(sc.fit_transform(xv)))
    corrected = metrics(yv, base.predict(StandardScaler().fit(xt).transform(xv)))
    # Hold out the latest dates, then purge any matching property from training.
    cutoff = d.date.quantile(.8).normalize()
    test = d[d.date >= cutoff].copy()
    train = d[(d.date < cutoff) & ~d.property_id.isin(test.property_id)].copy()
    X, y = train[INPUTS], train.price
    models = {'Linear regression': LinearRegression(), 'Ridge regression': Ridge(alpha=10), 'Random forest': RandomForestRegressor(n_estimators=160, min_samples_leaf=3, max_features=.8, random_state=42, n_jobs=-1), 'Histogram gradient boosting': HistGradientBoostingRegressor(max_iter=220, max_leaf_nodes=15, l2_regularization=5, random_state=42)}
    results = []
    cv = GroupKFold(n_splits=3)
    for name, model in models.items():
        print('Evaluating', name, flush=True)
        pipe = pipeline(model)
        scores = cross_val_score(pipe, X, y, groups=train.property_id, cv=cv, scoring='r2', error_score='raise')
        pipe.fit(X, y)
        start = time.perf_counter()
        pred = pipe.predict(X.iloc[:1])
        latency = (time.perf_counter() - start) * 1000
        results.append({'name': name, 'cv_r2': float(scores.mean()), 'cv_folds': scores.tolist(), 'train': metrics(y, pipe.predict(X)), 'latency_ms': latency})
    # Tune regularization on training groups only. Also evaluate a log-target alternative.
    search = GridSearchCV(pipeline(Ridge()), {'model__alpha': [1, 10, 100, 300]}, cv=cv, scoring='r2')
    search.fit(X, y, groups=train.property_id)
    for name, estimator, scores in [
        ('Tuned ridge regression', search.best_estimator_, [search.cv_results_[f'split{i}_test_score'][search.best_index_] for i in range(3)]),
        ('Log-target ridge', TransformedTargetRegressor(regressor=pipeline(Ridge(alpha=10)), func=np.log1p, inverse_func=np.expm1), None),
    ]:
        if scores is None:
            scores = cross_val_score(estimator, X, y, groups=train.property_id, cv=cv, scoring='r2')
        estimator.fit(X, y)
        start = time.perf_counter(); estimator.predict(X.iloc[:1]); latency = (time.perf_counter()-start)*1000
        models[name] = estimator
        results.append({'name': name, 'cv_r2': float(np.mean(scores)), 'cv_folds': list(map(float,scores)), 'train': metrics(y, estimator.predict(X)), 'latency_ms': latency})
    winner = max(results, key=lambda r: r['cv_r2'])['name']
    selected = (models[winner] if winner in ['Tuned ridge regression','Log-target ridge'] else pipeline(models[winner])).fit(X, y)
    pred = selected.predict(test[INPUTS])
    test_metrics = metrics(test.price, pred)
    # Grouped permutation on the untouched holdout measures change in MAE.
    # This is predictive importance, not a causal effect.
    rng = np.random.default_rng(42)
    importance = []
    for label, columns in GROUPS.items():
        changes = []
        for _ in range(5):
            shuffled = test[INPUTS].copy()
            order = rng.permutation(len(shuffled))
            shuffled.loc[:, columns] = shuffled[columns].iloc[order].to_numpy()
            changes.append(mean_absolute_error(test.price, selected.predict(shuffled)) - test_metrics['mae'])
        importance.append({'name': label, 'mae_increase': float(np.mean(changes))})
    importance.sort(key=lambda r: r['mae_increase'], reverse=True)
    # Reference is a real training row nearest numeric medians; no test data used.
    numeric = X.select_dtypes('number')
    distance = ((numeric - numeric.median()).abs() / numeric.std().replace(0, 1)).sum(axis=1)
    reference = X.loc[distance.idxmin()].to_dict()
    joblib.dump({'pipeline': selected, 'reference': reference}, ART / 'model.joblib')
    for row in results:
        row['selected'] = row['name'] == winner
    report = {'selected_model': winner, 'test': test_metrics, 'training_samples': len(train), 'test_samples': len(test), 'cutoff': str(cutoff.date()), 'date_min': str(d.date.min().date()), 'date_max': str(d.date.max().date()), 'models': results, 'feature_importance': importance, 'notebook_reproduced': baseline, 'notebook_scaling_corrected': corrected, 'notebook_reported_r2': .7479, 'audit': audit, 'holdout': [{'actual': float(a), 'predicted': float(p)} for a,p in zip(test.price, pred)]}
    (ART / 'evaluation.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(winner, test_metrics, flush=True)

if __name__ == '__main__':
    main()
