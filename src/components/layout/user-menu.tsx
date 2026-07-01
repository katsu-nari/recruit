"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { LogOut, ChevronDown } from "lucide-react";
import { signOutAction } from "@/lib/actions/auth";
import { USER_ROLE_LABEL } from "@/types/labels";
import type { UserRole } from "@/types/database";

export function UserMenu({ fullName, role }: { fullName: string; role: UserRole }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-100">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {fullName.slice(0, 1)}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium leading-tight text-slate-800">{fullName}</p>
            <p className="text-[11px] leading-tight text-slate-400">{USER_ROLE_LABEL[role]}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              ログアウト
            </button>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
