import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { Playfair_Display } from "next/font/google";
import { slugifyHeading, type BlogPost } from "@/lib/blog-data";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
});

function getTextFromNode(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const children = (node as { children?: Array<{ text?: string }> }).children;
  if (!Array.isArray(children)) return "";
  return children.map((c) => c.text ?? "").join("");
}

const portableTextComponents: PortableTextComponents = {
  block: {
    h2: ({ children, value }) => {
      const id = slugifyHeading(getTextFromNode(value)) || value?._key || "section";
      return (
        <h2
          id={id}
          className={`${playfair.className} pt-6 text-2xl text-foreground font-bold tracking-tight scroll-mt-24`}
        >
          {children}
        </h2>
      );
    },
    h3: ({ children }) => (
      <h3 className="pt-4 text-lg font-semibold text-foreground tracking-tight">
        {children}
      </h3>
    ),
    normal: ({ children }) => (
      <p className="text-sm sm:text-base text-foreground/90 leading-relaxed font-normal">
        {children}
      </p>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-2 border-accent/60 pl-4 italic text-sm sm:text-base text-muted-foreground">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc list-inside space-y-2 text-sm sm:text-base text-foreground/90 leading-relaxed">
        {children}
      </ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal list-inside space-y-2 text-sm sm:text-base text-foreground/90 leading-relaxed">
        {children}
      </ol>
    ),
  },
  marks: {
    code: ({ children }) => (
      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
        {children}
      </code>
    ),
    link: ({ children, value }) => (
      <a
        href={value?.href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-foreground underline underline-offset-4 decoration-border hover:text-accent hover:decoration-accent transition-colors"
      >
        {children}
      </a>
    ),
  },
  types: {
    codeOrFlow: ({
      value,
    }: {
      value?: { code?: string; diagramCaption?: string };
    }) => {
      if (!value?.code) return null;
      return (
        <div className="my-6 rounded-xl border border-border bg-muted/40 p-6 overflow-x-auto space-y-3 transition-colors">
          <pre className="text-xs font-mono text-foreground leading-relaxed">
            {value.code}
          </pre>
          {value.diagramCaption && (
            <p className="text-xs text-muted-foreground font-mono pt-2 border-t border-border">
              {value.diagramCaption}
            </p>
          )}
        </div>
      );
    },
  },
};

export function BlogBodyRenderer({ post }: { post: BlogPost }) {
  if (post.body && post.body.length > 0) {
    return (
      <div className="space-y-5">
        <PortableText
          value={post.body as never}
          components={portableTextComponents}
        />
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {(post.sections ?? []).map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="space-y-5 scroll-mt-24"
        >
          <h2
            className={`${playfair.className} text-2xl text-foreground font-bold tracking-tight`}
          >
            {section.heading}
          </h2>

          {section.paragraphs.map((para, i) => (
            <p
              key={i}
              className="text-sm sm:text-base text-foreground/90 leading-relaxed font-normal"
            >
              {para}
            </p>
          ))}

          {section.codeOrFlow && (
            <div className="my-6 rounded-xl border border-border bg-muted/40 p-6 overflow-x-auto space-y-3 transition-colors">
              <pre className="text-xs font-mono text-foreground leading-relaxed">
                {section.codeOrFlow}
              </pre>
              {section.diagramCaption && (
                <p className="text-xs text-muted-foreground font-mono pt-2 border-t border-border">
                  {section.diagramCaption}
                </p>
              )}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
