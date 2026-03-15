import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { songsAPI } from '../../src/api/client';

interface Song {
  id: string;
  title: string;
  artist: string;
  difficulty: string;
  status: string;
  bpm_current?: number;
  bpm_target?: number;
  notes: string;
}

export default function RepertoireScreen() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    difficulty: 'medium',
    status: 'learning',
    bpm_current: '',
    bpm_target: '',
    notes: '',
  });

  useEffect(() => {
    loadSongs();
  }, []);

  const loadSongs = async () => {
    try {
      const data = await songsAPI.getAll();
      setSongs(data);
    } catch (error) {
      Alert.alert('Erro', 'Falha ao carregar repertório');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSongs();
  };

  const openAddModal = () => {
    setEditingSong(null);
    setFormData({
      title: '',
      artist: '',
      difficulty: 'medium',
      status: 'learning',
      bpm_current: '',
      bpm_target: '',
      notes: '',
    });
    setModalVisible(true);
  };

  const openEditModal = (song: Song) => {
    setEditingSong(song);
    setFormData({
      title: song.title,
      artist: song.artist,
      difficulty: song.difficulty,
      status: song.status,
      bpm_current: song.bpm_current?.toString() || '',
      bpm_target: song.bpm_target?.toString() || '',
      notes: song.notes || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Erro', 'Título é obrigatório');
      return;
    }

    try {
      const songData = {
        title: formData.title,
        artist: formData.artist,
        difficulty: formData.difficulty,
        status: formData.status,
        bpm_current: formData.bpm_current ? parseInt(formData.bpm_current) : null,
        bpm_target: formData.bpm_target ? parseInt(formData.bpm_target) : null,
        notes: formData.notes,
      };

      if (editingSong) {
        await songsAPI.update(editingSong.id, songData);
      } else {
        await songsAPI.create(songData);
      }

      setModalVisible(false);
      loadSongs();
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar música');
    }
  };

  const handleDelete = (song: Song) => {
    Alert.alert(
      'Confirmar',
      `Remover "${song.title}" do repertório?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await songsAPI.delete(song.id);
              loadSongs();
            } catch (error) {
              Alert.alert('Erro', 'Falha ao remover música');
            }
          },
        },
      ]
    );
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#10B981';
      case 'medium': return '#F59E0B';
      case 'hard': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'learning': return '#3B82F6';
      case 'practicing': return '#F59E0B';
      case 'mastered': return '#10B981';
      default: return '#6B7280';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Repertório</Text>
          <Text style={styles.headerSubtitle}>{songs.length} músicas</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#4F46E5"
          />
        }
      >
        {songs.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="musical-notes-outline" size={64} color="#4B5563" />
            <Text style={styles.emptyText}>Nenhuma música ainda</Text>
            <Text style={styles.emptySubtext}>Adicione músicas ao seu repertório</Text>
          </View>
        ) : (
          songs.map((song) => (
            <TouchableOpacity
              key={song.id}
              style={styles.songCard}
              onPress={() => openEditModal(song)}
              onLongPress={() => handleDelete(song)}
            >
              <View style={styles.songHeader}>
                <View style={styles.songInfo}>
                  <Text style={styles.songTitle}>{song.title}</Text>
                  {song.artist && (
                    <Text style={styles.songArtist}>{song.artist}</Text>
                  )}
                </View>
                <View style={styles.badges}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: getStatusColor(song.status) + '30' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: getStatusColor(song.status) },
                      ]}
                    >
                      {song.status === 'learning' && 'Aprendendo'}
                      {song.status === 'practicing' && 'Praticando'}
                      {song.status === 'mastered' && 'Dominada'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.songMeta}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="speedometer-outline"
                    size={16}
                    color={getDifficultyColor(song.difficulty)}
                  />
                  <Text style={styles.metaText}>
                    {song.difficulty === 'easy' && 'Fácil'}
                    {song.difficulty === 'medium' && 'Médio'}
                    {song.difficulty === 'hard' && 'Difícil'}
                  </Text>
                </View>
                {(song.bpm_current || song.bpm_target) && (
                  <View style={styles.metaItem}>
                    <Ionicons name="pulse-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.metaText}>
                      {song.bpm_current || 0} / {song.bpm_target || 0} BPM
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingSong ? 'Editar Música' : 'Nova Música'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>Título *</Text>
              <TextInput
                style={styles.input}
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                placeholder="Nome da música"
                placeholderTextColor="#6B7280"
              />

              <Text style={styles.label}>Artista</Text>
              <TextInput
                style={styles.input}
                value={formData.artist}
                onChangeText={(text) => setFormData({ ...formData, artist: text })}
                placeholder="Nome do artista"
                placeholderTextColor="#6B7280"
              />

              <Text style={styles.label}>Dificuldade</Text>
              <View style={styles.segmentContainer}>
                {['easy', 'medium', 'hard'].map((diff) => (
                  <TouchableOpacity
                    key={diff}
                    style={[
                      styles.segmentButton,
                      formData.difficulty === diff && styles.segmentButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, difficulty: diff })}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        formData.difficulty === diff && styles.segmentTextActive,
                      ]}
                    >
                      {diff === 'easy' && 'Fácil'}
                      {diff === 'medium' && 'Médio'}
                      {diff === 'hard' && 'Difícil'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Status</Text>
              <View style={styles.segmentContainer}>
                {['learning', 'practicing', 'mastered'].map((stat) => (
                  <TouchableOpacity
                    key={stat}
                    style={[
                      styles.segmentButton,
                      formData.status === stat && styles.segmentButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, status: stat })}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        formData.status === stat && styles.segmentTextActive,
                      ]}
                    >
                      {stat === 'learning' && 'Aprendendo'}
                      {stat === 'practicing' && 'Praticando'}
                      {stat === 'mastered' && 'Dominada'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.row}>
                <View style={styles.halfWidth}>
                  <Text style={styles.label}>BPM Atual</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.bpm_current}
                    onChangeText={(text) =>
                      setFormData({ ...formData, bpm_current: text })
                    }
                    placeholder="60"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.halfWidth}>
                  <Text style={styles.label}>BPM Alvo</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.bpm_target}
                    onChangeText={(text) =>
                      setFormData({ ...formData, bpm_target: text })
                    }
                    placeholder="120"
                    placeholderTextColor="#6B7280"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={styles.label}>Notas</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.notes}
                onChangeText={(text) => setFormData({ ...formData, notes: text })}
                placeholder="Observações sobre a música..."
                placeholderTextColor="#6B7280"
                multiline
                numberOfLines={4}
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F1F',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  songCard: {
    backgroundColor: '#1F1F1F',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  songHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  songArtist: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  badges: {
    marginLeft: 12,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  songMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1F1F1F',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalBody: {
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E5E7EB',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0A0A0A',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  segmentContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  modalButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#2D2D2D',
  },
  saveButton: {
    backgroundColor: '#4F46E5',
  },
  cancelButtonText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
