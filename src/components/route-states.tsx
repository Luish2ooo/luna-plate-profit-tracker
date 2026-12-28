import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">Não foi possível carregar esta tela</h1>
      <p className="text-muted-foreground mt-2">Confira a internet e tente de novo.</p>
      <Button
        className="mt-6 h-11 px-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar de novo
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">Esta tela não existe</h1>
      <Button asChild className="mt-6 h-11 px-6">
        <Link to="/">Voltar ao caixa</Link>
      </Button>
    </div>
  );
}
