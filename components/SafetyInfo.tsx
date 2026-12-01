"use client";

import type { ReactNode } from "react";
import Avatar from "@/components/Avatar";
import { IconShield } from "@/components/icons";
import { useI18n } from "@/lib/i18n/use-i18n";
import { verifiedResources } from "@/lib/resources";

/** Bandeau prioritaire : étapes de sécurité (partagé par /aide et l'auto-évaluation). */
export function SafetySteps({
  title,
  intro,
  children,
  headingLevel = "h1",
}: {
  title?: string;
  intro?: string;
  children?: ReactNode;
  headingLevel?: "h1" | "h2";
}) {
  const { t } = useI18n();
  const Heading = headingLevel;
  return (
    <section className="rounded-3xl bg-nuit-900 p-6 text-white sm:p-8">
      <div className="flex items-center gap-4">
        <Avatar state="soutien" size={72} priority />
        <Heading className="text-2xl font-extrabold leading-tight sm:text-3xl">{title ?? t.crisis.title}</Heading>
      </div>
      <p className="mt-4 text-ciel-100/80">{intro ?? t.crisis.intro}</p>
      <ol className="mt-6 space-y-4">
        {t.crisis.steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-turq-400 font-bold text-nuit-950">{i + 1}</span>
            <div>
              <p className="text-lg font-bold">{s.title}</p>
              <p className="mt-0.5 text-[15px] leading-relaxed text-ciel-100/80">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {children}
    </section>
  );
}

/** Ressources vérifiées et datées, ou message transparent si aucune. */
export function VerifiedResources({ children }: { children?: ReactNode }) {
  const { t, lang } = useI18n();
  return (
    <section className="mt-6 rounded-3xl bg-white p-6 ring-1 ring-nuit-900/5 sm:p-8 dark:bg-nuit-900 dark:ring-white/5">
      <h2 className="flex items-center gap-2 text-lg font-bold"><IconShield className="text-turq-600" /> {t.crisis.resourcesTitle}</h2>
      {verifiedResources.length === 0 ? (
        <p className="mt-3 text-[15px] leading-relaxed text-nuit-900/75 dark:text-ciel-100/75">{t.crisis.resourcesEmpty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-nuit-900/10 dark:divide-white/10">
          {verifiedResources.map((r) => (
            <li key={r.name} className="py-3">
              <p className="font-bold">{r.name}</p>
              <p className="text-sm text-nuit-900/70 dark:text-ciel-100/70">{r.type[lang]} · {r.zone} · {r.languages.join(", ")}</p>
              <p className="mt-1 text-lg font-bold text-turq-600">{r.contact}</p>
              <p className="text-xs text-nuit-900/50 dark:text-ciel-100/50">{t.crisis.verifiedOn} {r.verifiedOn} · {r.source}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm text-nuit-900/60 dark:text-ciel-100/60">{t.crisis.limits}</p>
      {children}
    </section>
  );
}
