"use client";

import { CircleCheckIcon, OctagonXIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";

export type Notice = { tone: "success" | "error"; message: string };

type Props = {
  notice: Notice | null;
  onClose: () => void;
};

/** 화면 중앙에 뜨는 결과 알림 모달. 토스트보다 눈에 잘 띄어야 하는 동작(클라우드 백업/복원)에 사용. */
export function NoticeDialog({ notice, onClose }: Props) {
  const isError = notice?.tone === "error";
  return (
    <Dialog open={notice !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xs">
        <div className="flex flex-col items-center gap-3 pt-2 text-center">
          {isError ? (
            <OctagonXIcon className="size-10 text-destructive" aria-hidden />
          ) : (
            <CircleCheckIcon className="size-10 text-primary" aria-hidden />
          )}
          <DialogTitle>{isError ? "오류" : "완료"}</DialogTitle>
          <DialogDescription className="text-sm text-foreground">{notice?.message}</DialogDescription>
        </div>
        <DialogFooter>
          <Button autoFocus onClick={onClose}>
            확인
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
