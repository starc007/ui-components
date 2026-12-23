"use client";

import { type FormEvent, useId, useLayoutEffect, useState } from "react";
import { Button } from "@/components/motion/button/base";
import { RadioGroup, RadioGroupItem } from "@/components/motion/radio";

const plans = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "team", label: "Team" },
];

export function RadioRequiredPreview() {
  const [plan, setPlan] = useState("");
  const [missing, setMissing] = useState(false);
  const [saved, setSaved] = useState("");
  // Counts empty submits, so each one moves focus after the error renders.
  const [focusRequest, setFocusRequest] = useState(0);
  const labelId = useId();
  const errorId = useId();
  const firstId = useId();

  // Focus the first option once the group is marked invalid and linked to
  // its error, so focus does not arrive before them.
  useLayoutEffect(() => {
    if (focusRequest) document.getElementById(firstId)?.focus();
  }, [focusRequest, firstId]);

  const choose = (next: string) => {
    setPlan(next);
    setMissing(false);
    setSaved("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plan) {
      setMissing(true);
      setSaved("");
      setFocusRequest((count) => count + 1);
      return;
    }
    setSaved(plans.find((option) => option.value === plan)?.label ?? plan);
  };

  const reset = () => {
    setPlan("");
    setMissing(false);
    setSaved("");
  };

  return (
    <form noValidate onSubmit={submit} className="flex w-full max-w-64 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span id={labelId} className="text-sm font-medium text-foreground">
          Plan
        </span>
        <RadioGroup
          value={plan}
          onValueChange={choose}
          aria-labelledby={labelId}
          aria-required
          aria-invalid={missing || undefined}
          aria-describedby={missing ? errorId : undefined}
        >
          {plans.map((option, index) => (
            <RadioGroupItem
              key={option.value}
              id={index === 0 ? firstId : undefined}
              value={option.value}
              label={option.label}
            />
          ))}
        </RadioGroup>
        {missing ? (
          <p id={errorId} className="text-xs text-destructive">
            Choose a plan.
          </p>
        ) : null}
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Continue
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground">
        {saved ? `Continuing with ${saved}.` : ""}
      </p>
    </form>
  );
}
