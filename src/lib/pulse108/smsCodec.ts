import { CrashClassificationResult, SmsTelemetryPacket, TelemetrySample } from "./types";

/**
 * Compact 2G SMS payload for zero-data rural highway stretches.
 * Format:
 * P108|v1|<lat>,<lng>|<peakG>|<deltaV>|<stillSec>|<sevCode>|<batPct>|<CHK>
 * Example:
 * P108|v1|11.1085,77.3411|6.8|54.0|18|S|42|3F
 */
export function computeChecksumHex(bodyWithoutChecksum: string): string {
  let acc = bodyWithoutChecksum.length & 0xff;
  for (let i = 0; i < bodyWithoutChecksum.length; i++) {
    acc = ((acc << 3) | (acc >>> 5)) ^ bodyWithoutChecksum.charCodeAt(i);
    acc = acc & 0xff;
  }
  return acc.toString(16).toUpperCase().padStart(2, "0");
}

export function encodeCrashToSms(
  sample: TelemetrySample,
  classification: CrashClassificationResult
): string {
  const sevCode: "M" | "S" | "C" =
    classification.severity === "CRITICAL_POLYTRAUMA"
      ? "C"
      : classification.severity === "SEVERE"
      ? "S"
      : "M";

  const deltaV = Math.max(0, sample.speedKmhBefore - sample.speedKmhAfter).toFixed(1);
  const peakG = sample.peakAccelG.toFixed(1);
  const lat = sample.lat.toFixed(4);
  const lng = sample.lng.toFixed(4);
  const stillSec = Math.max(0, Math.round(sample.postImpactStillnessSec));
  const bat = Math.max(0, Math.min(100, Math.round(sample.batteryPct)));

  const body = `P108|v1|${lat},${lng}|${peakG}|${deltaV}|${stillSec}|${sevCode}|${bat}`;
  const chk = computeChecksumHex(body);
  return `${body}|${chk}`;
}

export function decodeSmsCrashPayload(
  rawSms: string
): { ok: true; packet: SmsTelemetryPacket } | { ok: false; error: string } {
  const trimmed = rawSms.trim();
  const lastPipe = trimmed.lastIndexOf("|");
  if (lastPipe === -1) {
    return { ok: false, error: "Malformed SMS packet: missing checksum delimiter." };
  }

  const body = trimmed.slice(0, lastPipe);
  const providedChk = trimmed.slice(lastPipe + 1).toUpperCase();
  const expectedChk = computeChecksumHex(body);

  if (providedChk !== expectedChk) {
    return {
      ok: false,
      error: `SMS checksum mismatch (expected ${expectedChk}, got ${providedChk})—packet corrupted over weak cellular link.`,
    };
  }

  const parts = body.split("|");
  if (parts.length !== 8 || parts[0] !== "P108" || parts[1] !== "v1") {
    return { ok: false, error: "Unsupported or invalid P108 packet header." };
  }

  const [latStr, lngStr] = parts[2].split(",");
  const lat = Number(latStr);
  const lng = Number(lngStr);
  const peakG = Number(parts[3]);
  const deltaVKmh = Number(parts[4]);
  const stillSec = Number(parts[5]);
  const sevRaw = parts[6];
  const batteryPct = Number(parts[7]);

  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    Number.isNaN(peakG) ||
    Number.isNaN(deltaVKmh) ||
    Number.isNaN(stillSec) ||
    Number.isNaN(batteryPct) ||
    (sevRaw !== "M" && sevRaw !== "S" && sevRaw !== "C")
  ) {
    return { ok: false, error: "Numeric or severity field parsing failed." };
  }

  return {
    ok: true,
    packet: {
      protocol: "P108",
      version: "v1",
      lat,
      lng,
      peakG,
      deltaVKmh,
      stillSec,
      severityCode: sevRaw,
      batteryPct,
      checksumHex: providedChk,
    },
  };
}
