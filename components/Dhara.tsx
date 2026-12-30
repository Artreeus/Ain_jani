import { numberWidth, splitNumber } from "@/lib/number";

const REEL = "০\n১\n২\n৩\n৪\n৫\n৬\n৭\n৮\n৯";
const BN = "০১২৩৪৫৬৭৮৯";

const size = (value: string, big = false) => {
  const w = numberWidth(value, big);
  return { className: w > 2.75 ? " long" : w > 1.8 ? " mid" : "", style: { "--w": w.toFixed(2) } as React.CSSProperties };
};

/**
 * ধারার নম্বর, মিটারের মতো ঘুরে জায়গায় বসে। স্ক্রিন রিডার শুধু আসল নম্বরটা পড়ে।
 * মূল সংখ্যা বড়, আর "ও", "থেকে", "(১)", "ক" ছোট, যাতে দুইটা নম্বর এক নম্বর মনে না হয়।
 */
export function Dhara({ value }: { value: string }) {
  const { className, style } = size(value, true);
  return (
    <span className={`dhara${className}`} style={style}>
      <span className="sr">{value}</span>
      <span aria-hidden="true">
        {splitNumber(value).map((group, g) => (
          <span key={g} className="num">
            {group.join && <small className={group.join === "," ? "join comma" : "join"}>{group.join}</small>}
            {[...group.digits].map((digit, i) => (
              // ডান দিক থেকে গোনা, যাতে নম্বর লম্বা বা ছোট হলেও একই ঘর ঘোরে।
              <span key={group.digits.length - i} className="digit" style={{ "--n": BN.indexOf(digit), "--i": i + g * 2 } as React.CSSProperties}>
                <b>{digit}</b>
                <i>{REEL}</i>
              </span>
            ))}
            {group.rest && <small key={group.rest} className="part">{group.rest}</small>}
          </span>
        ))}
      </span>
    </span>
  );
}

export function SectionNumber({ number }: { number: string }) {
  const { className, style } = size(number);
  return (
    <span className={`number${className}`} style={style}>
      <span className="sr">{number}</span>
      <span aria-hidden="true">
        {splitNumber(number).map((group, g) => (
          <span key={g} className="num">
            {group.join && <small className={group.join === "," ? "join comma" : "join"}>{group.join}</small>}
            {group.digits}
            {group.rest && <small className="part">{group.rest}</small>}
          </span>
        ))}
      </span>
    </span>
  );
}
