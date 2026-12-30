import { maxText, place, procedureRows, TICKS } from "@/lib/punish";
import type { Section } from "@/lib/types";

/** জ্যামিতি বক্সের স্কেলের মতো: সব ধারা একই মাপে, তাই পাশাপাশি তুলনা করা যায়। */
export function Ruler({ max }: { max: NonNullable<Section["max"]> }) {
  const at = place(max);
  return (
    <div className="ruler" role="img" aria-label={`সর্বোচ্চ সাজা ${maxText(max)}`}>
      <div className="ruler-bar"><span style={{ width: `${at}%` }} /></div>
      {TICKS.map((t) => (
        <span key={t.at} className={t.at <= at ? "tick on" : "tick"} style={{ left: `${t.at}%` }}>{t.label}</span>
      ))}
    </div>
  );
}

export function Procedure({ section }: { section: Pick<Section, "procedure"> }) {
  const rows = procedureRows(section.procedure);
  return (
    <dl className="procedure">
      {rows.map(({ name, value }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd className={value ? undefined : "unknown"}>{value ?? "যাচাই বাকি"}</dd>
        </div>
      ))}
    </dl>
  );
}
