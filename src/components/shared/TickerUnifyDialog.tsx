"use client";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type { TickerRename } from "@/lib/tickerMaster";

type Props = {
  /** null이면 닫힘. 바뀔 종목명 목록(미리보기). */
  renames: TickerRename[] | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** 표준 종목명으로 통일하기 전에 무엇이 몇 건 바뀌는지 보여 주는 확인창. */
export function TickerUnifyDialog({ renames, onCancel, onConfirm }: Props) {
  const total = renames?.reduce((sum, r) => sum + r.count, 0) ?? 0;
  return (
    <ConfirmDialog
      open={renames !== null}
      onOpenChange={(open) => !open && onCancel()}
      title="종목명 통일 확인"
      description={
        <span className="block space-y-2">
          <span className="block">아래 종목명을 표준 종목명으로 바꿉니다 (총 {total}건).</span>
          <span className="block max-h-48 space-y-1 overflow-y-auto rounded-md bg-muted/50 p-2 text-xs">
            {renames?.map((r) => (
              <span key={r.from} className="block">
                {r.from} → <strong>{r.to}</strong> ({r.count}건)
              </span>
            ))}
          </span>
        </span>
      }
      confirmLabel="통일"
      confirmVariant="default"
      onConfirm={onConfirm}
    />
  );
}
