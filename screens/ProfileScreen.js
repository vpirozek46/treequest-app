import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import useStore from '../store/useStore';

export default function ProfileScreen({ navigation }) {
  const user = useStore(state => state.user);
  const logout = useStore(state => state.logout);

  const handleLogout = () => {
    logout();
    navigation.replace('Login');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={{ fontSize: 36 }}>🧑</Text>
        </View>
        <Text style={styles.name}>{user?.user_metadata?.username || 'Lesní průzkumník'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Text style={styles.rank}>🌲 Lesní průzkumník</Text>
      </View>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Odhlásit se</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: '#FFFFFF', alignItems: 'center', padding: 24, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#D8F3DC',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 3, borderColor: '#52B788' },
  name: { fontSize: 22, fontWeight: '700', color: '#1A1A2E' },
  email: { fontSize: 13, color: '#8888AA', marginTop: 2 },
  rank: { fontSize: 14, color: '#2D6A4F', fontWeight: '600', marginTop: 6 },
  logoutBtn: { margin: 16, marginTop: 24, padding: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E8E8F0', alignItems: 'center' },
  logoutText: { fontSize: 15, color: '#8888AA', fontWeight: '500' },
});