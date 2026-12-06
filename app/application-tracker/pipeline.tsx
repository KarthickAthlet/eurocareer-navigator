'use client';

import { useEffect, useState } from 'react';
import { statuses, type Application } from './application-storage';
import { needsReview } from './pipeline-activity';
import styles from './tracker.module.css';

export default function Pipeline({ applications, disabled, onMove }: {
  applications: Application[];
  disabled: boolean;
  onMove: (application: Application, status: Application['status']) => void;
}) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div id="application-pipeline" className={styles.pipeline} aria-label="Application pipeline">
      {statuses.map((status) => {
        const items = applications.filter((application) => application.status === status);
        return (
          <section key={status} aria-label={status}
            onDragOver={(event) => {
              if (!disabled && draggedId !== null) event.preventDefault();
            }}
            onDrop={(event) => {
              if (disabled || draggedId === null) return;
              event.preventDefault();
              const application = applications.find(({ id }) => id === draggedId);
              setDraggedId(null);
              if (application) onMove(application, status);
            }}>
            <h3>{status} ({items.length})</h3>
            {items.length === 0 && <p>No applications</p>}
            <ul>
              {items.map((application) => (
                <li key={application.id} draggable={!disabled}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', application.id);
                    event.dataTransfer.effectAllowed = 'move';
                    setDraggedId(application.id);
                  }}
                  onDragEnd={() => setDraggedId(null)}>
                  <strong>{application.role}</strong>
                  <p>{application.employer}</p>
                  {now !== null && needsReview(application, now) && <p>Review this application · 14+ days without recorded activity</p>}
                  <label>Move <span className={styles.pipelineName}>{application.role} at {application.employer}</span>{' '}
                    <select disabled={disabled} value={status} onChange={(event) => {
                      const next = statuses.find((value) => value === event.target.value);
                      if (next) onMove(application, next);
                    }}>
                      {statuses.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
