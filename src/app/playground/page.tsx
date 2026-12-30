import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlaygroundContent from "./playground-content";

export const metadata: Metadata = {
  title: "Design system",
};

export default function PlaygroundPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <PlaygroundContent />;
}
