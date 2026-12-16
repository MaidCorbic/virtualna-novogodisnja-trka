import assert from "node:assert/strict";
import { analyzeParticipantPerformance, getPerformancePeriod } from "../participant-performance-center.mjs";

const sample = {
  participant_code: "VNT27-000321",
  display_name: "Test Učesnik",
  bib_number: 321,
  event_start_date: "2026-12-01",
  event_end_date: "2026-12-31",
  target_km: 4,
  vdot_score: 42.6,
  activities: [
    { activity_type: "running", distance_km: 5, activity_date: "2026-12-02", duration_seconds: 1500 },
    { activity_type: "walking", distance_km: 2, activity_date: "2026-12-03", duration_seconds: null },
    { activity_type: "hiking", distance_km: 3, activity_date: "2026-12-04", duration_seconds: null },
    { activity_type: "cycling", distance_km: 8, activity_date: "2026-12-10", duration_seconds: null },
    { activity_type: "running", distance_km: 4, activity_date: "2026-12-12", duration_seconds: 1040 },
    { activity_type: "running", distance_km: 5, activity_date: "2026-12-13", duration_seconds: 1250 },
    { activity_type: "walking", distance_km: 1.5, activity_date: "2026-12-16", duration_seconds: null },
    { activity_type: "swimming", distance_km: 2, activity_date: "2026-12-18", duration_seconds: null },
    // Out-of-event, invalid and future rows must not influence records or insights.
    { activity_type: "running", distance_km: 99, activity_date: "2026-11-30", duration_seconds: 1000 },
    { activity_type: "running", distance_km: 99, activity_date: "2026-12-21", duration_seconds: 1000 },
    { activity_type: "running", distance_km: "not-a-number", activity_date: "2026-12-19", duration_seconds: 600 }
  ]
};

const analysis = analyzeParticipantPerformance(sample, "2026-12-20");
assert.equal(analysis.totalKm, 30.5, "only valid approved event rows contribute to total distance");
assert.equal(analysis.activities.length, 8, "invalid, out-of-event and future rows are excluded");
assert.equal(analysis.activeDays, 8, "active days are deduplicated by calendar date");
assert.equal(analysis.longestActivity.distance, 8, "longest activity record is calculated correctly");
assert.equal(analysis.fastestRun.date, "2026-12-13", "fastest valid timed run is selected");
assert.equal(analysis.fastestRun.paceSeconds, 250, "pace is distance-normalized");
assert.equal(analysis.bestWeek.start, "2026-12-07", "best week is grouped Monday to Sunday");
assert.equal(analysis.bestWeek.distance, 17, "best-week distance sums all sports");
assert.equal(analysis.longestStreak.length, 3, "consecutive active-day streak is calculated");
assert.equal(analysis.longestStreak.start, "2026-12-02");
assert.equal(analysis.vdot, 42.6, "server VDOT is preferred when valid");

const sevenDay = getPerformancePeriod(analysis, "7", "2026-12-20");
assert.equal(sevenDay.current.start, "2026-12-14");
assert.equal(sevenDay.current.end, "2026-12-20");
assert.equal(sevenDay.current.distance, 3.5);
assert.equal(sevenDay.previous.start, "2026-12-07");
assert.equal(sevenDay.previous.end, "2026-12-13");
assert.equal(sevenDay.previous.distance, 17, "previous comparison window is exactly seven days");

const eventToDate = getPerformancePeriod(analysis, "event", "2026-12-20");
assert.equal(eventToDate.current.distance, 30.5);
assert.equal(eventToDate.previous, null, "event-to-date has no fabricated comparison window");

const earlyEvent = analyzeParticipantPerformance({
  ...sample,
  activities: sample.activities.filter(row => row.activity_date >= "2026-12-02" && row.activity_date <= "2026-12-04")
}, "2026-12-04");
const clippedWindow = getPerformancePeriod(earlyEvent, "7", "2026-12-04");
assert.equal(clippedWindow.current.start, "2026-12-01");
assert.equal(clippedWindow.current.distance, 10);
assert.equal(clippedWindow.previous, null, "a partial pre-event comparison is never presented as equivalent");

const empty = analyzeParticipantPerformance({
  event_start_date: "2026-12-15",
  event_end_date: "2027-01-15",
  activities: []
}, "2026-12-16");
assert.equal(empty.totalKm, 0);
assert.equal(empty.fastestRun, null);
assert.equal(empty.longestActivity, null);
assert.equal(getPerformancePeriod(empty, "30", "2026-12-16").current.distance, 0);

console.log("PASS: analytics filters, daily activity, weekly comparison, records, streaks, VDOT and empty-state calculations.");
