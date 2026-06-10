import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import api from '../lib/api';
import useStore from '../store/useStore';

const RARITY_STYLES = {
  Common:    { color: '#6B7280', bg: '#F3F4F6', emoji: '⚪', label: 'Common' },
  Uncommon:  { color: '#16A34A', bg: '#DCFCE7', emoji: '🟢', label: 'Uncommon' },
  Rare:      { color: '#2563EB', bg: '#DBEAFE', emoji: '🔵', label: 'Rare' },
  Epic:      { color: '#9333EA', bg: '#F3E8FF', emoji: '🟣', label: 'Epic' },
  Legendary: { color: '#CA8A04', bg: '#FEF9C3', emoji: '🟡', label: 'Legendary' },
};

const LEVELS = {
  Sapling: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌱' },
  Grown: { color: '#2D6A4F', bg: '#D8F3DC', emoji: '🌳' },
  Ancient: { color: '#B5840A', bg: '#FEF3C7', emoji: '🏛️' },
  Legendary: { color: '#C05621', bg: '#FFF3E0', emoji: '⚔️' },
  Mythic: { color: '#6B46C1', bg: '#F3E8FF', emoji: '✨' },
};

const getLevel = (score) => {
  if (score <= 20) return 'Sapling';
  if (score <= 40) return 'Grown';
  if (score <= 65) return 'Ancient';
  if (score <= 85) return 'Legendary';
  return 'Mythic';
};

export default function CameraScreen({ navigation }) {
  const [image, setImage] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [location, setLocation] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const user = useStore(state => state.user);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Chyba', 'Potřebujeme přístup k fotkám');
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true, quality: 0.3, base64: true,
    });
    if (!r.canceled) {
      setImage(r.assets[0].uri);
      setImageBase64(r.assets[0].base64);
      setResult(null);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Chyba', 'Potřebujeme přístup ke kameře');
    const r = await ImagePicker.launchCameraAsync({
      allowsEditing: true, quality: 0.3,
    });
    if (!r.canceled) {
      setImage(r.assets[0].uri);
      setImageBase64(r.assets[0].base64);
      setResult(null);
      const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      if (locStatus === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        const geo = await Location.reverseGeocodeAsync(loc.coords);
        if (geo[0]) setLocation(`${geo[0].city || geo[0].region || ''}, ${geo[0].country || ''}`);
      }
    }
  };

  const resizeImage = async (imageUri) => {
    const r = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 800 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return r.base64;
  };

  const analyzeTree = async () => {
    if (!image) return Alert.alert('Chyba', 'Nejdřív vyfoť strom!');
    setLoading(true);
    try {
      const resized = await resizeImage(image);
      const { data } = await api.post('/ai/analyze', {
        image_base64: resized,
        image_mime: 'image/jpeg',
        location,
      });
      setResult(data);
    } catch (err) {
      Alert.alert('Chyba', 'Analýza selhala');
    }
    setLoading(false);
  };

  const shareTree = async () => {
    if (!result) return;
    setSharing(true);
    try {
      const resizedPhoto = await resizeImage(image);
      await api.post('/trees', {
        user_id: user?.id,
        title: result.title,
        species: result.species,
        description: result.epic_description,
        age_estimate: result.age_estimate,
        location_name: location,
        photo_base64: resizedPhoto,
        power_score: result.power_score,
        image_prompt: result.image_prompt,
        rarity: result.rarity,
      });
      Alert.alert('🌳 Sdíleno!', '+10 🌿 pryskyřice!', [
        { text: 'OK', onPress: () => { setImage(null); setImageBase64(null); setResult(null); setLocation(''); navigation.navigate('Feed'); } }
      ]);
    } catch (err) {
      Alert.alert('Chyba', 'Sdílení selhalo');
    }
    setSharing(false);
  };

  const rarityStyle = result?.rarity ? RARITY_STYLES[result.rarity] : null;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📸 Nový objev</Text>
      </View>
      {!image ? (
        <View style={styles.btnGroup}>
          <TouchableOpacity style={styles.camBtn} onPress={takePhoto}>
            <Text style={styles.camBtnIcon}>📸</Text>
            <Text style={styles.camBtnText}>Vyfotit strom</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.camBtn, styles.camBtnSecondary]} onPress={pickImage}>
            <Text style={styles.camBtnIcon}>🖼️</Text>
            <Text style={[styles.camBtnText, { color: '#2D6A4F' }]}>Vybrat z galerie</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.pad}>
          <Image source={{ uri: image }} style={styles.preview} />
          <Text style={styles.label}>Lokalita (volitelné)</Text>
          <TextInput style={styles.input} placeholder="např. Krkonoše, Šumava..."
            placeholderTextColor="#8888AA" value={location} onChangeText={setLocation} />
          {!result ? (
            <TouchableOpacity style={styles.analyzeBtn} onPress={analyzeTree} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.analyzeBtnText}>🔍 Analyzovat AI</Text>}
            </TouchableOpacity>
          ) : (
            <View style={styles.resultBox}>
              {(() => { const lv = LEVELS[getLevel(result.power_score)]; return (
                <>
                  <View style={styles.chipsRow}>
                    {rarityStyle && (
                      <View style={[styles.chip, { backgroundColor: rarityStyle.bg }]}>
                        <Text style={[styles.chipText, { color: rarityStyle.color }]}>
                          {rarityStyle.emoji} {rarityStyle.label}
                        </Text>
                      </View>
                    )}
                    <View style={[styles.chip, { backgroundColor: lv.bg }]}>
                      <Text style={[styles.chipText, { color: lv.color }]}>
                        {lv.emoji} {getLevel(result.power_score)} · {result.power_score}/100
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.resultTitle}>{result.title}</Text>
                  <Text style={styles.resultSpecies}>{result.species} · ~{result.age_estimate}</Text>
                  <Text style={styles.resultDesc}>{result.epic_description}</Text>
                  {result.rarity_reason && (
                    <View style={styles.rarityBox}>
                      <Text style={styles.rarityText}>{rarityStyle?.emoji} {result.rarity_reason}</Text>
                    </View>
                  )}
                  <View style={styles.factBox}>
                    <Text style={styles.factText}>💡 {result.fun_fact}</Text>
                  </View>
                  <Text style={styles.powerReason}>⚡ {result.power_reason}</Text>
                </>
              ); })()}
              <TouchableOpacity style={styles.shareBtn} onPress={shareTree} disabled={sharing}>
                {sharing ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.shareBtnText}>✅ Sdílet do komunity</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.retryBtn} onPress={() => { setImage(null); setImageBase64(null); setResult(null); }}>
                <Text style={styles.retryBtnText}>Vyfotit znovu</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: '#FFFFFF', padding: 16, paddingTop: 50, borderBottomWidth: 1, borderBottomColor: '#E8E8F0' },
  title: { fontSize: 20, fontWeight: '700', color: '#2D6A4F' },
  btnGroup: { padding: 24, gap: 12 },
  camBtn: { backgroundColor: '#2D6A4F', borderRadius: 16, padding: 24, alignItems: 'center' },
  camBtnSecondary: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8E8F0' },
  camBtnIcon: { fontSize: 40, marginBottom: 8 },
  camBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  pad: { padding: 16 },
  preview: { width: '100%', height: 260, borderRadius: 16, marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '600', color: '#8888AA', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E8E8F0', borderRadius: 12, padding: 14, fontSize: 15, color: '#1A1A2E', marginBottom: 12 },
  analyzeBtn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  analyzeBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  resultBox: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginTop: 12, borderWidth: 1, borderColor: '#E8E8F0' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '700' },
  resultTitle: { fontSize: 20, fontWeight: '900', color: '#1A1A2E', marginBottom: 4 },
  resultSpecies: { fontSize: 12, color: '#8888AA', marginBottom: 10 },
  resultDesc: { fontSize: 14, color: '#4A4A6A', lineHeight: 22, marginBottom: 10 },
  rarityBox: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 10, marginBottom: 8, borderLeftWidth: 3, borderLeftColor: '#9333EA' },
  rarityText: { fontSize: 13, color: '#4A4A6A' },
  factBox: { backgroundColor: '#FEF3C7', borderRadius: 8, padding: 10, marginBottom: 8 },
  factText: { fontSize: 13, color: '#B5840A' },
  powerReason: { fontSize: 13, color: '#2D6A4F', fontWeight: '600', marginBottom: 16 },
  shareBtn: { backgroundColor: '#2D6A4F', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  shareBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  retryBtn: { padding: 12, alignItems: 'center' },
  retryBtnText: { fontSize: 14, color: '#8888AA' },
});