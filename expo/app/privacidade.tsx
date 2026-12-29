import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/ui/Text";

const SECTIONS = [
  ["O que guardamos", "Somente o que é registrado no app: pratos, preços, custos, vendas, itens em falta no estoque e os dados do restaurante que saem na nota (nome, CNPJ, endereço e telefone). Nenhum nome de pessoa, e-mail ou senha."],
  ["Para que usamos", "Somente para o funcionamento do caixa, do estoque e do controle de lucro do restaurante Luna Refeição. Não há anúncios nem rastreamento."],
  ["Quem vê", "O app abre sem senha: quem tiver o app ou o endereço dele vê e pode alterar os pratos, as vendas, o estoque e o lucro."],
  ["Como apagar", "Cancele uma venda em Vendas de hoje, arquive um prato em Pratos e remova um item em Estoque."],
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
