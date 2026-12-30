import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import localFont from "next/font/local";
import { Brand, Nav } from "@/components/Nav";
import { Offline } from "@/components/Offline";
import { QuickExit } from "@/components/QuickExit";
import "./globals.css";

// একটা ফাইলেই সব ওজন, আগের তিনটা ফন্ট ফাইলের চেয়ে হালকা।
const anek = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-anek" });
// বড় নম্বরের জন্য একই ফন্টের সরু, মোটা রূপ; শুধু সংখ্যাগুলো, ৫ কিলোবাইট।
const digits = localFont({ src: "./fonts/digits.woff2", weight: "800", variable: "--font-digits", adjustFontFallback: false });

// Vercel নিজে থেকেই আসল ঠিকানাটা দেয়। শেয়ারের ছবির লিংক এটা ধরে তৈরি হয়।
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "আইন জানি", template: "%s | আইন জানি" },
  description: "আপনার সাথে অন্যায় হলে বা মিথ্যা মামলা হলে কোন ধারা লাগতে পারে আর এখন কী করবেন, সহজ বাংলায়।",
  icons: "/icon.svg",
  openGraph: { type: "website", siteName: "আইন জানি", locale: "bn_BD" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffe14d", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${anek.variable} ${digits.variable}`}>
      <body>
        <a href="#main" className="skip">মূল লেখায় যান</a>
        <header>
          <div className="wrap">
            <Brand />
            <Nav />
            <div className="urgent">
              <a href="tel:999"><span>জরুরি </span>৯৯৯</a>
              <QuickExit />
            </div>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer>
          <div className="wrap">
            <div>
              <p>এটা আইনি তথ্য, উকিলের পরামর্শের বিকল্প না।</p>
              {process.env.SHOW_DRAFTS === "true" && <p>পরীক্ষামূলক সাইট: লেখাগুলো আইন থেকে নেওয়া, কিন্তু কোনো উকিল এখনো দেখে দেননি।</p>}
            </div>
            <p>টাকা না থাকলেও উকিল পাবেন: সরকারি লিগ্যাল এইড <a href="tel:16699">১৬৬৯৯</a></p>
          </div>
        </footer>
        <Offline />
      </body>
    </html>
  );
}
