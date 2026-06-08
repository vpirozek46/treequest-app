import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Image } from 'react-native';
import api from '../lib/api';
import useStore from '../store/useStore';

const LEVELS = {
  Sapling: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌱' },
  Grown: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌳' },
  Ancient: { color: '#B5840A', bg: '#FEF3C7', emoji: '🏛️' },
  Legendary: { color: '#C05621', bg: '#FFF3E0', emoji: '⚔️' },
  Mythic: { color: '#6B46C1', bg: '#F3E8FF', emoji: '✨' },
};

export default function HomeScreen({ navigation }) {
  const [trees, setTrees] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const user = useStore(state => state.user);

  const fetchTrees = async () => {
    try {
      const { data } = await api.get('/trees');
      setTrees(data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => { fetchTrees(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrees();
    setRefreshing(false);
  };

  const handleVote = async (treeId) => {
    try {
      await api.post('/votes/vote', { user_id: user?.id, tree_id: treeId });
      fetchTrees();
    } catch (err) {
      console.log(err);
    }
  };

  const renderTree = ({ item }) => {
    const lv = LEVELS[item.level] || LEVELS.Sapling;
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('TreeDetail', { treeId: item.id })}>
        {item.photo_url ? (
          <Image source={{ uri: item.photo_url }} style={styles.cardImg} />
        ) : (
          <View style={styles.cardImgPlaceholder}>
            <Text style={{ fontSize: 60 }}>{lv.emoji}</Text>
          </View>
        )}
        <View style={styles.cardBody}>
          <View style={styles.cardMeta}>
            <Text style={styles.cardUser}>@{item.profiles?.username || 'unknown'}</Text>
            <Text style={styles.cardLoc}>📍 {item.location_name || 'neznámé místo'}</Text>
          </View>
          <View style={[styles.chip, { backgroundColor: lv.bg }]}>
            <Text style={[styles.chipText, { color: lv.color }]}>{lv.emoji} {item.level} · Síla {item.power_score}/100</Text>
          </View>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardDesc} numberOfLines={3}>{item.description}</Text>
          <View style={styles.cardFooter}>
            <TouchableOpacity style={styles.voteBtn} onPress={() => handleVote(item.id)}>
              <Text style={styles.voteBtnText}>⚡ {item.votes_count || 0}</Text>
            </TouchableOpacity>
            <View style={styles.powerBar}>
              <View style={[styles.powerFill, { width: `${item.power_score}%` }]} />
            </View>
            <Text style={styles.powerPct}>{item.power_score}%</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🌿 TreeQuest</Text>
      </View>
      <FlatList
        data={trees}
        keyExtractor={item => item.id}
        renderItem={renderTree}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2D6A4F" />}
        ListEmptyComponent={<Text style={styles.empty}>Zatím žádné stromy 🌱{'\n'}Buď první!</Text>}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: '#FFFFFF', padding: 16, paddingTop: 50, borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  logo: { fontSize: 22, fontWeight: '900', color: '#2D6A4F' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, marginHorizontal: 16, marginTop: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E8E8F0' },
  cardImg: { width: '100%', height: 200 },
  cardImgPlaceholder: { width: '100%', height: 200, backgroundColor: '#D8F3DC', alignItems: 'center', justifyContent: 'center' },
  cardBody: { padding: 14 },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardUser: { fontSize: 13, color: '#8888AA' },
  cardLoc: { fontSize: 12, color: '#8888AA' },
  chip: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 6 },
  chipText: { fontSize: 12, fontWeight: '600' },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#4A4A6A', lineHeight: 20, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#E8E8F0', paddingTop: 10 },
  voteBtn: { borderWidth: 1.5, borderColor: '#E8E8F0', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  voteBtnText: { fontSize: 14, fontWeight: '600', color: '#2D6A4F' },
  powerBar: { flex: 1, height: 5, backgroundColor: '#E8E8F0', borderRadius: 3, overflow: 'hidden' },
  powerFill: { height: '100%', backgroundColor: '#52B788', borderRadius: 3 },
  powerPct: { fontSize: 12, color: '#8888AA', fontWeight: '500' },
  empty: { textAlign: 'center', color: '#8888AA', marginTop: 60, fontSize: 16, lineHeight: 28 },
});