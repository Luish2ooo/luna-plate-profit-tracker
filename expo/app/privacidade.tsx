import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";

const SECTIONS = [
  ["O que guardamos", "Seu e-mail e senha para entrar, e o que a equipe registra: pratos, preços, custos, vendas e itens em falta no estoque."],
  ["Para que usamos", "Somente para o funcionamento do caixa, do estoque e do controle de lucro do restaurante Luna Refeição. Não há anúncios nem rastreamento."],
  ["Quem vê", "O dono vê tudo. Funcionários aprovados veem os pratos, o estoque e as próprias vendas, nunca os custos nem o lucro."],
  ["Como apagar", "Em Conta, toque em Excluir minha conta. Se o dono excluir a conta, todos os dados do restaurante são apagados."],
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <Sheet title="Privacidade">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 24 }}>
        {SECTIONS.map(([title, body]) => (
          <View key={title} className="gap-inline">
            <Text className="text-[17px] font-bold">{title}</Text>
            <Text className="text-[17px] leading-[24px]">{body}</Text>
          </View>
        ))}
      </ScrollView>
    </Sheet>
  );
}
