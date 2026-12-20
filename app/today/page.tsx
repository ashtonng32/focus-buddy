import type { Metadata } from "next";
import { Home } from "@/components/home";

export const metadata: Metadata = { title: "Today · Focus Buddy" };

// The installed app opens here (manifest start_url); it is the same screen as /.
export default function Today() {
  return <Home />;
}
