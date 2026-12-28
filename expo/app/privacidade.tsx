import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";

const SECTIONS = [
  ["O que guardamos", "O nome de cada pessoa da equipe, a senha do dono e os códigos dos funcionários (guardados embaralhados), e o que a equipe registra: pratos, preços, custos, vendas e itens em falta no estoque."],
  ["Para que usamos", "Somente para o funcionamento do caixa, do estoque e do controle de lucro do restaurante Luna Refeição. Não há anúncios nem rastreamento."],
  ["Quem vê", "O dono vê tudo. Funcionários veem os pratos, o estoque e as próprias vendas, nunca os custos nem o lucro."],
  ["Como apagar", "O dono remove um funcionário em Conta. Em Conta, Apagar tudo do restaurante apaga todos os dados e o acesso da equipe."],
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
