import { StudySession } from "@/components/study-session";
import { topics, type Topic } from "@/lib/practice";
import { studyAccount } from "@/lib/study-account";
export const dynamic = "force-dynamic";
export default async function Practice({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  return (
    <StudySession
      storage={await studyAccount()}
      initialTopic={
        topic && Object.hasOwn(topics, topic) ? (topic as Topic) : "model"
      }
    />
  );
}
