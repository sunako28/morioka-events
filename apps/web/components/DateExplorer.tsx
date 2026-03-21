"use client";

import { useState } from "react";
import type { Event } from "@/types/event";
import Calendar from "./Calendar";
import DayEvents from "./DayEvents";

type Props = {
  events: Event[];
};

export default function DateExplorer({ events }: Props) {
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr] items-start">
      <Calendar
        events={events}
        selectedDate={selectedDate}
        onSelect={setSelectedDate}
      />
      <DayEvents events={events} selectedDate={selectedDate} />
    </div>
  );
}
