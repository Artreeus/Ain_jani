import { redirect } from "next/navigation";
import { Page } from "@/components/Page";
import { currentReviewer } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "রিভিউয়ার লগইন", robots: { index: false } };

export default async function LoginPage() {
  if (await currentReviewer()) redirect("/review");
  return (
    <Page title="রিভিউয়ার লগইন" lead="শুধু যারা আইনের লেখা যাচাই করেন তাদের জন্য। সাধারণ ব্যবহারে লগইন লাগে না।">
      <LoginForm />
    </Page>
  );
}
