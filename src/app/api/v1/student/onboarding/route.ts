import { authed, handler } from "@/lib/api/http";
import { completeOnboarding, onboardingInitial } from "@/features/students/onboarding";

export const GET = handler(async (req) => onboardingInitial(await authed(req, "student")));

export const POST = handler(async (req) => {
  const user = await authed(req, "student");
  return completeOnboarding(user, await req.json().catch(() => null));
});
