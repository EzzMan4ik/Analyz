import SubTabs from "@/components/sub-tabs";

const TABS = [
  { href: "/cs2", label: "Матч FACEIT", icon: "i-target" },
  { href: "/cs2/demo", label: "Разбор демки", icon: "i-crosshair" },
  { href: "/cs2/history", label: "История", icon: "i-clock" },
  { href: "/cs2/stats", label: "Моя статистика", icon: "i-user" },
];

export default function Cs2Layout({ children }) {
  return (
    <>
      <SubTabs tabs={TABS} />
      {children}
    </>
  );
}
