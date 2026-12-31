import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Siren } from "lucide-react";
import { labelClass } from "@/components/pets/ui";

export const IMMEDIATE_SLOT = "Atención inmediata";
const SLOTS = [
  { label: "09:00 a. m.", minutes: 9 * 60 },
  { label: "10:30 a. m.", minutes: 10 * 60 + 30 },
  { label: "02:00 p. m.", minutes: 14 * 60 },
  { label: "04:00 p. m.", minutes: 16 * 60 },
  { label: "05:30 p. m.", minutes: 17 * 60 + 30 },
];
const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

// Local calendar date; toISOString() would shift the day after 7 p.m. in Colombia.
export const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const formatDate = (key: string) => {
  const date = new Date(`${key}T12:00:00`);
  return `${WEEKDAYS[date.getDay()]} · ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const slotBase =
  "border border-slate-200/95 bg-white text-slate-700 transition hover:border-violet-300 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-200";

export function DateTimePicker({ date, time, allowImmediate, onChange }: {
  date: string;
  time: string;
  allowImmediate: boolean;
  onChange: (date: string, time: string) => void;
}) {
  const now = new Date();
  const todayKey = toKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));

  const week = Array.from({ length: 7 }, (_, offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  const leadingBlanks = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const atCurrentMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const shiftMonth = (step: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));

  const isPast = (day: string, minutes: number) => day === todayKey && minutes <= nowMinutes;
  const pickDate = (next: string) => {
    const slot = SLOTS.find((item) => item.label === time);
    const keepTime = slot ? !isPast(next, slot.minutes) : next === todayKey;
    onChange(next, keepTime ? time : "");
  };

  return (
    <div className="space-y-4">
      <fieldset className="min-w-0">
        <legend className={labelClass}>Fecha</legend>
        <div className="pf-thin-scroll flex gap-2 overflow-x-auto p-1">
          {week.map((day, index) => {
            const key = toKey(day);
            return (
              <button key={key} type="button" aria-pressed={date === key} onClick={() => pickDate(key)} className={`${slotBase} min-w-[4.5rem] flex-1 rounded-2xl px-2 py-2.5 text-center ${date === key ? "pf-slot-active border-2" : ""}`}>
                <span className="block text-[10px] font-bold uppercase tracking-wide opacity-70">{index === 0 ? "Hoy" : WEEKDAYS[day.getDay()]}</span>
                <span className="block text-sm font-extrabold">{day.getDate()} {MONTHS[day.getMonth()]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <button type="button" aria-expanded={calendarOpen} onClick={() => setCalendarOpen((open) => !open)} className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 dark:text-violet-300">
            <CalendarDays className="h-3.5 w-3.5" /> {calendarOpen ? "Ocultar calendario" : "Ver calendario"}
          </button>
          {date ? <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{formatDate(date)}</p> : null}
        </div>

        {calendarOpen ? (
          <div className="mx-auto mt-2 max-w-xs rounded-2xl border border-slate-200/90 p-3 dark:border-white/10">
            <div className="mb-2 flex items-center justify-between">
              <button type="button" aria-label="Mes anterior" disabled={atCurrentMonth} onClick={() => shiftMonth(-1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/[0.06]"><ChevronLeft className="h-4 w-4" /></button>
              <p aria-live="polite" className="text-sm font-bold text-slate-900 dark:text-white">{MONTH_NAMES[month.getMonth()]} {month.getFullYear()}</p>
              <button type="button" aria-label="Mes siguiente" onClick={() => shiftMonth(1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-white/[0.06]"><ChevronRight className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((label) => (
                <span key={label} className="py-1 text-[10px] font-bold uppercase text-slate-400">{label}</span>
              ))}
              {Array.from({ length: leadingBlanks }, (_, index) => <span key={`blank-${index}`} />)}
              {Array.from({ length: daysInMonth }, (_, index) => {
                const key = toKey(new Date(month.getFullYear(), month.getMonth(), index + 1));
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={formatDate(key)}
                    aria-pressed={date === key}
                    disabled={key < todayKey}
                    onClick={() => pickDate(key)}
                    className={`h-8 rounded-lg border-2 border-transparent text-xs font-semibold text-slate-700 hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-violet-500/15 ${date === key ? "pf-slot-active" : ""}`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={labelClass}>Franja horaria</legend>
        <div className="flex flex-wrap gap-2 p-0.5">
          {allowImmediate ? (
            <button type="button" aria-pressed={time === IMMEDIATE_SLOT} onClick={() => onChange(todayKey, IMMEDIATE_SLOT)} className={`inline-flex items-center gap-1.5 rounded-full border border-rose-600 px-3.5 py-2 text-xs font-bold transition ${time === IMMEDIATE_SLOT ? "bg-rose-600 text-white ring-2 ring-rose-300" : "bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200"}`}>
              <Siren className="h-3.5 w-3.5" /> {IMMEDIATE_SLOT}
            </button>
          ) : null}
          {SLOTS.map((slot) => (
            <button key={slot.label} type="button" aria-pressed={time === slot.label} disabled={isPast(date, slot.minutes)} onClick={() => onChange(date, slot.label)} className={`${slotBase} rounded-full px-3.5 py-2 text-xs font-bold ${time === slot.label ? "pf-slot-active border-2" : ""}`}>
              {slot.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
