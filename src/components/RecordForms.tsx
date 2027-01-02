"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { removeRecord, saveRecord, type SaveRecordState } from "@/app/records/actions";
import { kindsFor, TEXT_MAX, type RecordField, type RecordKind, type Tab } from "@/data/records";
import { currentSeason, farmer } from "@/data/scorecard";
import { isAsked, ofKind, type FieldRecord } from "@/lib/records";
import { fill } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import ScoreCardLink from "./ScoreCardLink";
import TableScroll from "./TableScroll";

const idle: SaveRecordState = { status: "idle", turn: 0, errors: [] };

function Field({
  kind,
  f,
  value,
  invalid,
  onChoose,
}: {
  kind: string;
  f: RecordField;
  value: string;
  invalid: boolean;
  onChoose: (value: string) => void;
}) {
  const { t, pick } = useLanguage();
  const id = `${kind}-${f.id}`;
  const required = f.required || f.when !== undefined;
  const common = {
    id,
    name: f.id,
    required,
    defaultValue: value,
    "aria-invalid": invalid || undefined,
    "aria-describedby": f.hint ? `${id}-hint` : undefined,
  };
  return (
    <div className="field">
      <label htmlFor={id}>
        <span>{pick(f.label)}{!required && <small className="optional"> {t("optional")}</small>}</span>
      </label>
      {f.type === "select" ? (
        <select {...common} onChange={(e) => onChoose(e.target.value)}>
          <option value="" disabled={required}>{t("cropChoose")}</option>
          {f.options!.map((o) => <option key={o.id} value={o.id}>{pick(o.label)}</option>)}
        </select>
      ) : f.type === "number" ? (
        // Phones' decimal keypads have no minus sign, so fields that allow one use the full keypad.
        <input {...common} type="number" inputMode={f.min! < 0 ? undefined : "decimal"} min={f.min} max={f.max} step={f.step} />
      ) : (
        <input {...common} type={f.type} maxLength={f.type === "text" ? TEXT_MAX : undefined} />
      )}
      {f.hint && <small id={`${id}-hint`} className="field-hint">{pick(f.hint)}</small>}
    </div>
  );
}

function KindForm({
  kind,
  values,
  errors,
  action,
  pending,
}: {
  kind: RecordKind;
  values: Record<string, string>;
  errors: string[];
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const { t } = useLanguage();
  // Answers that decide whether another field is asked.
  const [chosen, setChosen] = useState(values);
  return (
    <form action={action} className="crop-fields">
      <input type="hidden" name="kind" value={kind.id} />
      {kind.fields.filter((f) => isAsked(f, chosen)).map((f) => (
        <Field
          key={f.id}
          kind={kind.id}
          f={f}
          value={values[f.id] ?? ""}
          invalid={errors.includes(f.id)}
          onChoose={(v) => setChosen((c) => ({ ...c, [f.id]: v }))}
        />
      ))}
      <div className="crop-submit">
        <button className="btn" type="submit" disabled={pending}>{pending ? t("cropSaving") : t("recordSave")}</button>
      </div>
    </form>
  );
}

function KindSection({ kind, records, startOpen }: { kind: RecordKind; records: FieldRecord[]; startOpen: boolean }) {
  const { t, pick } = useLanguage();
  const [state, action, pending] = useActionState(saveRecord, idle);
  const statusRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  const single = kind.mode === "single";
  const saved = single ? records[0]?.data : undefined;
  const show = (f: RecordField, v: string | number | null | undefined) =>
    v === null || v === undefined ? "–" : f.type === "select" ? pick(f.options!.find((o) => o.id === v)?.label ?? { en: String(v), ms: String(v) }) : String(v);
  const title = `${kind.id}-title`;
  // Whole columns or rows with nothing in them are left out.
  const used = kind.fields.filter((f) => records.some((r) => r.data[f.id] !== null && r.data[f.id] !== undefined));

  return (
    <section className="card crop-form record-kind" aria-labelledby={title} data-testid={`kind-${kind.id}`}>
      <header className="record-head">
        <h2 id={title}>{pick(kind.title)}</h2>
        <span className={records.length ? "record-chip done" : "record-chip"}>
          {records.length === 0 ? t("recordNone") : single ? t("recordSaved") : fill(t("recordCount"), { n: records.length })}
        </span>
      </header>
      <p className="crop-note">{pick(kind.intro)}</p>

      <div ref={statusRef} tabIndex={-1} aria-live="polite">
        {state.status === "saved" && <p className="crop-saved" role="status">{t("recordSavedMessage")}</p>}
        {state.status === "saved" && <ScoreCardLink />}
        {state.status === "error" && (
          <div className="auth-error" role="alert" data-testid={`errors-${kind.id}`}>
            {state.failed ? t("recordFailed") : (
              <>
                {t("cropErrorsTitle")}
                <ul>
                  {kind.fields.filter((f) => state.errors.includes(f.id)).map((f) => (
                    <li key={f.id}>
                      {pick(f.label)}
                      {f.type === "number" && ` (${f.min} – ${f.id === "areaHa" ? farmer.plotHa : f.max})`}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      {/* Remounted after each answer: shows what was typed after an error, or the saved values. */}
      <details className="record-form" open={(startOpen && records.length === 0) || state.status === "error"} key={`${state.turn}-${saved ? 1 : 0}`}>
        <summary>{t(single ? (saved ? "recordEdit" : "recordAdd") : "recordAddEntry")}</summary>
        <KindForm
          kind={kind}
          values={state.values ?? Object.fromEntries(Object.entries(saved ?? {}).map(([k, v]) => [k, v === null ? "" : String(v)]))}
          errors={state.errors}
          action={action}
          pending={pending}
        />
      </details>

      {single && saved && (
        <>
          <dl className="record-values">
            {used.map((f) => (
              <div key={f.id}><dt>{pick(f.label)}</dt><dd>{show(f, saved[f.id])}</dd></div>
            ))}
          </dl>
          <RemoveButton id={records[0].id} label={pick(kind.title)} />
        </>
      )}
      {!single && records.length > 0 && (
        <TableScroll>
          <table className="crop-table" data-testid={`table-${kind.id}`}>
            <thead>
              <tr>
                {used.map((f) => <th key={f.id} scope="col" className={f.type === "number" ? "num" : undefined}>{pick(f.label)}</th>)}
                <th scope="col"><span className="sr-only">{t("cropActions")}</span></th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  {used.map((f, i) =>
                    i === 0 ? <th key={f.id} scope="row">{show(f, r.data[f.id])}</th>
                    : <td key={f.id} className={f.type === "number" ? "num" : undefined}>{show(f, r.data[f.id])}</td>,
                  )}
                  <td><RemoveButton id={r.id} label={`${pick(kind.title)}, ${r.data.date ?? ""}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </section>
  );
}

function RemoveButton({ id, label }: { id: number; label: string }) {
  const { t } = useLanguage();
  return (
    <form action={removeRecord}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="reset small" aria-label={fill(t("cropRemoveLabel"), { season: label })}>{t("cropRemove")}</button>
    </form>
  );
}

/** Every season record that belongs on a tab: its form, then what is saved. */
export default function RecordForms({ tab, records }: { tab: Tab; records: FieldRecord[] | null }) {
  const { t } = useLanguage();
  const kinds = kindsFor(tab);
  if (records === null) return <p className="auth-error" role="alert">{t("recordLoadError")}</p>;
  return (
    <div className="record-kinds" data-season={`${currentSeason.seasonType}-${currentSeason.year}`}>
      <p className="season-line">{t("season")}: <strong>{farmer.season}</strong> · {farmer.plotId} · {farmer.plotSize}</p>
      {kinds.map((k) => <KindSection key={k.id} kind={k} records={ofKind(records, k.id)} startOpen={kinds.length === 1} />)}
    </div>
  );
}
