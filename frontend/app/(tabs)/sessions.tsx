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
import { sessionsAPI } from '../../src/api/client';

const FOCUS_AREAS = [
  { value: 'tecnica', label: 'Técnica', icon: 'fitness-outline' },
  { value: 'harmonia', label: 'Harmonia', icon: 'musical-note-outline' },
  { value: 'fraseado', label: 'Fraseado', icon: 'trending-up-outline' },
  { value: 'repertorio', label: 'Repertório', icon: 'musical-notes-outline' },
  { value: 'improvisacao', label: 'Improvisação', icon: 'flash-outline' },
  { value: 'teoria', label: 'Teoria', icon: 'book-outline' },
];

export default function SessionsScreen() {
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    duration: '',
    focus_area: 'tecnica',
    notes: '',
    bpm_achieved: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sessionsData, statsData] = await Promise.all([
        sessionsAPI.getAll(),
        sessionsAPI.getStats(),
      ]);
      setSessions(sessionsData);
      setStats(statsData);
    } catch (error) {
      Alert.alert('Erro', 'Falha ao carregar sessões');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAddSession = async () => {
    if (!formData.duration || parseInt(formData.duration) <= 0) {
      Alert.alert('Erro', 'Duração inválida');
      return;
    }

    try {
      const sessionData = {
        duration: parseInt(formData.duration),
        focus_area: formData.focus_area,
        notes: formData.notes,
        bpm_achieved: formData.bpm_achieved ? parseInt(formData.bpm_achieved) : null,
      };

      await sessionsAPI.create(sessionData);
      setModalVisible(false);
      setFormData({
        duration: '',
        focus_area: 'tecnica',
        notes: '',
        bpm_achieved: '',
      });
      loadData();
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar sessão');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Hoje';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem';
    } else {
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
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
          <Text style={styles.headerTitle}>Sessões de Prática</Text>
          <Text style={styles.headerSubtitle}>
            {sessions.length} sessões registradas
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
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
        {stats && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Últimos 30 dias</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {Math.floor(stats.total_minutes / 60)}h {stats.total_minutes % 60}m
                </Text>
                <Text style={styles.statLabel}>Tempo Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total_sessions}</Text>
                <Text style={styles.statLabel}>Sessões</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {stats.total_sessions > 0
                    ? Math.floor(stats.total_minutes / stats.total_sessions)
                    : 0}
                  min
                </Text>
                <Text style={styles.statLabel}>Média/Sessão</Text>
              </View>
            </View>

            {stats.focus_breakdown && Object.keys(stats.focus_breakdown).length > 0 && (
              <View style={styles.breakdownContainer}>
                <Text style={styles.breakdownTitle}>Distribuição</Text>
                {Object.entries(stats.focus_breakdown).map(([area, minutes]: [string, any]) => (
                  <View key={area} style={styles.breakdownItem}>
                    <View style={styles.breakdownInfo}>
                      <Ionicons
                        name={
                          FOCUS_AREAS.find((a) => a.value === area)?.icon as any ||
                          'ellipse-outline'
                        }
                        size={18}
                        color="#4F46E5"
                      />
                      <Text style={styles.breakdownLabel}>
                        {FOCUS_AREAS.find((a) => a.value === area)?.label || area}
                      </Text>
                    </View>
                    <Text style={styles.breakdownValue}>{minutes} min</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {sessions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={64} color="#4B5563" />
            <Text style={styles.emptyText}>Nenhuma sessão registrada</Text>
            <Text style={styles.emptySubtext}>
              Registre suas sessões de prática
            </Text>
          </View>
        ) : (
          sessions.map((session: any) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionIcon}>
                  <Ionicons
                    name={
                      FOCUS_AREAS.find((a) => a.value === session.focus_area)
                        ?.icon as any || 'ellipse-outline'
                    }
                    size={20}
                    color="#4F46E5"
                  />
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle}>
                    {FOCUS_AREAS.find((a) => a.value === session.focus_area)?.label ||
                      session.focus_area}
                  </Text>
                  <Text style={styles.sessionDate}>
                    {formatDate(session.date)} • {formatTime(session.date)}
                  </Text>
                </View>
                <View style={styles.sessionDuration}>
                  <Text style={styles.durationText}>{session.duration} min</Text>
                </View>
              </View>

              {session.notes && (
                <Text style={styles.sessionNotes}>{session.notes}</Text>
              )}

              {session.bpm_achieved && (
                <View style={styles.sessionMeta}>
                  <Ionicons name="pulse-outline" size={14} color="#9CA3AF" />
                  <Text style={styles.metaText}>
                    BPM Alcançado: {session.bpm_achieved}
                  </Text>
                </View>
              )}
            </View>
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
              <Text style={styles.modalTitle}>Registrar Sessão</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.label}>Duração (minutos) *</Text>
              <TextInput
                style={styles.input}
                value={formData.duration}
                onChangeText={(text) =>
                  setFormData({ ...formData, duration: text })
                }
                placeholder="30"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
              />

              <Text style={styles.label}>Foco da Prática</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.focusScroll}
              >
                {FOCUS_AREAS.map((area) => (
                  <TouchableOpacity
                    key={area.value}
                    style={[
                      styles.focusButton,
                      formData.focus_area === area.value && styles.focusButtonActive,
                    ]}
                    onPress={() =>
                      setFormData({ ...formData, focus_area: area.value })
                    }
                  >
                    <Ionicons
                      name={area.icon as any}
                      size={20}
                      color={
                        formData.focus_area === area.value ? '#FFFFFF' : '#9CA3AF'
                      }
                    />
                    <Text
                      style={[
                        styles.focusButtonText,
                        formData.focus_area === area.value &&
                          styles.focusButtonTextActive,
                      ]}
                    >
                      {area.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>BPM Alcançado (opcional)</Text>
              <TextInput
                style={styles.input}
                value={formData.bpm_achieved}
                onChangeText={(text) =>
                  setFormData({ ...formData, bpm_achieved: text })
                }
                placeholder="120"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
              />

              <Text style={styles.label}>Notas (opcional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.notes}
                onChangeText={(text) => setFormData({ ...formData, notes: text })}
                placeholder="O que você praticou hoje..."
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
                onPress={handleAddSession}
              >
                <Text style={styles.saveButtonText}>Registrar</Text>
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
  statsCard: {
    backgroundColor: '#1F1F1F',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4F46E5',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  breakdownContainer: {
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    paddingTop: 16,
  },
  breakdownTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E5E7EB',
    marginBottom: 12,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  breakdownInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  breakdownLabel: {
    fontSize: 14,
    color: '#E5E7EB',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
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
  sessionCard: {
    backgroundColor: '#1F1F1F',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sessionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#4F46E520',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  sessionDuration: {
    backgroundColor: '#4F46E520',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4F46E5',
  },
  sessionNotes: {
    marginTop: 12,
    fontSize: 14,
    color: '#E5E7EB',
    lineHeight: 20,
  },
  sessionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  metaText: {
    fontSize: 12,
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
  focusScroll: {
    marginBottom: 16,
  },
  focusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#0A0A0A',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    marginRight: 8,
  },
  focusButtonActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  focusButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  focusButtonTextActive: {
    color: '#FFFFFF',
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
