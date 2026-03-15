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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { canvasAPI } from '../../src/api/client';

interface CanvasArea {
  key: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  field: string;
  isArray?: boolean;
}

const CANVAS_AREAS: CanvasArea[] = [
  {
    key: '1',
    title: 'Objetivo Musical',
    icon: 'flag-outline',
    description: 'Defina seu objetivo principal na guitarra',
    field: 'objetivo_musical',
  },
  {
    key: '2',
    title: 'Músicos de Referência',
    icon: 'star-outline',
    description: 'Guitarristas que inspiram seu estilo',
    field: 'musicos_referencia',
    isArray: true,
  },
  {
    key: '3',
    title: 'Ciclo de Estudos',
    icon: 'calendar-outline',
    description: 'Sua rotina de prática diária/semanal',
    field: 'ciclo_estudos',
  },
  {
    key: '4',
    title: 'Metas',
    icon: 'checkmark-circle-outline',
    description: 'Metas específicas e mensuráveis',
    field: 'metas',
    isArray: true,
  },
  {
    key: '5',
    title: 'Materiais de Referência',
    icon: 'book-outline',
    description: 'Livros, vídeos, cursos',
    field: 'materiais_referencia',
    isArray: true,
  },
  {
    key: '6',
    title: 'Harmonia',
    icon: 'musical-note-outline',
    description: 'Conceitos harmônicos em estudo',
    field: 'harmonia',
  },
  {
    key: '7',
    title: 'Fraseado',
    icon: 'trending-up-outline',
    description: 'Licks, ideias melódicas, improvisação',
    field: 'fraseado',
  },
  {
    key: '8',
    title: 'Técnica',
    icon: 'fitness-outline',
    description: 'Exercícios técnicos',
    field: 'tecnica',
  },
];

export default function CanvasScreen() {
  const [canvas, setCanvas] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingArea, setEditingArea] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  useEffect(() => {
    loadCanvas();
  }, []);

  const loadCanvas = async () => {
    try {
      const data = await canvasAPI.get();
      setCanvas(data);
    } catch (error) {
      Alert.alert('Erro', 'Falha ao carregar canvas');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCanvas();
  };

  const handleEdit = (area: CanvasArea) => {
    setEditingArea(area.field);
    const currentValue = canvas?.[area.field];
    if (area.isArray) {
      setEditValue(Array.isArray(currentValue) ? currentValue.join('\n') : '');
    } else {
      setEditValue(currentValue || '');
    }
  };

  const handleSave = async (area: CanvasArea) => {
    try {
      let valueToSave: any = editValue;
      if (area.isArray) {
        valueToSave = editValue
          .split('\n')
          .map(line => line.trim())
          .filter(line => line.length > 0);
      }

      const updatedCanvas = await canvasAPI.update({
        [area.field]: valueToSave,
      });
      setCanvas(updatedCanvas);
      setEditingArea(null);
      setEditValue('');
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar');
    }
  };

  const handleCancel = () => {
    setEditingArea(null);
    setEditValue('');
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
        <Text style={styles.headerTitle}>JRS Guitar Canva</Text>
        <Text style={styles.headerSubtitle}>9 Áreas de Desenvolvimento</Text>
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
        {CANVAS_AREAS.map((area) => {
          const isEditing = editingArea === area.field;
          const value = canvas?.[area.field];
          const displayValue = area.isArray
            ? Array.isArray(value) && value.length > 0
              ? value.join(', ')
              : 'Não definido'
            : value || 'Não definido';

          return (
            <View key={area.key} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <View style={styles.iconContainer}>
                    <Ionicons name={area.icon} size={24} color="#4F46E5" />
                  </View>
                  <View style={styles.cardTitleContainer}>
                    <Text style={styles.cardNumber}>{area.key}️⃣</Text>
                    <Text style={styles.cardTitle}>{area.title}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEdit(area)}
                >
                  <Ionicons name="create-outline" size={20} color="#4F46E5" />
                </TouchableOpacity>
              </View>

              <Text style={styles.cardDescription}>{area.description}</Text>

              {isEditing ? (
                <View style={styles.editContainer}>
                  <TextInput
                    style={[
                      styles.editInput,
                      area.isArray && styles.multilineInput,
                    ]}
                    value={editValue}
                    onChangeText={setEditValue}
                    placeholder={
                      area.isArray
                        ? 'Digite um item por linha'
                        : 'Digite aqui...'
                    }
                    placeholderTextColor="#6B7280"
                    multiline={area.isArray}
                    autoFocus
                  />
                  <View style={styles.editActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={handleCancel}
                    >
                      <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.saveButton]}
                      onPress={() => handleSave(area)}
                    >
                      <Text style={styles.saveButtonText}>Salvar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.contentContainer}>
                  <Text style={styles.cardContent}>{displayValue}</Text>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: '#1F1F1F',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#4F46E520',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardNumber: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  editButton: {
    padding: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 16,
    lineHeight: 20,
  },
  contentContainer: {
    backgroundColor: '#0A0A0A',
    borderRadius: 8,
    padding: 16,
  },
  cardContent: {
    fontSize: 15,
    color: '#E5E7EB',
    lineHeight: 22,
  },
  editContainer: {
    gap: 12,
  },
  editInput: {
    backgroundColor: '#0A0A0A',
    borderRadius: 8,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#4F46E5',
    minHeight: 100,
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 44,
    borderRadius: 8,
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
    fontSize: 15,
    fontWeight: '600',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
