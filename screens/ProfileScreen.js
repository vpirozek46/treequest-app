import { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import api from '../lib/api';
import useStore from '../store/useStore';

const TANK_CAPACITY = { 1: 5, 2: 10, 3: 15, 4: 20, 5: 25, 6: 30 };
const TANK_UPGRADE_COST = { 2: 200, 3: 500, 4: 1000, 5: 2000, 6: 4000 };
const PUMP_UPGRADE_COST = { 2: 150, 3: 400, 4: 900, 5: 1800, 6: 3500 };
const PUMP_REFILL_HOURS = { 1: 4, 2: 3, 3: 2, 4: 2, 5: 1, 6: 1 };
const PUMP_REFILL_AMOUNT = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3 };
const INSTANT_REFILL_COST = 30;

const RARITY_STYLES = {
  Common:    { color: '#6B7280', bg: '#F3F4F6', emoji: '⚪' },
  Uncommon:  { color: '#16A34A', bg: '#DCFCE7', emoji: '🟢' },
  Rare:      { color: '#2563EB', bg: '#DBEAFE', emoji: '🔵' },
  Epic:      { color: '#9333EA', bg: '#F3E8FF', emoji: '🟣' },
  Legendary: { color: '#CA8A04', bg: '#FEF9C3', emoji: '🟡' },
};

function formatCountdown(ms) {
  if (ms <= 0) return 'Brzy!';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function ProfileScreen({ navigation }) {
  const user = useStore(state => state.user);
  const logout = useStore(state => state.logout);
  const [tank, setTank] = useState(null);
  const [profile, setProfile] = useState(null);
  const [trees, setTrees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'tank' | 'shop'
  const [uploading, setUploading] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [tankRes, profileRes, treesRes] = await Promise.all([
        api.get(`/tank/status?user_id=${user?.id}`),
        api.get(`/auth/profile?user_id=${user?.id}`),
        api.get(`/trees?user_id=${user?.id}`),
      ]);
      setTank(tankRes.data);
      setProfile(profileRes.data);
      setTrees(treesRes.data || []);
      setCountdown(tankRes.data.next_refill_ms);
    } catch (err) {
      console.log('Profile fetch error:', err);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1000) { fetchAll(); return 0; }
        return prev - 1000;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const resizeAvatar = async (uri) => {
    const r = await ImageManipulator.manipulateAsync(uri,
      [{ resize: { width: 400 } }],
      { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true });
    return r.base64;
  };

  const handleAvatarChange = () => {
    Alert.alert('Změnit profilovku', 'Vyber zdroj fotky', [
      { text: 'Zrušit', style: 'cancel' },
      { text: '📸 Vyfotit', onPress: async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') return Alert.alert('Chyba', 'Potřebujeme přístup ke kameře');
        const r = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1,1], quality: 0.5 });
        if (!r.canceled) uploadAvatar(r.assets[0].uri);
      }},
      { text: '🖼️ Galerie', onPress: async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') return Alert.alert('Chyba', 'Potřebujeme přístup k fotkám');
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1,1], quality: 0.5 });
        if (!r.canceled) uploadAvatar(r.assets[0].uri);
      }},
    ]);
  };

  const uploadAvatar = async (uri) => {
    setUploading(true);
    try {
      const b64 = await resizeAvatar(uri);
      const { data } = await api.post('/auth/upload-avatar', { user_id: user?.id, image_base64: b64 });
      setProfile(prev => ({ ...prev, avatar_url: data.avatar_url }));
    } catch (err) {
      Alert.alert('Chyba', 'Upload selhal');
    }
    setUploading(false);
  };

  const handleInstantRefill = async () => {
    try {
      const { data } = await api.post('/tank/instant-refill', { user_id: user?.id });
      setTank(prev => ({ ...prev, water_tank: data.water_tank, resin: data.resin }));
      Alert.alert('💧 Doplněno!', 'Tank je plný.');
    } catch (err) {
      Alert.alert('Chyba', err.response?.data?.error || 'Nastala chyba');
    }
  };

  const handleUpgradeTank = async () => {
    const nextLevel = (tank.tank_level || 1) + 1;
    const cost = TANK_UPGRADE_COST[nextLevel];
    Alert.alert('Upgradovat tank?', `Level ${nextLevel} — ${TANK_CAPACITY[nextLevel]} vody\nCena: ${cost} 🌿`, [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Koupit', onPress: async () => {
        try {
          const { data } = await api.post('/tank/upgrade-tank', { user_id: user?.id });
          setTank(prev => ({ ...prev, tank_level: data.tank_level, tank_max: data.tank_max, resin: data.resin }));
          Alert.alert('✅ Upgradováno!', `Tank level ${data.tank_level} — max ${data.tank_max} vody`);
        } catch (err) {
          Alert.alert('Chyba', err.response?.data?.error || 'Nastala chyba');
        }
      }},
    ]);
  };

  const handleUpgradePump = async () => {
    const nextLevel = (tank.pump_level || 1) + 1;
    const cost = PUMP_UPGRADE_COST[nextLevel];
    Alert.alert('Upgradovat čerpadlo?', `Level ${nextLevel} — +${PUMP_REFILL_AMOUNT[nextLevel]} každých ${PUMP_REFILL_HOURS[nextLevel]}h\nCena: ${cost} 🌿`, [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Koupit', onPress: async () => {
        try {
          const { data } = await api.post('/tank/upgrade-pump', { user_id: user?.id });
          setTank(prev => ({ ...prev, pump_level: data.pump_level, refill_amount: data.refill_amount, refill_hours: data.refill_hours, resin: data.resin }));
          Alert.alert('✅ Upgradováno!', `Čerpadlo level ${data.pump_level}`);
        } catch (err) {
          Alert.alert('Chyba', err.response?.data?.error || 'Nastala chyba');
        }
      }},
    ]);
  };

  const handleLogout = () => {
    logout();
    navigation.replace('Login');
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color="#2D6A4F" size="large" /></View>;

  const waterPct = tank ? (tank.water_tank / tank.tank_max) * 100 : 0;
  const tankLevel = tank?.tank_level || 1;
  const pumpLevel = tank?.pump_level || 1;
  const top3Trees = [...trees].sort((a,b) => (b.power_score || 0) - (a.power_score || 0)).slice(0, 3);
  const totalPending = trees.reduce((sum, t) => sum + (t.pending_resin || 0), 0);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleAvatarChange} disabled={uploading}>
          <View style={styles.avatar}>
            {uploading ? <ActivityIndicator color="#2D6A4F" /> : profile?.avatar_url
              ? <Image source={{ uri: profile.avatar_url }} style={styles.avatarImg} />
              : <Text style={{ fontSize: 36 }}>🧑</Text>
            }
          </View>
          <Text style={styles.avatarHint}>✏️ klikni pro změnu</Text>
        </TouchableOpacity>
        <Text style={styles.name}>{user?.user_metadata?.username || 'Lesní průzkumník'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.resinBadge}>
          <Text style={styles.resinText}>🌿 {tank?.resin || 0} pryskyřice</Text>
        </View>
        {totalPending > 0 && (
          <Text style={styles.pendingText}>+{totalPending.toFixed(1)} 🌿 čeká ve stromech</Text>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, activeTab === 'profile' && styles.tabActive]} onPress={() => setActiveTab('profile')}>
          <Text style={[styles.tabText, activeTab === 'profile' && styles.tabTextActive]}>🧑 Profil</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'tank' && styles.tabActive]} onPress={() => setActiveTab('tank')}>
          <Text style={[styles.tabText, activeTab === 'tank' && styles.tabTextActive]}>💧 Tank</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'shop' && styles.tabActive]} onPress={() => setActiveTab('shop')}>
          <Text style={[styles.tabText, activeTab === 'shop' && styles.tabTextActive]}>🏪 Shop</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'profile' && (
        <View style={styles.section}>
          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{trees.length}</Text>
              <Text style={styles.statLabel}>Stromů</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{trees.reduce((s,t) => s + (t.water_count||0), 0)}</Text>
              <Text style={styles.statLabel}>Zalití</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{trees.reduce((s,t) => s + (t.votes_count||0), 0)}</Text>
              <Text style={styles.statLabel}>Hlasy</Text>
            </View>
          </View>

          {/* Top 3 stromy */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>🌳 Moje nejlepší stromy</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Collection', { userId: user?.id })}>
                <Text style={styles.linkText}>Vše →</Text>
              </TouchableOpacity>
            </View>
            {top3Trees.length === 0 ? (
              <Text style={styles.emptyText}>Zatím nemáš žádné stromy 🌱</Text>
            ) : (
              <View style={styles.treesRow}>
                {top3Trees.map(tree => {
                  const rs = RARITY_STYLES[tree.rarity] || RARITY_STYLES.Common;
                  return (
                    <TouchableOpacity key={tree.id} style={styles.treeCard}
                      onPress={() => navigation.navigate('TreeDetail', { treeId: tree.id })}>
                      {tree.photo_url
                        ? <Image source={{ uri: tree.photo_url }} style={styles.treeImg} />
                        : <View style={[styles.treeImg, { backgroundColor: '#D8F3DC', alignItems: 'center', justifyContent: 'center' }]}>
                            <Text style={{ fontSize: 28 }}>🌳</Text>
                          </View>
                      }
                      <Text style={styles.treeName} numberOfLines={1}>{tree.title}</Text>
                      <View style={[styles.rarityChip, { backgroundColor: rs.bg }]}>
                        <Text style={[styles.rarityText, { color: rs.color }]}>{rs.emoji} ⚡{tree.power_score}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Achievementy */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>🏆 Achievementy</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Achievements', { userId: user?.id })}>
                <Text style={styles.linkText}>Vše →</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.emptyText}>Sleduj Achievementy →</Text>
          </View>
        </View>
      )}

      {activeTab === 'tank' && (
        <View style={styles.section}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💧 Vodní tank — Level {tankLevel}</Text>
            <View style={styles.tankRow}>
              <Text style={styles.tankNum}>{tank?.water_tank ?? 0}</Text>
              <Text style={styles.tankSlash}>/</Text>
              <Text style={styles.tankMax}>{tank?.tank_max ?? 5}</Text>
            </View>
            <View style={styles.barBg}>
              <View style={[styles.barFill, { width: `${waterPct}%`, backgroundColor: waterPct > 50 ? '#52B788' : waterPct > 20 ? '#F6AD55' : '#FC8181' }]} />
            </View>
            <Text style={styles.refillInfo}>
              ⚙️ Čerpadlo Lv.{pumpLevel} · +{tank?.refill_amount ?? 1} každých {tank?.refill_hours ?? 4}h
            </Text>
            <Text style={styles.countdown}>⏱ Další doplnění: {formatCountdown(countdown)}</Text>
            <TouchableOpacity
              style={[styles.refillBtn, tank?.water_tank >= tank?.tank_max && styles.btnDisabled]}
              onPress={handleInstantRefill}
              disabled={tank?.water_tank >= tank?.tank_max}
            >
              <Text style={styles.refillBtnText}>⚡ Okamžitý refill — {INSTANT_REFILL_COST} 🌿</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTab === 'shop' && (
        <View style={styles.section}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💧 Upgradovat tank</Text>
            {[1,2,3,4,5,6].map(lvl => (
              <View key={lvl} style={styles.upgradeRow}>
                <View style={styles.upgradeInfo}>
                  <Text style={styles.upgradeName}>Level {lvl} · {TANK_CAPACITY[lvl]} vody</Text>
                  {TANK_UPGRADE_COST[lvl] && <Text style={styles.upgradeCost}>{TANK_UPGRADE_COST[lvl]} 🌿</Text>}
                </View>
                {lvl < tankLevel && <Text style={styles.owned}>✅</Text>}
                {lvl === tankLevel && <Text style={styles.current}>▶ Aktuální</Text>}
                {lvl === tankLevel + 1 && (
                  <TouchableOpacity style={styles.buyBtn} onPress={handleUpgradeTank}>
                    <Text style={styles.buyBtnText}>Koupit</Text>
                  </TouchableOpacity>
                )}
                {lvl > tankLevel + 1 && <Text style={styles.locked}>🔒</Text>}
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>⚙️ Upgradovat čerpadlo</Text>
            {[1,2,3,4,5,6].map(lvl => (
              <View key={lvl} style={styles.upgradeRow}>
                <View style={styles.upgradeInfo}>
                  <Text style={styles.upgradeName}>Level {lvl} · +{PUMP_REFILL_AMOUNT[lvl]} / {PUMP_REFILL_HOURS[lvl]}h</Text>
                  {PUMP_UPGRADE_COST[lvl] && <Text style={styles.upgradeCost}>{PUMP_UPGRADE_COST[lvl]} 🌿</Text>}
                </View>
                {lvl < pumpLevel && <Text style={styles.owned}>✅</Text>}
                {lvl === pumpLevel && <Text style={styles.current}>▶ Aktuální</Text>}
                {lvl === pumpLevel + 1 && (
                  <TouchableOpacity style={styles.buyBtn} onPress={handleUpgradePump}>
                    <Text style={styles.buyBtnText}>Koupit</Text>
                  </TouchableOpacity>
                )}
                {lvl > pumpLevel + 1 && <Text style={styles.locked}>🔒</Text>}
              </View>
            ))}
          </View>
        </View>
      )}

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Odhlásit se</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { backgroundColor: '#FFFFFF', alignItems: 'center', padding: 24, paddingTop: 50,
    borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#D8F3DC',
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
    borderWidth: 3, borderColor: '#52B788', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarHint: { fontSize: 10, color: '#8888AA', textAlign: 'center', marginBottom: 6 },
  name: { fontSize: 22, fontWeight: '700', color: '#1A1A2E' },
  email: { fontSize: 13, color: '#8888AA', marginTop: 2 },
  resinBadge: { marginTop: 10, backgroundColor: '#D8F3DC', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 6 },
  resinText: { fontSize: 15, fontWeight: '700', color: '#2D6A4F' },
  pendingText: { fontSize: 12, color: '#52B788', marginTop: 4, fontStyle: 'italic' },
  tabs: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#2D6A4F' },
  tabText: { fontSize: 14, color: '#8888AA', fontWeight: '600' },
  tabTextActive: { color: '#2D6A4F' },
  section: { padding: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12,
    alignItems: 'center', borderWidth: 1, borderColor: '#E8E8F0' },
  statNum: { fontSize: 22, fontWeight: '900', color: '#2D6A4F' },
  statLabel: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#E8E8F0' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  linkText: { fontSize: 13, color: '#2D6A4F', fontWeight: '600' },
  emptyText: { fontSize: 13, color: '#8888AA', textAlign: 'center', padding: 12 },
  treesRow: { flexDirection: 'row', gap: 8 },
  treeCard: { flex: 1, alignItems: 'center' },
  treeImg: { width: '100%', height: 80, borderRadius: 10, marginBottom: 6 },
  treeName: { fontSize: 12, fontWeight: '700', color: '#1A1A2E', textAlign: 'center', marginBottom: 4 },
  rarityChip: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  rarityText: { fontSize: 11, fontWeight: '700' },
  tankRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  tankNum: { fontSize: 48, fontWeight: '900', color: '#2D6A4F' },
  tankSlash: { fontSize: 28, color: '#8888AA', marginHorizontal: 4, marginBottom: 6 },
  tankMax: { fontSize: 28, color: '#8888AA', marginBottom: 6 },
  barBg: { height: 12, backgroundColor: '#E8E8F0', borderRadius: 6, overflow: 'hidden', marginBottom: 10 },
  barFill: { height: '100%', borderRadius: 6 },
  refillInfo: { fontSize: 13, color: '#8888AA', marginBottom: 4 },
  countdown: { fontSize: 13, color: '#4A4A6A', fontWeight: '600', marginBottom: 12 },
  refillBtn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 14, alignItems: 'center' },
  refillBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  btnDisabled: { backgroundColor: '#B7D5C8' },
  upgradeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderTopWidth: 1, borderTopColor: '#F0F0F8' },
  upgradeInfo: { flex: 1 },
  upgradeName: { fontSize: 14, fontWeight: '600', color: '#1A1A2E' },
  upgradeCost: { fontSize: 12, color: '#8888AA', marginTop: 2 },
  owned: { fontSize: 18 },
  current: { fontSize: 12, color: '#2D6A4F', fontWeight: '700' },
  locked: { fontSize: 18 },
  buyBtn: { backgroundColor: '#2D6A4F', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  buyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  logoutBtn: { margin: 16, marginTop: 8, padding: 14, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E8E8F0', alignItems: 'center', marginBottom: 40 },
  logoutText: { fontSize: 15, color: '#8888AA', fontWeight: '500' },
});