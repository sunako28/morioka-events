"use client";

import { useState } from "react";
import type { Event } from "@/types/event";
import EventCard from "./EventCard";
import CategoryFilter from "./CategoryFilter";

type Props = {
  events: Event[];
};

export default function EventList({ events }: Props) {
  const [selectedCategory, setSelectedCategory] = useState("");

  const categories = Array.from(
    new Set(events.map((e) => e.category).filter((c): c is string => !!c))
  ).sort();

  const filtered =
    selectedCategory === ""
      ? events
      : events.filter((e) => e.category === selectedCategory);

  return (
    <div>
      {categories.length > 0 && (
        <div className="mb-6">
          <CategoryFilter
            categories={categories}
            selected={selectedCategory}
            onChange={setSelectedCategory}
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-gray-500 text-center py-12">
          該当するイベントがありません
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
