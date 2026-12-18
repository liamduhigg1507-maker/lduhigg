import type { Metadata } from "next";
import { ProfileSelect } from "@/components/ProfileSelect";

export const metadata: Metadata = { title: "Who's watching?" };

export default function Home() {
  return <ProfileSelect />;
}
