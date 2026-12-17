"use client";

import React, { useMemo, useState } from "react";
import {
  CORRIDOR_HOSPITALS,
  DEMO_SCENARIOS,
  NetworkMode,
  TelemetrySample,
  classifyCrashTelemetry,
  decodeSmsCrashPayload,
  encodeCrashToSms,
  rankHospitalsForTrauma,
} from "@/lib/pulse108";

type ScenarioKey = keyof typeof DEMO_SCENARIOS;

export default function Pulse108Page() {
  const [selectedScenario, setSelectedScenario] =
    useState<ScenarioKey>("SEVERE_CRASH_OFFLINE");
  const [customSample, setCustomSample] = useState<TelemetrySample>(
    DEMO_SCENARIOS.SEVERE_CRASH_OFFLINE.sample
  );
  const [networkMode, setNetworkMode] = useState<NetworkMode>("OFFLINE_SMS_2G");

  const handleSelectScenario = (key: ScenarioKey) => {
    setSelectedScenario(key);
    setCustomSample(DEMO_SCENARIOS[key].sample);
  };

  const classification = useMemo(
    () => classifyCrashTelemetry(customSample),
    [customSample]
  );

  const smsPayload = useMemo(
    () => encodeCrashToSms(customSample, classification),
    [customSample, classification]
  );

  const decodedSms = useMemo(
    () => decodeSmsCrashPayload(smsPayload),
    [smsPayload]
  );

  const rankedHospitals = useMemo(
    () => rankHospitalsForTrauma(CORRIDOR_HOSPITALS, classification),
    [classification]
  );

  const topHospital = rankedHospitals[0];

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-100 selection:bg-red-600 selection:text-white">
      <header className="border-b border-zinc-800/90 bg-[#0d0d10]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.85)]" />
            <div>
              <h1 className="text-base font-bold tracking-wider text-white">
                PULSE-108{" "}
                <span className="ml-2 rounded border border-red-500/30 bg-red-950/50 px-2 py-0.5 text-[11px] font-medium text-red-300">
                  THEME 03 • GOLDEN HOUR TRIAGE
                </span>
              </h1>
              <p className="text-xs text-zinc-400">
                Offline SMS Crash Fallback & Trauma-Capability Dispatch Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => setNetworkMode("ONLINE")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                networkMode === "ONLINE"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              4G / LTE Data
            </button>
            <button
              type="button"
              onClick={() => setNetworkMode("OFFLINE_SMS_2G")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                networkMode === "OFFLINE_SMS_2G"
                  ? "bg-red-600 text-white shadow-[0_0_14px_rgba(220,38,38,0.45)]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Offline (2G SMS Only)
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        <section className="rounded-xl border border-zinc-800 bg-[#101014] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Live Telemetry Test Scenarios
            </span>
            <span className="font-mono text-xs text-zinc-500">
              {customSample.lat.toFixed(4)}, {customSample.lng.toFixed(4)}
            </span>
          </div>

          <div className="grid gap-2.5 md:grid-cols-3">
            {(Object.keys(DEMO_SCENARIOS) as ScenarioKey[]).map((key) => {
              const active = selectedScenario === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectScenario(key)}
                  className={`rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                    active
                      ? "border-red-500/70 bg-red-950/35 text-white"
                      : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {DEMO_SCENARIOS[key].label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Edge Triage Verdict
                  </p>
                  <h2
                    className={`mt-1 text-lg font-bold ${
                      classification.isEmergency
                        ? "text-red-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {classification.verdict.replaceAll("_", " ")}
                  </h2>
                </div>
                <span className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 font-mono text-xs text-zinc-200">
                  CONF {(classification.confidence * 100).toFixed(0)}%
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-zinc-800/90 bg-zinc-950 p-3">
                  <div className="text-[11px] text-zinc-400">Peak Impact</div>
                  <div className="mt-1 font-mono text-base font-semibold text-white">
                    {customSample.peakAccelG.toFixed(1)}G
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800/90 bg-zinc-950 p-3">
                  <div className="text-[11px] text-zinc-400">Speed Drop</div>
                  <div className="mt-1 font-mono text-base font-semibold text-white">
                    {classification.deltaSpeedKmh} km/h
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-800/90 bg-zinc-950 p-3">
                  <div className="text-[11px] text-zinc-400">Stillness</div>
                  <div className="mt-1 font-mono text-base font-semibold text-white">
                    {customSample.postImpactStillnessSec}s
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-zinc-800/80 pt-4 text-xs">
                <div>
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>Peak Acceleration (G)</span>
                    <span className="font-mono text-zinc-200">
                      {customSample.peakAccelG.toFixed(1)}G
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.1}
                    value={customSample.peakAccelG}
                    onChange={(e) =>
                      setCustomSample((prev) => ({
                        ...prev,
                        peakAccelG: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-red-500"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>Pre-Impact Speed (km/h)</span>
                    <span className="font-mono text-zinc-200">
                      {customSample.speedKmhBefore} km/h
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    step={1}
                    value={customSample.speedKmhBefore}
                    onChange={(e) =>
                      setCustomSample((prev) => ({
                        ...prev,
                        speedKmhBefore: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-red-500"
                  />
                </div>
              </div>

              <ul className="mt-4 space-y-1.5 border-t border-zinc-800/80 pt-3 text-xs text-zinc-300">
                {classification.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  2G SMS Fallback Payload ({smsPayload.length} chars)
                </h3>
                <span className="font-mono text-[11px] text-red-400">
                  {networkMode === "OFFLINE_SMS_2G"
                    ? "DISPATCH VIA SMS"
                    : "STANDBY (DATA ACTIVE)"}
                </span>
              </div>

              <div className="mt-3 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-red-300">
                {smsPayload}
              </div>

              {decodedSms.ok && (
                <p className="mt-2.5 text-[11px] text-zinc-400">
                  Verified checksum{" "}
                  <span className="font-mono text-zinc-200">
                    {decodedSms.packet.checksumHex}
                  </span>{" "}
                  • Severity{" "}
                  <span className="font-mono text-zinc-200">
                    {decodedSms.packet.severityCode}
                  </span>{" "}
                  • Battery{" "}
                  <span className="font-mono text-zinc-200">
                    {decodedSms.packet.batteryPct}%
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-zinc-800 bg-[#101014] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    108 Command Dispatch Recommendation
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {topHospital?.hospital.name}
                  </h2>
                </div>
                {topHospital && (
                  <span className="rounded-md border border-red-500/40 bg-red-950/50 px-3 py-1 font-mono text-xs font-semibold text-red-300">
                    SCORE {topHospital.survivalScore} •{" "}
                    {topHospital.effectiveTravelMinutes} MIN
                  </span>
                )}
              </div>

              {topHospital && (
                <div className="mt-3 rounded-lg border border-zinc-800/90 bg-zinc-950/90 p-3 text-xs text-zinc-300">
                  <span className="font-semibold text-white">
                    Capability Match:
                  </span>{" "}
                  {topHospital.capabilityMatchSummary} —{" "}
                  <span className="text-zinc-400">
                    {topHospital.avoidsSecondaryTransfer
                      ? "Avoids secondary transfer for suspected high-energy trauma."
                      : "Standard stabilization routing."}
                  </span>
                </div>
              )}

              <div className="mt-5 space-y-3">
                {rankedHospitals.map((item, idx) => (
                  <div
                    key={item.hospital.id}
                    className={`rounded-lg border p-4 transition ${
                      idx === 0
                        ? "border-red-500/60 bg-red-950/20"
                        : "border-zinc-800/90 bg-zinc-950/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                            idx === 0
                              ? "bg-red-600 text-white"
                              : "bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {item.hospital.name}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {item.hospital.corridorSegment} •{" "}
                            {item.hospital.baseRoadDistanceKm} km •{" "}
                            {item.effectiveTravelMinutes} min ETA
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono text-xs">
                        <div className="font-semibold text-zinc-100">
                          Score: {item.survivalScore}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Level {item.hospital.traumaLevel} •{" "}
                          {item.hospital.hasCtScanner ? "CT: Yes" : "CT: No"}
                        </div>
                      </div>
                    </div>

                    {item.penaltiesApplied.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.penaltiesApplied.map((pen, pIdx) => (
                          <span
                            key={pIdx}
                            className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400"
                          >
                            {pen}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800/90 bg-[#101014] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Known Limitations & Edge Cases (Honest Audit)
              </div>
              <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                {classification.failureModeNotes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
