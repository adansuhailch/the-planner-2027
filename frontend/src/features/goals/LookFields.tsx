import { messages } from '../../app/messages';

const text = messages.look;

type Props = { icon?: string; colour?: string; category?: string };

export function LookFields({ icon = 'star', colour = 'orange', category = '' }: Props) {
  return (
    <>
      <label>
        {text.category}
        <input name="category" defaultValue={category} maxLength={50} />
      </label>
      <label>
        {text.icon}
        <select name="icon" defaultValue={icon}>
          {Object.entries(text.icons).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        {text.colour}
        <select name="colour" defaultValue={colour}>
          {Object.entries(text.colours).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
