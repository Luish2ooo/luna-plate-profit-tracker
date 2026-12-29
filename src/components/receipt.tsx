import { formatBRL } from "@/lib/money";

export type ReceiptData = {
  business: { name: string; cnpj: string; address: string; phone: string; footer: string };
  sale: {
    number: number;
    createdAt: string;
    totalCents: number;
    receivedCents: number;
    items: { name: string; quantity: number; unitPriceCents: number }[];
  };
};

const plain = (cents: number) => formatBRL(cents).replace("R$ ", "");
const Rule = () => <div className="my-2 border-t border-dashed border-black" />;
const Row = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={`flex justify-between gap-2 ${strong ? "text-[15px] font-bold" : ""}`}>
    <span>{label}</span>
    <span className="tabular-nums">{value}</span>
  </div>
);

/** The printed receipt, 58 mm wide. */
export function Receipt({ data, className = "" }: { data: ReceiptData; className?: string }) {
  const { business, sale } = data;
  // The restaurant's clock, so the server and the browser print the same time.
  const when = new Date(sale.createdAt).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <article aria-label="Nota da venda" className={`receipt ${className}`}>
      <header className="text-center">
        <p className="text-[16px] leading-tight font-bold uppercase">{business.name}</p>
        {business.cnpj ? <p className="mt-1">CNPJ {business.cnpj}</p> : null}
        {business.address ? <p>{business.address}</p> : null}
        {business.phone ? <p>Tel. {business.phone}</p> : null}
      </header>
      <div className="my-2 border-t-4 border-double border-black" />
      <p className="text-center font-bold">COMPROVANTE DE VENDA</p>
      <div className="flex justify-between gap-2">
        <span>Nº {String(sale.number).padStart(6, "0")}</span>
        <span suppressHydrationWarning>{when}</span>
      </div>
      <Rule />
      <ul>
        {sale.items.map((item, index) => (
          <li key={index} className="mb-1">
            <p className="font-bold break-words">{item.name}</p>
            <Row
              label={`${item.quantity} x ${plain(item.unitPriceCents)}`}
              value={plain(item.quantity * item.unitPriceCents)}
            />
          </li>
        ))}
      </ul>
      <Rule />
      <Row label="TOTAL" value={formatBRL(sale.totalCents)} strong />
      <Row label="Recebido" value={formatBRL(sale.receivedCents)} />
      <Row label="Troco" value={formatBRL(sale.receivedCents - sale.totalCents)} />
      <div className="my-2 border-t-4 border-double border-black" />
      <footer className="text-center">
        {business.footer ? <p className="font-bold">{business.footer}</p> : null}
        <p className="mt-1 text-[9px]">Documento sem valor fiscal</p>
      </footer>
    </article>
  );
}
