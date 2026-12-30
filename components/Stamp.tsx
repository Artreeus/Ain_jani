import type { Review } from "@/lib/types";

/** রাবার স্ট্যাম্পের মতো সিল: লেখাটা উকিল দেখেছেন কিনা। */
export function Stamp({ review }: { review: Review }) {
  if (review.status === "approved") {
    const date = review.reviewedAt
      ? new Date(review.reviewedAt).toLocaleDateString("bn-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })
      : "";
    return (
      <span className="stamp stamp-ok">
        যাচাই করা
        <small>{[review.reviewerName, date].filter(Boolean).join(", ")}</small>
      </span>
    );
  }
  return (
    <span className="stamp">
      খসড়া
      <small>উকিল এখনো দেখেননি</small>
    </span>
  );
}

/** তালিকার সবগুলো খসড়া হলে একটা সিলই যথেষ্ট; মিশানো থাকলে প্রতিটায় আলাদা। */
export const allDraft = (list: { review: Review }[]) => list.every((x) => x.review.status !== "approved");
