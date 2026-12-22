import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The line icons Zones uses. */
function Icon({ className = 'size-4', children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {children}
    </svg>
  );
}
type Props = { className?: string };

export const CheckIcon = (props: Props) => (
  <Icon {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
export const DoubleCheckIcon = (props: Props) => (
  <Icon {...props}>
    <path d="M2.5 12.5L7 17l9-9.5M12 16.5l.5.5 9-9.5" />
  </Icon>
);
export const ArrowUpIcon = (props: Props) => (
  <Icon {...props}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
export const PlusIcon = (props: Props) => (
  <Icon {...props}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const ReplyIcon = (props: Props) => (
  <Icon {...props}>
    <path d="M5 5h14v11H10l-5 4z" />
  </Icon>
);
/** Two people overlapping: "I relate". */
export const RelateIcon = ({ filled = false, className }: Props & { filled?: boolean }) => (
  <Icon className={className}>
    <circle cx="9" cy="12" r="6" fill={filled ? 'currentColor' : 'none'} />
    <circle cx="15" cy="12" r="6" fill={filled ? 'currentColor' : 'none'} fillOpacity="0.5" />
  </Icon>
);
