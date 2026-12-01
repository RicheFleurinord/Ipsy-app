import type { Metadata } from "next";
import AssessmentView from "./AssessmentView";

export const metadata: Metadata = { title: "Auto-évaluation — IPsy" };

export default function Page() {
  return <AssessmentView />;
}
