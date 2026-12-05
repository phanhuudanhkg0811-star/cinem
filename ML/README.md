# UC17 ML workspace

This directory contains the offline data preparation, feature engineering, model
training and evaluation workflow for **UC17 - AI Showtime Optimization**. It is
not imported by the Spring Boot application at runtime. The backend consumes the
versioned JSON model and golden cases exported by the notebook workflow.

The training data is the shared PostgreSQL history seed used by UC17 and UC18.
For every completed showtime, the target is:

```text
active tickets / active physical seats in the screening room
```

`active` means `tickets.status IN ('ISSUED', 'CHECKED_IN')` and
`physical_seats.is_active = TRUE`. Training rows must also satisfy
`showtimes.status = 'COMPLETED'` and `showtimes.start_time < now()`.

## Layout

```text
ML/
├── calendar/special_days.csv       # Calendar contract mirrored from the seed
├── sql/uc17_training_rows.sql      # Training-row query (T2.2)
├── uc17/features.py                # Shared Python feature contract (T2.3)
├── tests/test_features.py          # Feature unit checks (unittest)
└── uc17_demand_forecast.ipynb      # EDA, training and export workflow (T2.4-T2.7)
```

Local extracts and notebook checkpoints are intentionally not committed.

## Environment and installation

Python 3.10 or newer is supported. From the repository root on PowerShell:

```powershell
python -m venv ML/.venv
ML\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r ML/requirements.txt
```

The notebook must run on a kernel that has these packages. The committed
notebook metadata names the author's local kernel; select the `ML/.venv`
interpreter (or any environment with `requirements.txt` installed) when Jupyter
or VS Code asks for a kernel. To register the virtual environment as a Jupyter
kernel:

```powershell
python -m ipykernel install --user --name cinem-ml --display-name "Python (cinem ML)"
```

The current Docker Compose database is reachable from the host at
`localhost:5433`. The ML workflow accepts an optional `UC17_DATABASE_URL`; when
it is absent, the notebook uses the same `POSTGRES_*`
variables as the rest of the repository:

```dotenv
UC17_DATABASE_URL=postgresql://cinem_user:your_password@localhost:5433/cinem_db
# Or configure the individual variables:
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_DB=cinem_db
POSTGRES_USER=cinem_user
POSTGRES_PASSWORD=your_password
```

Never commit `.env` files or database credentials.

## Prepare data and run the workflow

Start PostgreSQL and load the normal catalog before loading the 120-day history:

```powershell
docker compose up -d postgres
make db-seed
make db-seed-analytics
```

Run the feature unit checks from the repository root. They use the standard
`unittest` runner, so `pytest` is not required:

```powershell
ML\.venv\Scripts\python.exe -m unittest discover -s ML/tests -t .
```

Then open the notebook and run all cells from the top:

```powershell
jupyter lab ML
```

The notebook uses a chronological split (approximately 90 days for training,
14 for validation and 14 for the one-time test). It must use only information
available before the target Monday when constructing lag features: each lag is
the mean over all history before that Monday, not a fixed recent window. Do not move
the test boundary during hyperparameter tuning.

## Retraining and exports

When the history changes, retraining is an explicit, reviewable process:

1. Refresh the database history and regenerate the training extract.
2. Run the feature unit checks, especially the Monday as-of lag check.
3. Run all notebook cells and compare baseline, validation and final test
   metrics.
4. Inspect the golden cases and the Oracle comparison before exporting.
5. Commit only the reviewed model JSON and golden JSON under
   `cinem-backend/src/main/resources/ml/`.

`special_days.csv` mirrors the seed's inline calendar. Its `bonus` column is a
verification reference for the seed; it must not bypass the feature contract by
becoming an untracked target-specific feature.
