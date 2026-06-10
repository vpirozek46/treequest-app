import { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import api from '../lib/api';
import useStore from '../store/useStore';

const TANK_CAPACITY = { 1: 5, 2: 10, 3: 15, 4: 20, 5: 25, 6: 30 };
const TANK_UPGRADE_COST = { 2: 200, 3: 500, 4: 1000, 5: 2000, 6: 4000 };
const PUMP_UPGRADE_COST = { 2: 150, 3: 400, 4: 900, 5: 1800, 6: 3500 };
const PUMP_REFILL_HOURS = { 1: 4, 2: 3, 3: 2, 4: 2, 5: 1, 6: 1 };
const PUMP_REFILL_AMOUNT = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3 };
const INSTANT_REFILL_COST = 30;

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
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [activeTab, setActiveTab] = useState('tank'); // 'tank' | 'shop'

  const fetchTank = useCallback(async () => {
    try {
      const { data } = await api.get(`/tank/status?user_id=${user?.id}`);
      setTank(data);
      setCountdown(data.next_refill_ms);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchTank(); }, [fetchTank]);

  // Countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1000) {
          fetchTank();
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchTank]);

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

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}><Text style={{ fontSize: 36 }}>🧑</Text></View>
        <Text style={styles.name}>{user?.user_metadata?.username || 'Lesní průzkumník'}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.resinBadge}>
          <Text style={styles.resinText}>🌿 {tank?.resin || 0} pryskyřice</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, activeTab === 'tank' && styles.tabActive]} onPress={() => setActiveTab('tank')}>
          <Text style={[styles.tabText, activeTab === 'tank' && styles.tabTextActive]}>💧 Tank</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'shop' && styles.tabActive]} onPress={() => setActiveTab('shop')}>
          <Text style={[styles.tabText, activeTab === 'shop' && styles.tabTextActive]}>🏪 Shop</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'tank' && (
        <View style={styles.section}>
          {/* Water tank */}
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
          {/* Tank upgrade */}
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

          {/* Pump upgrade */}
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
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    borderWidth: 3, borderColor: '#52B788' },
  name: { fontSize: 22, fontWeight: '700', color: '#1A1A2E' },
  email: { fontSize: 13, color: '#8888AA', marginTop: 2 },
  resinBadge: { marginTop: 10, backgroundColor: '#D8F3DC', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 6 },
  resinText: { fontSize: 15, fontWeight: '700', color: '#2D6A4F' },
  tabs: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  tab: { flex: 1, padding: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#2D6A4F' },
  tabText: { fontSize: 15, color: '#8888AA', fontWeight: '600' },
  tabTextActive: { color: '#2D6A4F' },
  section: { padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: '#E8E8F0' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A2E', marginBottom: 12 },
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