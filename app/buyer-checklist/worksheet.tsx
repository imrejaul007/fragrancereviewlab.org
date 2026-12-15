'use client';
import { useState } from 'react';
export default function Worksheet({ questions }: { questions: string[] }) {
  const [checked, setChecked] = useState<number[]>([]);
  return (
    <section className="worksheet">
      <h2>Questions for the supplier</h2>
      <p className="muted">
        Mark each question after recording the answer. Your selections stay on
        this page and clear when you change the checklist or reload.
      </p>
      <p role="status">
        {checked.length} of {questions.length} checked
      </p>
      {questions.map((q, i) => (
        <label key={q}>
          <input
            type="checkbox"
            checked={checked.includes(i)}
            onChange={(e) =>
              setChecked(
                e.target.checked
                  ? [...checked, i]
                  : checked.filter((n) => n !== i),
              )
            }
          />
          <span>{q}</span>
        </label>
      ))}
      <div className="inline">
        <button type="button" onClick={() => window.print()}>
          Print or save PDF
        </button>
        <button type="button" onClick={() => setChecked([])}>
          Clear marks
        </button>
      </div>
    </section>
  );
}
