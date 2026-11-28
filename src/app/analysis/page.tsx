import { StudySession } from "@/components/study-session";
import { studyAccount } from "@/lib/study-account";
export const dynamic = "force-dynamic";
export default async function Analysis() {
  return <StudySession storage={await studyAccount()} view="analysis" />;
}
