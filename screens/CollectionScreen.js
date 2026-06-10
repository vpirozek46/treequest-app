import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView, Image, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import api from '../lib/api';

const { width } = Dimensions.get('window');
const CARD_SIZE = (width - 48) / 2;

const LEVEL_SECTIONS = [
  { key: 'Mythic', label: '✨ Mythic', color: '#6B46C1', bg: '#F3E8FF' },
  { key: 'Legendary', label: '⚔️ Legendary', color: '#C05621', bg: '#FFF3E0' },
  { key: 'Ancient', label: '🏛️ Ancient', color: '#B5840A', bg: '#FEF3C7' },
  { key: 'Grown', label: '🌳 Grown', color: '#2D6A4F', bg: '#D8F3DC' },
  { key: 'Sapling', label: '🌱 Sapling', color: '#2D6A4F', bg: '#D8F3DC' },
];

export default function CollectionScreen({ route, navigation }) {
  const { userId } = route.params;
  const [trees, setTrees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortMode, setSortMode] = useState('power'); // 'power' nebo 'level'

  useEffect(() => {
    const fetchTrees = async () => {
      try {
        const { data } = await api.get(`/trees?user_id=${userId}`);
        setTrees(data || []);
      } catch (err) {
        console.log('Collection error:', err);
      }
      setLoading(false);
    };
    fetchTrees();
  }, [userId]);

  const TreeCard = ({ tree }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('TreeDetail', { treeId: tree.id })}
    >
      {tree.photo_url
        ? <Image source={{ uri: tree.photo_url }} style={styles.cardImg} />
        : <View style={[styles.cardImg, { backgroundColor: '#D8F3DC', alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 32 }}>🌳</Text>
          </View>
      }
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>{tree.title}</Text>
        <Text style={styles.cardSpecies} numberOfLines={1}>{tree.species}</Text>
        <View style={styles.cardStats}>
          <Text style={styles.cardStat}>⚡ {tree.power_score}</Text>
          <Text style={styles.cardStat}>💧 {tree.water_count || 0}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const sortedByPower = [...trees].sort((a, b) => (b.power_score || 0) - (a.power_score || 0));

  const byLevel = LEVEL_SECTIONS.map(section => ({
    ...section,
    trees: trees.filter(t => t.level === section.key),
  })).filter(s => s.trees.length > 0);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Zpět</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🌳 Moje kolekce</Text>
        <Text style={styles.headerCount}>{trees.length} stromů</Text>
      </View>

      {/* Přepínač */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, sortMode === 'power' && styles.toggleBtnActive]}
          onPress={() => setSortMode('power')}
        >
          <Text style={[styles.toggleText, sortMode === 'power' && styles.toggleTextActive]}>⚡ Podle síly</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, sortMode === 'level' && styles.toggleBtnActive]}
          onPress={() => setSortMode('level')}
        >
          <Text style={[styles.toggleText, sortMode === 'level' && styles.toggleTextActive]}>🏆 Podle levelu</Text>
        </TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator style={{ margin: 40 }} color="#2D6A4F" /> : (
        sortMode === 'power' ? (
          <FlatList
            data={sortedByPower}
            keyExtractor={t => t.id}
            numColumns={2}
            contentContainerStyle={styles.grid}
            renderItem={({ item }) => <TreeCard tree={item} />}
            ListEmptyComponent={<Text style={styles.emptyText}>Zatím žádné stromy 🌱</Text>}
          />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            {byLevel.map(section => (
              <View key={section.key} style={styles.section}>
                <View style={[styles.sectionHeader, { backgroundColor: section.bg }]}>
                  <Text style={[styles.sectionLabel, { color: section.color }]}>{section.label}</Text>
                  <Text style={[styles.sectionCount, { color: section.color }]}>{section.trees.length}</Text>
                </View>
                <View style={styles.grid}>
                  {section.trees.map((tree, i) => (
                    <TreeCard key={tree.id} tree={tree} />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        )
      )}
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
  toggleRow: { flexDirection: 'row', margin: 16, gap: 10 },
  toggleBtn: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: '#fff',
    alignItems: 'center', borderWidth: 1.5, borderColor: '#E8E8F0' },
  toggleBtnActive: { backgroundColor: '#2D6A4F', borderColor: '#2D6A4F' },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#8888AA' },
  toggleTextActive: { color: '#fff' },
  grid: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  card: { width: CARD_SIZE, backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E8E8F0', marginRight: 8 },
  cardImg: { width: '100%', height: 120 },
  cardBody: { padding: 10 },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#1A1A2E' },
  cardSpecies: { fontSize: 11, color: '#8888AA', marginTop: 2 },
  cardStats: { flexDirection: 'row', gap: 8, marginTop: 6 },
  cardStat: { fontSize: 11, color: '#2D6A4F', fontWeight: '600' },
  emptyText: { textAlign: 'center', color: '#8888AA', fontSize: 15, marginTop: 40 },
  section: { marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10 },
  sectionLabel: { fontSize: 15, fontWeight: '800' },
  sectionCount: { fontSize: 13, fontWeight: '600' },
});