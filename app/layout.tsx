import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SHL HRM",
    template: "%s | SHL HRM",
  },
  description: "Human Resource Management for Social House Learning",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#f7f8fa] text-[#252833]">{children}</body>
    </html>
  );
}
