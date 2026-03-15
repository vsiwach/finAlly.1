interface ScoreGaugeProps {
  score: number;
  size?: number;
}

/**
 * Circular SVG gauge displaying a 0-100 financial well-being score.
 *
 * Color gradient: red (14-35) -> yellow (36-55) -> green (56-95).
 * Uses stroke-dashoffset animation for the fill ring.
 */
export function ScoreGauge({ score, size = 220 }: ScoreGaugeProps) {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Normalize score to 0-1 range (CFPB scores range 14-95)
  const normalized = Math.max(0, Math.min(1, (score - 14) / (95 - 14)));
  const dashOffset = circumference * (1 - normalized);

  // Color based on score
  const color = getScoreColor(score);
  const label = getScoreLabel(score);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          {/* Background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/30"
          />
          {/* Score ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-5xl font-bold tabular-nums"
            style={{ color }}
          >
            {score}
          </span>
          <span className="text-sm text-muted-foreground">out of 95</span>
        </div>
      </div>

      <p className="text-lg font-medium" style={{ color }}>
        {label}
      </p>
    </div>
  );
}

function getScoreColor(score: number): string {
  if (score <= 35) return "hsl(0, 72%, 51%)"; // red
  if (score <= 45) return "hsl(25, 95%, 53%)"; // orange
  if (score <= 55) return "hsl(45, 93%, 47%)"; // yellow
  if (score <= 70) return "hsl(80, 60%, 45%)"; // yellow-green
  return "hsl(142, 71%, 40%)"; // green
}

function getScoreLabel(score: number): string {
  if (score <= 35) return "Needs Attention";
  if (score <= 50) return "Building";
  if (score <= 65) return "Progressing";
  if (score <= 80) return "Strong";
  return "Thriving";
}
