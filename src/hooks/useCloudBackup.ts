"use client";

import { useState } from "react";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { ACTIVITY_DOC_PATH } from "@/hooks/useLastBackupAt";
import type { Notice } from "@/components/shared/NoticeDialog";
import { db } from "@/lib/firebaseConfig";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  MSG_BACKUP_FAILED,
  MSG_RESTORE_FAILED,
  MSG_RESTORE_LOOKUP_FAILED,
  runSafely,
} from "@/lib/runSafely";

/** Firestore `users/{uid}/backups` 컬렉션에 대한 백업/복원 흐름을 캡슐화. */
export function useCloudBackup<T extends object>(
  collectionPrefix: string,
  isValid: (v: unknown) => v is T,
  save: (next: T) => Promise<void>
) {
  const { user } = useAuth();
  const [pendingRestore, setPendingRestore] = useState<{ id: string; data: T } | null>(null);
  // 백업/복원 결과는 토스트 대신 화면 중앙 모달로 알린다.
  // 백업은 실행 전에 확인(1단계)을 받고, 끝나면 완료 모달(2단계)로 알린다.
  const [backupConfirmOpen, setBackupConfirmOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const notifySuccess = (message: string) => setNotice({ tone: "success", message });
  const notifyError = (message: string) => setNotice({ tone: "error", message });

  function requestBackup() {
    if (!user) return;
    setBackupConfirmOpen(true);
  }

  function cancelBackup() {
    setBackupConfirmOpen(false);
  }

  /** 확인 후 실행. data는 확인을 누른 시점의 최신 데이터를 넘긴다. */
  async function confirmBackup(data: T) {
    setBackupConfirmOpen(false);
    await backup(data);
  }

  async function backup(data: T) {
    if (!user) return;
    await runSafely(async () => {
      const backupId = `${collectionPrefix}-backup-${new Date().toISOString()}`;
      await setDoc(doc(db, "users", user.uid, "backups", backupId), data);
      // 대시보드 "마지막 업데이트"에 반영할 백업 시각. 보조 기록이라 실패해도 백업 성공은 유지한다.
      try {
        await setDoc(doc(db, "users", user.uid, ...ACTIVITY_DOC_PATH), {
          lastBackupAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error("마지막 백업 시각 기록 실패", error);
      }
      notifySuccess("클라우드에 백업되었습니다");
    }, MSG_BACKUP_FAILED, notifyError);
  }

  async function requestRestore() {
    if (!user) return;
    await runSafely(async () => {
      const snap = await getDocs(collection(db, "users", user.uid, "backups"));
      const backups = snap.docs
        .filter((d) => d.id.startsWith(`${collectionPrefix}-backup-`))
        .sort((a, b) => (a.id < b.id ? 1 : -1));
      if (backups.length === 0) {
        notifyError("복원할 백업이 없습니다");
        return;
      }
      const latest = backups[0];
      const latestData = latest.data();
      if (!isValid(latestData)) {
        notifyError("백업 데이터 형식이 올바르지 않습니다");
        return;
      }
      setPendingRestore({ id: latest.id, data: latestData });
    }, MSG_RESTORE_LOOKUP_FAILED, notifyError);
  }

  async function confirmRestore() {
    if (!pendingRestore) return;
    // 실패하면 확인 대기를 유지해 사용자가 다시 시도할 수 있게 한다.
    await runSafely(async () => {
      await save(pendingRestore.data);
      setPendingRestore(null);
      notifySuccess("복원되었습니다");
    }, MSG_RESTORE_FAILED, notifyError);
  }

  function cancelRestore() {
    setPendingRestore(null);
  }

  function dismissNotice() {
    setNotice(null);
  }

  return {
    pendingRestore,
    backupConfirmOpen,
    requestBackup,
    cancelBackup,
    confirmBackup,
    notice,
    dismissNotice,
    requestRestore,
    confirmRestore,
    cancelRestore,
  };
}
