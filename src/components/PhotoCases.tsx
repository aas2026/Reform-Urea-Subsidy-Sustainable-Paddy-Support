"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createCase, removeCase, reviewCase, type NewCaseState, type ReviewState } from "@/app/photos/actions";
import { growthStages, MAX_PHOTOS, NOTE_MAX, problemCategories, RESIZE_TO_PX, REVIEW_MAX } from "@/data/photo";
import type { PhotoCase } from "@/lib/photo";
import { fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import PageHero from "./PageHero";

const likelihoodKey: Record<string, Key> = { low: "soilClassLow", medium: "soilClassMedium", high: "soilClassHigh" };

/** Shrinks a photo to RESIZE_TO_PX on its longest side and re-encodes it as JPEG. */
async function resize(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, RESIZE_TO_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // the server checks type and size
  }
}

function ReviewForm({ c }: { c: PhotoCase }) {
  const { t } = useLanguage();
  const [state, action, pending] = useActionState<ReviewState, FormData>(reviewCase, { status: "idle", errors: [] });
  return (
    <form action={action} className="photo-review">
      <input type="hidden" name="id" value={c.id} />
      {state.status === "saved" && <p className="crop-saved" role="status">{t("photoReviewSaved")}</p>}
      {state.status === "error" && <p className="auth-error" role="alert">{t("photoReviewErrors")}</p>}
      <div className="field">
        <label htmlFor={`diag-${c.id}`}><span>{t("photoDiagnosis")}</span></label>
        <textarea id={`diag-${c.id}`} name="officerDiagnosis" rows={2} maxLength={REVIEW_MAX} required defaultValue={c.officerDiagnosis} />
      </div>
      <div className="field">
        <label htmlFor={`ipm-${c.id}`}><span>{t("photoIpm")}</span></label>
        <textarea id={`ipm-${c.id}`} name="ipmAdvice" rows={4} maxLength={REVIEW_MAX} required defaultValue={c.ipmAdvice} />
      </div>
      <button className="btn btn-inline" type="submit" disabled={pending}>
        {pending ? t("cropSaving") : t("photoSaveReview")}
      </button>
    </form>
  );
}

function CaseCard({ c }: { c: PhotoCase }) {
  const { t, pick, lang } = useLanguage();
  const stage = growthStages.find((g) => g.id === c.growthStage);
  const r = c.reading;
  return (
    <article className="card photo-case" data-testid={`case-${c.id}`} aria-labelledby={`case-title-${c.id}`}>
      <header className="photo-case-head">
        <h3 id={`case-title-${c.id}`}>{fill(t("photoCaseHeading"), { id: c.id, date: c.createdAt })}</h3>
        <span className={`photo-status photo-status-${c.status}`}>
          {t(c.status === "reviewed" ? "photoStatusReviewed" : "photoStatusNew")}
        </span>
      </header>
      <p className="crop-note">
        {stage ? pick(stage.label) : c.growthStage}
        {c.daysAfterSowing !== null && <> · {fill(t("photoDas"), { days: c.daysAfterSowing })}</>}
        {c.note && <> · “{c.note}”</>}
      </p>
      <div className="photo-thumbs">
        {c.photos.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- data URLs from the database, no optimisation needed
          <img key={i} src={`data:${p.mime};base64,${p.data}`} alt={fill(t("photoAlt"), { n: i + 1, id: c.id })} />
        ))}
      </div>

      <section className="photo-ai" aria-label={t("photoAiTitle")}>
        <h4>{t("photoAiTitle")}</h4>
        {c.aiStatus === "no_key" && <p data-testid="ai-no-key">{t("photoAiNoKey")}</p>}
        {c.aiStatus === "failed" && <p>{t("photoAiFailed")}</p>}
        {r && (
          <>
            {r.photo_quality === "poor" && <p className="notice">{t("photoPoor")}</p>}
            <p>{lang === "ms" ? r.summary_ms : r.summary_en}</p>
            {r.problems.length > 0 && (
              <ul className="photo-problems">
                {r.problems.map((p, i) => (
                  <li key={i}>
                    <strong>{lang === "ms" ? p.name_ms : p.name_en}</strong>{" "}
                    <span className="crop-note">
                      ({pick(problemCategories.find((x) => x.id === p.category)!.label)} · {t("photoLikelihood")}:{" "}
                      {t(likelihoodKey[p.likelihood])})
                    </span>
                    <br />
                    {lang === "ms" ? p.signs_ms : p.signs_en}
                  </li>
                ))}
              </ul>
            )}
            {(lang === "ms" ? r.check_in_field_ms : r.check_in_field_en).length > 0 && (
              <>
                <h5>{t("photoChecks")}</h5>
                <ul>
                  {(lang === "ms" ? r.check_in_field_ms : r.check_in_field_en).map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              </>
            )}
          </>
        )}
      </section>

      <section className="photo-officer" aria-label={t("photoOfficerTitle")}>
        <h4>{t("photoOfficerTitle")}</h4>
        <ReviewForm c={c} />
      </section>

      <form action={removeCase} className="photo-remove">
        <input type="hidden" name="id" value={c.id} />
        <button type="submit" className="reset small" aria-label={fill(t("photoRemoveLabel"), { id: c.id })}>
          {t("cropRemove")}
        </button>
      </form>
    </article>
  );
}

export default function PhotoCases({
  cases,
  persistent,
  aiEnabled,
}: {
  cases: PhotoCase[] | null;
  persistent: boolean;
  aiEnabled: boolean;
}) {
  const { t, pick } = useLanguage();
  const [photos, setPhotos] = useState<File[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const [state, action, pending] = useActionState<NewCaseState, FormData>(async (prev, fd) => {
    const result = await createCase(prev, fd);
    if (result.status === "saved") {
      formRef.current?.reset();
      setPhotos([]);
    }
    return result;
  }, { status: "idle", errors: [] });

  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  async function onFiles(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, MAX_PHOTOS);
    setPhotos(await Promise.all(files.map(resize)));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.delete("photos");
    for (const p of photos) fd.append("photos", p);
    startTransition(() => action(fd));
  }

  const has = (f: string) => state.errors.includes(f as never);

  return (
    <main className="page crop">
      <PageHero title={t("photoTitle")} intro={t("photoIntro")} icon="photos" />
      {!aiEnabled && <p className="notice" role="note" data-testid="ai-off">{t("photoNoAi")}</p>}
      {!persistent && <p className="notice" role="note">{t("cropMemoryNotice")}</p>}

      <section className="card crop-form" aria-labelledby="photo-form-title">
        <h2 id="photo-form-title">{t("photoFormTitle")}</h2>
        <div ref={statusRef} tabIndex={-1} aria-live="polite">
          {pending && <p className="crop-note" role="status">{t("photoSending")}</p>}
          {!pending && state.status === "saved" && <p className="crop-saved" role="status">{t("photoSaved")}</p>}
          {!pending && state.status === "error" && (
            <div className="auth-error" role="alert" data-testid="photo-errors">
              {state.failed ? (
                t("photoSaveFailed")
              ) : (
                <ul>
                  {has("photos") && <li>{fill(t("photoErrPhotos"), { max: MAX_PHOTOS })}</li>}
                  {has("growthStage") && <li>{t("photoStage")}</li>}
                  {has("note") && <li>{t("photoNote")}</li>}
                </ul>
              )}
            </div>
          )}
        </div>
        <form ref={formRef} onSubmit={onSubmit} className="crop-fields">
          <div className="field photo-files">
            <label htmlFor="photo-files"><span>{fill(t("photoPhotos"), { max: MAX_PHOTOS })}</span></label>
            <input
              id="photo-files"
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              multiple
              required
              aria-invalid={has("photos") || undefined}
              onChange={(e) => void onFiles(e.target.files)}
            />
            <small className="field-hint">{t("photoPrivacy")}</small>
          </div>
          <div className="field">
            <label htmlFor="photo-stage"><span>{t("photoStage")}</span></label>
            <select id="photo-stage" name="growthStage" defaultValue="tillering" required>
              {growthStages.map((g) => <option key={g.id} value={g.id}>{pick(g.label)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="photo-note"><span>{t("photoNote")}</span></label>
            <textarea id="photo-note" name="note" rows={2} maxLength={NOTE_MAX} />
          </div>
          <div className="crop-submit">
            <button className="btn" type="submit" disabled={pending || photos.length === 0}>
              {t("photoSend")}
            </button>
          </div>
        </form>
      </section>

      <section className="crop-list" aria-labelledby="cases-title">
        <h2 id="cases-title">{t("photoCasesTitle")}</h2>
        {cases === null ? (
          <p className="auth-error" role="alert">{t("cropLoadError")}</p>
        ) : cases.length === 0 ? (
          <p data-testid="photo-none">{t("photoNone")}</p>
        ) : (
          cases.map((c) => <CaseCard key={c.id} c={c} />)
        )}
      </section>

      <footer className="footer">
        <p>{t("cropFoot")}</p>
      </footer>
    </main>
  );
}
