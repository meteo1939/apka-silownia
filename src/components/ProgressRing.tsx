import type { CSSProperties, ReactNode } from 'react';

interface ProgressRingProps {
  size: number;
  stroke: number;
  progress: number;
  color?: string;
  trackColor?: string;
  label: string;
  children?: ReactNode;
  className?: string;
}

export const ProgressRing = ({
  size,
  stroke,
  progress,
  color = 'var(--accent)',
  trackColor = 'var(--surface-3)',
  label,
  children,
  className,
}: ProgressRingProps) => {
  const value = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);

  return (
    <div
      className={`progress-ring${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size, '--ring-color': color } as CSSProperties}
      role="img"
      aria-label={label}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          className="progress-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="progress-ring-content">{children}</div>
    </div>
  );
};
