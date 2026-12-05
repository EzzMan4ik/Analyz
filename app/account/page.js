import ComingSoon from "@/components/coming-soon";
export const metadata = { title: "Кабинет" };
export default function Page() {
  return <ComingSoon title="Личный кабинет" stage={4}>Ваш тариф, лимит анализов на сегодня, история и прогресс.</ComingSoon>;
}
