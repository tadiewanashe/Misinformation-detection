"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Upload,
  Link as LinkIcon,
  FileText,
  Image as ImageIcon,
  Video,
  Mic2,
  Cpu,
  ShieldCheck,
  Flag,
  MessageSquare,
  Loader2,
  X,
  Info,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RTooltip,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts";

/**
 * Thesis Frontend — Autonomous AI Agents for Online Misinformation Detection
 *
 * Tech: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, Recharts
 *
 * What you get in this single-file scaffold:
 * - Fully designed landing/analysis interface wire-up (upload, link, text, audio/video/image)
 * - Mock analysis pipeline with loading states and animated transitions
 * - Credibility score gauge + sentiment trend chart
 * - Evidence & explanations (LIME/SHAP-style placeholders)
 * - Flag for peer review + comments thread UI
 * - Mobile-first responsive layout
 *
 * How to use:
 * 1) Drop this file into `app/page.tsx` in a Next.js (app directory) project with Tailwind & shadcn/ui set up.
 * 2) Ensure these shadcn components are installed (card, button, input, textarea, label, tabs, badge, dialog, switch, tooltip).
 * 3) Install deps: `npm i framer-motion lucide-react recharts sonner`
 * 4) Replace `mockAnalyze()` with real API calls to your Django/FastAPI backend.
 */

// ---- Types ----
interface EvidenceItem {
  id: string;
  type: "claim" | "source" | "image" | "video" | "audio";
  text: string;
  weight: number; // influence for explanation (0-1)
  url?: string;
}

interface AnalysisResult {
  credibility: number; // 0-100
  label:
    | "Verified"
    | "Likely True"
    | "Uncertain"
    | "Likely False"
    | "Fabricated";
  sentimentSeries: { t: string; s: number }[];
  evidence: EvidenceItem[];
  explanation: string; // brief model rationale
  riskFlags: string[]; // e.g., clickbait, propaganda, deepfake
}

// ---- Mock backend call (replace with real API integration) ----
async function mockAnalyze(
  payload: FormData | { text?: string; url?: string }
) {
  // Simulate latency
  await new Promise((r) => setTimeout(r, 1200));

  // Very simple deterministic mock based on input length
  const key =
    payload instanceof FormData
      ? ((payload.get("url") as string) ||
          (payload.get("text") as string) ||
          "")
      : payload.text || payload.url || "";
  const base = Math.min(100, Math.max(0, 80 - (key.length % 37)));

  const credibility = Math.round(base);
  const label: AnalysisResult["label"] =
    credibility > 85
      ? "Verified"
      : credibility > 70
        ? "Likely True"
        : credibility > 55
          ? "Uncertain"
          : credibility > 35
            ? "Likely False"
            : "Fabricated";

  const sentimentSeries = Array.from({ length: 14 }).map((_, i) => ({
    t: `D${i + 1}`,
    s: Math.round(
      40 + 20 * Math.sin(i / 2) + (credibility - 60) / 3
    ),
  }));

  const evidence: EvidenceItem[] = [
    {
      id: "e1",
      type: "claim",
      text: "Headline exaggerates causal link without primary data.",
      weight: 0.28,
    },
    {
      id: "e2",
      type: "source",
      text: "Source domain has low historical accuracy.",
      weight: 0.22,
      url: "https://example.com/low-trust",
    },
    {
      id: "e3",
      type: "image",
      text: "Reverse image search shows photo from 2017 unrelated protest.",
      weight: 0.18,
      url: "https://example.com/reverse-image",
    },
    {
      id: "e4",
      type: "claim",
      text: "Key statistic lacks citation; number format inconsistent.",
      weight: 0.16,
    },
    {
      id: "e5",
      type: "source",
      text: "Independent fact-check contradicts core assertion.",
      weight: 0.16,
      url: "https://example.com/fact-check",
    },
  ];

  const explanation =
    "Model ensemble cross-checked claims against trusted databases, assessed source reputation, and applied multimodal consistency checks (image provenance & linguistic cues).";

  const riskFlags = ["clickbait", "weak-evidence"];

  const result: AnalysisResult = {
    credibility,
    label,
    sentimentSeries,
    evidence,
    explanation,
    riskFlags,
  };
  return result;
}

// ---- Utility UI bits ----
const SectionTitle: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}> = ({ icon, title, subtitle }) => (
  <div className="flex items-center gap-3">
    <div className="p-2 rounded-xl bg-muted">{icon}</div>
    <div>
      <h3 className="text-lg font-semibold leading-tight">{title}</h3>
      {subtitle && (
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      )}
    </div>
  </div>
);

const Pill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="rounded-full border px-2.5 py-1 text-xs font-medium">
    {children}
  </span>
);

// ---- Core Components ----
function CredibilityGauge({
  value,
  label,
}: {
  value: number;
  label: AnalysisResult["label"];
}) {
  const data = useMemo(() => [{ name: "cred", value }], [value]);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" /> Credibility
        </CardTitle>
        <CardDescription>Overall credibility score</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              innerRadius="60%"
              outerRadius="100%"
              data={data}
              startAngle={220}
              endAngle={-40}
            >
              <PolarAngleAxis
                type="number"
                domain={[0, 100]}
                tick={false}
              />
              <RadialBar dataKey="value" cornerRadius={20} />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-3xl font-bold tabular-nums">
            {value}
            <span className="text-muted-foreground text-base">/100</span>
          </div>
          <Badge
            variant={
              label === "Verified" || label === "Likely True"
                ? "default"
                : label === "Uncertain"
                  ? "secondary"
                  : "destructive"
            }
          >
            {label}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function SentimentChart({
  points,
}: {
  points: { t: string; s: number }[];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cpu className="h-5 w-5" /> Discourse Sentiment
        </CardTitle>
        <CardDescription>Trend across recent mentions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points}>
              <XAxis dataKey="t" tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
              <RTooltip />
              <Line type="monotone" dataKey="s" dot={false} strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function EvidenceList({ items }: { items: EvidenceItem[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Info className="h-5 w-5" /> Evidence & Explanations
        </CardTitle>
        <CardDescription>Top model attributions</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((e) => (
          <div
            key={e.id}
            className="flex items-start justify-between gap-4 rounded-xl border p-3"
          >
            <div className="flex items-start gap-3">
              <Pill>{e.type}</Pill>
              <div>
                <p className="text-sm leading-relaxed">
                  {e.text}{" "}
                  {e.url && (
                    <a
                      href={e.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4"
                    >
                      (source)
                    </a>
                  )}
                </p>
                <div className="mt-1 text-xs text-muted-foreground">
                  Influence: {(e.weight * 100).toFixed(0)}%
                </div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">ID: {e.id}</div>
          </div>
        ))}
        <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Explanation: Model rationale is derived from cross-source
          consistency, linguistic signatures, and media forensics.
        </div>
      </CardContent>
    </Card>
  );
}

function UploadPanel({
  onAnalyze,
}: {
  onAnalyze: (
    payload: FormData | { text?: string; url?: string }
  ) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" /> Analyze Content
        </CardTitle>
        <CardDescription>
          Paste text, submit a link, or drop media files for analysis
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="text" className="w-full">
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="text" className="gap-2">
              <FileText className="h-4 w-4" /> Text
            </TabsTrigger>
            <TabsTrigger value="link" className="gap-2">
              <LinkIcon className="h-4 w-4" /> Link
            </TabsTrigger>
            <TabsTrigger value="media" className="gap-2">
              <ImageIcon className="h-4 w-4" /> Media
            </TabsTrigger>
          </TabsList>
          <TabsContent value="text" className="space-y-3">
            <Label htmlFor="text-input">Enter or paste content</Label>
            <Textarea
              id="text-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste article text, transcript, or claims..."
              className="min-h-[140px]"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => onAnalyze({ text })}
                disabled={!text.trim()}
              >
                <Cpu className="mr-2 h-4 w-4" /> Analyze
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="link" className="space-y-3">
            <Label htmlFor="url-input">URL</Label>
            <Input
              id="url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/article"
            />
            <div className="flex justify-end">
              <Button onClick={() => onAnalyze({ url })} disabled={!url.trim()}>
                <Cpu className="mr-2 h-4 w-4" /> Analyze
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="media" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Label className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4" /> Images
              </Label>
              <Input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setFiles([
                    ...(e.target.files ? Array.from(e.target.files) : []),
                  ])
                }
              />
              <Label className="flex items-center gap-2">
                <Video className="h-4 w-4" /> Videos
              </Label>
              <Input
                type="file"
                accept="video/*"
                multiple
                onChange={(e) =>
                  setFiles([
                    ...(e.target.files ? Array.from(e.target.files) : []),
                  ])
                }
              />
              <Label className="flex items-center gap-2">
                <Mic2 className="h-4 w-4" /> Audio
              </Label>
              <Input
                type="file"
                accept="audio/*"
                multiple
                onChange={(e) =>
                  setFiles([
                    ...(e.target.files ? Array.from(e.target.files) : []),
                  ])
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Selected: {files.length} file(s)
              </div>
              <Button
                onClick={() => {
                  const fd = new FormData();
                  files.forEach((f) => fd.append("files", f));
                  onAnalyze(fd);
                }}
                disabled={files.length === 0}
              >
                <Cpu className="mr-2 h-4 w-4" /> Analyze
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function RiskBadges({ flags }: { flags: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {flags.map((f) => (
        <Badge key={f} variant="secondary" className="capitalize">
          {f.replaceAll("-", " ")}
        </Badge>
      ))}
    </div>
  );
}

function FlagDialog({ disabled }: { disabled?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <Flag className="mr-2 h-4 w-4" /> Flag for peer review
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Flag Content</DialogTitle>
          <DialogDescription>
            Explain why this item needs human review.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label htmlFor="flag-notes">Notes</Label>
          <Textarea id="flag-notes" placeholder="Brief rationale..." />
          <div className="flex items-center gap-2">
            <Switch id="urgent" />
            <Label htmlFor="urgent">Mark as urgent</Label>
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={() =>
              toast.success("Flag submitted for peer review")
            }
          >
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CommentsPanel() {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [items, setItems] = useState<{ id: number; text: string }[]>([
    { id: 1, text: "Cross-check this with Reuters and AP feeds." },
    { id: 2, text: "Image hash matches 2017 event — good catch." },
  ]);

  return (
    <div className="rounded-xl border p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium">
          <MessageSquare className="h-4 w-4" /> Comments
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide" : "Show"}
        </Button>
      </div>
      {open && (
        <div className="mt-3 space-y-3">
          <div className="space-y-2">
            {items.map((it) => (
              <div
                key={it.id}
                className="flex items-start justify-between gap-3 rounded-lg bg-muted p-2 text-sm"
              >
                <p>{it.text}</p>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    setItems((arr) =>
                      arr.filter((x) => x.id !== it.id)
                    )
                  }
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment"
            />
            <Button
              onClick={() => {
                if (!comment.trim()) return;
                setItems((arr) => [
                  { id: Date.now(), text: comment.trim() },
                  ...arr,
                ]);
                setComment("");
              }}
            >
              Post
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Page ----
export default function Page() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const onAnalyze = async (
    payload: FormData | { text?: string; url?: string }
  ) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await mockAnalyze(payload);
      setResult(res);
      toast.success("Analysis complete");
    } catch (e) {
      toast.error("Failed to analyze");
    } finally {
      setLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <main className="min-h-dvh bg-gradient-to-b from-background to-muted/30">
        {/* Top bar */}
        <div className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-primary/10" />
              <span className="font-semibold tracking-tight">TruthGuard</span>
              <Badge variant="outline" className="ml-2">
                Thesis Prototype
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4" /> E2E Encrypted • Zero-Trace
              Mode
            </div>
          </div>
        </div>

        {/* Hero / CTA */}
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="grid gap-6 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <h1 className="text-3xl font-bold leading-tight md:text-4xl">
                Analyze news, media, and claims — instantly.
              </h1>
              <p className="mt-2 text-muted-foreground">
                Upload articles, links, images, video, or audio. Get credibility
                scores, explanations, and flagged risks backed by AI agents.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Pill>Multimodal</Pill>
                <Pill>Ensemble Models</Pill>
                <Pill>Explainable</Pill>
                <Pill>Realtime</Pill>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="md:pl-6"
            >
              <UploadPanel onAnalyze={onAnalyze} />
            </motion.div>
          </div>
        </section>

        {/* Results */}
        <section className="mx-auto max-w-6xl px-4 pb-14">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <SectionTitle
                      icon={<Cpu className="h-5 w-5" />}
                      title="Analysis"
                      subtitle="Model outputs & insights"
                    />
                    {loading ? (
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running
                      </Badge>
                    ) : result ? (
                      <Badge variant="default" className="flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Idle</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!result && !loading && (
                    <div className="rounded-xl border p-6 text-center text-muted-foreground">
                      Submit content to see analysis results.
                    </div>
                  )}
                  {loading && (
                    <div className="rounded-xl border p-6 text-center text-muted-foreground">
                      Analyzing with agents (credibility → sources → media
                      forensics → explanation)...
                    </div>
                  )}
                  {result && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="text-sm text-muted-foreground">
                          Model explanation
                        </div>
                        <RiskBadges flags={result.riskFlags} />
                      </div>
                      <div className="rounded-lg bg-muted p-3 text-sm">
                        {result.explanation}
                      </div>
                      <EvidenceList items={result.evidence} />
                      <div className="flex items-center justify-between">
                        <FlagDialog />
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1">
                                <ShieldCheck className="h-4 w-4" /> E2E
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              End-to-end encryption is enabled. Only you and
                              reviewers can see content.
                            </TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1">
                                <Cpu className="h-4 w-4" /> XAI
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              Explanations are derived from per-claim attributions
                              and media provenance signals.
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                      <CommentsPanel />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            <div className="md:col-span-1 space-y-6">
              <CredibilityGauge
                value={result?.credibility ?? 0}
                label={result?.label ?? "Uncertain"}
              />
              <SentimentChart
                points={result?.sentimentSeries ?? []}
              />
            </div>
          </div>
        </section>

        <footer className="border-t py-6">
          <div className="mx-auto max-w-6xl px-4 text-xs text-muted-foreground">
            Built with Next.js, Tailwind, shadcn/ui, Framer Motion, and
            Recharts. Replace mockAnalyze() with your API.
          </div>
        </footer>
      </main>
    </TooltipProvider>
  );
}
