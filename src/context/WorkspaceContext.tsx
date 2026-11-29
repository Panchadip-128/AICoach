"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActivityEvent,
  AssessmentResult,
  CareerPathOption,
  InterviewTurn,
  LearningRoadmap,
  ProjectBlueprint,
  ReadinessBreakdown,
  SkillGapReport,
  StudentProfile,
  WorkspaceState,
} from "@/types/career";
import { getDemoPersonaState } from "@/lib/demo-personas";
import { computeReadiness } from "@/lib/readiness";
import type { CareerProofAnalysis } from "@/lib/careerproof/planner";

const STORAGE_KEY = "pathforge_workspace_v1";
const API_KEY_STORAGE = "pathforge_gemini_key_v1";

interface ToastMessage {
  id: string;
  title: string;
  tone: "info" | "success" | "warning";
}

interface AiStatusInfo {
  serverConfigured: boolean;
  activeConfigured: boolean;
  hfConfigured?: boolean;
  model: string;
  lastProvider?: "gemini" | "fallback";
}

interface WorkspaceContextValue {
  state: WorkspaceState;
  readiness: ReadinessBreakdown;
  hydrated: boolean;
  aiStatus: AiStatusInfo;
  customApiKey: string;
  setCustomApiKey: (key: string) => void;
  aiFetch: <T>(url: string, body: unknown) => Promise<T>;
  toast: (title: string, tone?: ToastMessage["tone"]) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  switchDemoPersona: (personaId: string) => void;
  startFreshStudent: () => void;
  updateProfile: (profile: StudentProfile) => void;
  setCareerAndSkillGap: (careerPaths: CareerPathOption[], skillGap: SkillGapReport, logLabel?: string) => void;
  selectTargetRole: (role: string) => void;
  recordAssessment: (result: AssessmentResult) => void;
  setRoadmap: (roadmap: LearningRoadmap, logLabel?: string) => void;
  toggleRoadmapTask: (phaseId: string, taskId: string) => void;
  pushWeakTopicToRoadmap: (topic: string, sourceTurnId?: string) => void;
  setProjects: (projects: ProjectBlueprint[], append?: boolean) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  updateProjectGithub: (projectId: string, githubUrl: string) => void;
  addInterviewTurn: (turn: InterviewTurn) => void;
  logFocus: (minutes: number, taskTitle?: string) => void;
  addSkillGapsToRoadmap: (skills: string[], jobLabel?: string) => void;
  syncEvidenceToWorkspace: (analysis: CareerProofAnalysis) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(() => getDemoPersonaState("rohan-aiml"));
  const [hydrated, setHydrated] = useState(false);
  const [customApiKey, setCustomApiKeyState] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [aiStatus, setAiStatus] = useState<AiStatusInfo>({
    serverConfigured: false,
    activeConfigured: false,
    model: "gemini-3.1-flash-lite",
  });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((title: string, tone: ToastMessage["tone"] = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const refreshAiStatus = useCallback(async (overrideKey?: string) => {
    try {
      const headers: HeadersInit = {};
      if (overrideKey) headers["x-gemini-api-key"] = overrideKey;
      const res = await fetch("/api/status", { headers });
      if (res.ok) {
        const data = (await res.json()) as AiStatusInfo;
        setAiStatus((prev) => ({ ...prev, ...data }));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let savedKey = "";
    try {
      savedKey = localStorage.getItem(API_KEY_STORAGE) || "";
      if (savedKey) setCustomApiKeyState(savedKey);
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkspaceState;
        if (parsed?.workspaceId && parsed?.profile) setState(parsed);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
    void refreshAiStatus(savedKey);
  }, [refreshAiStatus]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      fetch("/api/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state }),
      }).catch(() => {});
    }, 650);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [state, hydrated]);

  const setCustomApiKey = useCallback(
    (key: string) => {
      const clean = key.trim();
      setCustomApiKeyState(clean);
      try {
        if (clean) localStorage.setItem(API_KEY_STORAGE, clean);
        else localStorage.removeItem(API_KEY_STORAGE);
      } catch {
        // ignore
      }
      void refreshAiStatus(clean);
      toast(clean ? "Gemini API key saved." : "Cleared custom API key.", "success");
    },
    [refreshAiStatus, toast]
  );

  const aiFetch = useCallback(
    async <T,>(url: string, body: unknown): Promise<T> => {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (customApiKey) headers["x-gemini-api-key"] = customApiKey;
      const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "AI request failed");
      if (json?.meta?.provider) {
        setAiStatus((prev) => ({ ...prev, lastProvider: json.meta.provider, model: json.meta.model || prev.model }));
      }
      return json as T;
    },
    [customApiKey]
  );

  const pushActivity = (prev: WorkspaceState, label: string, type: ActivityEvent["type"]): ActivityEvent[] => [
    { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label, timestamp: new Date().toISOString(), type },
    ...prev.activityLog,
  ].slice(0, 14);

  const switchDemoPersona = useCallback(
    (personaId: string) => {
      const fresh = getDemoPersonaState(personaId);
      setState(fresh);
      toast(`Switched to ${fresh.profile.name} (${fresh.profile.careerGoal})`, "info");
    },
    [toast]
  );

  const startFreshStudent = useCallback(() => {
    const now = new Date().toISOString();
    setState({
      workspaceId: `student-${Date.now()}`,
      profile: {
        id: `stu-${Date.now()}`,
        name: "",
        education: "B.Tech Computer Science",
        yearOfStudy: "2nd Year",
        experienceLevel: "Beginner",
        interests: [],
        currentSkills: [],
        careerGoal: "",
        isUndecided: true,
        hoursPerWeek: 10,
        targetWeeks: 12,
        updatedAt: now,
      },
      careerPaths: [],
      skillGap: null,
      assessments: [],
      roadmap: null,
      projects: [],
      interviews: [],
      activityLog: [{ id: `act-${Date.now()}`, label: "Started fresh student workspace", timestamp: now, type: "career" }],
      focusSessions: [],
      lastSavedAt: now,
    });
  }, []);

  const updateProfile = useCallback((profile: StudentProfile) => {
    setState((prev) => ({ ...prev, profile: { ...profile, updatedAt: new Date().toISOString() }, lastSavedAt: new Date().toISOString() }));
  }, []);

  const setCareerAndSkillGap = useCallback((careerPaths: CareerPathOption[], skillGap: SkillGapReport, logLabel?: string) => {
    setState((prev) => ({
      ...prev,
      careerPaths,
      skillGap,
      profile: { ...prev.profile, careerGoal: skillGap.targetRole },
      activityLog: logLabel ? pushActivity(prev, logLabel, "career") : prev.activityLog,
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const selectTargetRole = useCallback((role: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, careerGoal: role, isUndecided: false, updatedAt: new Date().toISOString() },
      activityLog: pushActivity(prev, `Locked target role: ${role}`, "career"),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const recordAssessment = useCallback((result: AssessmentResult) => {
    setState((prev) => {
      const updatedSkills =
        prev.skillGap?.skills.map((s) => {
          const match =
            s.name.toLowerCase().includes(result.skillFocus.toLowerCase()) ||
            result.skillFocus.toLowerCase().includes(s.name.toLowerCase());
          if (!match) return s;
          return {
            ...s,
            verifiedLevel: result.calibratedLevel,
            status: (result.calibratedLevel >= s.targetLevel - 1 ? "strong" : "gap") as "strong" | "needs_verification" | "gap",
            priority: (s.targetLevel - result.calibratedLevel >= 2 ? "high" : s.targetLevel - result.calibratedLevel === 1 ? "medium" : "low") as "high" | "medium" | "low",
            rationale: `Verified (${result.scorePercent}% · Level ${result.calibratedLevel}/5). ${result.summary}`,
          };
        }) ?? [];
      return {
        ...prev,
        assessments: [result, ...prev.assessments],
        skillGap: prev.skillGap
          ? {
              ...prev.skillGap,
              skills: updatedSkills,
              existingStrengths: updatedSkills.filter((s) => s.status === "strong").map((s) => `${s.name} (Verified ${s.verifiedLevel}/5)`),
              criticalGaps: updatedSkills.filter((s) => s.status === "gap").map((s) => s.name),
            }
          : null,
        activityLog: pushActivity(prev, `Verified ${result.skillFocus} (${result.scorePercent}% · Lvl ${result.calibratedLevel}/5)`, "skill"),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setRoadmap = useCallback((roadmap: LearningRoadmap, logLabel?: string) => {
    setState((prev) => ({
      ...prev,
      roadmap,
      profile: { ...prev.profile, hoursPerWeek: roadmap.hoursPerWeek, targetWeeks: roadmap.targetWeeks },
      activityLog: pushActivity(prev, logLabel || `Generated ${roadmap.targetWeeks}-week roadmap`, "roadmap"),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const toggleRoadmapTask = useCallback((phaseId: string, taskId: string) => {
    setState((prev) => {
      if (!prev.roadmap) return prev;
      let toggledTitle = "";
      let nextCompleted = false;
      const phases = prev.roadmap.phases.map((p) =>
        p.id !== phaseId
          ? p
          : {
              ...p,
              tasks: p.tasks.map((t) => {
                if (t.id !== taskId) return t;
                toggledTitle = t.title;
                nextCompleted = !t.completed;
                return { ...t, completed: nextCompleted };
              }),
            }
      );
      return {
        ...prev,
        roadmap: { ...prev.roadmap, phases },
        activityLog: nextCompleted && toggledTitle ? pushActivity(prev, `Completed: ${toggledTitle}`, "roadmap") : prev.activityLog,
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const pushWeakTopicToRoadmap = useCallback(
    (topic: string, sourceTurnId?: string) => {
      setState((prev) => {
        if (!prev.roadmap || !prev.roadmap.phases.length) return prev;
        const idx = Math.max(0, prev.roadmap.phases.findIndex((p) => p.tasks.some((t) => !t.completed)));
        const phases = prev.roadmap.phases.map((p, i) =>
          i !== idx
            ? p
            : {
                ...p,
                tasks: [
                  {
                    id: `t-gap-${Date.now()}`,
                    title: `Remedial Focus: ${topic}`,
                    description: "Injected from your AI Mock Interview feedback.",
                    estimatedHours: 3,
                    skillTag: topic.split(":")[0].trim(),
                    completed: false,
                    source: "interview_gap" as const,
                    resourceTitle: "Tech Interview Handbook",
                    resourceUrl: "https://www.techinterviewhandbook.org/",
                  },
                  ...p.tasks,
                ],
              }
        );
        return {
          ...prev,
          roadmap: { ...prev.roadmap, adaptationNote: `Injected interview gap "${topic}".`, phases },
          interviews: sourceTurnId ? prev.interviews.map((i) => (i.id === sourceTurnId ? { ...i, pushedToRoadmap: true } : i)) : prev.interviews,
          activityLog: pushActivity(prev, `Added interview gap "${topic}" to roadmap`, "roadmap"),
          lastSavedAt: new Date().toISOString(),
        };
      });
      toast(`Added "${topic}" to your active roadmap phase!`, "success");
    },
    [toast]
  );

  const setProjects = useCallback((projects: ProjectBlueprint[], append = false) => {
    setState((prev) => ({
      ...prev,
      projects: append ? [...projects, ...prev.projects] : projects,
      activityLog: pushActivity(prev, append ? `Added project: ${projects[0]?.title}` : `Generated ${projects.length} portfolio blueprints`, "project"),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const toggleProjectMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => {
      let logMsg = "";
      const projects = prev.projects.map((proj) => {
        if (proj.id !== projectId) return proj;
        const milestones = proj.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          if (!m.done) logMsg = `Completed milestone on ${proj.title}: ${m.title}`;
          return { ...m, done: !m.done };
        });
        const doneCount = milestones.filter((m) => m.done).length;
        const status: ProjectBlueprint["status"] = doneCount === milestones.length ? "completed" : doneCount > 0 ? "in_progress" : "not_started";
        return { ...proj, milestones, status };
      });
      return { ...prev, projects, activityLog: logMsg ? pushActivity(prev, logMsg, "project") : prev.activityLog, lastSavedAt: new Date().toISOString() };
    });
  }, []);

  const updateProjectGithub = useCallback((projectId: string, githubUrl: string) => {
    setState((prev) => ({ ...prev, projects: prev.projects.map((p) => (p.id === projectId ? { ...p, githubUrl } : p)), lastSavedAt: new Date().toISOString() }));
  }, []);

  const addInterviewTurn = useCallback((turn: InterviewTurn) => {
    setState((prev) => ({
      ...prev,
      interviews: [turn, ...prev.interviews],
      activityLog: pushActivity(prev, `Mock Interview (${turn.mode}): ${turn.scores.overall}/100`, "interview"),
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const logFocus = useCallback(
    (minutes: number, taskTitle?: string) => {
      setState((prev) => ({
        ...prev,
        focusSessions: [{ id: `focus-${Date.now()}`, minutes, taskTitle, at: new Date().toISOString() }, ...(prev.focusSessions ?? [])].slice(0, 60),
        activityLog: pushActivity(prev, `Deep-focus: ${minutes} min${taskTitle ? ` on "${taskTitle}"` : ""}`, "roadmap"),
        lastSavedAt: new Date().toISOString(),
      }));
      toast(`Logged ${minutes} min focus (+${minutes} XP)`, "success");
    },
    [toast]
  );

  const addSkillGapsToRoadmap = useCallback(
    (skills: string[], jobLabel?: string) => {
      if (!skills.length) return;
      setState((prev) => {
        if (!prev.roadmap || !prev.roadmap.phases.length) return prev;
        const idx = Math.max(0, prev.roadmap.phases.findIndex((p) => p.tasks.some((t) => !t.completed)));
        const stamp = Date.now();
        const existing = new Set(prev.roadmap.phases.flatMap((p) => p.tasks.map((t) => t.title.toLowerCase())));
        const newTasks = skills
          .filter((s) => !existing.has(`job gap: ${s}`.toLowerCase()))
          .map((s, i) => ({
            id: `t-job-${stamp}-${i}`,
            title: `Job Gap: ${s}`,
            description: `Closes a skill gap from ${jobLabel || "a job description"}.`,
            estimatedHours: 6,
            skillTag: s,
            completed: false,
            source: "job_gap" as const,
            resourceTitle: "roadmap.sh",
            resourceUrl: "https://roadmap.sh/",
          }));
        if (!newTasks.length) return prev;
        const phases = prev.roadmap.phases.map((p, i) => (i === idx ? { ...p, tasks: [...newTasks, ...p.tasks] } : p));
        return {
          ...prev,
          roadmap: { ...prev.roadmap, adaptationNote: `Injected ${newTasks.length} job-gap tasks.`, phases },
          activityLog: pushActivity(prev, `Injected ${newTasks.length} job-gap skills into roadmap`, "roadmap"),
          lastSavedAt: new Date().toISOString(),
        };
      });
      toast(`Added ${skills.length} job-gap skill(s) to roadmap!`, "success");
    },
    [toast]
  );

  const syncEvidenceToWorkspace = useCallback(
    (analysis: CareerProofAnalysis) => {
      const roleObj = analysis.roles.find((r) => r.roleId === analysis.activeRoleId);
      const roleLabel = roleObj?.label || analysis.activeRoleId;
      const now = new Date().toISOString();

      const mappedSkills = analysis.evidenceMap.map((row) => {
        const topEv = row.evidence[0];
        const tierScore =
          topEv?.depthTier === "production"
            ? 5
            : topEv?.depthTier === "applied"
            ? 4
            : topEv
            ? 3
            : null;
        return {
          name: row.label,
          category: row.importance === "required" ? "Core Role Skill" : "Supporting Skill",
          selfLevel: tierScore ?? 1,
          verifiedLevel: tierScore,
          targetLevel: row.importance === "required" ? 4 : 3,
          status: (row.status === "evidenced" ? "strong" : "gap") as
            | "strong"
            | "needs_verification"
            | "gap",
          priority: (row.status === "evidenced"
            ? "low"
            : row.importance === "required"
            ? "high"
            : "medium") as "high" | "medium" | "low",
          rationale: topEv
            ? `Line ${topEv.lineNumber} (${topEv.depthTier}): "${topEv.quote}"`
            : "Not yet demonstrated in Evidence Lab notes.",
        };
      });

      const quotes = analysis.evidenceMap
        .filter((r) => r.status === "evidenced" && r.evidence[0])
        .map((r) => ({
          skillLabel: r.label,
          quote: r.evidence[0].quote,
          lineNumber: r.evidence[0].lineNumber,
          depthTier: r.evidence[0].depthTier,
        }));

      const first = analysis.roadmap[0];

      setState((prev) => {
        const proofTasks = analysis.roadmap.map((t) => ({
          id: `t-proof-${t.skillId}`,
          title: t.deliverableTitle,
          description: `${t.deliverableDetail} · Artifact: ${t.proofArtifact} · Done: ${t.doneCriterion}`,
          estimatedHours: t.estimatedHours,
          skillTag: t.skillLabel,
          completed: false,
          source: "roadmap" as const,
        }));

        const nextRoadmap: LearningRoadmap = prev.roadmap
          ? {
              ...prev.roadmap,
              targetRole: roleLabel,
              hoursPerWeek: analysis.weeklyHours,
              adaptationNote: `Synced ${quotes.length} line-verified skill proof(s) from CareerProof Evidence Lab.`,
              phases: [
                {
                  id: "ph-proof-sync",
                  weekRange: "Immediate Proof Sprint",
                  title: `Priority Gap Proof Tasks (${roleLabel})`,
                  learningFocus: first?.skillLabel || roleLabel,
                  suggestedActivity: "Ship concrete proof artifacts for un-demonstrated core skills.",
                  milestoneDeliverable: first?.proofArtifact || "Verified repository artifact",
                  tasks: proofTasks,
                },
                ...prev.roadmap.phases.filter((p) => p.id !== "ph-proof-sync"),
              ],
            }
          : {
              id: `rm-proof-${Date.now()}`,
              targetRole: roleLabel,
              hoursPerWeek: analysis.weeklyHours,
              targetWeeks: prev.profile.targetWeeks || 12,
              adaptationNote: `Generated from CareerProof Evidence Lab (${quotes.length} verified proof(s)).`,
              generatedAt: now,
              phases: [
                {
                  id: "ph-proof-sync",
                  weekRange: "Immediate Proof Sprint",
                  title: `Priority Gap Proof Tasks (${roleLabel})`,
                  learningFocus: first?.skillLabel || roleLabel,
                  suggestedActivity: "Ship concrete proof artifacts for un-demonstrated core skills.",
                  milestoneDeliverable: first?.proofArtifact || "Verified repository artifact",
                  tasks: proofTasks,
                },
              ],
            };

        return {
          ...prev,
          personaId: undefined,
          evidenceSync: {
            roleLabel,
            syncedAt: now,
            quotes,
            nextProofTask: first
              ? {
                  skillLabel: first.skillLabel,
                  title: first.deliverableTitle,
                  detail: first.deliverableDetail,
                  artifact: first.proofArtifact,
                  doneCriterion: first.doneCriterion,
                  estimatedHours: first.estimatedHours,
                }
              : undefined,
          },
          profile: {
            ...prev.profile,
            careerGoal: roleLabel,
            isUndecided: false,
            hoursPerWeek: analysis.weeklyHours,
            updatedAt: now,
          },
          skillGap: {
            targetRole: roleLabel,
            summary: `Synced from Evidence Lab: ${quotes.length}/${mappedSkills.length} role skills demonstrated with verbatim line quotes.`,
            existingStrengths: mappedSkills.filter((s) => s.status === "strong").map((s) => s.name),
            criticalGaps: mappedSkills.filter((s) => s.status === "gap").map((s) => s.name),
            recommendedNextStep: first
              ? `${first.deliverableTitle} (${first.proofArtifact})`
              : "All core role skills demonstrated.",
            skills: mappedSkills,
            generatedAt: now,
          },
          roadmap: nextRoadmap,
          activityLog: pushActivity(
            prev,
            `Synced ${quotes.length} verbatim proof(s) for ${roleLabel} across workspace`,
            "skill"
          ),
          lastSavedAt: now,
        };
      });

      toast(`Synced ${quotes.length} verified proof(s) to Home, Roadmap & Resume!`, "success");
    },
    [toast]
  );

  const readiness = useMemo(() => computeReadiness(state), [state]);

  return (
    <WorkspaceContext.Provider
      value={{
        state, readiness, hydrated, aiStatus, customApiKey, setCustomApiKey, aiFetch,
        toast, toasts, dismissToast, switchDemoPersona, startFreshStudent, updateProfile,
        setCareerAndSkillGap, selectTargetRole, recordAssessment, setRoadmap, toggleRoadmapTask,
        pushWeakTopicToRoadmap, setProjects, toggleProjectMilestone, updateProjectGithub,
        addInterviewTurn, logFocus, addSkillGapsToRoadmap, syncEvidenceToWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
