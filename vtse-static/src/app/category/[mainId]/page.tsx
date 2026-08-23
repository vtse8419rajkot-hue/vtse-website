import CategoryClient from "./CategoryClient";
export function generateStaticParams() { return [{ mainId: "__any__" }]; }
export default function Page() { return <CategoryClient />; }
