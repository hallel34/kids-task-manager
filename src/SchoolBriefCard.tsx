import { useEffect, useState } from 'react';
import { FIREBASE_API_KEY, FIREBASE_PROJECT_ID } from './firebase';

interface Lesson { time: string; subject: string; teacher?: string; room?: string }
interface Homework { subject: string; title: string; due?: string }
interface SchoolEvent { title: string; note?: string; date?: string }
interface KidBrief {
  name: string;
  lessons: Lesson[];
  homework: Homework[];
  events: SchoolEvent[];
  notes: string[];
}
interface DayBrief {
  date: string;
  weekday_he: string;
  kids: KidBrief[];
  messages: { sender: string; subject: string; date?: string; is_new?: boolean }[];
}

function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function SchoolBriefCard({ familyCode, childName }: { familyCode: string; childName?: string }) {
  const [brief, setBrief] = useState<DayBrief | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/families/${familyCode}/schoolBrief/${todayISO()}?key=${FIREBASE_API_KEY}`;
        const resp = await fetch(url);
        if (!resp.ok) return;
        const data = await resp.json();
        const raw = data?.fields?.brief?.stringValue;
        if (raw && !cancelled) setBrief(JSON.parse(raw));
      } catch {
      }
    })();
    return () => { cancelled = true; };
  }, [familyCode]);

  if (!brief) return null;
  const kids = childName ? brief.kids.filter(k => k.name === childName) : brief.kids;
  if (childName && kids.length === 0) return null;

  return (
    <div dir="rtl" style={{ background: '#fff', borderRadius: 16, padding: 16, margin: '12px 0', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
      <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>
        🎒 בית הספר היום — יום {brief.weekday_he}, {brief.date}
      </div>
      {kids.map(kid => (
        <div key={kid.name} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{kid.name}</div>
          {kid.lessons.length > 0 && (
            <div>🕐 {kid.lessons.map(l => `${l.time} ${l.subject}`).join(' · ')}</div>
          )}
          {kid.homework.map((hw, i) => (
            <div key={i}>📚 שיעורי בית: {hw.subject} — {hw.title}{hw.due ? ` (להגשה ${hw.due})` : ''}</div>
          ))}
          {kid.events.map((ev, i) => (
            <div key={i}>📣 {ev.title}{ev.note ? ` — ${ev.note}` : ''}</div>
          ))}
          {kid.notes.map((n, i) => (
            <div key={i}>✏️ {n}</div>
          ))}
        </div>
      ))}
      {!childName && brief.messages.length > 0 && (
        <div>
          <div style={{ fontWeight: 700 }}>💬 הודעות ממורים</div>
          {brief.messages.map((m, i) => (
            <div key={i}>{m.is_new ? '🆕 ' : ''}{m.sender}: {m.subject}</div>
          ))}
        </div>
      )}
    </div>
  );
}
