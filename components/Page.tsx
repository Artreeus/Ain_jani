import { ViewTransition } from "react";

/** পাতা বদলালে পুরোনোটা সরে গিয়ে নতুনটা উঠে আসে। রং কোন দরজায় আছি সেটা বলে। */
export function Page({ tone = "victim", title, lead, children, aside, top, after, className }: {
  tone?: "victim" | "accused" | "police";
  title: React.ReactNode;
  lead?: React.ReactNode;
  aside?: React.ReactNode;
  /** লেখার পাতা: শিরোনামের নিচে লেখার ঘর, পাশে aside */
  top?: React.ReactNode;
  after?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className={`page tone-${tone} ${className ?? ""}`}>
        <div className={top ? "field hero" : "field"}>
          <div className={top ? "wrap hero-grid" : "wrap field-row"}>
            <div className="field-text">
              <h1>{title}</h1>
              {lead && <p className="lead">{lead}</p>}
              {top}
            </div>
            {aside}
            {after}
          </div>
        </div>
        <div className="wrap flow">{children}</div>
      </div>
    </ViewTransition>
  );
}
