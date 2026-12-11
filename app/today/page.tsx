import type { Metadata } from "next";
import { TodayPage } from "@/components/today-page";

export const metadata: Metadata = { title: "Today · Focus Buddy" };

export default function Today() {
  return <TodayPage />;
}
