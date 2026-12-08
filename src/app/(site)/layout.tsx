import { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ThemeProvider } from "@/components/theme-provider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { getSearchIndex } from "@/sanity/lib/queries";

async function NavbarWithSearch() {
  const { projects, posts } = await getSearchIndex();
  return <Navbar projects={projects} posts={posts} />;
}

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-[#0d0d0d] dark:text-zinc-300 antialiased selection:bg-zinc-200 dark:selection:bg-zinc-800 flex flex-col transition-colors duration-300">
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        disableTransitionOnChange
        enableSystem
      >
        <SmoothScrollProvider>
          <Suspense fallback={<Navbar />}>
            <NavbarWithSearch />
          </Suspense>
          <main className="flex-1 w-full">{children}</main>
          <Footer />
        </SmoothScrollProvider>
      </ThemeProvider>
    </div>
  );
}
