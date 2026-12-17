export type NetworkMode = "ONLINE" | "OFFLINE_SMS_2G";

export type CrashVerdict =
  | "CONFIRMED_CRASH"
  | "POSSIBLE_IMPACT_VERIFY"
  | "FALSE_POSITIVE_SPEED_BREAKER"
  | "FALSE_POSITIVE_PHONE_DROP"
  | "FALSE_POSITIVE_LOW_JOLT";

export type SeverityBand = "NONE" | "MODERATE" | "SEVERE" | "CRITICAL_POLYTRAUMA";

export type TraumaLevel = 1 | 2 | 3; // 1 = Tertiary Trauma + CT + Neuro/Ortho ICU, 2 = District/Surgical, 3 = Basic/PHC

export interface TelemetrySample {
  timestamp: string; // ISO string
  lat: number;
  lng: number;
  speedKmhBefore: number;
  speedKmhAfter: number;
  peakAccelG: number; // Resultant G-force at peak event
  verticalAxisG: number; // Z-axis component (high on speed breakers/potholes)
  acousticPeakDb: number; // Cabin / ambient impact sound spike
  postImpactStillnessSec: number; // Seconds with near-zero movement after event
  heartRateBpm?: number; // Optional wearable/BLE telemetry
  batteryPct: number;
}

export interface CrashClassificationResult {
  verdict: CrashVerdict;
  severity: SeverityBand;
  isEmergency: boolean;
  confidence: number; // 0.0 to 1.0
  deltaSpeedKmh: number;
  estimatedInjuryRisk: {
    suspectedHeadOrNeuroTrauma: boolean;
    suspectedInternalOrPolytrauma: boolean;
    requiresCtScan: boolean;
    requiresIcuOrVentilator: boolean;
  };
  failureModeNotes: string[];
  reasons: string[];
}

export interface SmsTelemetryPacket {
  protocol: "P108";
  version: "v1";
  lat: number;
  lng: number;
  peakG: number;
  deltaVKmh: number;
  stillSec: number;
  severityCode: "M" | "S" | "C"; // Moderate, Severe, Critical
  batteryPct: number;
  checksumHex: string; // 2-char XOR + length checksum
}

export interface HospitalFacility {
  id: string;
  name: string;
  corridorSegment: string;
  lat: number;
  lng: number;
  traumaLevel: TraumaLevel;
  hasCtScanner: boolean;
  hasNeuroOrOrthoSurgeon: boolean;
  availableIcuBeds: number;
  availableTraumaBeds: number;
  baseRoadDistanceKm: number;
  baseTravelMinutes: number;
  /** Real-world limitation: stale bed/CT status if last sync > 15 mins */
  dataSyncAgeMinutes: number;
}

export interface RankedHospitalDispatch {
  hospital: HospitalFacility;
  survivalScore: number; // Higher = better trauma-weighted dispatch fit
  effectiveTravelMinutes: number;
  avoidsSecondaryTransfer: boolean;
  capabilityMatchSummary: string;
  penaltiesApplied: string[];
}
