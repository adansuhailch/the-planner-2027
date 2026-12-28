import { BookOpen, Code, Dumbbell, Heart, Moon, Star } from 'lucide-react';

const icons = { star: Star, book: BookOpen, heart: Heart, gym: Dumbbell, code: Code, moon: Moon };

/** Decoration only: the goal's title is always written next to it. */
export function GoalBadge({
  icon = 'star',
  colour = 'orange',
}: {
  icon?: string;
  colour?: string;
}) {
  const Icon = icons[icon as keyof typeof icons] ?? Star;
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        verticalAlign: 'middle',
        width: '2.5rem',
        height: '2.5rem',
        borderRadius: '50%',
        border: 'var(--border)',
        background: `var(--goal-${colour})`,
        color: 'var(--color-on-pop)',
      }}
    >
      <Icon size={20} />
    </span>
  );
}
