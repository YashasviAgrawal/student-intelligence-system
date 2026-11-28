import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AddExamRequest,
  AddNoteRequest,
  AddTaskRequest,
  AssignTestRequest,
  ExamDTO,
  InsightsDTO,
  MentorStudentDTO,
  MentorTodayDTO,
  NotificationDTO,
  OnboardingInitialDTO,
  OnboardingPayload,
  PlanResponseDTO,
  ProgressDTO,
  ResultDTO,
  RosterRowDTO,
  SaveAnswerRequest,
  StudentHomeDTO,
  StudentProfileDTO,
  SubjectDTO,
  TakeDTO,
  TestIntroDTO,
  TestListItemDTO,
} from "@contracts";
import { api } from "./api";

/* Query keys and hooks per endpoint. Mutations invalidate what they change. */

export const keys = {
  home: ["student", "home"] as const,
  insights: ["student", "insights"] as const,
  tests: ["student", "tests"] as const,
  test: (id: string) => ["student", "test", id] as const,
  result: (id: string) => ["student", "result", id] as const,
  plan: ["student", "plan"] as const,
  progress: ["student", "progress"] as const,
  profile: ["student", "profile"] as const,
  exams: ["student", "exams"] as const,
  onboarding: ["student", "onboarding"] as const,
  notifications: ["notifications"] as const,
  mentorToday: ["mentor", "today"] as const,
  roster: ["mentor", "roster"] as const,
  mentorStudent: (id: string) => ["mentor", "student", id] as const,
  mentorProgress: (id: string) => ["mentor", "progress", id] as const,
};

/* ── Student reads ── */
export const useStudentHome = (enabled = true) => useQuery({ queryKey: keys.home, queryFn: () => api.get<StudentHomeDTO>("/student/home"), enabled });
export const useInsights = () => useQuery({ queryKey: keys.insights, queryFn: () => api.get<InsightsDTO>("/student/insights") });
export const useStudentTests = () =>
  useQuery({ queryKey: keys.tests, queryFn: () => api.get<{ tests: TestListItemDTO[]; subjects: SubjectDTO[] }>("/student/tests") });
export const useTestIntro = (id: string) => useQuery({ queryKey: keys.test(id), queryFn: () => api.get<TestIntroDTO>(`/student/tests/${id}`) });
export const useTestResult = (id: string) => useQuery({ queryKey: keys.result(id), queryFn: () => api.get<ResultDTO>(`/student/tests/${id}/result`) });
export const usePlan = () => useQuery({ queryKey: keys.plan, queryFn: () => api.get<PlanResponseDTO>("/student/plan") });
export const useProgress = () => useQuery({ queryKey: keys.progress, queryFn: () => api.get<ProgressDTO>("/student/progress") });
export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: () => api.get<StudentProfileDTO>("/student/profile") });
export const useExams = () => useQuery({ queryKey: keys.exams, queryFn: () => api.get<ExamDTO[]>("/student/exams") });
export const useOnboarding = () => useQuery({ queryKey: keys.onboarding, queryFn: () => api.get<OnboardingInitialDTO>("/student/onboarding") });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: () => api.get<NotificationDTO[]>("/notifications") });

/* ── Student writes ── */
export function useStartSelfTest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { kind: "diagnostic" | "practice"; subjectId?: string }) => api.post<{ testId: string }>("/student/tests", v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["student"] }),
  });
}

export const startAttempt = (testId: string) => api.post<TakeDTO>(`/student/tests/${testId}/start`);
export const resumeAttempt = (testId: string) => api.get<TakeDTO>(`/student/tests/${testId}/take`);
export const saveAnswer = (attemptId: string, body: SaveAnswerRequest) => api.put<{ ok: true }>(`/student/attempts/${attemptId}/answers`, body);

export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attemptId: string) => api.post<{ testId: string }>(`/student/attempts/${attemptId}/submit`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["student"] }),
  });
}

export function useCompleteOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OnboardingPayload) => api.post<{ ok: true; firstTime: boolean }>("/student/onboarding", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["student"] }),
  });
}

export function useToggleTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { taskId: string; done: boolean }) => api.patch<{ ok: true }>(`/tasks/${v.taskId}`, { done: v.done }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.plan });
      void qc.invalidateQueries({ queryKey: keys.home });
      void qc.invalidateQueries({ queryKey: ["mentor"] });
    },
  });
}

export function useRebuildPlan(studentId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ planId: string }>(studentId ? `/mentor/students/${studentId}/plan/rebuild` : "/student/plan/rebuild"),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ ok: true }>("/notifications/read"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.notifications });
      void qc.invalidateQueries({ queryKey: keys.home });
    },
  });
}

/* ── Mentor ── */
export const useMentorToday = () => useQuery({ queryKey: keys.mentorToday, queryFn: () => api.get<MentorTodayDTO>("/mentor/today") });
export const useRoster = () => useQuery({ queryKey: keys.roster, queryFn: () => api.get<RosterRowDTO[]>("/mentor/students") });
export const useMentorStudent = (id: string) => useQuery({ queryKey: keys.mentorStudent(id), queryFn: () => api.get<MentorStudentDTO>(`/mentor/students/${id}`) });
export const useMentorProgress = (id: string) => useQuery({ queryKey: keys.mentorProgress(id), queryFn: () => api.get<ProgressDTO>(`/mentor/students/${id}/progress`) });

function useMentorMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["mentor"] }) });
}

export const useAddNote = (studentId: string) => useMentorMutation((v: AddNoteRequest) => api.post(`/mentor/students/${studentId}/notes`, v));
export const useNudge = (studentId: string) => useMentorMutation((message: string) => api.post(`/mentor/students/${studentId}/nudge`, { message }));
export const useAddExam = (studentId: string) => useMentorMutation((v: AddExamRequest) => api.post(`/mentor/students/${studentId}/exams`, v));
export const useAssignTest = (studentId: string) => useMentorMutation((v: AssignTestRequest) => api.post(`/mentor/students/${studentId}/tests`, v));
export const useAddTask = (planId: string) => useMentorMutation((v: AddTaskRequest) => api.post(`/mentor/plans/${planId}/tasks`, v));
export const useReviewPlan = (planId: string) => useMentorMutation((note: string) => api.put(`/mentor/plans/${planId}/review`, { note }));
export const useDeleteTask = () => useMentorMutation((taskId: string) => api.del(`/tasks/${taskId}`));
export const useCompleteFollowUp = () => useMentorMutation((noteId: string) => api.post(`/mentor/notes/${noteId}/done`));
