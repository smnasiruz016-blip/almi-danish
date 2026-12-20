"use client";

// RR-489 · the second link in the home hero: a signed-in learner goes to practice and never reads "Log in".
import Link from "next/link";
import { useSignedIn } from "@/components/useSignedIn";

export function HeroAccountLink() {
  const signedIn = useSignedIn();
  return (
    <Link href={signedIn ? "/practice" : "/login"} className="text-sm font-medium text-almi-coral hover:underline">
      {signedIn ? "Go to your practice →" : "Already have an account? Log in →"}
    </Link>
  );
}
