"use client";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export default function Card({ children, className = "", hover = false, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden
        transition-all duration-300
        ${hover ? "hover:border-border-default hover:shadow-lg hover:shadow-black/20 hover:-translate-y-1 cursor-pointer" : ""}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

export function CardImage({ src, alt, overlay = true, className = "" }: { src: string; alt: string; overlay?: boolean; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${overlay ? "cinematic-overlay" : ""} ${className}`}>
      <img src={src} alt={alt} className="w-full h-full object-cover" />
    </div>
  );
}

export function CardContent({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
