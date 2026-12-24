# EstateIQ

**Smarter insights. Better property decisions.**

EstateIQ is a property valuation and historical analytics workspace built with React, TypeScript, Tailwind CSS, shadcn-style components, Recharts, Framer Motion, FastAPI and scikit-learn. It runs a saved model locally and never retrains during a prediction.

## What is included

- Overview with dataset-derived KPIs and interactive charts
- Property prediction with location validation, derived floor area, comparable sales, grouped model contributions and a PDF report
- Debounced what-if scenarios, saved predictions in browser local storage and comparison of up to three properties
- Filterable historical market analytics and a model evaluation page
- FastAPI endpoints, OpenAPI documentation and automated API tests
- Original CSV and notebook in `data/`, separate training code in `backend/train.py`, and the fitted pipeline and evaluation in `artifacts/`

## Run locally on Windows

Install Python 3.12 and Node.js 22 or newer. Open the EstateIQ folder in VS Code and open a PowerShell terminal in the project root.

### 1. Create the Python environment

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

If the Python launcher is unavailable, use `python -m venv .venv` with Python 3.12 on your PATH. Using the executable directly avoids PowerShell activation-policy issues.

### 2. Train or use the included model

The fitted model is included. To reproduce training after changing the data or code, run

```powershell
.\.venv\Scripts\python.exe -m backend.train
```

This replaces the files in `artifacts/`. Training compares linear, ridge, random forest and histogram gradient boosting models, including tuned and log-target ridge variants. It can take several minutes. Only load Joblib artifacts from trusted sources.

### 3. Start the API

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/docs for the interactive API reference. The server loads the pipeline once at startup. Restart it after retraining.

### 4. Start the frontend

Open a second terminal in the project root.

```powershell
Set-Location frontend
npm install
npm run dev
```

Open http://127.0.0.1:5173. Vite proxies `/api` to the API on port 8000. To use another API address, set `$env:ESTATEIQ_API_URL` before starting Vite. For direct cross-origin access, configure `ESTATEIQ_ORIGINS` on the API as a comma-separated list of allowed origins. The example variables are in `.env.example`. PowerShell environment variables can be set with `$env:NAME="value"`.

For a locked frontend install, use pnpm 11 with `pnpm install --frozen-lockfile` and `pnpm dev`.

### 5. Run tests

From the project root

```powershell
.\.venv\Scripts\python.exe -m pytest -q
Set-Location frontend
npm run build
```

The tests cover valid and invalid predictions, explanation additivity, comparison, PDF generation, filtering and evaluation endpoints. The frontend build also type-checks TypeScript.

## Model evaluation

The original notebook's random split and scaling procedure reproduced R² **0.7479**. Correcting only the test-set scaling on that same filtered random split produced R² **0.7523**. These scores use the notebook's removal of the highest 1% of prices and are not directly comparable to the production pipeline's chronological holdout.

The separate pipeline retains valid expensive properties, excludes nonpositive prices and invalid layout measurements, and holds out sales from 2014-06-26 onward. Addresses appearing in the holdout are removed from training. Three-fold grouped cross-validation on the training portion selects the model. The selected **Ridge regression** achieved holdout R² **0.1047**, MAE **$128,950** and RMSE **$865,892** across 963 sales. Training used 3,555 sales.

One $26.59 million record for a 1,180 sq. ft. home has a large effect on the holdout metrics. Its correctness cannot be established from the CSV alone, so it was retained. The model should not be treated as a current market valuation. The source covers 2014-05-02 through 2014-07-10.

The pipeline derives age using the historical reference year 2014, renovation status, years since renovation, basement presence and living area per bedroom. It excludes the sale price, price per square foot, street address and sale date from model inputs. City and state/ZIP are one-hot encoded inside the fitted pipeline. The audit and model comparison results are in `artifacts/evaluation.json`.

Per-prediction contributions are sequential changes from a real training reference home, grouped by feature type. They add up to the estimate but depend on the order of changes. The model performance page uses grouped permutation importance measured by the change in holdout MAE. Neither measure establishes causation. Comparable sales are up to 20 nearby historical records in the same city and ZIP, ranked by living area, bedrooms and bathrooms.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service status |
| GET | `/metadata` | Supported locations and coverage |
| POST | `/predict` | Estimate one property |
| POST | `/compare` | Estimate one to three properties |
| GET | `/market-insights` | Historical records, with optional filters |
| GET | `/model-performance` | Evaluation and model comparison |
| POST | `/generate-report` | Download a PDF for a property |

The same routes are available under `/api` for the built frontend. POST a property object with the fields shown in `/docs`. For comparison, wrap the objects in `{"properties": [...]}`. Use a supported city and state/ZIP pair from `/metadata`. Invalid requests return HTTP 422.

## Deploy

### Single service

```powershell
Set-Location frontend
npm install
npm run build
Set-Location ..
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Use `pnpm install --frozen-lockfile` and `pnpm build` instead if you prefer the included pnpm lockfile. The API serves `frontend/dist` when it exists at startup. Visit the service root. For a managed host, install `requirements.txt`, build the frontend, include `data/data.csv` and `artifacts/`, and start Uvicorn with the host's assigned port.

### Docker

```powershell
docker build -t estateiq .
docker run --rm -p 8000:8000 estateiq
```

Visit http://localhost:8000. The image uses the included fitted model. Use a TLS reverse proxy for public hosting. Set allowed origins explicitly, add authentication and rate limiting as appropriate, and restrict access to the historical records. This reference application has no user accounts or authentication.

The API omits street addresses. The original CSV and notebook contain addresses and may contain notebook outputs. Review data rights and privacy before publishing the project or deploying it publicly. Saved predictions remain in the current browser and can be deleted from Prediction History.
