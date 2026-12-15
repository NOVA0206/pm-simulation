// API response shapes shared by server and client.
import type { SubmissionPayload } from "./rounds";
import type { TopicId } from "./topics";

export type SessionStatus = "setup" | "running" | "paused" | "finished";
export type RoundStatus = "pending" | "active" | "paused" | "closed";
export type JobStatus = "pending" | "processing" | "evaluated" | "failed" | "needs_review";

export interface RoundClock {
  number: number;
  status: RoundStatus;
  endsAt: string | null;
  remainingSeconds: number | null;
  durationSeconds: number;
}

export interface EventView {
  title: string;
  scenario: string;
  options: string[];
  topic?: TopicId | null;
}

export interface WorkshopStats {
  registeredStudents: number;
  activeTeams: number;
  teamsStarted: number;
  roundSubmissions: number;
  currentRound: number;
}

export interface TopicWinner {
  topic: TopicId;
  teamId: string;
  teamName: string;
  members: string[];
  total: number;
}

export interface StudentRoundEvaluation {
  round: number;
  score: number | null;
  maximum: number;
  status: JobStatus | "missing";
  overridden: boolean;
  reasoningSummary: string | null;
  strengths: string[];
  improvements: string[];
  criteria: Criterion[];
}

export interface StudentResults {
  total: number;
  presentation: number;
  rounds: StudentRoundEvaluation[];
  /** Only populated once the instructor reveals the Champions. */
  ranking: {
    rank: number;
    totalTeams: number;
    champions: { rank: number; name: string; topic: TopicId; total: number }[];
    topicWinners: TopicWinner[];
  } | null;
}

/** Everything a student's browser is ever told. Scores appear only after the rounds finish; rankings only after Champions are revealed. */
export interface StudentState {
  serverNow: string;
  competition: { status: SessionStatus; currentRound: number; winnersRevealed: boolean };
  team: { name: string; topic: TopicId; accessCode: string; members: string[]; started: boolean };
  stats: WorkshopStats;
  round: RoundClock | null;
  canSubmit: boolean;
  event: EventView | null;
  submittedRounds: number[];
  /** The team's own earlier decisions, for reference while writing later rounds. */
  history: Record<number, SubmissionPayload>;
  /** Populated once the team finishes all 5 rounds or the competition ends. */
  results: StudentResults | null;
}

export interface Criterion {
  name: string;
  score: number;
  maximum: number;
  reason: string;
}

export interface Evaluation {
  id: string;
  is_current: boolean;
  model: string;
  prompt_version: string;
  total_score: number;
  maximum_score: number;
  criteria: Criterion[];
  strengths: string[];
  improvements: string[];
  reasoning_summary: string;
  needs_manual_review: boolean;
  review_note: string | null;
  retry_count: number;
  created_at: string;
}

export interface AdminTeamRow {
  id: string;
  name: string;
  topic: TopicId;
  members: string[];
  registeredAt: string;
  started: boolean;
  shortlisted: boolean;
  accessCode: string;
  rounds: { submitted: boolean; job: JobStatus | null; score: number | null; overridden: boolean }[];
  total: number;
  presentation: number;
  rank: number;
}

export interface AdminDashboard {
  serverNow: string;
  session: {
    status: SessionStatus;
    registrationOpen: boolean;
    allowSolo: boolean;
    currentRound: number;
    winnersRevealed: boolean;
  };
  rounds: (RoundClock & { eventId: string | null })[];
  events: (EventView & { id: string; code?: string })[];
  teams: AdminTeamRow[];
  topicWinners: TopicWinner[];
  queue: Record<JobStatus, number>;
  coolingDownUntil: string | null;
  lastError: string | null;
  aiConfigured: boolean;
}
