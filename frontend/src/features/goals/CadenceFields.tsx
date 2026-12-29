import { useState } from 'react';
import { messages } from '../../app/messages';
import type { Cadence } from '../../lib/time/types';
import styles from './GoalsScreen.module.css';

const text = messages.goalForm;

export function CadenceFields({ initial = { type: 'daily' } }: { initial?: Cadence }) {
  const [type, setType] = useState(initial.type);
  return (
    <>
      <label>
        {text.cadence}
        <select
          name="cadence"
          value={type}
          onChange={(e) => setType(e.target.value as Cadence['type'])}
        >
          {Object.entries(text.cadences).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {type === 'weekdays' && (
        <fieldset>
          <legend>{text.weekdays}</legend>
          {text.weekdayNames.map((day, index) => (
            <label key={day} className={styles.check}>
              <input
                type="checkbox"
                name="weekday"
                value={index}
                defaultChecked={initial.type === 'weekdays' && initial.weekdays.includes(index)}
              />
              {day}
            </label>
          ))}
        </fieldset>
      )}
      {(type === 'weekly' || type === 'monthly') && (
        <label>
          {text.times}
          <input
            name="times"
            type="number"
            min="1"
            max={type === 'weekly' ? 7 : 31}
            defaultValue={'times' in initial ? initial.times : ''}
          />
        </label>
      )}
    </>
  );
}
