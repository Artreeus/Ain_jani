import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page tone-victim">
      <div className="field"><div className="wrap"><h1>এই পাতাটা নেই</h1></div></div>
      <div className="wrap flow">
        <p>লেখাটা সরানো হয়েছে, বা এখনো যাচাই শেষ হয়নি।</p>
        <p><Link prefetch={false} href="/ain">আইনের তালিকা দেখুন</Link></p>
      </div>
    </div>
  );
}
