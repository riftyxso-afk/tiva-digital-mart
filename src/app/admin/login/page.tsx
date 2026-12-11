import { redirect } from "next/navigation";

export default function AdminLoginRedirectPage() {
  redirect("/sign-in?redirect_url=/admin");
}
