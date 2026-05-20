import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LLM Eval | Benchmark Local Models",
  description: "A professional tool to evaluate and compare locally running Ollama models.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased">
      <body className={cn(inter.className, "min-h-screen bg-background text-foreground")}>
        <div className="relative flex min-h-screen flex-col">
          <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-14 items-center px-4 md:px-8">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-xl tracking-tight">ollama<span className="text-primary">metric</span></span>
              </div>
            </div>
          </header>
          <main className="flex-1 container mx-auto px-4 py-8 md:px-8 max-w-7xl">
            {children}
          </main>
          <footer className="border-t py-6 md:py-0">
            <div className="container flex flex-col items-center justify-between gap-4 md:h-16 md:flex-row px-4 md:px-8">
              <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                Built for local LLM benchmarking. Powered by Ollama.
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
