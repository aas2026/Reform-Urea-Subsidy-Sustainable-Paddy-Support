"use client";

import { useMemo, useState } from "react";
import { categories, farmer, PLACEHOLDER_VALUES } from "@/data/scorecard";
import { categorySubtotal, maxScore, totalScore } from "@/lib/score";

export default function ScoreCard() {
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  const total = useMemo(() => totalScore(categories, checked), [checked]);
  const max = maxScore(categories);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <main className="page">
      <header className="header">
        <div>
          <p className="eyebrow">Reform Urea Subsidy · Sustainable Paddy Support</p>
          <h1>Sustainable paddy score card</h1>
        </div>
        <div className="total" aria-live="polite">
          <span className="total-label">Total score</span>
          <span className="total-value" data-testid="total">
            {total}
            <small> / {max}</small>
          </span>
          <div className="bar" aria-hidden="true">
            <div className="bar-fill" style={{ width: `${(total / max) * 100}%` }} />
          </div>
        </div>
      </header>

      {PLACEHOLDER_VALUES && (
        <p className="notice" role="note">
          Demo values: category weights and activity points are placeholders until the
          capstone figures are added.
        </p>
      )}

      <section className="profile" aria-label="Farmer, plot and season">
        <dl>
          <div><dt>Farmer</dt><dd>{farmer.name}</dd></div>
          <div><dt>Farmer ID</dt><dd>{farmer.farmerId}</dd></div>
          <div><dt>Plot</dt><dd>{farmer.plotId} · {farmer.plotSize}</dd></div>
          <div><dt>Season</dt><dd>{farmer.season}</dd></div>
          <div><dt>Scheme area</dt><dd>{farmer.area}</dd></div>
        </dl>
      </section>

      <section className="grid">
        {categories.map((c) => {
          const sub = categorySubtotal(c, checked);
          return (
            <fieldset key={c.id} className="card">
              <legend>
                <span>{c.name}</span>
                <span className="subtotal" data-testid={`subtotal-${c.id}`}>
                  {sub} / {c.weight}
                </span>
              </legend>
              <ul>
                {c.activities.map((a) => (
                  <li key={a.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked.has(a.id)}
                        onChange={() => toggle(a.id)}
                      />
                      <span className="activity">{a.label}</span>
                      <span className="points">+{a.points}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          );
        })}
      </section>

      <footer className="footer">
        <button type="button" className="reset" onClick={() => setChecked(new Set())}>
          Reset
        </button>
        <p>All farmer, plot and season details are fictional.</p>
      </footer>
    </main>
  );
}
