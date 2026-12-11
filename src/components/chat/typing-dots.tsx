"use client";

export function TypingDots({
  variant = "primary",
  size = "md",
  label = "Crestt CS AI sedang memproses",
}: {
  variant?: "primary" | "light" | "muted";
  size?: "sm" | "md";
  label?: string;
}) {
  const dotColor =
    variant === "light"
      ? "bg-white"
      : variant === "muted"
        ? "bg-[#64748B]"
        : "bg-[#1B2CC1]";
  const dotSize = size === "sm" ? "h-1.5 w-1.5" : "h-2 w-2";

  return (
    <span
      role="status"
      aria-label={label}
      className="inline-flex items-center gap-1.5 py-1"
    >
      <span className={`tdm-dot-1 rounded-full ${dotSize} ${dotColor}`} />
      <span className={`tdm-dot-2 rounded-full ${dotSize} ${dotColor}`} />
      <span className={`tdm-dot-3 rounded-full ${dotSize} ${dotColor}`} />
    </span>
  );
}
