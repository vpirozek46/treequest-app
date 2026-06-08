import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import api from '../lib/api';
import useStore from '../store/useStore';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const setUser = useStore(state => state.setUser);

  const handleLogin = async () => {
    if (!email || !password) return Alert.alert('Chyba', 'Vyplň email a heslo');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setUser(data.user, data.token);
      navigation.replace('Main');
    } catch (err) {
      Alert.alert('Chyba', 'Špatný email nebo heslo');
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🌿 TreeQuest</Text>
      <Text style={styles.subtitle}>Najdi svůj Mythic strom</Text>

      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#8888AA"
        value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Heslo" placeholderTextColor="#8888AA"
        value={password} onChangeText={setPassword} secureTextEntry />

      <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
        <Text style={styles.btnText}>{loading ? 'Přihlašuji...' : 'Přihlásit se'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>Nemáš účet? Zaregistruj se</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA', justifyContent: 'center', padding: 24 },
  logo: { fontSize: 36, fontWeight: '900', color: '#2D6A4F', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#8888AA', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8E8F0', borderRadius: 12,
    padding: 14, fontSize: 16, color: '#1A1A2E', marginBottom: 12 },
  btn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  link: { color: '#2D6A4F', textAlign: 'center', marginTop: 20, fontSize: 15 },
});