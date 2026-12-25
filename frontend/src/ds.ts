import type * as DS from "../../components/index";

declare global {
  interface Window { SelvamAI: typeof DS }
}

export const {
  Amount, ActionTimeline, ApprovalPanel, BottomNav, Button, CalendarMonth, ChatMessage, ComparisonTable,
  DecisionSimulator, DocumentCard, EvidenceCard, Icon, IconButton, LanguageSwitcher, MemberSplit, MetricCard,
  ObligationCard, OpportunityCard, ReminderBadge, SampleDataNotice, SavingsProgress, SavingsState, SelectField,
  Sidebar, SpendingBars, StatusBadge, Tabs, TaxReceiptCard, TextField, TransactionRow, TrendChart, UploadZone,
} = window.SelvamAI;
