import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import api from '../lib/api';

const LEVEL_ICONS = {
  Sapling: '🌱', Grown: '🌳', Ancient: '🏛️', Legendary: '⚔️', Mythic: '✨'
};

export default function MapScreen({ navigation }) {
  const [trees, setTrees] = useState([]);

  useEffect(() => {
    const fetchTrees = async () => {
      try {
        const { data } = await api.get('/trees/map');
        setTrees(data);
      } catch (err) {
        console.log(err);
      }
    };
    fetchTrees();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🗺️ Mapa stromů</Text>
        <Text style={styles.subtitle}>Mapa funguje v mobilní appce</Text>
      </View>
      <ScrollView style={styles.list}>
        {trees.length === 0 && (
          <Text style={styles.empty}>Zatím žádné stromy s GPS 🌱</Text>
        )}
        {trees.map(tree => (
          <TouchableOpacity
            key={tree.id}
            style={styles.treeRow}
            onPress={() => navigation.navigate('TreeDetail', { treeId: tree.id })}
          >
            <Text style={styles.treeIcon}>{LEVEL_ICONS[tree.level] || '🌳'}</Text>
            <View style={styles.treeInfo}>
              <Text style={styles.treeName}>{tree.title}</Text>
              <Text style={styles.treePower}>Síla: {tree.power_score}/100</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: '#FFFFFF', padding: 16, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  title: { fontSize: 20, fontWeight: '700', color: '#2D6A4F' },
  subtitle: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  list: { flex: 1, padding: 16 },
  empty: { textAlign: 'center', color: '#8888AA', marginTop: 40, fontSize: 15 },
  treeRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: '#E8E8F0' },
  treeIcon: { fontSize: 28, marginRight: 12 },
  treeInfo: { flex: 1 },
  treeName: { fontSize: 15, fontWeight: '600', color: '#1A1A2E' },
  treePower: { fontSize: 12, color: '#2D6A4F', marginTop: 2 },
  arrow: { fontSize: 16, color: '#8888AA' },
});