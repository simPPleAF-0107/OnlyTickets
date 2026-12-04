"use client";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "coral" | "blue" | "success" | "warning" | "error";
  size?: "sm" | "md";
}

const variants = {
  default: "bg-white/10 text-text-secondary",
  coral: "bg-accent-coral/15 text-accent-coral",
  blue: "bg-accent-blue/15 text-accent-blue",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  error: "bg-error/15 text-error",
};

export default function Badge({ children, variant = "default", size = "sm" }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center font-medium rounded-full
        ${variants[variant]}
        ${size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm"}
      `}
    >
      {children}
    </span>
  );
}
