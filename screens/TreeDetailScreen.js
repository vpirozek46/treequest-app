import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, Dimensions, ActivityIndicator } from 'react-native';
import api from '../lib/api';
import useStore from '../store/useStore';

const { width } = Dimensions.get('window');

const RARITY_STYLES = {
  Common:    { color: '#6B7280', bg: '#F3F4F6', emoji: '⚪' },
  Uncommon:  { color: '#16A34A', bg: '#DCFCE7', emoji: '🟢' },
  Rare:      { color: '#2563EB', bg: '#DBEAFE', emoji: '🔵' },
  Epic:      { color: '#9333EA', bg: '#F3E8FF', emoji: '🟣' },
  Legendary: { color: '#CA8A04', bg: '#FEF9C3', emoji: '🟡' },
};

const FANTASY_LEVELS = [
  { level: 0, requiredPower: 0,   column: 'fantasy_img_0' },
  { level: 1, requiredPower: 20,  column: 'fantasy_img_20' },
  { level: 2, requiredPower: 40,  column: 'fantasy_img_40' },
  { level: 3, requiredPower: 60,  column: 'fantasy_img_60' },
  { level: 4, requiredPower: 80,  column: 'fantasy_img_80' },
  { level: 5, requiredPower: 100, column: 'fantasy_img_100' },
];

export default function TreeDetailScreen({ route, navigation }) {
  const { treeId } = route.params;
  const [tree, setTree] = useState(null);
  const [tank, setTank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [currentFantasyIdx, setCurrentFantasyIdx] = useState(0);
  const user = useStore(state => state.user);

  const fetchData = async () => {
    try {
      const [treeRes, tankRes] = await Promise.all([
        api.get(`/trees/${treeId}`),
        api.get(`/tank/status?user_id=${user?.id}`),
      ]);
      setTree(treeRes.data);
      setTank(tankRes.data);
    } catch (err) {
      Alert.alert('Chyba', 'Strom nenalezen');
      navigation.goBack();
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [treeId]);

  const handleVote = async () => {
    try {
      const { data } = await api.post('/votes/vote', { user_id: user?.id, tree_id: treeId });
      setTree(prev => ({ ...prev, power_score: data.power_score, level: data.level, votes_count: data.votes_count }));
      const resinMsg = data.resin_earned > 0 ? `\n+${data.resin_earned} 🌿` : '';
      Alert.alert('⚡ Hlasováno!', `Síla: ${data.power_score}/100${resinMsg}`);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Už jsi hlasoval');
    }
  };

  const handleWater = async () => {
    if (!tank || tank.water_tank < 1) {
      Alert.alert('💧 Prázdný tank!', 'Nemáš vodu. Počkej na doplnění nebo doplň v Profilu.');
      return;
    }
    try {
      const { data } = await api.post('/votes/water', { user_id: user?.id, tree_id: treeId });
      setTree(prev => ({ ...prev, power_score: data.power_score, level: data.level, water_count: data.water_count }));
      setTank(prev => ({ ...prev, water_tank: data.tank_water }));
      const resinMsg = data.resin_earned > 0 ? `\n+${data.resin_earned} 🌿` : '';
      Alert.alert('💧 Zalito!', `Síla: ${data.power_score}/100\nTank: ${data.tank_water}/${tank.tank_max}${resinMsg}`);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Nastala chyba');
    }
  };

  const handleGenerateFantasy = async (level) => {
    if (tree.power_score < level.requiredPower) {
      Alert.alert('🔒 Zamčeno', `Potřebuješ alespoň ${level.requiredPower} síly`);
      return;
    }
    setGenerating(true);
    try {
      const { data } = await api.post('/ai/fantasy-image', {
        prompt: tree.image_prompt,
        tree_level: level.requiredPower,
        tree_id: treeId,
        rarity: tree.rarity,
      });
      setTree(prev => ({ ...prev, [level.column]: data.image_url, fantasy_level: level.level }));
      Alert.alert('✨ Vygenerováno!', `Level ${level.level} fantasy verze hotová`);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Generování selhalo');
    }
    setGenerating(false);
  };

  const handleCollectResin = async () => {
    setCollecting(true);
    try {
      const { data } = await api.post(`/trees/${treeId}/collect-resin`, { user_id: user?.id });
      setTree(prev => ({ ...prev, pending_resin: 0 }));
      Alert.alert('🌿 Vyzvednuto!', `+${data.collected} pryskyřice`);
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Není co vyzvednout');
    }
    setCollecting(false);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color="#2D6A4F" /></View>;
  if (!tree) return null;

  const rs = RARITY_STYLES[tree.rarity] || RARITY_STYLES.Common;
  const hasWater = tank && tank.water_tank >= 1;
  const isOwner = tree.user_id === user?.id;
  const currentFantasy = FANTASY_LEVELS[currentFantasyIdx];
  const currentImgUrl = tree[currentFantasy.column];
  const isUnlocked = tree.power_score >= currentFantasy.requiredPower;
  const hasImage = !!currentImgUrl;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.backText}>← Zpět</Text>
      </TouchableOpacity>

      {/* Fantasy galerie / hlavní obrázek */}
      <View style={styles.galleryWrap}>
        {hasImage ? (
          <Image source={{ uri: currentImgUrl }} style={styles.img} />
        ) : isUnlocked ? (
          <View style={styles.imgPlaceholder}>
            <Text style={{ fontSize: 40 }}>✨</Text>
            <Text style={styles.unlockText}>Level {currentFantasy.level} odemčený</Text>
            {isOwner && (
              <TouchableOpacity style={styles.generateBtn} onPress={() => handleGenerateFantasy(currentFantasy)} disabled={generating}>
                {generating ? <ActivityIndicator color="#fff" /> : <Text style={styles.generateBtnText}>✨ Vygenerovat</Text>}
              </TouchableOpacity>
            )}
          </View>
        ) : currentFantasyIdx === 0 && tree.photo_url ? (
          <Image source={{ uri: tree.photo_url }} style={styles.img} />
        ) : (
          <View style={styles.imgPlaceholder}>
            <Text style={{ fontSize: 60 }}>🔒</Text>
            <Text style={styles.lockText}>Potřebuješ {currentFantasy.requiredPower} síly</Text>
          </View>
        )}

        {/* Dots navigace */}
        <View style={styles.dotsRow}>
          {FANTASY_LEVELS.map((lvl, idx) => {
            const unlocked = tree.power_score >= lvl.requiredPower;
            const generated = !!tree[lvl.column];
            return (
              <TouchableOpacity key={lvl.level} style={[
                styles.dot,
                currentFantasyIdx === idx && styles.dotActive,
                !unlocked && styles.dotLocked,
              ]} onPress={() => setCurrentFantasyIdx(idx)}>
                <Text style={styles.dotText}>{!unlocked ? '🔒' : generated ? '✨' : lvl.level}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.chipsRow}>
          <View style={[styles.chip, { backgroundColor: rs.bg }]}>
            <Text style={[styles.chipText, { color: rs.color }]}>{rs.emoji} {tree.rarity || 'Common'}</Text>
          </View>
          <View style={[styles.chip, { backgroundColor: '#D8F3DC' }]}>
            <Text style={[styles.chipText, { color: '#2D6A4F' }]}>⚡ {tree.power_score}/100</Text>
          </View>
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

        {/* Collect resin (jen pro vlastníka) */}
        {isOwner && tree.pending_resin > 0 && (
          <TouchableOpacity style={styles.collectBtn} onPress={handleCollectResin} disabled={collecting}>
            {collecting ? <ActivityIndicator color="#fff" /> : <Text style={styles.collectBtnText}>🌿 Vyzvednout {Math.floor(tree.pending_resin)} pryskyřice</Text>}
          </TouchableOpacity>
        )}

        {/* Tank indikátor */}
        {tank && !isOwner && (
          <View style={styles.tankIndicator}>
            <Text style={styles.tankIndicatorText}>💧 Tvůj tank: {tank.water_tank}/{tank.tank_max}</Text>
            <View style={styles.tankBarBg}>
              <View style={[styles.tankBarFill, { width: `${(tank.water_tank / tank.tank_max) * 100}%`, backgroundColor: hasWater ? '#52B788' : '#FC8181' }]} />
            </View>
          </View>
        )}

        {!isOwner && (
          <>
            <TouchableOpacity style={styles.voteBtn} onPress={handleVote}>
              <Text style={styles.voteBtnText}>⚡ Hlasovat (+1 🌿)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.waterBtn, !hasWater && styles.waterBtnDisabled]}
              onPress={handleWater}
              disabled={!hasWater}
            >
              <Text style={[styles.waterBtnText, !hasWater && styles.waterBtnTextDisabled]}>
                {hasWater ? '💧 Zalít strom (+2 🌿)' : '💧 Prázdný tank'}
              </Text>
            </TouchableOpacity>
          </>
        )}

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
  galleryWrap: { position: 'relative' },
  img: { width: '100%', height: 300 },
  imgPlaceholder: { width: '100%', height: 300, backgroundColor: '#D8F3DC', alignItems: 'center', justifyContent: 'center', padding: 20 },
  unlockText: { fontSize: 14, color: '#2D6A4F', marginTop: 8, marginBottom: 12, fontWeight: '600' },
  lockText: { fontSize: 13, color: '#8888AA', marginTop: 8 },
  generateBtn: { backgroundColor: '#9333EA', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  generateBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  dotsRow: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  dotActive: { backgroundColor: '#2D6A4F', borderColor: '#fff' },
  dotLocked: { backgroundColor: 'rgba(0,0,0,0.2)' },
  dotText: { fontSize: 11, color: '#fff', fontWeight: '700' },
  body: { padding: 16 },
  chipsRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  chip: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 13, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '900', color: '#1A1A2E', marginBottom: 4 },
  species: { fontSize: 13, color: '#8888AA', marginBottom: 12 },
  desc: { fontSize: 15, color: '#4A4A6A', lineHeight: 24, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12,
    alignItems: 'center', borderWidth: 1, borderColor: '#E8E8F0' },
  statNum: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  statLabel: { fontSize: 11, color: '#8888AA', marginTop: 2 },
  collectBtn: { backgroundColor: '#16A34A', borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 12 },
  collectBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  tankIndicator: { backgroundColor: '#F0FFF4', borderRadius: 12, padding: 12,
    marginBottom: 12, borderWidth: 1, borderColor: '#C6F6D5' },
  tankIndicatorText: { fontSize: 13, fontWeight: '600', color: '#2D6A4F', marginBottom: 6 },
  tankBarBg: { height: 8, backgroundColor: '#E8E8F0', borderRadius: 4, overflow: 'hidden' },
  tankBarFill: { height: '100%', borderRadius: 4 },
  voteBtn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  voteBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  waterBtn: { backgroundColor: '#EBF8FF', borderRadius: 12, padding: 16, alignItems: 'center',
    marginBottom: 16, borderWidth: 1.5, borderColor: '#BEE3F8' },
  waterBtnDisabled: { backgroundColor: '#F7FAFC', borderColor: '#E8E8F0' },
  waterBtnText: { color: '#2B6CB0', fontSize: 16, fontWeight: '700' },
  waterBtnTextDisabled: { color: '#8888AA' },
  location: { fontSize: 13, color: '#8888AA', textAlign: 'center' },
});