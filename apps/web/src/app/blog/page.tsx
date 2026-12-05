import fs from "fs";
import path from "path";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";

interface BlogPostMeta {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  body: string;
}

function loadBlogPosts(): BlogPostMeta[] {
  const dir = path.join(process.cwd(), "content", "blog");
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  return files
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      return JSON.parse(raw) as BlogPostMeta;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export default function BlogPage() {
  const posts = loadBlogPosts();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Cẩm nang Tôm Thẻ Khô Vĩnh Thuận
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-muted)]">
          Chia sẻ cách bảo quản tôm khô không chất bảo quản, cách chọn độ khô làm quà Tết và các món ngon cơm nhà từ kênh Nhà bên ăn gì ta?.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {posts.map((post) => (
          <article
            key={post.slug}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <span className="font-mono-num text-xs text-[var(--botanical)] font-bold">
                {post.date}
              </span>
              <h2 className="text-xl font-bold text-[var(--ink)] leading-snug">
                {post.title}
              </h2>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                {post.excerpt}
              </p>
              <p className="text-sm text-[var(--ink)]/90 leading-relaxed pt-2 border-t border-[var(--border)]">
                {post.body}
              </p>
            </div>
            <div>
              <Link
                href="/dat-hang"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)] hover:underline"
              >
                Trải nghiệm hộp 500g kèm gói ăn thử
                <ArrowRight size={14} weight="bold" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
