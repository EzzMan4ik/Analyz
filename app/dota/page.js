import ComingSoon from "@/components/coming-soon";
export const metadata = { title: "Dota 2" };
export default function Page() {
  return <ComingSoon title="Разбор матча Dota 2" stage={5}>Анализ по ссылке или номеру матча, тир-лист героев, про-статистика и история ваших разборов.</ComingSoon>;
}
