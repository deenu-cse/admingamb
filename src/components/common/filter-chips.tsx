"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Filter chips: a row of toggle buttons, one pressed. */
export function FilterChips<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string; count?: number }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Button key={o.value || "all"} size="sm" variant={o.value === value ? "default" : "outline"} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className={cn("tabular rounded-full px-1.5 text-[11px]", o.value === value ? "bg-primary-foreground/20" : "bg-muted")}>{o.count}</span>}
        </Button>
      ))}
    </div>
  );
}
