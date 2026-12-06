"use client";

import React, { useEffect, useRef } from "react";

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variantClasses: Record<string, string> = {
    primary:
      "bg-[var(--ks-saffron)] text-white hover:bg-[var(--ks-saffron-strong)] border border-transparent shadow-sm",
    secondary:
      "bg-[var(--ks-teal)] text-white hover:bg-[var(--ks-teal-strong)] border border-transparent shadow-sm",
    outline:
      "bg-[var(--ks-bg-card)] text-[var(--ks-text-primary)] border border-[var(--ks-border)] hover:bg-[var(--ks-bg-subtle)]",
    ghost:
      "bg-transparent text-[var(--ks-text-primary)] hover:bg-[var(--ks-bg-subtle)] border border-transparent",
    danger: "bg-[var(--ks-danger)] text-white hover:opacity-90 border border-transparent",
  };

  const sizeClasses: Record<string, string> = {
    sm: "min-h-[44px] px-3.5 text-sm",
    md: "min-h-[48px] px-4.5 text-base",
    lg: "min-h-[54px] px-6 text-lg",
  };

  return (
    <button
      {...props}
      className={`ks-touch-target inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: "saffron" | "teal" | "success" | "warning" | "danger" | "neutral";
  className?: string;
  children: React.ReactNode;
}) {
  const toneStyles: Record<string, string> = {
    saffron:
      "bg-[var(--ks-saffron-soft)] text-[var(--ks-saffron-strong)] border-[var(--ks-saffron)]/30",
    teal: "bg-[var(--ks-teal-soft)] text-[var(--ks-teal-strong)] border-[var(--ks-teal)]/30",
    success:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200",
    warning: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-200",
    danger: "bg-red-50 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200",
    neutral: "bg-[var(--ks-bg-subtle)] text-[var(--ks-text-secondary)] border-[var(--ks-border)]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${toneStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border border-[var(--ks-border)] bg-[var(--ks-bg-card)] p-4 shadow-[var(--ks-shadow-sm)] sm:p-5 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Native HTML5 <dialog> modal wrapper with accessible Esc/backdrop close.
 */
export function NativeDialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="ks-dialog"
      aria-labelledby="ks-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--ks-border)] pb-3">
        <h2 id="ks-dialog-title" className="text-lg font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="ks-touch-target rounded-xl border border-[var(--ks-border)] px-3 py-1.5 text-sm font-bold hover:bg-[var(--ks-bg-subtle)]"
          aria-label="Close modal"
        >
          ✕
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function SkeletonBlock({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[var(--ks-bg-subtle)] ${className}`}
    />
  );
}
