"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page tone-victim">
      <div className="field"><div className="wrap"><h1>পাতাটা খোলা যাচ্ছে না</h1></div></div>
      <div className="wrap flow">
        <p>সমস্যাটা আমাদের দিকে। একটু পরে আবার চেষ্টা করুন। বিপদে থাকলে <a href="tel:999">৯৯৯</a>, আইনি পরামর্শের জন্য <a href="tel:16699">১৬৬৯৯</a>।</p>
        <button type="button" className="primary" onClick={reset}>আবার চেষ্টা করুন</button>
      </div>
    </div>
  );
}
