import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import api from '../lib/api';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username || !email || !password) return Alert.alert('Chyba', 'Vyplň všechna pole');
    if (password.length < 6) return Alert.alert('Chyba', 'Heslo musí mít alespoň 6 znaků');
    setLoading(true);
    try {
      await api.post('/auth/register', { username, email, password });
      Alert.alert('Hotovo!', 'Zkontroluj email a potvrď registraci.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') }
      ]);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Registrace selhala');
    }
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🌿 TreeQuest</Text>
      <Text style={styles.subtitle}>Vytvoř si účet</Text>

      <TextInput style={styles.input} placeholder="Uživatelské jméno" placeholderTextColor="#8888AA"
        value={username} onChangeText={setUsername} autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#8888AA"
        value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Heslo (min. 6 znaků)" placeholderTextColor="#8888AA"
        value={password} onChangeText={setPassword} secureTextEntry />

      <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
        <Text style={styles.btnText}>{loading ? 'Registruji...' : 'Zaregistrovat se'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Už máš účet? Přihlas se</Text>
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