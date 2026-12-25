import type * as React from "react";
type Lang = "en" | "ta";
export interface Datum { label: string; value: number }
export interface FeeInputs { fee: number; discount: number; rate: number; tax: number; cost: number; payOn: string; instalments: string[] }
export function compareFee(a: FeeInputs): { upfront: number; each: number; afterTax: number; pv: number; benefit: number; breakEven: number };
export function formatINR(value: number, decimals?: number): string;
export interface ButtonProps {
  variant?: "primary"|"secondary"|"quiet"|"danger";
  icon?: string;
  full?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}
export function Button(props: ButtonProps): React.JSX.Element;
export interface IconButtonProps {
  icon: string;
  label: string;
  count?: number;
  onClick?: () => void;
}
export function IconButton(props: IconButtonProps): React.JSX.Element;
export interface TextFieldProps {
  label: string;
  help?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
  icon?: string;
  value?: string|number;
  defaultValue?: string|number;
  type?: string;
  placeholder?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}
export function TextField(props: TextFieldProps): React.JSX.Element;
export interface SelectFieldProps {
  label: string;
  options: string[];
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}
export function SelectField(props: SelectFieldProps): React.JSX.Element;
export interface TabsProps {
  items: {id: string; label: string; count?: number}[];
  label: string;
  value?: string;
  onChange?: (id: string) => void;
}
export function Tabs(props: TabsProps): React.JSX.Element;
export interface LanguageSwitcherProps {
  value?: Lang;
  onChange?: (lang: Lang) => void;
}
export function LanguageSwitcher(props: LanguageSwitcherProps): React.JSX.Element;
export interface SidebarProps {
  household: string;
  user: string;
  current?: string;
  badges?: Record<string, number>;
  lang?: Lang;
  onNavigate?: (id: string) => void;
}
export function Sidebar(props: SidebarProps): React.JSX.Element;
export interface BottomNavProps {
  current?: string;
  lang?: Lang;
  onNavigate?: (id: string) => void;
}
export function BottomNav(props: BottomNavProps): React.JSX.Element;
export interface SavingsStateProps {
  state: "potential"|"approved"|"progress"|"verified";
  evidence?: string;
  lang?: Lang;
}
export function SavingsState(props: SavingsStateProps): React.JSX.Element;
export interface StatusBadgeProps {
  tone?: "neutral"|"positive"|"opportunity"|"warning"|"danger";
  icon?: string;
  children: React.ReactNode;
}
export function StatusBadge(props: StatusBadgeProps): React.JSX.Element;
export interface ReminderBadgeProps {
  due: string;
  today: string;
  status?: "unpaid"|"marked"|"verified";
  lang?: Lang;
}
export function ReminderBadge(props: ReminderBadgeProps): React.JSX.Element;
export interface AmountProps {
  value: number;
  size?: "md"|"lg"|"hero";
  estimated?: boolean;
  per?: string;
  sign?: boolean;
  lang?: Lang;
}
export function Amount(props: AmountProps): React.JSX.Element;
export interface MetricCardProps {
  label: string;
  value: number;
  state?: "potential"|"approved"|"progress"|"verified";
  evidence?: string;
  per?: string;
  note?: string;
  tone?: "plain"|"brand";
  lang?: Lang;
}
export function MetricCard(props: MetricCardProps): React.JSX.Element;
export interface ObligationCardProps {
  type: "card"|"electricity"|"water"|"mobile"|"broadband"|"maintenance"|"school"|"insurance"|"loan";
  title: string;
  provider: string;
  amount: number;
  due: string;
  today: string;
  status?: "unpaid"|"marked"|"verified";
  lateFee?: number;
  reminders?: string;
  source?: string;
  compact?: boolean;
  lang?: Lang;
  onOpen?: () => void;
  onPrepare?: () => void;
}
export function ObligationCard(props: ObligationCardProps): React.JSX.Element;
export interface OpportunityCardProps {
  category: string;
  title: string;
  why: string;
  source: string;
  current: number;
  currentLabel?: string;
  alternative: number;
  alternativeLabel?: string;
  saving: number;
  savingNote: string;
  confidence?: "low"|"medium"|"high";
  state?: "potential"|"approved"|"progress"|"verified";
  evidence?: string;
  onApprove?: () => void;
  onAnalyse?: () => void;
  onCompare?: () => void;
  onDismiss?: () => void;
}
export function OpportunityCard(props: OpportunityCardProps): React.JSX.Element;
export interface TransactionRowProps {
  date: string;
  merchant: string;
  description: string;
  amount: number;
  category?: string;
  account: string;
  type?: string;
  source?: string;
  duplicate?: boolean;
  onOpen?: () => void;
}
export function TransactionRow(props: TransactionRowProps): React.JSX.Element;
export interface SavingsProgressProps {
  name: string;
  target: number;
  deposited: number;
  by: string;
  monthly: number;
  members?: string;
  reduction?: number;
}
export function SavingsProgress(props: SavingsProgressProps): React.JSX.Element;
export interface TaxReceiptCardProps {
  organisation: string;
  date: string;
  amount: number;
  purpose: string;
  method: string;
  registration?: string;
  relevance: string;
  eligibility?: "potential"|"verify"|"regime"|"evidence";
}
export function TaxReceiptCard(props: TaxReceiptCardProps): React.JSX.Element;
export interface EvidenceCardProps {
  title: string;
  rows: [string, string][];
  total?: [string, string];
  source?: string;
  children?: React.ReactNode;
}
export function EvidenceCard(props: EvidenceCardProps): React.JSX.Element;
export interface ChatMessageProps {
  from?: "selvam"|"user";
  lang?: Lang;
  time?: string;
  attachment?: string;
  spoken?: boolean;
  evidence?: React.ReactNode;
  children?: React.ReactNode;
}
export function ChatMessage(props: ChatMessageProps): React.JSX.Element;
export interface ComposerProps {
  suggestions?: string[];
  recording?: boolean;
  seconds?: number;
  lang?: Lang;
  onSend?: (text: string) => void;
}
export function Composer(props: ComposerProps): React.JSX.Element;
export interface ApprovalPanelProps {
  title: string;
  amount: number;
  rows: [string, string][];
  will: string;
  wont: string;
  approveLabel?: string;
  lang?: Lang;
  onApprove?: () => void;
  onReject?: () => void;
}
export function ApprovalPanel(props: ApprovalPanelProps): React.JSX.Element;
export interface ActionTimelineProps {
  steps: {title: string; note: string; evidence?: string; at?: string}[];
  current: number;
}
export function ActionTimeline(props: ActionTimelineProps): React.JSX.Element;
export interface ConfirmationModalProps {
  title: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  inline?: boolean;
  onConfirm?: () => void;
  onClose?: () => void;
  children: React.ReactNode;
}
export function ConfirmationModal(props: ConfirmationModalProps): React.JSX.Element;
export interface DocumentCardProps {
  name: string;
  kind: string;
  uploaded: string;
  status?: "reading"|"extracted"|"verified"|"failed";
  fields?: [string, string][];
  related?: string;
  progress?: number;
}
export function DocumentCard(props: DocumentCardProps): React.JSX.Element;
export interface UploadZoneProps {
  onFiles?: (files: FileList) => void;
}
export function UploadZone(props: UploadZoneProps): React.JSX.Element;
export interface ComparisonTableProps {
  caption: string;
  options: {name: string; note?: string}[];
  rows: {label: string; values: React.ReactNode[]; strong?: boolean}[];
}
export function ComparisonTable(props: ComparisonTableProps): React.JSX.Element;
export interface DecisionSimulatorProps {
  initial: FeeInputs;
}
export function DecisionSimulator(props: DecisionSimulatorProps): React.JSX.Element;
export interface SpendingBarsProps {
  title: string;
  data: Datum[];
}
export function SpendingBars(props: SpendingBarsProps): React.JSX.Element;
export interface TrendChartProps {
  title: string;
  data: Datum[];
  limit?: number;
  limitLabel?: string;
}
export function TrendChart(props: TrendChartProps): React.JSX.Element;
export interface MemberSplitProps {
  title: string;
  data: Datum[];
}
export function MemberSplit(props: MemberSplitProps): React.JSX.Element;
export interface CalendarMonthProps {
  month: string;
  today: string;
  events: {date: string; title: string; amount: number; status?: "paid"}[];
  lang?: Lang;
  onSelect?: (date: string) => void;
}
export function CalendarMonth(props: CalendarMonthProps): React.JSX.Element;
export interface SampleDataNoticeProps {
  lang?: Lang;
}
export function SampleDataNotice(props: SampleDataNoticeProps): React.JSX.Element;
export interface IconProps {
  name: string;
  size?: number;
  label?: string;
}
export function Icon(props: IconProps): React.JSX.Element;
