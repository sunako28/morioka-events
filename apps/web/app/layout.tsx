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
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <header className="bg-white border-b border-gray-200">
          <div className="max-w-5xl mx-auto px-4 py-4">
            <a href="/" className="text-lg font-bold text-blue-700 hover:text-blue-800">
              盛岡イベント情報
            </a>
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
        <footer className="border-t border-gray-200 mt-16">
          <div className="max-w-5xl mx-auto px-4 py-6 text-sm text-gray-400 text-center">
            イベント情報の出典：盛岡市公式ウェブサイト
          </div>
        </footer>
      </body>
    </html>
  );
}
