"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import { SafetySteps, VerifiedResources } from "@/components/SafetyInfo";
import { IconArrow, IconChat, IconHeart, IconLeaf, IconLifebuoy, IconShield, IconTrash, IconUser } from "@/components/icons";
import {
  computeResult,
  isRiskAnswer,
  QUESTIONS,
  toSummary,
  TOTAL_QUESTIONS,
  type Answer,
  type FreqValue,
} from "@/lib/assessment";
import { assessmentStore, useAssessment } from "@/lib/assessment-store";
import { useI18n } from "@/lib/i18n/use-i18n";

const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

const btnPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-nuit-900 px-5 font-bold text-white transition hover:bg-nuit-800 dark:bg-turq-400 dark:text-nuit-950 dark:hover:bg-turq-300";
const btnGhost =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold ring-1 ring-nuit-900/15 transition hover:bg-white dark:ring-white/15 dark:hover:bg-white/5";

export default function AssessmentView() {
  const s = useAssessment();
  return (
    <div className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
      {s.phase === "intro" && <Intro />}
      {s.phase === "question" && <QuestionScreen key={s.index} />}
      {s.phase === "safety" && <SafetyScreen />}
      {s.phase === "result" && <ResultScreen />}
    </div>
  );
}

function goNext() {
  const { index } = assessmentStore.get();
  if (index + 1 >= TOTAL_QUESTIONS) assessmentStore.set({ phase: "result" });
  else assessmentStore.set({ index: index + 1, phase: "question" });
}

function record(a: Answer) {
  const { answers, index } = assessmentStore.get();
  const n = QUESTIONS[index].n;
  assessmentStore.set({ answers: { ...answers, [n]: a } });
  // Sécurité : toute réponse à risque en section H interrompt immédiatement le questionnaire.
  if (isRiskAnswer(n, a)) assessmentStore.set({ phase: "safety" });
  else goNext();
}

/* ---------------- Introduction ---------------- */
function Intro() {
  const { t } = useI18n();
  const a = t.assessment;
  const s = useAssessment();
  const started = Object.keys(s.answers).length > 0;
  return (
    <section>
      <div className="flex items-center gap-4">
        <Avatar state="soutien" size={72} priority />
        <h1 className="text-3xl font-extrabold tracking-tight">{a.intro.title}</h1>
      </div>
      <p className="mt-5 text-lg leading-relaxed text-nuit-900/80 dark:text-ciel-100/80">{a.intro.purpose}</p>
      <ul className="mt-6 space-y-3 rounded-3xl bg-white p-6 text-[15px] leading-relaxed ring-1 ring-nuit-900/5 dark:bg-nuit-900 dark:ring-white/5">
        {a.intro.items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <IconShield className="mt-0.5 shrink-0 text-turq-600" width={18} height={18} />
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        {started ? (
          <>
            <button className={btnPrimary} onClick={() => assessmentStore.set({ phase: "question" })}>
              {a.intro.resume} <IconArrow />
            </button>
            <button
              className={btnGhost}
              onClick={() => {
                assessmentStore.clear();
                assessmentStore.set({ phase: "question" });
              }}
            >
              {a.intro.restart}
            </button>
          </>
        ) : (
          <button className={btnPrimary} onClick={() => assessmentStore.set({ phase: "question", index: 0 })}>
            {a.intro.start} <IconArrow />
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------------- Une question par écran ---------------- */
function QuestionScreen() {
  const { t } = useI18n();
  const a = t.assessment;
  const { answers, index } = useAssessment();
  const q = QUESTIONS[index];
  const current = answers[q.n];
  const [text, setText] = useState(typeof current === "object" ? current.text : "");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const pct = Math.round((index / TOTAL_QUESTIONS) * 100);
  const back = () =>
    index === 0 ? assessmentStore.set({ phase: "intro" }) : assessmentStore.set({ index: index - 1 });

  const choice = (label: string, value: Answer, selected: boolean) => (
    <button
      key={label}
      onClick={() => record(value)}
      aria-pressed={selected}
      className={`min-h-14 w-full rounded-2xl px-5 text-left text-base font-semibold ring-1 transition ${
        selected
          ? "bg-nuit-900 text-white ring-nuit-900 dark:bg-turq-400 dark:text-nuit-950 dark:ring-turq-400"
          : "bg-white ring-nuit-900/10 hover:bg-ciel-50 hover:ring-turq-500 dark:bg-nuit-900 dark:ring-white/10 dark:hover:bg-white/5"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section>
      <div className="flex items-center justify-between gap-3 text-sm font-medium text-nuit-900/65 dark:text-ciel-100/65">
        <span>{fmt(a.progress, { n: index + 1, total: TOTAL_QUESTIONS })}</span>
        <span>{pct} %</span>
      </div>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-nuit-900/10 dark:bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={TOTAL_QUESTIONS}
        aria-valuenow={index + 1}
        aria-label={fmt(a.progress, { n: index + 1, total: TOTAL_QUESTIONS })}
      >
        <div className="h-full rounded-full bg-turq-500 transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-7 flex items-start gap-4">
        <Avatar state="ecoute" size={56} />
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-turq-600 dark:text-turq-400">
            {q.section}. {a.sections[q.section].title}
          </p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-xl font-bold leading-snug outline-none sm:text-2xl">
            {a.questions[index]}
          </h1>
        </div>
      </div>

      <div className="mt-7 space-y-2.5">
        {q.scale === "freq" &&
          a.freq.map((label, v) => choice(label, v as FreqValue, current === v))}
        {q.scale === "exp" && (
          <>
            {choice(a.exp.yes, "yes", current === "yes")}
            {choice(a.exp.no, "no", current === "no")}
            {choice(a.exp.na, "na", current === "na")}
          </>
        )}
        {q.scale === "open" && (
          <div>
            <label htmlFor="open-answer" className="sr-only">{a.questions[index]}</label>
            <textarea
              id="open-answer"
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 500))}
              rows={4}
              placeholder={a.openPlaceholder}
              className="w-full rounded-2xl bg-white p-4 text-base ring-1 ring-nuit-900/10 outline-none focus:ring-2 focus:ring-turq-500 dark:bg-nuit-900 dark:ring-white/10"
            />
            <p className="mt-1.5 text-xs text-nuit-900/55 dark:text-ciel-100/55">{a.openNote}</p>
            <button
              className={`${btnPrimary} mt-3 w-full`}
              onClick={() => record(text.trim() ? { text: text.trim() } : "skip")}
            >
              {a.next} <IconArrow />
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button onClick={back} className={btnGhost}>← {a.back}</button>
        <button onClick={() => record("skip")} className={btnGhost}>{a.skip} →</button>
      </div>
    </section>
  );
}

/* ---------------- Écran prioritaire de sécurité ---------------- */
function SafetyScreen() {
  const { t } = useI18n();
  const a = t.assessment;
  const router = useRouter();
  return (
    <div>
      <SafetySteps title={a.safety.title} intro={a.safety.text}>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Link href="/aide" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 font-bold text-white hover:bg-orange-700">
            <IconLifebuoy /> {a.safety.help}
          </Link>
          <Link href="/discuter" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/10 px-5 font-semibold hover:bg-white/15">
            <IconChat /> {a.safety.chat}
          </Link>
        </div>
      </SafetySteps>
      <VerifiedResources />
      <section className="mt-6 rounded-3xl p-6 ring-1 ring-nuit-900/10 dark:ring-white/10">
        <p className="text-sm text-nuit-900/70 dark:text-ciel-100/70">{a.safety.laterNote}</p>
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <button
            className={btnGhost}
            onClick={() => {
              // Mémoriser la question suivante, puis quitter : « Reprendre » repartira de là.
              const { index } = assessmentStore.get();
              if (index + 1 >= TOTAL_QUESTIONS) assessmentStore.set({ phase: "result" });
              else assessmentStore.set({ index: index + 1, phase: "intro" });
              router.push("/");
            }}
          >
            {a.safety.later}
          </button>
          <button className={btnGhost} onClick={goNext}>{a.safety.continue} →</button>
        </div>
      </section>
    </div>
  );
}

/* ---------------- Résultat ---------------- */
function ResultScreen() {
  const { t } = useI18n();
  const a = t.assessment;
  const s = useAssessment();
  const r = computeResult(s.answers);
  // Trop peu de réponses : pas de formulation rassurante (sauf niveau 4 ou 3, qui orientent vers de l'aide).
  const neutral = r.lowData && r.level <= 2;
  const lv = neutral ? { title: a.result.lowDataTitle, text: a.result.lowData } : a.result.levels[r.level];
  const tone =
    r.level === 4
      ? "bg-orange-600 text-white"
      : r.level === 3
        ? "bg-amber-50 text-amber-950 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-100 dark:ring-amber-900"
        : "bg-turq-400/10 ring-1 ring-turq-500/30";

  const actions: { href: string; title: string; text: string; Icon: typeof IconLeaf }[] = [
    { href: "/bien-etre", ...a.result.actions.wellbeing, Icon: IconLeaf },
    { href: "/discuter", ...a.result.actions.chat, Icon: IconChat },
    { href: "", ...a.result.actions.trusted, Icon: IconHeart },
    { href: "", ...a.result.actions.professional, Icon: IconUser },
    { href: "/aide", ...a.result.actions.help, Icon: IconLifebuoy },
  ];

  return (
    <div>
      {r.level === 4 && (
        <div className="mb-6">
          <SafetySteps title={a.safety.title} intro={a.safety.text} headingLevel="h2" />
          <VerifiedResources />
        </div>
      )}

      <h1 className="text-3xl font-extrabold tracking-tight">{a.result.title}</h1>
      <p className="mt-2 text-sm text-nuit-900/65 dark:text-ciel-100/65">{a.result.notDiagnosis}</p>

      <section className={`mt-6 rounded-3xl p-6 ${tone}`} role={r.level === 4 ? "alert" : undefined}>
        {!neutral && <p className="text-xs font-bold uppercase tracking-wide opacity-80">{fmt(a.result.level, { n: r.level })}</p>}
        <p className="mt-1 text-2xl font-extrabold">{lv.title}</p>
        <p className="mt-2 text-[15px] leading-relaxed opacity-90">{lv.text}</p>
        {r.lowData && !neutral && <p className="mt-3 text-sm font-semibold opacity-90">{a.result.lowData}</p>}
      </section>

      {r.riskUnanswered && (
        <section role="note" className="mt-4 flex flex-col gap-3 rounded-3xl bg-orange-50 p-5 text-[15px] text-orange-950 ring-1 ring-orange-200 sm:flex-row sm:items-center dark:bg-orange-950/30 dark:text-orange-100 dark:ring-orange-900">
          <p className="flex-1">{a.result.riskUnanswered}</p>
          <Link href="/aide" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 font-bold text-white hover:bg-orange-700">
            <IconLifebuoy /> {a.result.riskUnansweredCta}
          </Link>
        </section>
      )}

      {/* Sans réponses comptées, « aucun domaine ne ressort » serait une conclusion infondée : section masquée. */}
      {r.scoredCount > 0 && (
      <section className="mt-6">
        <h2 className="text-lg font-bold">{a.result.hardestTitle}</h2>
        {r.hardestSections.length === 0 ? (
          <p className="mt-2 text-[15px] text-nuit-900/70 dark:text-ciel-100/70">{a.result.noHardest}</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {r.hardestSections.map((id) => (
              <li key={id} className="rounded-full bg-nuit-900/5 px-4 py-2 text-sm font-semibold dark:bg-white/10">
                {a.sections[id].result}
              </li>
            ))}
          </ul>
        )}
        {r.wantsSupport && <p className="mt-3 text-[15px] text-nuit-900/75 dark:text-ciel-100/75">{a.result.wantsSupport}</p>}
      </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold">{a.result.nextTitle}</h2>
        <div className="mt-3 divide-y divide-nuit-900/10 overflow-hidden rounded-3xl bg-white ring-1 ring-nuit-900/5 dark:divide-white/10 dark:bg-nuit-900 dark:ring-white/5">
          {actions.map(({ href, title, text, Icon }) => {
            const body = (
              <>
                <Icon className="shrink-0 text-turq-600 dark:text-turq-400" width={24} height={24} />
                <div className="flex-1">
                  <p className="font-bold">{title}</p>
                  <p className="text-sm text-nuit-900/65 dark:text-ciel-100/65">{text}</p>
                </div>
              </>
            );
            return href ? (
              <Link key={title} href={href} className="group flex items-center gap-4 px-5 py-4 transition hover:bg-ciel-50 dark:hover:bg-white/5">
                {body}
                <IconArrow className="text-nuit-900/40 transition group-hover:translate-x-1 dark:text-ciel-100/40" />
              </Link>
            ) : (
              <div key={title} className="flex items-center gap-4 px-5 py-4">{body}</div>
            );
          })}
        </div>
      </section>

      <section className="mt-8 rounded-3xl p-5 ring-1 ring-nuit-900/10 dark:ring-white/10">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={!!s.shared}
            onChange={(e) => assessmentStore.set({ shared: e.target.checked ? toSummary(r) : null })}
            className="mt-1 h-5 w-5 shrink-0 accent-turq-600"
          />
          <span>
            <span className="font-bold">{a.result.shareLabel}</span>
            <span className="mt-1 block text-sm text-nuit-900/65 dark:text-ciel-100/65">{a.result.shareText}</span>
          </span>
        </label>
      </section>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button
          className={btnGhost}
          onClick={() => {
            if (window.confirm(a.result.clearConfirm)) assessmentStore.clear();
          }}
        >
          <IconTrash /> {a.result.clear}
        </button>
        <button
          className={btnGhost}
          onClick={() => {
            if (!window.confirm(a.result.clearConfirm)) return;
            assessmentStore.clear();
            assessmentStore.set({ phase: "question" });
          }}
        >
          {a.result.restart}
        </button>
      </div>
    </div>
  );
}
