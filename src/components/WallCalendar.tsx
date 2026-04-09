import { useState, useEffect, useMemo } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameDay,
  isSameMonth,
  isToday,
  isBefore,
  isAfter,
  parse,
  areIntervalsOverlapping,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Save,
  Trash2,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import calendarHero from "@/assets/calendar-hero.jpg";

interface SavedNote {
  id: string;
  text: string;
  type: "monthly" | "range";
  month?: string;
  rangeStart?: string;
  rangeEnd?: string;
  createdAt: string;
}

function useLocalStorage<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function WallCalendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useLocalStorage<SavedNote[]>("wall-calendar-notes", []);
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined" && document.documentElement.classList.contains("dark")
  );
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStartDate(null);
        setEndDate(null);
        setHoverDate(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart);
  const calEnd = endOfWeek(monthEnd);

  const days = useMemo(() => {
    const d: Date[] = [];
    let day = calStart;
    while (day <= calEnd) {
      d.push(day);
      day = addDays(day, 1);
    }
    return d;
  }, [calStart.getTime(), calEnd.getTime()]);

  const weeks = useMemo(() => {
    const w: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) w.push(days.slice(i, i + 7));
    return w;
  }, [days]);

  const navigate = (dir: 1 | -1) => {
    setCurrentMonth(dir === 1 ? addMonths(currentMonth, 1) : subMonths(currentMonth, 1));
    setAnimKey((k) => k + 1);
  };

  const clearSelection = () => {
    setStartDate(null);
    setEndDate(null);
  };

  const handleDayClick = (day: Date) => {
    if (startDate && !endDate && isSameDay(day, startDate)) {
      clearSelection();
      return;
    }
    if (startDate && endDate && isSameDay(startDate, endDate) && isSameDay(day, startDate)) {
      clearSelection();
      return;
    }
    if (!startDate || (startDate && endDate)) {
      setStartDate(day);
      setEndDate(null);
    } else {
      if (isBefore(day, startDate)) {
        setEndDate(startDate);
        setStartDate(day);
      } else {
        setEndDate(day);
      }
    }
  };

  const isInRange = (day: Date) => {
    if (!startDate) return false;
    const end = endDate || hoverDate;
    if (!end) return false;
    const [s, e] = isBefore(end, startDate) ? [end, startDate] : [startDate, end];
    return isAfter(day, s) && isBefore(day, e);
  };

  const isRangeStart = (day: Date) => startDate && isSameDay(day, startDate);
  const isRangeEnd = (day: Date) => endDate && isSameDay(day, endDate);

  const monthKey = format(currentMonth, "yyyy-MM");
  const rangeKey =
    startDate && endDate
      ? `${format(startDate, "yyyy-MM-dd")}_${format(endDate, "yyyy-MM-dd")}`
      : null;

  const filteredNotes = notes.filter((n) => {
    if (rangeKey && n.type === "range" && `${n.rangeStart}_${n.rangeEnd}` === rangeKey)
      return true;
    if (n.type === "monthly" && n.month === monthKey) return true;
    return false;
  });

  const monthEvents = useMemo(() => {
    return notes
      .filter((n) => {
        if (n.type === "monthly" && n.month === monthKey) return true;
        if (n.type === "range" && n.rangeStart && n.rangeEnd) {
          return areIntervalsOverlapping(
            {
              start: parse(n.rangeStart, "yyyy-MM-dd", new Date()),
              end: parse(n.rangeEnd, "yyyy-MM-dd", new Date()),
            },
            { start: monthStart, end: monthEnd },
          );
        }
        return false;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [notes, monthKey, monthStart, monthEnd]);

  const saveNote = () => {
    if (!noteText.trim()) return;
    const newNote: SavedNote = {
      id: Date.now().toString(),
      text: noteText.trim(),
      type: rangeKey ? "range" : "monthly",
      month: monthKey,
      rangeStart: startDate ? format(startDate, "yyyy-MM-dd") : undefined,
      rangeEnd: endDate ? format(endDate, "yyyy-MM-dd") : undefined,
      createdAt: new Date().toISOString(),
    };
    setNotes([newNote, ...notes]);
    setNoteText("");
  };

  const deleteNote = (id: string) => setNotes(notes.filter((n) => n.id !== id));

  const spiralHoles = Array.from({ length: 14 });

  return (
    <div className="page-mesh-bg min-h-screen p-4 md:p-8 lg:p-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-end mb-4 md:mb-6">
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 rounded-full h-11 w-11 border-border/80 bg-card/60 shadow-sm backdrop-blur-sm hover:bg-card"
            onClick={() => setDark(!dark)}
            aria-label="Toggle dark mode"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          {/* Calendar Section */}
          <div className="flex-1 min-w-0">
            <div
              className="bg-card rounded-2xl overflow-hidden ring-1 ring-border/60 shadow-[0_24px_80px_-24px_hsl(var(--calendar-shadow)/0.45),0_12px_32px_-16px_hsl(var(--calendar-shadow)/0.2)]"
            >
              {/* Spiral binding */}
              <div className="relative bg-gradient-to-b from-calendar-paper to-calendar-paper/80 py-3.5 flex justify-center gap-5 md:gap-6 border-b border-border/80">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-calendar-spiral/50 to-transparent" />
                {spiralHoles.map((_, i) => (
                  <div key={i} className="calendar-spiral-hole shadow-sm" />
                ))}
              </div>

              {/* Hero image — full-bleed cover so no side gaps */}
              <div className="relative isolate w-full overflow-hidden aspect-[16/7] max-h-[220px] md:max-h-[280px] bg-muted">
                <img
                  src={calendarHero}
                  alt=""
                  className="absolute inset-0 block h-full w-full object-cover object-center"
                  width={1920}
                  height={1024}
                  decoding="async"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-accent/15"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent"
                  aria-hidden
                />
              </div>

              {/* Month navigation */}
              <div className="flex items-center justify-between px-4 md:px-8 py-4 md:py-5 bg-card/95 backdrop-blur-sm border-b border-border/50">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-secondary"
                  onClick={() => navigate(-1)}
                  aria-label={`Previous month (${format(subMonths(currentMonth, 1), "MMMM yyyy")})`}
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <div className="flex flex-col items-center">
                  <span className="font-display text-sm md:text-base font-semibold tracking-tight text-foreground">
                    {format(currentMonth, "MMMM yyyy")}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full hover:bg-secondary"
                  onClick={() => navigate(1)}
                  aria-label={`Next month (${format(addMonths(currentMonth, 1), "MMMM yyyy")})`}
                >
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>

              {/* Calendar grid */}
              <div
                key={animKey}
                className="px-3 md:px-8 pb-7 md:pb-8 animate-flip-in"
              >
                {/* Header row */}
                <div className="grid grid-cols-7 gap-0 mb-2">
                  {DAYS.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[11px] md:text-xs font-semibold uppercase tracking-wide text-muted-foreground py-2.5"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Day rows */}
                {weeks.map((week, wi) => (
                  <div key={wi} className="grid grid-cols-7 gap-0">
                    {week.map((day) => {
                      const inMonth = isSameMonth(day, currentMonth);
                      const today = isToday(day);
                      const rangeStart = Boolean(isRangeStart(day));
                      const rangeEnd = Boolean(isRangeEnd(day));
                      const isMarked = rangeStart || rangeEnd;

                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          onClick={() => handleDayClick(day)}
                          onMouseEnter={() => startDate && !endDate && setHoverDate(day)}
                          onMouseLeave={() => setHoverDate(null)}
                          className={cn(
                            "relative overflow-hidden flex items-center justify-center text-sm md:text-base tabular-nums font-medium transition-colors duration-200 cursor-pointer",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                            !inMonth && "text-calendar-dimmed opacity-75",
                            inMonth && "text-card-foreground",
                            "min-h-10 md:min-h-12 w-full rounded-xl hover:bg-secondary/90",
                            today && "text-primary font-semibold",
                            isMarked && "font-semibold text-foreground",
                          )}
                          aria-label={`${format(day, "MMMM d, yyyy")}${today ? " (today)" : ""}${rangeStart ? " (range start)" : ""}${rangeEnd ? " (range end)" : ""}`}
                        >
                          {isMarked && (
                            <svg
                              aria-hidden
                              className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-10 w-10 -translate-x-1/2 -translate-y-1/2 md:h-12 md:w-12"
                              viewBox="0 0 100 100"
                            >
                              <path
                                d="M16 50c0-21 15-35 34-35 20 0 34 14 34 35s-14 35-34 35c-19 0-34-14-34-35Zm3 1c1 18 14 30 31 30 18 0 31-12 32-30-1-17-14-31-32-31-17 0-30 13-31 31Z"
                                fill="none"
                                stroke="hsl(var(--primary))"
                                strokeWidth="5.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                          <span className="relative z-[1] leading-none">{format(day, "d")}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Notes Panel */}
          <div className="lg:w-80 xl:w-96 flex-shrink-0">
            <div className="rounded-2xl p-5 md:p-6 sticky top-8 bg-card/80 backdrop-blur-xl border border-border/60 ring-1 ring-black/5 dark:ring-white/10 shadow-[0_20px_50px_-20px_hsl(var(--calendar-shadow)/0.4)]">
              <section aria-label={`Events for ${format(currentMonth, "MMMM yyyy")}`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-foreground leading-tight">
                      This month
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      {format(currentMonth, "MMMM yyyy")}
                    </p>
                  </div>
                </div>

                <ul className="mb-6 max-h-52 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {monthEvents.length === 0 && (
                    <li className="rounded-xl border border-dashed border-border/80 bg-muted/25 px-3 py-6 text-center text-xs text-muted-foreground">
                      No events saved for this month yet
                    </li>
                  )}
                  {monthEvents.map((ev) => {
                    const when =
                      ev.type === "range" && ev.rangeStart && ev.rangeEnd
                        ? `${format(parse(ev.rangeStart, "yyyy-MM-dd", new Date()), "MMM d")} – ${format(parse(ev.rangeEnd, "yyyy-MM-dd", new Date()), "MMM d")}`
                        : "Whole month";
                    return (
                      <li
                        key={ev.id}
                        className="rounded-xl border border-border/50 bg-secondary/40 px-3 py-2.5 text-left transition-colors hover:border-border"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary tabular-nums">
                              {when}
                            </p>
                            <p className="mt-1 text-sm text-secondary-foreground line-clamp-3 whitespace-pre-wrap break-words">
                              {ev.text}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteNote(ev.id)}
                            className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                            aria-label="Delete event"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a note..."
                className="w-full h-28 rounded-xl border border-input/80 bg-background/80 px-3.5 py-3 text-sm
                  text-foreground placeholder:text-muted-foreground/70 resize-none shadow-inner
                  focus:outline-none focus:ring-2 focus:ring-ring/80 focus:border-transparent transition-shadow"
                aria-label="Note input"
              />

              <Button
                onClick={saveNote}
                disabled={!noteText.trim()}
                className="w-full mt-4 gap-2 rounded-xl font-semibold shadow-md shadow-primary/20"
              >
                <Save className="h-4 w-4" /> Save note
              </Button>

              {/* Saved notes list */}
              <div className="mt-6 space-y-2.5 max-h-64 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {filteredNotes.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8 px-2 rounded-xl border border-dashed border-border/80 bg-muted/30">
                    No notes for this view yet
                  </p>
                )}
                {filteredNotes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-border/50 bg-secondary/50 p-3.5 animate-fade-in group hover:border-border transition-colors"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <p className="text-sm text-secondary-foreground whitespace-pre-wrap break-words flex-1 leading-relaxed">
                        {note.text}
                      </p>
                      <button
                        onClick={() => deleteNote(note.id)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                        aria-label="Delete note"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] tabular-nums text-muted-foreground mt-2 font-medium">
                      {format(new Date(note.createdAt), "MMM d, h:mm a")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
