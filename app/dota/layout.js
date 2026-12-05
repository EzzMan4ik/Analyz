import SubTabs from "@/components/sub-tabs";

const TABS = [
  { href: "/dota", label: "Анализ матча", icon: "i-swords" },
  { href: "/dota/history", label: "История", icon: "i-clock" },
  { href: "/dota/tierlist", label: "Тир-лист героев", icon: "i-list" },
  { href: "/dota/stats", label: "Моя статистика", icon: "i-user" },
];

export default function DotaLayout({ children }) {
  return (
    <>
      <SubTabs tabs={TABS} />
      {children}
    </>
  );
}
