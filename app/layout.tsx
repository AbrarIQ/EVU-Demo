import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EVU Ventures — Team Hub",
  description:
    "Attendance, contributions, kanban board, and analytics for EVU Ventures.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
