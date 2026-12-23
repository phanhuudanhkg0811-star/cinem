# UC17 ML workspace

This directory contains the offline data preparation, feature engineering, model
training and evaluation workflow for **UC17 - AI Showtime Optimization**. It is
not imported by the Spring Boot application at runtime. The backend consumes the
versioned JSON model exported by the notebook workflow. At runtime, the
standalone FastAPI service in `ML/serving/` consumes that model; no golden-case
file is required by the serving path.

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
├── models/uc17-demand-model.json   # Versioned serving artifact (T3.1)
├── sql/uc17_training_rows.sql      # Training-row query (T2.2)
├── serving/                         # FastAPI forecast service (T3.6)
│   ├── app.py                        # /health, /model, /heatmap, /propose
│   ├── candidates.py                 # Candidate generation and feature join
│   ├── optimizer.py                  # CP-SAT assignment optimizer with greedy fallback
│   ├── predictor.py                  # Model loading, prediction and factors
│   └── queries.py                    # Read-only PostgreSQL queries
├── uc17/features.py                # Shared Python feature contract (T2.3)
├── tests/                            # Feature, predictor, optimizer and API tests
├── requirements.txt                  # Offline notebook/training dependencies
├── requirements-serve.txt            # Runtime FastAPI dependencies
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

`requirements.txt` is for the offline notebook and training workflow.
`requirements-serve.txt` is the smaller runtime dependency set for the FastAPI
forecast service. Install the latter into the same `ML/.venv` when running the
service locally.

## Run the forecast service locally

From the repository root, start PostgreSQL first and install the serving
dependencies:

```powershell
docker compose up -d postgres
ML\.venv\Scripts\python.exe -m pip install -r ML/requirements-serve.txt
```

The service accepts `UC17_DATABASE_URL`; otherwise it builds the connection
from `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER` and
`POSTGRES_PASSWORD`. For a local database exposed on port `5433`:

```powershell
$env:UC17_DATABASE_URL = "postgresql://cinem_user:your_password@localhost:5433/cinem_db"
ML\.venv\Scripts\python.exe -m uvicorn ML.serving.app:app --host 127.0.0.1 --port 8002
```

The proposal optimizer uses OR-Tools CP-SAT as its primary scheduler. The solver
is bounded by a two-second per-day limit and can be controlled without changing
code:

```powershell
$env:UC17_CP_SAT_ENABLED = "true"
$env:UC17_CP_SAT_TIME_LIMIT_SECONDS = "2.0"
```

The former `UC17_GLOBAL_OPTIMIZER_ENABLED` and
`UC17_GLOBAL_SOLVER_TIME_LIMIT_SECONDS` names are deprecated but still read
when the new `UC17_CP_SAT_*` variable is not set. The optimizer logs the
scheduler used and the reason for fallback.

If CP-SAT is disabled, unavailable, infeasible or cannot produce a valid
proposal, the deterministic greedy scheduler is used as a fallback. CP-SAT
chooses the number of new showtimes and their room, slot and movie assignments
from all valid candidates; it does not receive a slot budget from Greedy. The
round-robin baseline remains a safety comparator and is selected whenever it has
higher revenue on the same feasible proposal positions.

The internal service endpoints are:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Process and model readiness check |
| `GET` | `/model` | Model version, training time and metrics |
| `GET` | `/heatmap?days=28` | Historical weekday/slot occupancy |
| `POST` | `/propose` | Deterministic CP-SAT weekly proposal for `{ "weekStart": "YYYY-MM-DD" }` |

Python validation errors return HTTP `400` with a `message` field. A missing,
invalid or incomplete model returns `ready: false`; `/propose` then returns
`503` while `/model` remains usable for diagnostics.

## Run with Docker Compose

Copy `.env.example` to `.env`, fill in the PostgreSQL values, and run from the
repository root:

```powershell
docker compose up --build
```

Compose starts `uc17-forecast` from `ML/Dockerfile`, binds it to `0.0.0.0:8002`
inside the container and exposes it only to the Compose network. It has no
published host port. The backend reaches it through
`http://uc17-forecast:8002`; local standalone backend runs use
`UC17_BASE_URL=http://localhost:8002`.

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
4. Inspect the validation/test cases and the Oracle comparison before exporting.
5. Export and commit only the reviewed model JSON under
   `ML/models/uc17-demand-model.json`. The backend does not package or load an
   ML model from `cinem-backend/src/main/resources/`.

`special_days.csv` mirrors the seed's inline calendar. Its `bonus` column is a
verification reference for the seed; it must not bypass the feature contract by
becoming an untracked target-specific feature.

## Data and model limitations

### UC17 proposal rules implemented by serving

The forecast service is read-only. It reads active rooms with active physical
seats, non-archived movies released by the target day, compatible movie/room
formats, non-cancelled showtimes already starting in the requested Vietnam-local
week, and history before the target Monday. For the current week, already-started
slots are skipped. Existing non-cancelled showtimes are returned as locked items;
Java owns the final Apply transaction through UC14.

UC14 allows starts from 08:00 local time. The model's earliest demand bucket
is 10:00, so existing shows from 08:00 up to 10:00 use that bucket for
forecasting, historical features and heatmap averages. This is an estimate
using the morning bucket. Locked shows keep their actual start and end times
for display and conflict checks, including the 15-minute cleanup. New AI
suggestions still start at 10:00 or later.

The daily movie cap is evaluated against the final state across all rooms. If
`N` is the final number of non-cancelled showtimes for a Vietnam-local day, each
movie is limited to `max(1, floor(N / 2))`; there is no single-movie exemption.
The Java Apply path repeats this check against current PostgreSQL state so a
stale proposal cannot bypass the rule.

CP-SAT chooses both the number of new showtimes and the room/slot/movie
assignments from all valid candidates. The number of showtimes is bounded by
the actual room availability, operating hours, existing-showtime conflicts,
movie duration, cleanup buffer and the final-state daily movie cap; there is no
arbitrary daily new-showtime cap and no operating-cost input in the current
contract. A showtime may start later than its forecast anchor within the same
forecast slot. Its start must precede the next anchor, or midnight for the last
slot. Expected revenue is the primary objective; movie coverage is a
tie-break, so a lower-revenue movie is not forced into the schedule merely to
cover a movie. If CP-SAT is disabled, unavailable, times out without a usable
result, or produces an invalid proposal, the deterministic greedy scheduler is
used as the fallback. The round-robin baseline is evaluated on the selected
feasible positions and may replace the proposal only when it has higher revenue
for that same proposal shape.

* The local history comes from `supabase/seeds/analytics-history.sql` and is
  simulated/demo data. It validates SQL, feature construction and end-to-end
  behavior; it is not evidence that the predicted uplift will hold for real
  customer demand.
* Retraining is manual and reviewable. There is no automatic online learning,
  proposal persistence or automatic model refresh in Phase 3.
* The optimizer is deterministic for the same database state, model artifact,
  current time and request. It applies UC14 validation again when the manager
  applies selected items.
* The proposal is advisory. Managers can remove items before applying, and an
  apply request is all-or-nothing if any selected showtime violates UC14 rules.
