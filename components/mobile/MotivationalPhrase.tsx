"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  "Small choices add up.",
  "Fuel your body, calmly.",
  "Progress, not perfection.",
  "One meal at a time.",
  "Consistency beats intensity.",
  "Listen to your body.",
  "Today is enough to improve.",
  "Simple steps, lasting results.",
  "Nourish, don't punish.",
  "Every bite counts.",
];

export function MotivationalPhrase() {
  const [phrase, setPhrase] = useState<string | null>(null);

  useEffect(() => {
    setPhrase(PHRASES[Math.floor(Math.random() * PHRASES.length)]);
  }, []);

  if (!phrase) return null;

  return (
    <p className="text-center text-sm italic text-muted-foreground">
      &ldquo;{phrase}&rdquo;
    </p>
  );
}
