import type { Metadata } from "next";
import { LabFlow } from "@/components/lab/LabFlow";
import { loadSamples } from "@/lib/samples";

export const metadata: Metadata = { title: "Start a lab" };

export default function LabPage() {
  return <LabFlow samples={loadSamples()} />;
}
