"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebaseConfig";
import { useAuth } from "@/components/providers/AuthProvider";
import { normalizeTimestamp } from "@/lib/firestore-utils";

/** 마지막 클라우드 백업 시각을 기록하는 문서(users/{uid}/meta/activity)의 경로 조각. */
export const ACTIVITY_DOC_PATH = ["meta", "activity"] as const;

/** 마지막 클라우드 백업 시각(ISO). 아직 없거나 로그아웃 상태면 null. */
export function useLastBackupAt(): string | null {
  const { user } = useAuth();
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      // 로그아웃(외부 시스템 상태)에 맞춰 값을 비운다 — 의도된 동기 setState
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLastBackupAt(null);
      return;
    }
    const ref = doc(db, "users", user.uid, ...ACTIVITY_DOC_PATH);
    return onSnapshot(
      ref,
      (snap) => {
        const raw = snap.exists() ? (snap.data() as { lastBackupAt?: unknown }) : null;
        setLastBackupAt(raw?.lastBackupAt ? normalizeTimestamp(raw.lastBackupAt) : null);
      },
      // 표시용 보조 정보라 실패해도 조용히 넘어간다(대시보드는 다른 문서 시각으로 계속 동작).
      () => setLastBackupAt(null)
    );
  }, [user]);

  return lastBackupAt;
}
