// The phone a mobile screen is shown in on its preview page: a bezel, a
// status bar and the home bar, on a black stage. Preview only; the screens
// themselves are React Native and know nothing about it.

import * as React from "react"

export function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-black sm:py-6">
      <div className="relative flex h-[844px] w-full max-w-[390px] flex-col overflow-hidden rounded-[52px] border-[9px] border-[#1d1d21] bg-background font-sans text-foreground shadow-[0_0_0_1px_#34343a]">
        <div className="relative flex h-[50px] shrink-0 items-end justify-between px-8 pb-2" aria-hidden="true">
          <span className="text-[15px] font-semibold tracking-tight text-foreground">9:41</span>
          <span className="absolute left-1/2 top-[10px] h-[30px] w-[108px] -translate-x-1/2 rounded-full bg-black" />
          <svg viewBox="0 0 66 14" width="66" height="14" className="text-foreground" fill="currentColor">
            <rect x="0" y="9" width="3" height="4" rx="1" /><rect x="5" y="6.5" width="3" height="6.5" rx="1" /><rect x="10" y="3.5" width="3" height="9.5" rx="1" /><rect x="15" y="1" width="3" height="12" rx="1" />
            <path d="M31 3.2c2.3 0 4.3.9 5.8 2.3l-1.2 1.3A6.6 6.6 0 0 0 31 5c-1.8 0-3.4.7-4.6 1.8l-1.2-1.3A8.4 8.4 0 0 1 31 3.2zm0 3.6c1.3 0 2.5.5 3.4 1.3l-1.3 1.4a3.1 3.1 0 0 0-4.2 0l-1.3-1.4c.9-.8 2.1-1.3 3.4-1.3zm0 3.5c.5 0 1 .2 1.3.6L31 12.4l-1.3-1.5c.3-.4.8-.6 1.3-.6z" />
            <rect x="42.5" y="1.5" width="20" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".45" /><rect x="44" y="3" width="17" height="8" rx="1.8" /><rect x="63.5" y="5" width="1.8" height="4" rx=".9" opacity=".45" />
          </svg>
        </div>
        <div className="rn-view min-h-0 flex-1">{children}</div>
        <div className="flex h-[26px] shrink-0 items-center justify-center" aria-hidden="true">
          <span className="h-[5px] w-[134px] rounded-full bg-foreground opacity-80" />
        </div>
      </div>
    </div>
  )
}
