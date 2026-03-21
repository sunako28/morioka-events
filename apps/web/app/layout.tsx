import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "盛岡イベント情報",
  description: "盛岡のイベントを、ひとつの場所で",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F7F7F5] text-[#1A1A18] min-h-screen flex flex-col">

        {/* ── ヒーローヘッダー ── */}
        <header
          className="relative overflow-hidden"
          style={{
            background: "linear-gradient(160deg, #2F6F73 0%, #245a5e 100%)",
          }}
        >
          {/* 右上の柔らかいグロー */}
          <div
            className="absolute top-0 right-0 w-96 h-96 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 65%)",
              transform: "translate(25%, -30%)",
            }}
          />

          {/* 岩手山シルエット（装飾） */}
          <svg
            className="absolute bottom-0 left-0 w-full pointer-events-none select-none"
            viewBox="0 0 1000 56"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M0,56 L0,48 L140,48 L320,32 L430,8 L500,4 L570,8 L660,26 L780,44 L1000,46 L1000,56 Z"
              fill="rgba(247,247,245,0.10)"
            />
            <path
              d="M0,56 L0,52 L200,52 L380,42 L470,22 L510,14 L550,20 L640,38 L820,50 L1000,50 L1000,56 Z"
              fill="rgba(247,247,245,0.06)"
            />
          </svg>

          {/* コンテンツ */}
          <div className="max-w-[1000px] mx-auto px-6 pt-10 pb-16 text-center relative">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/60 bg-white/10 rounded-full px-3 py-1.5 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse inline-block" />
              毎日自動更新
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-wide mb-3">
              盛岡イベント情報
            </h1>
            <p className="text-white/55 text-sm tracking-wide">
              盛岡のイベントを、ひとつの場所で
            </p>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-10">
          {children}
        </main>

        {/* ── Footer ── */}
        <footer className="bg-[#1e4a4d] text-white mt-auto">
          <div className="max-w-[1000px] mx-auto px-6 py-10 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <p className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-4">
                メニュー
              </p>
              <ul className="space-y-2 text-sm text-white/60">
                <li>
                  <a href="/" className="hover:text-white transition-colors">
                    トップ
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-4">
                情報源
              </p>
              <ul className="space-y-2 text-sm text-white/60">
                <li>
                  <a
                    href="https://www.city.morioka.iwate.jp/event_calendar.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    盛岡市公式サイト →
                  </a>
                </li>
                <li>
                  <a
                    href="https://fam-net.com/eventinfo/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    ファミリーネット岩手 →
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-white/40 uppercase tracking-widest mb-4">
                このサイトについて
              </p>
              <p className="text-sm text-white/40 leading-relaxed">
                盛岡市の公式ウェブサイトから<br />
                イベント情報を自動収集しています
              </p>
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="max-w-[1000px] mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-1 text-[11px] text-white/25">
              <span>出典：盛岡市公式ウェブサイト・ファミリーネット岩手</span>
              <span>毎日午前7時頃に自動更新</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
