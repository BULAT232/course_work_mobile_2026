import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Alert, RefreshControl } from 'react-native';
import { Text, IconButton, ActivityIndicator, Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { calculatorAPI } from '../services/api';
import { Calculation } from '../types';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';

const SURGERY_TYPE_LABELS: { [key: string]: string } = {
  orthopedic_joint: 'Эндопротезирование',
  cardiac: 'Кардиохирургия',
  abdominal: 'Абдоминальная',
  neurosurgery: 'Нейрохирургия',
  thoracic: 'Торакальная',
  vascular: 'Сосудистая',
  gynecology: 'Гинекология',
  urology: 'Урология',
  other: 'Другое',
};

export const HistoryScreen: React.FC = () => {
  const { theme } = useTheme();
  const colors = theme.colors as any;

  const [calculations, setCalculations] = useState<Calculation[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = async (isRefreshing = false) => {
    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const response = await calculatorAPI.getHistory();
      setCalculations(response.calculations);
    } catch (error: any) {
      Alert.alert('Ошибка', 'Не удалось загрузить историю');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const handleDelete = async (id: string) => {
    Alert.alert('Удаление', 'Удалить этот расчет?', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          try {
            await calculatorAPI.deleteCalculation(id);
            setCalculations((prev) => prev.filter((calc) => calc.id !== id));
          } catch (error) {
            Alert.alert('Ошибка', 'Не удалось удалить расчет');
          }
        },
      },
    ]);
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'minimal':
        return colors.success;
      case 'moderate':
        return colors.warning;
      case 'significant':
        return colors.caution;
      case 'massive':
        return colors.danger;
      default:
        return colors.onSurfaceVariant;
    }
  };

  const getRiskIcon = (level: string): keyof typeof MaterialCommunityIcons.glyphMap => {
    switch (level) {
      case 'minimal':
        return 'shield-check';
      case 'moderate':
        return 'alert';
      case 'significant':
        return 'alert-octagon';
      case 'massive':
        return 'skull-crossbones';
      default:
        return 'help-circle';
    }
  };

  const getRiskText = (level: string) => {
    switch (level) {
      case 'minimal':
        return 'Минимальная';
      case 'moderate':
        return 'Умеренная';
      case 'significant':
        return 'Значительная';
      case 'massive':
        return 'Массивная';
      default:
        return '';
    }
  };

  const getClassRoman = (cls: string) => {
    switch (cls) {
      case 'class_1': return 'I';
      case 'class_2': return 'II';
      case 'class_3': return 'III';
      case 'class_4': return 'IV';
      default: return '?';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActiveFactors = (params: any) => {
    const factors = params?.additional_factors || {};
    const factorLabels: { [key: string]: string } = {
      coagulopathy: 'Коагулопатия',
      anticoagulants: 'Антикоагулянты',
      hypothermia: 'Гипотермия',
      reoperation: 'Реоперация',
    };

    return Object.entries(factors)
      .filter(([_, value]) => value === true)
      .map(([key]) => factorLabels[key]);
  };

  const renderItem = ({ item }: { item: Calculation }) => {
    const activeFactors = getActiveFactors(item.parameters);
    const surgeryLabel = SURGERY_TYPE_LABELS[item.parameters?.surgery_type] || 'Другое';

    return (
      <Surface
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderLeftWidth: 4,
            borderLeftColor: getRiskColor(item.risk_level),
          }
        ]}
        elevation={1}
      >
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View style={[styles.riskIconContainer, { backgroundColor: getRiskColor(item.risk_level) + '20' }]}>
              <MaterialCommunityIcons
                name={getRiskIcon(item.risk_level)}
                size={20}
                color={getRiskColor(item.risk_level)}
              />
            </View>
            <View>
              <View style={styles.scoreRow}>
                <Text style={[styles.scoreValue, { color: colors.primary }]}>
                  {item.estimated_blood_loss.toFixed(0)}
                </Text>
                <Text style={[styles.scoreMax, { color: colors.onSurfaceVariant }]}> мл ({item.blood_loss_percentage.toFixed(1)}%)</Text>
              </View>
              <Text style={[styles.date, { color: colors.onSurfaceVariant }]}>
                {formatDate(item.created_at)}
              </Text>
            </View>
          </View>
          <IconButton
            icon="delete-outline"
            size={22}
            iconColor={colors.error}
            onPress={() => handleDelete(item.id)}
            style={styles.deleteButton}
          />
        </View>

        {/* Risk Badge */}
        <View style={[styles.riskBadge, { backgroundColor: getRiskColor(item.risk_level) }]}>
          <Text style={styles.riskBadgeText}>
            Класс {getClassRoman(item.blood_loss_class)} — {getRiskText(item.risk_level)}
          </Text>
          <Text style={styles.riskPercentage}>{surgeryLabel}</Text>
        </View>

        {/* Factors */}
        {activeFactors.length > 0 && (
          <View style={styles.factorsContainer}>
            <Text style={[styles.factorsLabel, { color: colors.onSurfaceVariant }]}>
              Дополнительные факторы:
            </Text>
            <View style={styles.factorsList}>
              {activeFactors.map((factor, index) => (
                <View
                  key={index}
                  style={[styles.factorChip, { backgroundColor: colors.surfaceVariant }]}
                >
                  <Text style={[styles.factorChipText, { color: colors.onSurface }]}>{factor}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Interpretation */}
        {item.interpretation && (
          <View style={[styles.interpretationContainer, { borderTopColor: colors.outlineVariant }]}>
            <MaterialCommunityIcons name="information-outline" size={16} color={colors.primary} />
            <Text style={[styles.interpretationText, { color: colors.onSurfaceVariant }]}>
              {item.interpretation}
            </Text>
          </View>
        )}
      </Surface>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.onSurfaceVariant }]}>Загрузка...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={calculations}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHistory(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          calculations.length > 0 ? (
            <View style={styles.listHeader}>
              <MaterialCommunityIcons name="history" size={20} color={colors.primary} />
              <Text style={[styles.listHeaderText, { color: colors.onSurface }]}>
                {calculations.length} {calculations.length === 1 ? 'расчет' : calculations.length < 5 ? 'расчета' : 'расчетов'}
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Surface style={[styles.emptyIcon, { backgroundColor: colors.surfaceVariant }]} elevation={0}>
              <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.onSurfaceVariant} />
            </Surface>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>История пуста</Text>
            <Text style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>
              Здесь будут отображаться ваши расчеты кровопотери
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  list: {
    padding: 16,
    paddingBottom: 32,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  listHeaderText: {
    fontSize: 15,
    fontWeight: '600',
  },
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riskIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  scoreMax: {
    fontSize: 14,
    marginLeft: 2,
  },
  date: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteButton: {
    margin: -8,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 14,
  },
  riskBadgeText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  riskPercentage: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
  },
  factorsContainer: {
    marginTop: 14,
  },
  factorsLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  factorsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  factorChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  factorChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  interpretationContainer: {
    flexDirection: 'row',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  interpretationText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 240,
  },
});
