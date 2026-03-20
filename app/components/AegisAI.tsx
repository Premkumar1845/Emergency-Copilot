"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Activity,
    AlertTriangle,
    Brain,
    CheckCircle2,
    Loader2,
    MapPinned,
    Mic,
    RefreshCcw,
    ShieldAlert,
    Sparkles,
} from "lucide-react";

type Screen = "input" | "processing" | "output";
type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

type Assessment = {
    situation: string;
    riskLevel: RiskLevel;
    keySignals: string[];
    immediateActions: string[];
    nextSteps: string[];
};

const DEMO_SCENARIOS = [
    "Person unconscious and not responding after collapsing at home.",
    "Severe bleeding accident from a deep arm cut that won't stop.",
];

const PROCESS_STEPS = [
    "Analyzing situation...",
    "Assessing risk...",
    "Generating response...",
];

const RISK_STYLES: Record<RiskLevel, string> = {
    LOW: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    MEDIUM: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    HIGH: "bg-orange-500/15 text-orange-300 border-orange-400/30",
    CRITICAL: "bg-red-500/15 text-red-300 border-red-400/30",
};

export default function AegisAI() {
    const [screen, setScreen] = useState<Screen>("input");
    const [inputText, setInputText] = useState("");
    const [assessment, setAssessment] = useState<Assessment | null>(null);
    const [error, setError] = useState<string>("");
    const [stepIndex, setStepIndex] = useState(0);
    const [voiceHint, setVoiceHint] = useState(false);

    const riskStyle = useMemo(
        () => (assessment ? RISK_STYLES[assessment.riskLevel] : ""),
        [assessment]
    );

    const updateProcessingStep = () => {
        setStepIndex(0);
        const interval = window.setInterval(() => {
            setStepIndex((prev) => (prev + 1) % PROCESS_STEPS.length);
        }, 900);
        return () => window.clearInterval(interval);
    };

    const handleAnalyze = async (overrideText?: string) => {
        const textToAnalyze = (overrideText ?? inputText).trim();
        if (!textToAnalyze) {
            setError("Please describe the emergency situation first.");
            return;
        }

        setError("");
        setScreen("processing");
        const stopStepAnimation = updateProcessingStep();

        try {
            const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
            const response = await fetch(`${apiBase}/analyze`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ input: textToAnalyze }),
            });

            if (!response.ok) {
                let backendError = "Unable to process this request right now.";
                try {
                    const errorPayload = await response.json();
                    if (typeof errorPayload?.error === "string" && errorPayload.error.trim()) {
                        backendError = errorPayload.error;
                    }
                } catch {
                    // Keep default fallback if response body is not JSON.
                }
                throw new Error(backendError);
            }

            const payload: Assessment = await response.json();
            setAssessment(payload);
            setScreen("output");
        } catch (caughtError) {
            const message =
                caughtError instanceof Error && caughtError.message
                    ? caughtError.message
                    : "We could not analyze the situation. If this is urgent, call emergency services now.";
            setError(message);
            setScreen("input");
        } finally {
            stopStepAnimation();
        }
    };

    const handleDemo = (scenario: string) => {
        setInputText(scenario);
        handleAnalyze(scenario);
    };

    const handleVoiceMock = () => {
        setVoiceHint(true);
        window.setTimeout(() => setVoiceHint(false), 2200);
    };

    return (
        <main className="relative mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute left-[-8rem] top-[-10rem] h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
                <div className="absolute right-[-6rem] top-10 h-72 w-72 rounded-full bg-red-500/20 blur-3xl" />
                <div className="absolute bottom-[-6rem] left-[25%] h-80 w-80 rounded-full bg-amber-300/20 blur-3xl" />
            </div>

            <AnimatePresence mode="wait">
                {screen === "input" && (
                    <motion.div
                        key="input"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="mx-auto flex w-full max-w-4xl flex-col gap-8"
                    >
                        <header className="flex items-center justify-between rounded-2xl border border-white/15 bg-slate-950/50 px-4 py-3 backdrop-blur">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100">
                                <ShieldAlert className="h-4 w-4 text-red-300" /> Aegis AI
                            </div>
                            <div className="text-xs text-slate-300">Calm guidance, when seconds matter</div>
                        </header>

                        <section className="space-y-3 text-center">
                            <h1 className="font-display text-4xl font-bold tracking-tight text-slate-100 sm:text-6xl">
                                Aegis AI
                            </h1>
                            <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                                Describe your situation. Get immediate help instantly.
                            </p>
                        </section>

                        <section className="rounded-3xl border border-white/15 bg-slate-900/70 p-4 shadow-[0_20px_90px_rgba(3,7,18,0.6)] backdrop-blur sm:p-6">
                            <textarea
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                placeholder="Example: Person collapsed, shallow breathing, cold skin, no response to voice."
                                className="h-44 w-full resize-none rounded-2xl border border-white/10 bg-slate-950/75 p-5 text-base leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/60 sm:h-56 sm:text-lg"
                                autoFocus
                            />

                            <div className="mt-4 flex flex-wrap items-center gap-3">
                                <button
                                    onClick={() => handleAnalyze()}
                                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-red-400 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-700/40 transition hover:brightness-110"
                                >
                                    <Sparkles className="h-4 w-4" /> Analyze Situation
                                </button>

                                <button
                                    onClick={handleVoiceMock}
                                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/20"
                                    aria-label="Voice input mock"
                                >
                                    <Mic className="h-4 w-4" /> Voice Input (Mock)
                                </button>
                            </div>

                            {voiceHint && (
                                <p className="mt-3 text-sm text-cyan-200">
                                    Voice mode is mocked in this build. Capture and transcription can be added next.
                                </p>
                            )}

                            {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
                        </section>

                        <section className="space-y-3">
                            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">
                                Demo Scenarios
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                {DEMO_SCENARIOS.map((scenario) => (
                                    <button
                                        key={scenario}
                                        onClick={() => handleDemo(scenario)}
                                        className="rounded-2xl border border-white/15 bg-slate-950/60 p-4 text-left text-sm text-slate-200 transition hover:border-cyan-200/50 hover:bg-slate-900"
                                    >
                                        Try Demo: {scenario}
                                    </button>
                                ))}
                            </div>
                        </section>

                        <footer className="pt-2 text-center text-xs text-slate-400">
                            Powered by Google AI Studio, deployed on Cloud Run
                        </footer>
                    </motion.div>
                )}

                {screen === "processing" && (
                    <motion.div
                        key="processing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-slate-950/80 px-6 backdrop-blur-md"
                    >
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1.7, ease: "linear", repeat: Infinity }}
                            className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-cyan-200/20 border-t-cyan-300"
                        >
                            <Loader2 className="h-8 w-8 text-cyan-200" />
                        </motion.div>

                        <div className="text-center">
                            <p className="mb-2 text-xs uppercase tracking-[0.2em] text-cyan-200/80">
                                Emergency Workflow
                            </p>
                            <p className="font-display text-2xl text-slate-100 sm:text-3xl">{PROCESS_STEPS[stepIndex]}</p>
                        </div>
                    </motion.div>
                )}

                {screen === "output" && assessment && (
                    <motion.div
                        key="output"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-10"
                    >
                        <header className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-display text-2xl text-slate-100">Emergency Briefing</h2>
                                <button
                                    onClick={() => {
                                        setScreen("input");
                                        setInputText("");
                                    }}
                                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-200 transition hover:bg-slate-800"
                                >
                                    <RefreshCcw className="h-4 w-4" /> New Assessment
                                </button>
                            </div>
                        </header>

                        <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 sm:p-6">
                            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
                                <Activity className="h-4 w-4" /> 🚨 Situation
                            </h3>
                            <p className="text-lg leading-relaxed text-slate-100 sm:text-xl">{assessment.situation}</p>
                        </section>

                        <motion.div
                            initial={{ x: -8, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            className={`w-fit rounded-xl border px-4 py-2 text-sm font-semibold uppercase tracking-[0.12em] ${riskStyle}`}
                        >
                            ⚠️ Risk Level: {assessment.riskLevel}
                        </motion.div>

                        <div className="grid gap-4 lg:grid-cols-2">
                            <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5">
                                <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
                                    <Brain className="h-4 w-4" /> 🧠 Key Signals
                                </h3>
                                <ul className="space-y-2 text-sm text-slate-100">
                                    {assessment.keySignals.map((signal) => (
                                        <li key={signal} className="flex items-start gap-2">
                                            <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-300" />
                                            <span>{signal}</span>
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5">
                                <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
                                    <CheckCircle2 className="h-4 w-4" /> ✅ Immediate Actions
                                </h3>
                                <ol className="space-y-3 text-sm text-slate-100 sm:text-base">
                                    {assessment.immediateActions.map((action, index) => (
                                        <motion.li
                                            key={action}
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.12 * index }}
                                            className="flex items-start gap-3"
                                        >
                                            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-500/80 text-xs font-bold text-white">
                                                {index + 1}
                                            </span>
                                            <span>{action}</span>
                                        </motion.li>
                                    ))}
                                </ol>
                            </section>
                        </div>

                        <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5">
                            <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">
                                <MapPinned className="h-4 w-4" /> 📍 Next Steps
                            </h3>
                            <ul className="space-y-2 text-sm text-slate-100 sm:text-base">
                                {assessment.nextSteps.map((step) => (
                                    <li key={step} className="flex gap-2">
                                        <span className="text-cyan-200">•</span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <footer className="text-center text-xs text-slate-400">
                            Powered by Google AI Studio, deployed on Cloud Run
                        </footer>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}
