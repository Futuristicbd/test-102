import { MyList } from "@/components/MyList";
import { getT } from "@/lib/lang";

export default async function My() {
  const t = await getT();
  return (
    <main className="narrow">
      <h1>{t("আমার ক্যাম্পেইন", "My campaigns")}</h1>
      <MyList />
    </main>
  );
}
