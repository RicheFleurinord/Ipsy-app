"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import { IconAlert, IconChat } from "@/components/icons";
import { SafetySteps, VerifiedResources } from "@/components/SafetyInfo";
import { useI18n } from "@/lib/i18n/use-i18n";

export default function HelpPage() {
  const { t } = useI18n();
  const [sim, setSim] = useState(0); // 0 = non lancée, 1..n = étape affichée
  const [simAction, setSimAction] = useState(false);
  const steps = t.crisis.simSteps;

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
      <SafetySteps />

      <VerifiedResources>
        <Link href="/discuter" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-nuit-900 px-5 font-semibold text-white hover:bg-nuit-800 dark:bg-turq-400 dark:text-nuit-950">
          <IconChat /> {t.crisis.backToChat}
        </Link>
      </VerifiedResources>

      {/* Simulation */}
      <section className="mt-6 rounded-3xl border-2 border-dashed border-orange-400 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-orange-800 dark:bg-orange-950 dark:text-orange-200">
          <IconAlert width={14} height={14} /> {t.crisis.simBadge}
        </span>
        <h2 className="mt-3 text-lg font-bold">{t.crisis.simTitle}</h2>
        <p className="mt-2 text-[15px] text-nuit-900/75 dark:text-ciel-100/75">{t.crisis.simIntro}</p>

        {sim === 0 ? (
          <button onClick={() => setSim(1)} className="mt-5 min-h-12 rounded-2xl bg-orange-600 px-5 font-bold text-white hover:bg-orange-700">
            {t.crisis.simStart}
          </button>
        ) : (
          <div className="mt-5">
            <div className="flex items-start gap-4">
              <Avatar state={sim >= 2 ? "alerte" : "reflexion"} size={80} />
              <p className="rounded-2xl rounded-tl-md bg-ciel-100 px-4 py-3 text-[15px] italic dark:bg-white/5">{t.crisis.simScenario}</p>
            </div>
            <ol className="mt-5 space-y-2 text-[15px]">
              {steps.slice(0, sim).map((s) => (
                <li key={s} className="rounded-xl bg-orange-50 px-4 py-2.5 dark:bg-orange-950/30">{s}</li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              {sim < steps.length && (
                <button onClick={() => setSim(sim + 1)} className="min-h-11 rounded-xl bg-orange-600 px-4 font-semibold text-white hover:bg-orange-700">
                  {t.wellbeing.next} →
                </button>
              )}
              {sim === steps.length && (
                <button onClick={() => setSimAction(true)} className="min-h-11 rounded-xl bg-nuit-900 px-4 font-semibold text-white dark:bg-turq-400 dark:text-nuit-950">
                  {t.crisis.simAction}
                </button>
              )}
              <button onClick={() => { setSim(0); setSimAction(false); }} className="min-h-11 rounded-xl px-4 font-semibold ring-1 ring-nuit-900/15 dark:ring-white/15">
                {t.crisis.simReset}
              </button>
            </div>
            {simAction && (
              <p role="status" className="mt-4 rounded-xl bg-nuit-900/5 px-4 py-3 text-sm font-medium dark:bg-white/5">
                ⚠️ {t.crisis.simActionResult}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
