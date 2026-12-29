import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Printer } from "lucide-react";

import { Receipt } from "@/components/receipt";
import { RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { receiptQuery } from "@/lib/queries";

export const Route = createFileRoute("/nota/$id")({
  head: () => ({
    meta: [
      { title: "Nota da venda · Luna Refeição" },
      { name: "description", content: "Nota da venda do Luna Refeição, pronta para imprimir em papel de 58 mm." },
      { property: "og:title", content: "Nota da venda · Luna Refeição" },
      { property: "og:description", content: "Nota da venda do Luna Refeição, pronta para imprimir em papel de 58 mm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context, params }) => {
    const receipt = await context.queryClient.ensureQueryData(receiptQuery(params.id));
    if (!receipt) throw notFound();
  },
  component: ReceiptPage,
  errorComponent: RouteError,
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">Esta venda não existe mais</h1>
      <p className="text-muted-foreground mt-2">Ela pode ter sido cancelada.</p>
      <Button asChild className="mt-6 h-11 px-6">
        <Link to="/vendas">Ver as vendas de hoje</Link>
      </Button>
    </div>
  ),
});

function ReceiptPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(receiptQuery(id));
  if (!data) return null;

  return (
    <main className="mx-auto max-w-md px-4 py-6 print:m-0 print:max-w-none print:p-0">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold">Nota da venda</h1>
        <p className="text-muted-foreground mt-1">Papel de 58 x 297 mm.</p>
        {data.business.cnpj ? null : (
          <p role="status" className="text-destructive mt-3">
            A nota está sem CNPJ. Preencha em Dados da nota.
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button className="h-12 font-bold" onClick={() => window.print()}>
            <Printer className="size-5" aria-hidden />
            Imprimir
          </Button>
          <Button asChild variant="outline" className="h-12">
            <Link to="/dados-da-nota">Dados da nota</Link>
          </Button>
        </div>
      </div>
      <div className="mt-6 flex justify-center print:mt-0 print:block">
        <Receipt data={data} className="shadow-lg print:shadow-none" />
      </div>
    </main>
  );
}
