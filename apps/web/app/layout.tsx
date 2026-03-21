import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "盛岡イベント情報",
  description: "盛岡市公式サイトのイベント情報をまとめて確認できます",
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
      <body className="bg-white text-gray-900 min-h-screen flex flex-col">
        {/* Header */}
        <header className="bg-[#2D6A4F]">
          <div className="max-w-7xl mx-auto px-8 h-14 flex items-center justify-center">
            <a
              href="/"
              className="text-sm font-bold text-white tracking-[0.25em] uppercase hover:text-white/80 transition-colors"
            >
              盛岡イベント情報
            </a>
          </div>
        </header>

        {/* Main */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-8 py-10">
          {children}
        </main>

        {/* Footer */}
        <footer className="bg-[#163529] text-white mt-auto">
          <div className="max-w-7xl mx-auto px-8 py-12 grid grid-cols-2 sm:grid-cols-4 gap-10">
            <div>
              <p className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-4">
                メニュー
              </p>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li>
                  <a href="/" className="hover:text-white transition-colors">
                    トップ →
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-4">
                情報源
              </p>
              <ul className="space-y-2.5 text-sm text-white/70">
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
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-4">
                について
              </p>
              <p className="text-sm text-white/50 leading-relaxed">
                盛岡市公式ウェブサイトの<br />イベント情報を集約しています
              </p>
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="max-w-7xl mx-auto px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-1 text-[11px] text-white/30">
              <span>出典：盛岡市公式ウェブサイト</span>
              <span>毎日午前7時頃に自動更新</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
