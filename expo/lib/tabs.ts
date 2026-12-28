// One list both tab bars draw, so the phones and the web view cannot drift.
export const tabs = [
  { name: "index", title: "Caixa", sf: { default: "banknote", selected: "banknote.fill" }, md: "payments", web: "payments", ownerOnly: false },
  { name: "estoque", title: "Estoque", sf: { default: "basket", selected: "basket.fill" }, md: "shopping_basket", web: "shopping_basket", ownerOnly: false },
  { name: "pratos", title: "Pratos", sf: { default: "fork.knife", selected: "fork.knife" }, md: "restaurant", web: "restaurant", ownerOnly: true },
  { name: "lucro", title: "Lucro", sf: { default: "chart.bar", selected: "chart.bar.fill" }, md: "bar_chart", web: "bar_chart", ownerOnly: true },
] as const;
