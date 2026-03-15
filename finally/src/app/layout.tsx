import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/features/design-system/components/theme-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "FinAlly - Your 24/7 Financial Advocate",
  description:
    "FinAlly helps you understand your financial health, detect bank misbehavior, and advocate for yourself -- powered by CFPB public data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
