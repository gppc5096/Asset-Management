import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { AssetConfigProvider } from "@/components/providers/AssetConfigProvider";
import type { AssetConfig, DistributionDoc } from "@/lib/types";
import { firestoreState } from "@/test/firebaseMock";

/** 대시보드 상단 "마지막 업데이트"는 모든 문서(자산관리·분배금 3종)와 마지막 백업 시각 중 최신값을 보여 준다. */
const base = (path: string, updatedAt: string) => {
  if (path === "asset-config") {
    const c: AssetConfig = {
      holdings: [],
      cash: { krw: 0, usd: 0, updatedAt },
      exchangeRate: { rate: 1400, source: "manual", fetchedAt: updatedAt },
      updatedAt,
    };
    firestoreState.docs.set("users/u1/backups/asset-config", c);
  } else {
    const d: DistributionDoc = { records: [], updatedAt };
    firestoreState.docs.set(`users/u1/backups/${path}`, d);
  }
};

const shown = (iso: string) => `마지막 업데이트: ${new Date(iso).toLocaleString("ko-KR")}`;
const renderDashboard = () =>
  render(
    <AssetConfigProvider>
      <DashboardView />
    </AssetConfigProvider>
  );

describe("DashboardView — 마지막 업데이트", () => {
  it("자산관리 문서가 옛 시각이어도 다른 계좌 문서의 더 최근 시각을 보여 준다", async () => {
    base("asset-config", "2026-07-20T00:00:00.000Z");
    base("special", "2026-09-01T00:00:00.000Z");
    base("general", "2026-12-18T09:30:00.000Z");
    base("tax-free", "2026-10-02T00:00:00.000Z");
    renderDashboard();
    expect(await screen.findByText(shown("2026-12-18T09:30:00.000Z"))).toBeTruthy();
  });

  it("마지막 클라우드 백업 시각이 더 최근이면 그 시각을 보여 준다", async () => {
    base("asset-config", "2026-07-20T00:00:00.000Z");
    base("special", "2026-09-01T00:00:00.000Z");
    firestoreState.docs.set("users/u1/meta/activity", { lastBackupAt: "2026-12-19T01:00:00.000Z" });
    renderDashboard();
    expect(await screen.findByText(shown("2026-12-19T01:00:00.000Z"))).toBeTruthy();
  });

  it("저장된 데이터가 전혀 없으면 1970년 대신 '-'를 보여 준다", async () => {
    renderDashboard();
    expect(await screen.findByText("마지막 업데이트: -")).toBeTruthy();
  });
});
