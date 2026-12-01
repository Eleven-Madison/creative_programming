import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text>Hi 我是gyttiiiiii!</Text>
      <Text>Hi Monkeys!!</Text>
      <Text>Hello from Edith-612</Text>
      <Text>Hello from Madison</Text>
      <Text>Hi!Hi!Hi!</Text>
      <Text>我肚子好痛</Text>
      <Text>I think I have right to push everything to the main</Text> main
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff8dd',
    backgroundColor: '#c8efff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
