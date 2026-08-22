import BlogDetailClient from "./BlogDetailClient";

export function generateStaticParams() {
  return [{ id: "__any__" }];
}

export default function Page() {
  return <BlogDetailClient />;
}
