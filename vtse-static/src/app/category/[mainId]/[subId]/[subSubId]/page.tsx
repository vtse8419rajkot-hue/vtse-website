import SubSubCategoryClient from "./SubSubCategoryClient";
export function generateStaticParams() {
  return [{ mainId: "__any__", subId: "__any__", subSubId: "__any__" }];
}
export default function Page() {
  return <SubSubCategoryClient />;
}
