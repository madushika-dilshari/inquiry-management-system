import { STATUSES, STATUS_LABELS } from '../constants/status';
import { CheckIcon } from './Icons';

// New → In Progress → Resolved, highlighting where the inquiry is now
export default function StatusStepper({ status }) {
  const current = STATUSES.indexOf(status);

  return (
    <ol className="stepper" aria-label="Status progress">
      {STATUSES.map((s, i) => {
        // Resolved is the last step, so when we're on it, show it as done
        const done = i < current || (i === current && i === STATUSES.length - 1);
        const isCurrent = i === current;
        const className = `step${done ? ' step-done' : isCurrent ? ' step-current' : ''}`;

        return (
          <li key={s} className={className} aria-current={isCurrent ? 'step' : undefined}>
            <span className="step-circle">{done ? <CheckIcon size={15} /> : i + 1}</span>
            <span className="step-label">{STATUS_LABELS[s]}</span>
            {i < STATUSES.length - 1 && <span className="step-line" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
