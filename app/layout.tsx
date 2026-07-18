import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { AppProvider } from "../context/AppContext";
import { AuthSessionProvider } from "../components/providers/AuthSessionProvider";
import { NgrokFetchPatch } from "../components/providers/NgrokFetchPatch";
import ToastContainer from "../components/ToastContainer";
import { BRAND_NAME } from "../lib/config";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} - Smart Retail Brokerage & Recommendations`,
  description: "Discover future investment opportunities with personalized recommendations. Built for first-time and intermediate Indian investors.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

const themeInitScript = `
(function(){
  try {
    var t = localStorage.getItem('ib-theme');
    if (t === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
  try {
    var h = location.hostname || '';
    if (h.indexOf('ngrok') === -1) return;
    var orig = window.fetch.bind(window);
    window.fetch = function(input, init) {
      init = init || {};
      var headers = new Headers(init.headers || {});
      if (!headers.has('ngrok-skip-browser-warning')) {
        headers.set('ngrok-skip-browser-warning', 'true');
      }
      return orig(input, Object.assign({}, init, { headers: headers }));
    };
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${sora.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        <AuthSessionProvider>
          <NgrokFetchPatch />
          <AppProvider>
            <div className="mesh-bg" />
            <div className="relative z-10 flex-1 flex flex-col">
              {children}
            </div>
            <ToastContainer />
          </AppProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
