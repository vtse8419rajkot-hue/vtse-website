import SubCategoryClient from "./SubCategoryClient";
export function generateStaticParams() { return [{ mainId: "__any__", subId: "__any__" }]; }
export default function Page() { return <SubCategoryClient />; }
