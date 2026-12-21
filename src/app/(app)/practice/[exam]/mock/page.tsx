// RR-445 · the old untimed, self-rated mock is retired. Each exam's timed mock now lives at /mock/<form> (a countdown,
// auto-submit, listening that plays once, AI-graded writing and speaking). This address redirects there.
import { permanentRedirect } from "next/navigation";
import { MOCK_FORMS } from "@/lib/dk/mocks";
import { packForExam } from "@/lib/dk/pack-2026";

export default async function OldMockPage({ params }: { params: Promise<{ exam: string }> }) {
  const { exam } = await params;
  const form = MOCK_FORMS.find((f) => f.examSlug === exam);
  const full = packForExam(exam)[0]; // RR-495: Prøve i Dansk 1 has complete 2026 mocks only
  permanentRedirect(form ? `/mock/${form.slug}` : full ? `/mock/full/${full.page.slug}` : "/mock");
}
