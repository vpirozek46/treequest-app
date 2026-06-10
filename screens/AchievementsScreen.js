import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';

const ACHIEVEMENTS = [
  { id: 'first_tree', icon: '🌱', name: 'První výhonek', desc: 'Nasdílej první strom' },
  { id: 'five_trees', icon: '🌳', name: 'Lesník', desc: 'Nasdílej 5 stromů' },
  { id: 'twenty_trees', icon: '🏰', name: 'Strážce lesa', desc: 'Nasdílej 20 stromů' },
  { id: 'water_ten', icon: '💧', name: 'Zahrádkář', desc: 'Zalez 10x' },
  { id: 'water_hundred', icon: '🌊', name: 'Vodník', desc: 'Zalez 100x' },
  { id: 'vote_ten', icon: '⚡', name: 'Fanoušek', desc: 'Hlasuj 10x' },
  { id: 'legend', icon: '👑', name: 'Legenda', desc: 'Dosáhni level 100 stromu' },
  { id: 'explorer', icon: '🗺️', name: 'Průzkumník', desc: 'Přidej strom s lokací' },
  { id: 'fantasy', icon: '✨', name: 'Čaroděj', desc: 'Vygeneruj první fantasy obraz' },
  { id: 'streak', icon: '🔥', name: 'Na vlně', desc: '7 dní v řadě aktivní' },
];

export default function AchievementsScreen({ route, navigation }) {
  const { unlocked = [] } = route.params || {};

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Zpět</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏆 Achievementy</Text>
        <Text style={styles.headerCount}>{unlocked.length}/{ACHIEVEMENTS.length} odemčeno</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {ACHIEVEMENTS.map(a => {
          const isUnlocked = unlocked.includes(a.id);
          return (
            <View key={a.id} style={[styles.row, !isUnlocked && styles.rowLocked]}>
              <View style={[styles.iconBox, !isUnlocked && styles.iconBoxLocked]}>
                <Text style={styles.icon}>{isUnlocked ? a.icon : '🔒'}</Text>
              </View>
              <View style={styles.info}>
                <Text style={[styles.name, !isUnlocked && styles.nameLocked]}>{a.name}</Text>
                <Text style={styles.desc}>{a.desc}</Text>
              </View>
              {isUnlocked && <Text style={styles.check}>✅</Text>}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: '#fff', paddingTop: 60, paddingBottom: 16, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  backBtn: { marginBottom: 8 },
  backText: { fontSize: 15, color: '#2D6A4F', fontWeight: '600' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#1A1A2E' },
  headerCount: { fontSize: 13, color: '#8888AA', marginTop: 2 },
  list: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#E8E8F0', gap: 12 },
  rowLocked: { opacity: 0.5 },
  iconBox: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#D8F3DC',
    alignItems: 'center', justifyContent: 'center' },
  iconBoxLocked: { backgroundColor: '#E8E8F0' },
  icon: { fontSize: 26 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '800', color: '#1A1A2E' },
  nameLocked: { color: '#8888AA' },
  desc: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  check: { fontSize: 20 },
});