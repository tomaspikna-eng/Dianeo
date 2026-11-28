import React from 'react';
import { ScrollView } from 'react-native';
import { C } from '../theme';
import { T, Card, Icon } from '../ui';

export default function ShoppingScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 12, gap: 12 }}>
      <Card style={{ gap: 10, alignItems: 'flex-start' }}>
        <Icon name="cart-outline" size={30} color={C.teal} />
        <T size={20} weight="700">Nákup pripravujeme</T>
        <T color={C.soft}>
          Inteligentný nákupný košík podľa tvojich cieľov a stravovania, s návrhmi vhodnejších alternatív a odškrtávaním položiek, pribudne v ďalšej verzii.
        </T>
      </Card>
    </ScrollView>
  );
}
