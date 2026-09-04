"use client";

import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TUTORIAL_STEPS } from "@/lib/tutorial-steps";
import { cn } from "@/lib/utils";

interface TutorialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TutorialDialog({ open, onOpenChange }: TutorialDialogProps) {
  const [index, setIndex] = useState(0);
  const lastIndex = TUTORIAL_STEPS.length - 1;
  const step = TUTORIAL_STEPS[index] ?? TUTORIAL_STEPS[0]!;
  const isLast = index === lastIndex;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (open) {
      setIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      const last = TUTORIAL_STEPS.length - 1;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((current) => Math.min(current + 1, last));
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        setIndex((current) => {
          if (current >= last) {
            onOpenChangeRef.current(false);
            return current;
          }
          return current + 1;
        });
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((current) => Math.max(current - 1, 0));
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function goNext() {
    if (isLast) {
      onOpenChange(false);
      return;
    }
    setIndex((current) => current + 1);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-3 sm:max-w-2xl"
        data-testid="tutorial-dialog"
      >
        <DialogHeader>
          <p className="text-[11px] font-medium tracking-wide text-primary uppercase">
            Paso {index + 1} de {TUTORIAL_STEPS.length} · {step.kicker}
          </p>
          <DialogTitle data-testid="tutorial-step-title">{step.title}</DialogTitle>
          <DialogDescription className="sr-only">
            Tutorial por páginas. Usa Siguiente o las flechas del teclado.
          </DialogDescription>
        </DialogHeader>

        {step.image ? (
          <div className="overflow-hidden rounded-xl border bg-muted/40">
            <img
              src={step.image.src}
              alt={step.image.alt}
              className="h-48 w-full object-cover object-center sm:h-56"
            />
          </div>
        ) : null}

        <p className="text-sm leading-relaxed text-foreground/90">{step.body}</p>

        {step.tip ? (
          <p className="flex gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-foreground">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{step.tip}</span>
          </p>
        ) : null}

        {step.shortcuts ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {step.shortcuts.map((shortcut) => (
              <li
                key={shortcut.keys}
                className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm"
              >
                <span className="text-muted-foreground">{shortcut.label}</span>
                <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium">
                  {shortcut.keys}
                </kbd>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex items-center justify-center gap-1.5 pt-1">
          {TUTORIAL_STEPS.map((item, stepIndex) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Ir al paso ${stepIndex + 1}`}
              className={cn(
                "h-2 rounded-full transition-all",
                stepIndex === index
                  ? "w-6 bg-primary"
                  : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50",
              )}
              onClick={() => setIndex(stepIndex)}
            />
          ))}
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={index === 0}
            onClick={() => setIndex((current) => Math.max(current - 1, 0))}
          >
            <ChevronLeft data-icon="inline-start" />
            Atrás
          </Button>
          <Button type="button" onClick={goNext}>
            {isLast ? "¡A diseñar!" : "Siguiente"}
            {isLast ? null : <ChevronRight data-icon="inline-end" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
