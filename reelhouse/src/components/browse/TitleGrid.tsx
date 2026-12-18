"use client";

import type { Title } from "@/lib/types";
import { TitleCard } from "./TitleCard";

export function TitleGrid({ titles }: { titles: Title[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-[0.4vw] gap-y-[3vw] sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {titles.map((t) => (
        <li key={t.id}>
          <TitleCard title={t} />
        </li>
      ))}
    </ul>
  );
}
