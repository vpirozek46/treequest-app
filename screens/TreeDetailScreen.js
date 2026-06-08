import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import api from '../lib/api';
import useStore from '../store/useStore';

const LEVELS = {
  Sapling: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌱' },
  Grown: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌳' },
  Ancient: { color: '#B5840A', bg: '#FEF3C7', emoji: '🏛️' },
  Legendary: { color: '#C05621', bg: '#FFF3E0', emoji: '⚔️' },
  Mythic: { color: '#6B46C1', bg: '#F3E8FF', emoji: '✨' },
};

export default function TreeDetailScreen({ route, navigation }) {
  const { treeId } = route.params;
  const [tree, setTree] = useState(null);
  const [loading, setLoading] = useState(true);
  const user = useStore(state => state.user);

  useEffect(() => {
    const fetchTree = async () => {
      try {
        const { data } = await api.get(`/trees/${treeId}`);
        setTree(data);
      } catch (err) {
        Alert.alert('Chyba', 'Strom nenalezen');
        navigation.goBack();
      }
      setLoading(false);
    };
    fetchTree();
  }, [treeId]);

  const handleVote = async () => {
    try {
      const { data } = await api.post('/votes/vote', { user_id: user?.id, tree_id: treeId });
      setTree(prev => ({ ...prev, power_score: data.power_score, level: data.level, votes_count: data.votes_count }));
      Alert.alert('⚡ Hlasováno!', `Síla stromu: ${data.power_score}/100`);
    } catch (err) {
      Alert.alert('Chyba', 'Už jsi hlasoval nebo nastala chyba');
    }
  };

  const handleWater = async () => {
    try {
      const { data } = await api.post('/votes/water', { user_id: user?.id, tree_id: treeId });
      setTree(prev => ({ ...prev, power_score: data.power_score, level: data.level, water_count: data.water_count }));
      Alert.alert('💧 Zalito!', `Síla stromu: ${data.power_score}/100`);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Nastala chyba');
    }
  };

  if (loading) return <View style={styles.center}><Text>Načítám...</Text></View>;
  if (!tree) return null;

  const lv = LEVELS[tree.level] || LEVELS.Sapling;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Zpět</Text>
      </TouchableOpacity>

      {tree.photo_url ? (
        <Image source={{ uri: tree.photo_url }} style={styles.img} />
      ) : (
        <View style={styles.imgPlaceholder}>
          <Text style={{ fontSize: 80 }}>{lv.emoji}</Text>
        </View>
      )}

      <View style={styles.body}>
        <View style={[styles.chip, { backgroundColor: lv.bg }]}>
          <Text style={[styles.chipText, { color: lv.color }]}>{lv.emoji} {tree.level} · Síla {tree.power_score}/100</Text>
        </View>

        <Text style={styles.title}>{tree.title}</Text>
        <Text style={styles.species}>{tree.species} · ~{tree.age_estimate}</Text>
        <Text style={styles.desc}>{tree.description}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>⚡ {tree.votes_count || 0}</Text>
            <Text style={styles.statLabel}>Hlasů</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>💧 {tree.water_count || 0}</Text>
            <Text style={styles.statLabel}>Zalití</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{tree.power_score}/100</Text>
            <Text style={styles.statLabel}>Síla</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.voteBtn} onPress={handleVote}>
          <Text style={styles.voteBtnText}>⚡ Hlasovat</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.waterBtn} onPress={handleWater}>
          <Text style={styles.waterBtnText}>💧 Zalít strom</Text>
        </TouchableOpacity>

        {tree.location_name && (
          <Text style={styles.location}>📍 {tree.location_name}</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backBtn: { position: 'absolute', top: 50, left: 16, zIndex: 10, backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  backText: { fontSize: 15, color: '#2D6A4F', fontWeight: '600' },
  img: { width: '100%', height: 300 },
  imgPlaceholder: { width: '100%', height: 300, backgroundColor: '#D8F3DC', alignItems: 'center', justifyContent: 'center' },
  body: { padding: 16 },
  chip: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  chipText: { fontSize: 13, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '900', color: '#1A1A2E', marginBottom: 4 },
  species: { fontSize: 13, color: '#8888AA', marginBottom: 12 },
  desc: { fontSize: 15, color: '#4A4A6A', lineHeight: 24, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12,
    alignItems: 'center', borderWidth: 1, borderColor: '#E8E8F0' },
  statNum: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  statLabel: { fontSize: 11, color: '#8888AA', marginTop: 2 },
  voteBtn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  voteBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  waterBtn: { backgroundColor: '#EBF8FF', borderRadius: 12, padding: 16, alignItems: 'center',
    marginBottom: 16, borderWidth: 1.5, borderColor: '#BEE3F8' },
  waterBtnText: { color: '#2B6CB0', fontSize: 16, fontWeight: '700' },
  location: { fontSize: 13, color: '#8888AA', textAlign: 'center' },
});