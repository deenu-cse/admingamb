/** Shapes returned by gambknd's /api/admin routes. Amounts are integer minor units (100 = 1 token). */

export type Role = "user" | "admin" | "superadmin";
export type UserStatus = "active" | "suspended" | "self_excluded";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  totpEnabled: boolean;
}

export interface Overview {
  users: { total: number; newToday: number; suspended: number; activeNow: number };
  tokens: { circulation: number; locked: number };
  today: { staked: number; bets: number };
  activity: Record<"today" | "yesterday" | "d7" | "d30", { bets: { count: number; amount: number }; withdrawals: { count: number; amount: number } }>;
  openBets: number;
  totalLiability: number;
  pendingTokenRequests: number;
  housePnl: { today: number; d7: number; d30: number };
  generatedAt: string;
}

export interface Charts {
  days: number;
  betsOverTime: Array<{ date: string; bets: number; staked: number }>;
  pnlByMarketType: Array<{ marketType: string; pnl: number; staked: number; bets: number }>;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  balance: number;
  locked: number;
}

export interface WalletSummary {
  balance: number;
  locked: number;
  available: number;
  lifetimeStaked: number;
  lifetimeWon: number;
  lifetimeBonuses: number;
  netPnl: number;
}

export interface ResponsiblePlay {
  dailyStakeLimit: number | null;
  dailyLossLimit: number | null;
  sessionReminderMinutes: number | null;
  cooldownUntil: string | null;
  selfExcludedUntil: string | null;
  pendingIncrease: { effectiveAt: string } | null;
}

export interface UserDetail {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    status: UserStatus;
    statusReason: string | null;
    emailVerified: boolean;
    googleLinked: boolean;
    totpEnabled: boolean;
    responsiblePlay: ResponsiblePlay;
    lastLoginAt: string | null;
    createdAt: string;
  };
  /** Null for staff created outside registration. */
  wallet: WalletSummary | null;
  stats: { bets: number; open: number; won: number; lost: number; cashedOut: number; voided: number; activeSessions: number };
}

export interface SessionRow {
  id: string;
  realm: "user" | "admin";
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
}

export interface AuditRow {
  id: string;
  action: string;
  actorId: string | null;
  actorRole: string;
  actor?: { name: string; email: string } | null;
  targetType?: string;
  targetId?: string | null;
  reason: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  requestId?: string | null;
  createdAt: string;
}

export interface UserTransaction {
  id: string;
  txnId: string;
  type: string;
  bucket: "available" | "locked";
  signedAmount: number;
  balanceAfter: number | null;
  refType: string | null;
  refId: string | null;
  createdAt: string;
}

export interface LedgerRow {
  id: string;
  txnId: string;
  account: string;
  userId: string | null;
  direction: "debit" | "credit";
  amount: number;
  balanceAfter: number | null;
  type: string;
  refType: string | null;
  refId: string | null;
  idempotencyKey: string;
  counterparty: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface ReconciliationRun {
  _id: string;
  trigger: "scheduled" | "manual";
  status: "running" | "clean" | "mismatches" | "failed";
  startedAt: string;
  finishedAt: string | null;
  walletsChecked: number;
  ledgerEntriesScanned: number;
  mismatches: Array<{ userId: string; field: string; expected: number; actual: number }>;
  unbalancedTxns: string[];
  globalSum: number;
  error: string | null;
}

export interface BetLeg {
  matchId: string;
  marketId: string;
  selectionId: string;
  matchTitle: string;
  marketType: string;
  marketName: string;
  selectionName: string;
  line: string | null;
  odds: number;
  inPlay: boolean;
  result: string;
}

export type BetStatus = "PENDING_DELAY" | "ACCEPTED" | "REJECTED" | "WON" | "LOST" | "VOID" | "CASHED_OUT";

export interface AdminBet {
  id: string;
  userId: string;
  user: { name: string; email: string } | null;
  ip: string | null;
  kind: "SINGLE" | "ACCA";
  side: "BACK" | "LAY";
  status: BetStatus;
  /** For a lay, the backer's stake: what the player wins if the selection loses. */
  stake: number;
  /** Held while open: the stake for a back, the backer's winnings for a lay. */
  liability: number;
  odds: number;
  potentialReturn: number;
  payout: number;
  legs: BetLeg[];
  placedAt: string;
  settledAt: string | null;
  rejectReason: string | null;
  voidReason: string | null;
}

export interface TeamRef {
  key: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
}

export interface InningsBrief {
  number: number;
  teamKey: string;
  runs: number;
  wickets: number;
  overs: string;
}

export type MatchStatus = "UPCOMING" | "TOSS" | "LIVE" | "INNINGS_BREAK" | "RAIN_DELAY" | "COMPLETED" | "ABANDONED" | "NO_RESULT";

export interface AdminMatch {
  id: string;
  source: "live" | "replay";
  title: string;
  format: string;
  teams: TeamRef[];
  startTime: string;
  status: MatchStatus;
  statusText: string;
  score: InningsBrief[];
  bettingEnabled: boolean;
  featured: boolean;
  visible: boolean;
  stale: boolean;
  lastSyncedAt: string;
  markets: { total: number; open: number; suspended: number };
  openBets: number;
  openStake: number;
}

export interface CreaseBatter {
  id: string;
  name: string;
  runs: number;
  balls: number;
}

export interface MatchDetail extends AdminMatch {
  providerId: string;
  scorecard: Array<{
    number: number;
    battingTeamKey: string;
    bowlingTeamKey: string;
    runs: number;
    wickets: number;
    balls: number;
    isComplete: boolean;
    target: number | null;
    extras: { wides: number; noBalls: number; byes: number; legByes: number; penalty: number; total: number } | null;
    batting: Array<{ playerId: string; name: string; runs: number; balls: number; fours: number; sixes: number; dismissal: string | null; isOut: boolean }>;
    bowling: Array<{ playerId: string; name: string; balls: number; maidens: number; runs: number; wickets: number; wides: number; noBalls: number }>;
    fallOfWickets: Array<{ wicket: number; runs: number; balls: number; playerId: string | null; playerName: string | null }>;
  }>;
  commentary: Array<{ id: string; innings: number; label: string; batter: { id: string; name: string }; bowler: { id: string; name: string }; totalRuns: number; wicket: { playerOutName: string } | null; commentary: string; scoreAfter: { runs: number; wickets: number; balls: number } }>;
  scheduledOvers: number | null;
  currentState: {
    runs: number;
    wickets: number;
    balls: number;
    runRate100: number;
    target: number | null;
    requiredRunRate100: number | null;
    striker: CreaseBatter | null;
    nonStriker: CreaseBatter | null;
    bowler: { id: string; name: string; balls: number; runs: number; wickets: number } | null;
    lastSixBalls: string[];
    winProbabilityBps: number | null;
  } | null;
}

export type MarketStatus = "PENDING" | "OPEN" | "SUSPENDED" | "CLOSED" | "SETTLED" | "VOID";

export interface MarketBook {
  totalStake: number;
  bets: number;
  worstCaseLoss: Record<string, number>;
}

export interface AdminMarket {
  id: string;
  matchId: string;
  key: string;
  type: string;
  group: string;
  name: string;
  status: MarketStatus;
  suspendReason: string | null;
  inPlay: boolean;
  line: string | null;
  /** Sessions: the Yes side's x.5 line ×10 (1655 = 165.5). */
  lineX10?: number | null;
  betDelayMs: number;
  minStake: number;
  maxStake: number;
  marginBps: number;
  maxLiability: number;
  autoManaged: boolean;
  /** lineX10: a session side's own x.5 line ×10 (No and Yes sit one run apart), else null. */
  selections: Array<{ id: string; name: string; odds: number; status: string; lineX10?: number | null }>;
  probabilitiesBps: Record<string, number>;
  book: MarketBook | null;
  /** settledValue: a session's final number; atLeast: the innings was cut short, so it is only a floor. */
  result: { winningSelectionIds: string[]; isVoid: boolean; reason: string | null; settledValue?: number | null; atLeast?: boolean } | null;
}

export interface PendingSettlement {
  market: AdminMarket;
  match: { _id: string; title: string; status: string; statusText: string } | null;
}

export interface ExposureRow {
  marketId: string;
  matchId: string;
  matchTitle: string;
  marketName: string;
  marketType: string;
  status: MarketStatus;
  totalStake: number;
  bets: number;
  maxLiability: number;
  worstCaseLoss: number;
  utilizationBps: number;
  selections: Array<{ id: string; name: string; odds: number; worstCaseLoss: number }>;
}

export interface UnusualWinner {
  userId: string;
  user: { name: string; email: string } | null;
  bets: number;
  wins: number;
  winRateBps: number;
  expectedWinRateBps: number;
  zScoreX100: number;
  staked: number;
  netWin: number;
}

export interface RiskView {
  totalLiability: number;
  markets: ExposureRow[];
  biggestBets: AdminBet[];
  unusualWinRates: UnusualWinner[];
  window: { days: number; minBets: number; minZScore: number };
  generatedAt: string;
}

export interface PlatformSettings {
  welcomeBonus: number;
  dailyBonus: number;
  defaultMarginsBps: Record<string, number>;
  defaultBetDelayMs: number;
  marketReopenDelayMs: number;
  globalMinStake: number;
  globalMaxStake: number;
  defaultMaxLiability: number;
  cashoutMarginBps: number;
  adminMaxAdjustment: number;
  staleThresholdMs: number;
  marketTypesEnabled: string[];
  maintenance: { enabled: boolean; message: string };
  /** Digits with country code, or "" for none. Shown to players as a WhatsApp help link. */
  supportWhatsapp: string;
  paymentUpiId: string;
  paymentBankDetails: string;
  paymentQrConfigured: boolean;
  providerMode: "live" | "replay";
  /** Missing only from a server that predates WhatsApp. */
  whatsapp?: WhatsappSettings;
  version: number;
  updatedAt: string;
}

/** The admin's WhatsApp switches. Saved whole. */
export interface WhatsappSettings {
  enabled: boolean;
  loginOtp: boolean;
  matchReminders: boolean;
  matchResults: boolean;
  securityAlerts: boolean;
  bonusReminders: boolean;
  /** How long before the start a match reminder goes out, 5–240. */
  reminderLeadMinutes: number;
}

export type WhatsAppMessageStatus = "sending" | "queued" | "sent" | "delivered" | "read" | "failed" | "undelivered" | "skipped";

export interface WhatsAppTemplate {
  kind: string;
  name: string;
  category: "AUTHENTICATION" | "UTILITY" | "MARKETING";
  sid: string | null;
  status: "missing" | "unsubmitted" | "received" | "pending" | "approved" | "rejected" | "paused" | "disabled";
  rejectionReason: string | null;
}

export interface WhatsAppAdminStatus {
  mode: "off" | "sandbox" | "live";
  /** A mode is set and Twilio credentials are present. */
  configured: boolean;
  /** ...and the master switch in settings is on. */
  active: boolean;
  settings: WhatsappSettings;
  setup: {
    /** Masked, e.g. "ACe7…6ddb". */
    accountSid: string | null;
    authToken: boolean;
    apiKey: boolean;
    from: string;
    messagingService: boolean;
    sandboxJoinCode: string | null;
    webhooks: { inbound: string; status: string } | null;
  };
  players: { linked: number; optedIn: number };
  last24h: Record<WhatsAppMessageStatus, number>;
  templates: WhatsAppTemplate[] | null;
  templatesError: string | null;
  recent: Array<{
    id: string;
    kind: string;
    /** Masked number. */
    to: string;
    status: WhatsAppMessageStatus;
    via: "template" | "freeform" | "sandbox_template" | null;
    errorCode: number | null;
    error: string | null;
    createdAt: string;
  }>;
}

export interface ReplayScript {
  id: string;
  title: string;
  format: string;
  scheduledOvers: number;
  teams: string[];
  result: string;
}

export type ReplayAction = "start" | "pause" | "rain" | "resume" | "abandon" | "finish" | "outage_on" | "outage_off";

export interface ReplaySession {
  id: string;
  scriptId: string;
  status: "scheduled" | "running" | "paused" | "finished";
  pauseReason: "manual" | "rain" | null;
  abandoned: boolean;
  outage: boolean;
  intervalMs: number;
  cursor: number;
  startAt: number;
  createdAt: number;
  match: { matchId: string; status: MatchStatus } | null;
}

export interface SystemHealth {
  provider: {
    providerMode: "live" | "replay";
    liveConfigured: boolean;
    /** Which live feed the server uses; null when no key is set. */
    liveProvider?: "sportmonks" | "cricapi" | null;
    budget: { used: number; limit: number; reserved: number; remainingNormal: number; resetsAt: string };
    sportmonks?: {
      callsThisHour: number;
      byEndpoint: Record<string, number>;
      rateLimit: { limit: number; remaining: number; at: string } | null;
    } | null;
    circuit: { state: string; failures: number; openedAt: number | null } | null;
    poller: { lastTickAt: string | null; liveNextAt: string | null; fixturesNextAt: string | null };
    matches: { inProgress: number; stale: number };
  };
  dependencies: { mongo: { ok: boolean; latencyMs: number }; redis: { ok: boolean; latencyMs: number } };
  queues: Array<{ name: string; waiting: number; active: number; delayed: number; failed: number }>;
  sockets: { live: number; user: number; admin: number };
  errorRate: { windowMinutes: number; requests: number; errors: number; rateBps: number };
  lastSyncAt: string | null;
  lastReconciliation: { id: string; status: string; startedAt: string; mismatches: number } | null;
  uptimeSec: number;
  generatedAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export type TokenRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

/** A player asking for more play tokens. Approving credits them through the ledger. */
export interface TokenRequest {
  id: string;
  userId: string;
  user: { name: string; email: string } | null;
  /** Minor units. */
  amount: number;
  note: string;
  paymentMethod: "QR" | "UPI" | "BANK";
  utr: string | null;
  status: TokenRequestStatus;
  /** Why it was rejected, or the note left on an approval. */
  reason: string | null;
  /** The player's spendable balance now. */
  available: number | null;
  decidedBy: { id: string; name: string } | null;
  createdAt: string;
  decidedAt: string | null;
  hasPaymentProof?: boolean;
}

export type WithdrawalStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface AdminWithdrawal {
  id: string;
  userId: string;
  user: { name: string; email: string } | null;
  amount: number;
  payoutMethod: "UPI" | "BANK";
  payoutDetails: string;
  note: string;
  status: WithdrawalStatus;
  reason: string | null;
  payoutReference: string | null;
  txnId: string;
  payoutTxnId: string | null;
  available: number | null;
  decidedBy: { id: string; name: string } | null;
  createdAt: string;
  decidedAt: string | null;
}
