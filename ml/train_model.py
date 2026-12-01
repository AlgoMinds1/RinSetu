"""Train a logistic repayment model on reproducible synthetic data only.

This is a pipeline/demo benchmark, not evidence of real-world performance.
Uses only the Python standard library.
"""
from __future__ import annotations
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SEED = 20261201
N = 3000
FEATURES = ["days_overdue", "missed_emis", "overdue_amount_inr", "broken_promises"]


def sigmoid(value: float) -> float:
    value = max(-30.0, min(30.0, value))
    return 1 / (1 + math.exp(-value))


def synthesize() -> list[tuple[list[float], int]]:
    rng = random.Random(SEED)
    rows = []
    for _ in range(N):
        days = rng.randint(0, 150)
        missed = min(6, max(0, int(rng.gauss(days / 32, 1.0))))
        amount = round(rng.uniform(1000, 100000), 2)
        broken = min(4, max(0, int(rng.gauss(missed * 0.38, 0.8))))
        # Positive label means paid/regularized within the observation window.
        log_odds = 1.35 - 1.15 * (days / 150) - 0.85 * (missed / 6) - 0.25 * (amount / 100000) - 0.75 * (broken / 4)
        paid = int(rng.random() < sigmoid(log_odds))
        rows.append(([days / 150, missed / 6, amount / 100000, broken / 4], paid))
    return rows


def fit(rows: list[tuple[list[float], int]]) -> tuple[list[float], float]:
    weights = [0.0] * len(FEATURES)
    bias = 0.0
    rate = 0.18
    for epoch in range(1800):
        grad = [0.0] * len(weights)
        grad_bias = 0.0
        for x, y in rows:
            error = sigmoid(sum(w * v for w, v in zip(weights, x)) + bias) - y
            for j, v in enumerate(x):
                grad[j] += error * v
            grad_bias += error
        scale = rate / len(rows)
        weights = [w - scale * g for w, g in zip(weights, grad)]
        bias -= scale * grad_bias
    return weights, bias


def main() -> None:
    rows = synthesize()
    rng = random.Random(SEED + 1)
    rng.shuffle(rows)
    split = int(len(rows) * 0.8)
    train, test = rows[:split], rows[split:]
    weights, bias = fit(train)
    predictions = [int(sigmoid(sum(w * v for w, v in zip(weights, x)) + bias) >= 0.5) for x, _ in test]
    labels = [y for _, y in test]
    accuracy = sum(p == y for p, y in zip(predictions, labels)) / len(labels)
    positive = sum(labels)
    model = {
        "model": "logistic_regression",
        "target": "paid_or_regularized_within_observation_window",
        "features": FEATURES,
        "weights": weights,
        "bias": bias,
        "normalization": {"days_overdue": 150, "missed_emis": 6, "overdue_amount_inr": 100000, "broken_promises": 4},
        "training_data": {"source": "synthetic", "rows": N, "seed": SEED},
        "validation": {"split": "random 80/20 holdout", "rows": len(test), "accuracy": round(accuracy, 4), "positive_rate": round(positive / len(labels), 4)},
        "warning": "Synthetic-data benchmark only; do not interpret as real-world predictive accuracy.",
    }
    (ROOT / "model.json").write_text(json.dumps(model, indent=2) + "\n")
    print(json.dumps(model["validation"], indent=2))
    print("Saved ml/model.json")

if __name__ == "__main__":
    main()
