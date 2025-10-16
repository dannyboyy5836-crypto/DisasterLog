import { describe, it, expect, beforeEach } from "vitest";
import { stringAsciiCV, uintCV, intCV, buffCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_LATITUDE = 101;
const ERR_INVALID_LONGITUDE = 102;
const ERR_INVALID_DISASTER_TYPE = 103;
const ERR_INVALID_SEVERITY = 104;
const ERR_INVALID_DESCRIPTION = 105;
const ERR_INVALID_EVIDENCE_HASH = 106;
const ERR_REPORT_ALREADY_EXISTS = 107;
const ERR_REPORT_NOT_FOUND = 108;
const ERR_MAX_REPORTS_EXCEEDED = 111;
const ERR_INVALID_UPDATE_PARAM = 112;
const ERR_UPDATE_NOT_ALLOWED = 113;
const ERR_INVALID_IMPACT_RADIUS = 117;
const ERR_INVALID_AFFECTED_COUNT = 118;
const ERR_INVALID_CATEGORY = 119;
const ERR_INVALID_SUBCATEGORY = 120;
const ERR_INVALID_PRIVACY_LEVEL = 121;
const ERR_INVALID_URGENCY = 122;

interface Report {
  reporter: string;
  timestamp: number;
  latitude: number;
  longitude: number;
  disasterType: string;
  severity: number;
  description: string;
  evidenceHash: Uint8Array;
  status: string;
  impactRadius: number;
  affectedCount: number;
  category: string;
  subcategory: string;
  privacyLevel: number;
  urgency: number;
  verificationStatus: boolean;
  archiveStatus: boolean;
}

interface ReportUpdate {
  updateDescription: string;
  updateSeverity: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class IncidentReportMock {
  state: {
    nextReportId: number;
    maxReports: number;
    submissionFee: number;
    adminPrincipal: string | null;
    reports: Map<number, Report>;
    reportUpdates: Map<number, ReportUpdate>;
    reportsByEvidence: Map<string, number>;
  } = {
    nextReportId: 0,
    maxReports: 1000000,
    submissionFee: 100,
    adminPrincipal: null,
    reports: new Map(),
    reportUpdates: new Map(),
    reportsByEvidence: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextReportId: 0,
      maxReports: 1000000,
      submissionFee: 100,
      adminPrincipal: null,
      reports: new Map(),
      reportUpdates: new Map(),
      reportsByEvidence: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  setAdminPrincipal(admin: string): Result<boolean> {
    if (admin === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.adminPrincipal !== null) {
      return { ok: false, value: false };
    }
    this.state.adminPrincipal = admin;
    return { ok: true, value: true };
  }

  setSubmissionFee(newFee: number): Result<boolean> {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: false };
    this.state.submissionFee = newFee;
    return { ok: true, value: true };
  }

  submitReport(
    latitude: number,
    longitude: number,
    disasterType: string,
    severity: number,
    description: string,
    evidenceHash: Uint8Array,
    impactRadius: number,
    affectedCount: number,
    category: string,
    subcategory: string,
    privacyLevel: number,
    urgency: number
  ): Result<number> {
    if (this.state.nextReportId >= this.state.maxReports) return { ok: false, value: ERR_MAX_REPORTS_EXCEEDED };
    if (latitude < -90 || latitude > 90) return { ok: false, value: ERR_INVALID_LATITUDE };
    if (longitude < -180 || longitude > 180) return { ok: false, value: ERR_INVALID_LONGITUDE };
    if (!["flood", "earthquake", "fire", "hurricane", "tornado"].includes(disasterType)) return { ok: false, value: ERR_INVALID_DISASTER_TYPE };
    if (severity < 1 || severity > 10) return { ok: false, value: ERR_INVALID_SEVERITY };
    if (description.length === 0 || description.length > 512) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (evidenceHash.length !== 32) return { ok: false, value: ERR_INVALID_EVIDENCE_HASH };
    if (impactRadius > 10000) return { ok: false, value: ERR_INVALID_IMPACT_RADIUS };
    if (affectedCount > 1000000) return { ok: false, value: ERR_INVALID_AFFECTED_COUNT };
    if (!["natural", "man-made", "technological"].includes(category)) return { ok: false, value: ERR_INVALID_CATEGORY };
    if (subcategory.length === 0) return { ok: false, value: ERR_INVALID_SUBCATEGORY };
    if (privacyLevel > 5) return { ok: false, value: ERR_INVALID_PRIVACY_LEVEL };
    if (urgency < 1 || urgency > 5) return { ok: false, value: ERR_INVALID_URGENCY };
    const hashKey = evidenceHash.toString();
    if (this.state.reportsByEvidence.has(hashKey)) return { ok: false, value: ERR_REPORT_ALREADY_EXISTS };
    if (!this.state.adminPrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };

    this.stxTransfers.push({ amount: this.state.submissionFee, from: this.caller, to: this.state.adminPrincipal });

    const id = this.state.nextReportId;
    const report: Report = {
      reporter: this.caller,
      timestamp: this.blockHeight,
      latitude,
      longitude,
      disasterType,
      severity,
      description,
      evidenceHash,
      status: "pending",
      impactRadius,
      affectedCount,
      category,
      subcategory,
      privacyLevel,
      urgency,
      verificationStatus: false,
      archiveStatus: false,
    };
    this.state.reports.set(id, report);
    this.state.reportsByEvidence.set(hashKey, id);
    this.state.nextReportId++;
    return { ok: true, value: id };
  }

  getReport(id: number): Report | null {
    return this.state.reports.get(id) || null;
  }

  updateReport(id: number, updateDescription: string, updateSeverity: number): Result<boolean> {
    const report = this.state.reports.get(id);
    if (!report) return { ok: false, value: false };
    if (report.reporter !== this.caller) return { ok: false, value: false };
    if (report.status !== "pending") return { ok: false, value: ERR_UPDATE_NOT_ALLOWED };
    if (updateDescription.length === 0 || updateDescription.length > 512) return { ok: false, value: ERR_INVALID_DESCRIPTION };
    if (updateSeverity < 1 || updateSeverity > 10) return { ok: false, value: ERR_INVALID_SEVERITY };

    const updated: Report = {
      ...report,
      description: updateDescription,
      severity: updateSeverity,
      timestamp: this.blockHeight,
    };
    this.state.reports.set(id, updated);
    this.state.reportUpdates.set(id, {
      updateDescription,
      updateSeverity,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getReportCount(): Result<number> {
    return { ok: true, value: this.state.nextReportId };
  }

  checkReportExistence(evidenceHash: Uint8Array): Result<boolean> {
    return { ok: true, value: this.state.reportsByEvidence.has(evidenceHash.toString()) };
  }
}

describe("IncidentReport", () => {
  let contract: IncidentReportMock;

  beforeEach(() => {
    contract = new IncidentReportMock();
    contract.reset();
  });

  it("submits a report successfully", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Heavy flooding in area",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const report = contract.getReport(0);
    expect(report?.latitude).toBe(40);
    expect(report?.longitude).toBe(-74);
    expect(report?.disasterType).toBe("flood");
    expect(report?.severity).toBe(5);
    expect(report?.description).toBe("Heavy flooding in area");
    expect(report?.impactRadius).toBe(1000);
    expect(report?.affectedCount).toBe(500);
    expect(report?.category).toBe("natural");
    expect(report?.subcategory).toBe("river");
    expect(report?.privacyLevel).toBe(2);
    expect(report?.urgency).toBe(3);
    expect(contract.stxTransfers).toEqual([{ amount: 100, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects duplicate evidence hash", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Heavy flooding",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    const result = contract.submitReport(
      41,
      -75,
      "earthquake",
      6,
      "Strong quake",
      evidenceHash,
      2000,
      1000,
      "natural",
      "tectonic",
      3,
      4
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_REPORT_ALREADY_EXISTS);
  });

  it("rejects invalid latitude", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      91,
      -74,
      "flood",
      5,
      "Heavy flooding",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LATITUDE);
  });

  it("rejects invalid longitude", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      181,
      "flood",
      5,
      "Heavy flooding",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LONGITUDE);
  });

  it("rejects invalid disaster type", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "invalid",
      5,
      "Invalid type",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DISASTER_TYPE);
  });

  it("rejects invalid severity", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "flood",
      11,
      "High severity",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SEVERITY);
  });

  it("rejects empty description", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DESCRIPTION);
  });

  it("rejects invalid evidence hash length", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(31).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Heavy flooding",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_EVIDENCE_HASH);
  });

  it("rejects without admin principal", () => {
    const evidenceHash = new Uint8Array(32).fill(1);
    const result = contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Heavy flooding",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("updates a report successfully", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Initial description",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    const result = contract.updateReport(0, "Updated description", 6);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const report = contract.getReport(0);
    expect(report?.description).toBe("Updated description");
    expect(report?.severity).toBe(6);
    const update = contract.state.reportUpdates.get(0);
    expect(update?.updateDescription).toBe("Updated description");
    expect(update?.updateSeverity).toBe(6);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent report", () => {
    contract.setAdminPrincipal("ST2TEST");
    const result = contract.updateReport(99, "Updated", 6);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-reporter", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Description",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateReport(0, "Updated", 6);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update on non-pending status", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Description",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    const report = contract.getReport(0);
    if (report) report.status = "verified";
    const result = contract.updateReport(0, "Updated", 6);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_UPDATE_NOT_ALLOWED);
  });

  it("sets submission fee successfully", () => {
    contract.setAdminPrincipal("ST2TEST");
    contract.caller = "ST2TEST";
    const result = contract.setSubmissionFee(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.submissionFee).toBe(200);
  });

  it("rejects submission fee change by non-admin", () => {
    contract.setAdminPrincipal("ST2TEST");
    contract.caller = "ST1TEST";
    const result = contract.setSubmissionFee(200);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct report count", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash1 = new Uint8Array(32).fill(1);
    const evidenceHash2 = new Uint8Array(32).fill(2);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Flood",
      evidenceHash1,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    contract.submitReport(
      41,
      -75,
      "earthquake",
      6,
      "Quake",
      evidenceHash2,
      2000,
      1000,
      "natural",
      "tectonic",
      3,
      4
    );
    const result = contract.getReportCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks report existence correctly", () => {
    contract.setAdminPrincipal("ST2TEST");
    const evidenceHash = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Flood",
      evidenceHash,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    const result = contract.checkReportExistence(evidenceHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const fakeHash = new Uint8Array(32).fill(3);
    const result2 = contract.checkReportExistence(fakeHash);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("rejects report submission with max reports exceeded", () => {
    contract.setAdminPrincipal("ST2TEST");
    contract.state.maxReports = 1;
    const evidenceHash1 = new Uint8Array(32).fill(1);
    contract.submitReport(
      40,
      -74,
      "flood",
      5,
      "Flood",
      evidenceHash1,
      1000,
      500,
      "natural",
      "river",
      2,
      3
    );
    const evidenceHash2 = new Uint8Array(32).fill(2);
    const result = contract.submitReport(
      41,
      -75,
      "earthquake",
      6,
      "Quake",
      evidenceHash2,
      2000,
      1000,
      "natural",
      "tectonic",
      3,
      4
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_REPORTS_EXCEEDED);
  });

  it("sets admin principal successfully", () => {
    const result = contract.setAdminPrincipal("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.adminPrincipal).toBe("ST2TEST");
  });

  it("rejects invalid admin principal", () => {
    const result = contract.setAdminPrincipal("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});