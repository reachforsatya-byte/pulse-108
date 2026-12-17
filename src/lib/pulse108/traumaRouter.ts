import {
  CrashClassificationResult,
  HospitalFacility,
  RankedHospitalDispatch,
} from "./types";

/**
 * Ranks hospitals for Golden Hour dispatch by weighing arrival time alongside
 * trauma capability match—preventing fatal "nearest-PHC" secondary transfers
 * when high-energy impact suggests head, neuro, or polytrauma injury.
 */
export function rankHospitalsForTrauma(
  hospitals: HospitalFacility[],
  classification: CrashClassificationResult
): RankedHospitalDispatch[] {
  const needsCt = classification.estimatedInjuryRisk.requiresCtScan;
  const needsNeuroOrOrtho = classification.estimatedInjuryRisk.suspectedHeadOrNeuroTrauma;
  const needsIcu = classification.estimatedInjuryRisk.requiresIcuOrVentilator;

  const ranked = hospitals.map((h) => {
    let score = 100;
    const penaltiesApplied: string[] = [];

    // 1. Travel time penalty (Golden Hour clock ticks every minute)
    const travelPenalty = h.baseTravelMinutes * 1.4;
    score -= travelPenalty;

    // 2. Trauma capability matching (prevents secondary transfer loop)
    let avoidsSecondaryTransfer = true;
    const capabilities: string[] = [];

    if (needsCt) {
      if (h.hasCtScanner) {
        score += 24;
        capabilities.push("CT Ready");
      } else {
        score -= 45;
        avoidsSecondaryTransfer = false;
        penaltiesApplied.push("No CT scanner for suspected trauma (-45)");
      }
    }

    if (needsNeuroOrOrtho) {
      if (h.traumaLevel === 1 && h.hasNeuroOrOrthoSurgeon) {
        score += 26;
        capabilities.push("Level-1 Neuro/Ortho");
      } else if (h.traumaLevel === 2 && h.hasNeuroOrOrthoSurgeon) {
        score += 12;
        capabilities.push("Level-2 Surgical");
      } else {
        score -= 40;
        avoidsSecondaryTransfer = false;
        penaltiesApplied.push("Lacks Level-1/2 neuro-trauma specialist (-40)");
      }
    }

    if (needsIcu) {
      if (h.availableIcuBeds > 0) {
        score += 18;
        capabilities.push(`${h.availableIcuBeds} ICU beds open`);
      } else {
        score -= 35;
        avoidsSecondaryTransfer = false;
        penaltiesApplied.push("Zero ICU beds reported (-35)");
      }
    }

    if (h.availableTraumaBeds <= 0) {
      score -= 20;
      penaltiesApplied.push("No open trauma bay (-20)");
    } else {
      capabilities.push(`${h.availableTraumaBeds} trauma bays`);
    }

    // 3. Stale hospital telemetry risk (honest real-world operational factor)
    if (h.dataSyncAgeMinutes > 20) {
      score -= 12;
      penaltiesApplied.push(
        `Hospital bed/CT feed is ${h.dataSyncAgeMinutes}m old—verify via radio (-12)`
      );
    }

    return {
      hospital: h,
      survivalScore: Number(score.toFixed(1)),
      effectiveTravelMinutes: h.baseTravelMinutes,
      avoidsSecondaryTransfer,
      capabilityMatchSummary:
        capabilities.length > 0 ? capabilities.join(" • ") : "Basic stabilization only",
      penaltiesApplied,
    };
  });

  return ranked.sort((a, b) => b.survivalScore - a.survivalScore);
}
