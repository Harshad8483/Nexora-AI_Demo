from pathlib import Path
import joblib
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.linear_model import LogisticRegression, Ridge

ARTIFACT_DIR = Path(__file__).resolve().parent.parent / "model_artifacts"
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)


class NexoraMLSuite:
    """Trains, caches via joblib, and serves lightweight Scikit-learn models."""

    def __init__(self) -> None:
        self.delay_model_path = ARTIFACT_DIR / "project_delay_rf.joblib"
        self.churn_model_path = ARTIFACT_DIR / "customer_churn_lr.joblib"
        self.delay_model = self._load_or_train_delay_model()
        self.churn_model = self._load_or_train_churn_model()

    def _load_or_train_delay_model(self) -> RandomForestClassifier:
        if self.delay_model_path.exists():
            return joblib.load(self.delay_model_path)

        rng = np.random.default_rng(42)
        n_samples = 400
        # Features: [progress_gap, burn_ratio, blocked_ratio, days_remaining, team_workload]
        progress_gap = rng.uniform(0, 100, n_samples)
        burn_ratio = rng.uniform(0.2, 1.5, n_samples)
        blocked_ratio = rng.uniform(0, 0.6, n_samples)
        days_remaining = rng.integers(-15, 90, n_samples)
        team_workload = rng.uniform(40, 125, n_samples)

        X = np.column_stack(
            [progress_gap, burn_ratio, blocked_ratio, days_remaining, team_workload]
        )
        risk_signal = (
            0.03 * progress_gap
            + 1.6 * np.maximum(burn_ratio - 0.85, 0)
            + 3.5 * blocked_ratio
            + np.where(days_remaining < 14, 1.3, 0.0)
            + 0.035 * np.maximum(team_workload - 85, 0)
        )
        y = (risk_signal > 2.35).astype(int)

        clf = RandomForestClassifier(n_estimators=60, max_depth=6, random_state=42)
        clf.fit(X, y)
        joblib.dump(clf, self.delay_model_path)
        return clf

    def _load_or_train_churn_model(self) -> LogisticRegression:
        if self.churn_model_path.exists():
            return joblib.load(self.churn_model_path)

        rng = np.random.default_rng(99)
        n_samples = 400
        # Features: [health_score (0-100), satisfaction (1-5), linked_project_risk (0-1)]
        health = rng.uniform(20, 100, n_samples)
        satisfaction = rng.uniform(1.5, 5.0, n_samples)
        linked_risk = rng.uniform(0.0, 1.0, n_samples)

        X = np.column_stack([health, satisfaction, linked_risk])
        logit = 3.2 - 0.055 * health - 0.65 * satisfaction + 1.8 * linked_risk
        y = (logit > -0.8).astype(int)

        clf = LogisticRegression(random_state=42)
        clf.fit(X, y)
        joblib.dump(clf, self.churn_model_path)
        return clf

    def predict_project_delay(
        self,
        progress_pct: float,
        budget: float,
        spent: float,
        blocked_tasks: int,
        total_tasks: int,
        days_remaining: int,
        team_workload: float,
    ) -> float:
        progress_gap = max(0.0, 100.0 - progress_pct)
        burn_ratio = (spent / budget) if budget > 0 else 0.5
        blocked_ratio = (blocked_tasks / total_tasks) if total_tasks > 0 else 0.0
        features = np.array(
            [[progress_gap, burn_ratio, blocked_ratio, days_remaining, team_workload]]
        )
        prob = float(self.delay_model.predict_proba(features)[0][1])
        return round(min(max(prob, 0.02), 0.98), 3)

    def predict_customer_churn(
        self, health_score: float, satisfaction_score: float, linked_project_risk: float
    ) -> float:
        features = np.array([[health_score, satisfaction_score, linked_project_risk]])
        prob = float(self.churn_model.predict_proba(features)[0][1])
        return round(min(max(prob, 0.02), 0.97), 3)

    def detect_numeric_anomalies(self, values: list[float]) -> list[int]:
        if len(values) < 4:
            return []
        arr = np.array(values, dtype=float).reshape(-1, 1)
        if np.std(arr) < 1e-6:
            return []
        iso = IsolationForest(contamination=0.15, random_state=42)
        preds = iso.fit_predict(arr)
        return [idx for idx, pred in enumerate(preds) if pred == -1]

    def forecast_series(self, values: list[float], horizon: int = 3) -> list[float]:
        if not values:
            return [0.0] * horizon
        if len(values) == 1:
            base = values[0]
            return [round(base * (1 + 0.03 * (i + 1)), 2) for i in range(horizon)]

        x = np.arange(len(values)).reshape(-1, 1)
        y = np.array(values, dtype=float)
        model = Ridge(alpha=1.0)
        model.fit(x, y)
        future_x = np.arange(len(values), len(values) + horizon).reshape(-1, 1)
        preds = model.predict(future_x)
        return [round(max(float(p), 0.0), 2) for p in preds]


ml_suite = NexoraMLSuite()
