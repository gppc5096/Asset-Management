import { screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";
import type { UserEvent } from "@testing-library/user-event";

/** 화면 중앙 알림 모달(NoticeDialog)이 해당 문구로 떠 있는지 확인하고 그 다이얼로그를 돌려준다. */
export async function findNotice(message: string): Promise<HTMLElement> {
  const text = await screen.findByText(message);
  const dialog = text.closest<HTMLElement>('[role="dialog"]');
  if (!dialog) throw new Error(`"${message}"는 모달 안에 표시되지 않았습니다`);
  return dialog;
}

/** 알림 모달의 "확인" 버튼으로 닫는다. */
export async function dismissNotice(user: UserEvent): Promise<void> {
  const ok = await screen.findByRole("button", { name: "확인" });
  await user.click(ok);
  await waitFor(() => expect(screen.queryByRole("button", { name: "확인" })).toBeNull());
}
