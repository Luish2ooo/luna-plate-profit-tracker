import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidCnpj } from "@/lib/cnpj";
import { businessQuery, messageOf, settle } from "@/lib/queries";
import { saveBusinessFn } from "@/lib/store.functions";

export const Route = createFileRoute("/dados-da-nota")({
  head: () => ({
    meta: [
      { title: "Dados da nota · Luna Refeição" },
      { name: "description", content: "Nome, CNPJ, endereço e telefone que aparecem na nota do Luna Refeição." },
      { property: "og:title", content: "Dados da nota · Luna Refeição" },
      { property: "og:description", content: "Nome, CNPJ, endereço e telefone que aparecem na nota do Luna Refeição." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(businessQuery),
  component: BusinessData,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const FIELDS = [
  { key: "name", label: "Nome do restaurante", placeholder: "Luna Refeição", max: 60 },
  { key: "cnpj", label: "CNPJ", placeholder: "00.000.000/0000-00", max: 30 },
  { key: "address", label: "Endereço", placeholder: "Rua, número, bairro e cidade", max: 120 },
  { key: "phone", label: "Telefone", placeholder: "(00) 00000-0000", max: 30 },
  { key: "footer", label: "Mensagem no fim da nota", placeholder: "Obrigado pela preferência!", max: 80 },
] as const;

function BusinessData() {
  const queryClient = useQueryClient();
  const saveBusiness = useServerFn(saveBusinessFn);
  const { data } = useQuery({ ...businessQuery, initialData: Route.useLoaderData() });
  const [form, setForm] = useState(data);
  const [problem, setProblem] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => settle(saveBusiness({ data: form })),
    onSuccess: (saved) => {
      setForm(saved);
      queryClient.setQueryData(businessQuery.queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["receipt"] });
      toast("Dados da nota salvos");
    },
    onError: (e) => setProblem(messageOf(e)),
  });

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <h1 className="text-2xl font-bold">Dados da nota</h1>
      <p className="text-muted-foreground mt-1">É o que sai impresso no alto e no fim de cada nota.</p>
      <form
        className="mt-4 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) return setProblem("Escreva o nome do restaurante.");
          if (form.cnpj.trim() && !isValidCnpj(form.cnpj)) return setProblem("CNPJ incorreto. Confira os números.");
          setProblem(null);
          save.mutate();
        }}
      >
        {FIELDS.map((field) => (
          <label key={field.key} className="grid gap-1.5">
            <span className="font-semibold">{field.label}</span>
            <Input
              maxLength={field.max}
              placeholder={field.placeholder}
              value={form[field.key]}
              onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
              className="bg-card h-12"
            />
          </label>
        ))}
        {problem ? <p role="alert" className="text-destructive text-sm">{problem}</p> : null}
        <Button type="submit" className="h-14 text-[17px] font-bold" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : "Salvar dados"}
        </Button>
      </form>
    </main>
  );
}
