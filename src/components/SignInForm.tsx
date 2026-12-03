"use client";

import { useActionState, useEffect, useRef } from "react";
import { signIn, type SignInState } from "@/app/actions";
import { DEMO_OFFICER } from "@/lib/auth";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitch from "./LanguageSwitch";

const initial: SignInState = { error: false };

export default function SignInForm() {
  const { t } = useLanguage();
  const [state, action, pending] = useActionState(signIn, initial);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.error) errorRef.current?.focus();
  }, [state]);

  return (
    <main className="page">
      <div className="auth">
        <div className="auth-top">
          <LanguageSwitch />
        </div>
        <h1>{t("signInTitle")}</h1>
        <p className="auth-sub">{t("signInSub")}</p>

        {state.error && (
          <div className="auth-error" role="alert" id="sign-in-error" tabIndex={-1} ref={errorRef}>
            {t("signInError")}
          </div>
        )}

        <form action={action}>
          <label className="field">
            <span>{t("emailLabel")}</span>
            <input
              name="identifier"
              autoComplete="username"
              required
              key={state.identifier ?? "initial"}
              defaultValue={state.identifier ?? DEMO_OFFICER.email}
              aria-describedby={state.error ? "sign-in-error" : undefined}
            />
          </label>
          <label className="field">
            <span>{t("passwordLabel")}</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={state.error || undefined}
              aria-describedby={state.error ? "sign-in-error" : undefined}
            />
          </label>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? t("signingIn") : t("signInButton")}
          </button>
        </form>

        <p className="auth-links">{t("needAccess")}</p>
        <p className="auth-hint">
          {t("demoHintA")} <code>{DEMO_OFFICER.email}</code> {t("demoHintB")}{" "}
          <code>{DEMO_OFFICER.password}</code>
        </p>
      </div>
      <p className="auth-foot">{t("demoFoot")}</p>
    </main>
  );
}
