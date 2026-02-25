import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, Alert, RefreshControl } from 'react-native';
import { Text, ActivityIndicator, Surface } from 'react-native-paper';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { calculatorAPI } from '../services/api';
import { Statistics } from '../types';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';

const screenWidth = Dimensions.get('window').width;

export const StatisticsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const colors = theme.colors as any;

  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadStatistics = async (isRefreshing = false) => {
    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const data = await calculatorAPI.getStatistics();
      setStatistics(data);
    } catch (error: any) {
      Alert.alert('Ошибка', 'Не удалось загрузить статистику');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadStatistics();
    }, [])
  );

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.onSurfaceVariant }]}>Загрузка...</Text>
      </View>
    );
  }

  if (!statistics || statistics.total_calculations === 0) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <Surface style={[styles.emptyIcon, { backgroundColor: colors.surfaceVariant }]} elevation={0}>
          <MaterialCommunityIcons name="chart-line" size={48} color={colors.onSurfaceVariant} />
        </Surface>
        <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>Нет данных</Text>
        <Text style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>
          Выполните несколько расчетов для отображения статистики
        </Text>
      </View>
    );
  }

  const chartConfig = {
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    color: (opacity = 1) => isDark
      ? `rgba(248, 113, 113, ${opacity})`
      : `rgba(220, 38, 38, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    labelColor: () => colors.onSurfaceVariant,
    propsForBackgroundLines: {
      stroke: colors.outlineVariant,
      strokeDasharray: '',
    },
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadStatistics(true)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <MaterialCommunityIcons name="chart-areaspline" size={28} color={colors.primary} />
          <Text style={[styles.title, { color: colors.onBackground }]}>Статистика</Text>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <Surface style={[styles.summaryCard, { backgroundColor: colors.surface }]} elevation={1}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.primaryContainer }]}>
              <MaterialCommunityIcons name="calculator-variant" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.summaryValue, { color: colors.primary }]}>
              {statistics.total_calculations}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}>Всего расчетов</Text>
          </Surface>

          <Surface style={[styles.summaryCard, { backgroundColor: colors.surface }]} elevation={1}>
            <View style={[styles.summaryIcon, { backgroundColor: colors.secondaryContainer }]}>
              <MaterialCommunityIcons name="water" size={22} color={colors.secondary} />
            </View>
            <Text style={[styles.summaryValue, { color: colors.secondary }]}>
              {statistics.average_blood_loss.toFixed(0)}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.onSurfaceVariant }]}>Средняя потеря (мл)</Text>
          </Surface>
        </View>

        {/* Risk Distribution */}
        <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="chart-pie" size={22} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.onSurface }]}>Распределение по классам</Text>
          </View>

          <View style={styles.riskContainer}>
            <RiskItem
              label="Класс I — Минимальная"
              count={statistics.risk_distribution.minimal}
              total={statistics.total_calculations}
              color={colors.success}
              icon="shield-check"
              textColor={colors.onSurface}
              subtextColor={colors.onSurfaceVariant}
            />
            <RiskItem
              label="Класс II — Умеренная"
              count={statistics.risk_distribution.moderate}
              total={statistics.total_calculations}
              color={colors.warning}
              icon="alert"
              textColor={colors.onSurface}
              subtextColor={colors.onSurfaceVariant}
            />
            <RiskItem
              label="Класс III — Значительная"
              count={statistics.risk_distribution.significant}
              total={statistics.total_calculations}
              color={colors.caution}
              icon="alert-octagon"
              textColor={colors.onSurface}
              subtextColor={colors.onSurfaceVariant}
            />
            <RiskItem
              label="Класс IV — Массивная"
              count={statistics.risk_distribution.massive}
              total={statistics.total_calculations}
              color={colors.danger}
              icon="skull-crossbones"
              textColor={colors.onSurface}
              subtextColor={colors.onSurfaceVariant}
            />
          </View>
        </Surface>

        {/* Recent Blood Loss Chart */}
        {statistics.recent_blood_losses.length > 1 && (
          <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="chart-timeline-variant" size={22} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.onSurface }]}>Динамика кровопотери (мл)</Text>
            </View>
            <View style={styles.chartContainer}>
              <LineChart
                data={{
                  labels: statistics.recent_dates.map(d => d.slice(0, 5)),
                  datasets: [
                    {
                      data: statistics.recent_blood_losses,
                      color: (opacity = 1) => colors.primary,
                      strokeWidth: 3,
                    },
                  ],
                }}
                width={screenWidth - 64}
                height={200}
                chartConfig={{
                  ...chartConfig,
                  fillShadowGradientFrom: colors.primary,
                  fillShadowGradientTo: colors.surface,
                  fillShadowGradientOpacity: 0.2,
                }}
                bezier
                style={styles.chart}
                yAxisSuffix=""
                yAxisInterval={1}
                fromZero
                withDots={true}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLabels={true}
                withHorizontalLabels={true}
              />
            </View>
          </Surface>
        )}

        {/* Risk Bar Chart */}
        {(statistics.risk_distribution.minimal > 0 ||
          statistics.risk_distribution.moderate > 0 ||
          statistics.risk_distribution.significant > 0 ||
          statistics.risk_distribution.massive > 0) && (
          <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="chart-bar" size={22} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.onSurface }]}>График по классам</Text>
            </View>
            <View style={styles.chartContainer}>
              <BarChart
                data={{
                  labels: ['I', 'II', 'III', 'IV'],
                  datasets: [
                    {
                      data: [
                        statistics.risk_distribution.minimal,
                        statistics.risk_distribution.moderate,
                        statistics.risk_distribution.significant,
                        statistics.risk_distribution.massive,
                      ],
                    },
                  ],
                }}
                width={screenWidth - 64}
                height={200}
                chartConfig={chartConfig}
                style={styles.chart}
                yAxisSuffix=""
                fromZero
                showValuesOnTopOfBars
                withInnerLines={true}
              />
            </View>
          </Surface>
        )}
      </View>
    </ScrollView>
  );
};

interface RiskItemProps {
  label: string;
  count: number;
  total: number;
  color: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  textColor: string;
  subtextColor: string;
}

const RiskItem: React.FC<RiskItemProps> = ({
  label,
  count,
  total,
  color,
  icon,
  textColor,
  subtextColor,
}) => {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <View style={styles.riskItem}>
      <View style={styles.riskItemLeft}>
        <View style={[styles.riskIcon, { backgroundColor: color + '20' }]}>
          <MaterialCommunityIcons name={icon} size={18} color={color} />
        </View>
        <View style={styles.riskItemContent}>
          <Text style={[styles.riskLabel, { color: textColor }]}>{label}</Text>
          <View style={styles.riskProgressContainer}>
            <View style={[styles.riskProgress, { backgroundColor: color + '30' }]}>
              <View style={[styles.riskProgressFill, { backgroundColor: color, width: `${percentage}%` }]} />
            </View>
            <Text style={[styles.riskPercentage, { color: subtextColor }]}>{percentage}%</Text>
          </View>
        </View>
      </View>
      <Text style={[styles.riskCount, { color: color }]}>{count}</Text>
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
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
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
    maxWidth: 260,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  card: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  riskContainer: {
    gap: 16,
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  riskItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  riskIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  riskItemContent: {
    flex: 1,
  },
  riskLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  riskProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  riskProgress: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  riskProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  riskPercentage: {
    fontSize: 12,
    fontWeight: '500',
    width: 35,
  },
  riskCount: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 12,
  },
  chartContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  chart: {
    borderRadius: 16,
  },
});
