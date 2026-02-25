import React from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { Card, Text, Button, Avatar, Surface, SegmentedButtons, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, themeType, setThemeType, isDark } = useTheme();
  const colors = theme.colors as any;

  const handleLogout = () => {
    Alert.alert('Выход', 'Вы уверены, что хотите выйти?', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Выйти',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  if (!user) {
    return null;
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Profile Header */}
        <Surface style={[styles.profileCard, { backgroundColor: colors.surface }]} elevation={2}>
          <View style={styles.profileHeader}>
            <View style={[styles.avatarContainer, { backgroundColor: colors.primaryContainer }]}>
              <Avatar.Text
                size={80}
                label={getInitials(user.full_name)}
                style={{ backgroundColor: colors.primary }}
                labelStyle={{ color: colors.onPrimary, fontWeight: '700' }}
              />
            </View>
            <Text style={[styles.name, { color: colors.onSurface }]}>{user.full_name}</Text>
            <Text style={[styles.email, { color: colors.onSurfaceVariant }]}>{user.email}</Text>
            <View style={[styles.memberBadge, { backgroundColor: colors.primaryContainer }]}>
              <MaterialCommunityIcons name="calendar-check" size={14} color={colors.primary} />
              <Text style={[styles.memberSince, { color: colors.primary }]}>
                Участник с {formatDate(user.created_at)}
              </Text>
            </View>
          </View>
        </Surface>

        {/* Theme Selector */}
        <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons
              name={isDark ? 'moon-waning-crescent' : 'white-balance-sunny'}
              size={24}
              color={colors.primary}
            />
            <Text style={[styles.cardTitle, { color: colors.onSurface }]}>Тема оформления</Text>
          </View>
          <SegmentedButtons
            value={themeType}
            onValueChange={(value) => setThemeType(value as 'light' | 'dark' | 'system')}
            buttons={[
              {
                value: 'light',
                label: 'Светлая',
                icon: 'white-balance-sunny',
              },
              {
                value: 'dark',
                label: 'Темная',
                icon: 'moon-waning-crescent',
              },
              {
                value: 'system',
                label: 'Авто',
                icon: 'cellphone',
              },
            ]}
            style={styles.segmentedButtons}
          />
        </Surface>

        {/* About App */}
        <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="information" size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.onSurface }]}>О приложении</Text>
          </View>
          <Text style={[styles.infoText, { color: colors.onSurfaceVariant }]}>
            Blood Loss Calculator — приложение для примерного расчёта потери крови
            во время хирургических операций.
          </Text>
          <Text style={[styles.infoText, { color: colors.onSurfaceVariant }]}>
            Расчёт основан на формуле EBV/EBL с учётом гематокрита, типа операции
            и дополнительных факторов риска.
          </Text>
        </Surface>

        {/* Risk Interpretation */}
        <Surface style={[styles.card, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="chart-bar" size={24} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.onSurface }]}>Классификация кровопотери</Text>
          </View>

          <View style={styles.interpretationItem}>
            <View style={[styles.riskIndicator, { backgroundColor: colors.success }]}>
              <MaterialCommunityIcons name="shield-check" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.interpretationContent}>
              <Text style={[styles.interpretationTitle, { color: colors.onSurface }]}>Класс I — Минимальная</Text>
              <Text style={[styles.interpretationDesc, { color: colors.onSurfaceVariant }]}>
                До 15% ОЦК (до 750 мл)
              </Text>
            </View>
          </View>

          <Divider style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />

          <View style={styles.interpretationItem}>
            <View style={[styles.riskIndicator, { backgroundColor: colors.warning }]}>
              <MaterialCommunityIcons name="alert" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.interpretationContent}>
              <Text style={[styles.interpretationTitle, { color: colors.onSurface }]}>Класс II — Умеренная</Text>
              <Text style={[styles.interpretationDesc, { color: colors.onSurfaceVariant }]}>
                15-30% ОЦК (750-1500 мл)
              </Text>
            </View>
          </View>

          <Divider style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />

          <View style={styles.interpretationItem}>
            <View style={[styles.riskIndicator, { backgroundColor: colors.caution }]}>
              <MaterialCommunityIcons name="alert-octagon" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.interpretationContent}>
              <Text style={[styles.interpretationTitle, { color: colors.onSurface }]}>Класс III — Значительная</Text>
              <Text style={[styles.interpretationDesc, { color: colors.onSurfaceVariant }]}>
                30-40% ОЦК (1500-2000 мл)
              </Text>
            </View>
          </View>

          <Divider style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />

          <View style={styles.interpretationItem}>
            <View style={[styles.riskIndicator, { backgroundColor: colors.danger }]}>
              <MaterialCommunityIcons name="skull-crossbones" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.interpretationContent}>
              <Text style={[styles.interpretationTitle, { color: colors.onSurface }]}>Класс IV — Массивная</Text>
              <Text style={[styles.interpretationDesc, { color: colors.onSurfaceVariant }]}>
                Более 40% ОЦК (более 2000 мл)
              </Text>
            </View>
          </View>
        </Surface>

        {/* Logout Button */}
        <Button
          mode="contained"
          onPress={handleLogout}
          style={styles.logoutButton}
          contentStyle={styles.logoutButtonContent}
          buttonColor={colors.error}
          textColor={colors.onError}
          icon="logout"
        >
          Выйти из аккаунта
        </Button>

        <View style={styles.footer}>
          <Text style={[styles.version, { color: colors.onSurfaceVariant }]}>
            Версия 1.0.0
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  profileCard: {
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  avatarContainer: {
    padding: 8,
    borderRadius: 52,
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    marginBottom: 12,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  memberSince: {
    fontSize: 13,
    fontWeight: '500',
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
    gap: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  segmentedButtons: {
    marginTop: 4,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  interpretationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  riskIndicator: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  interpretationContent: {
    flex: 1,
  },
  interpretationTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  interpretationDesc: {
    fontSize: 13,
  },
  divider: {
    marginVertical: 8,
  },
  logoutButton: {
    borderRadius: 16,
    marginTop: 8,
  },
  logoutButtonContent: {
    paddingVertical: 8,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
  },
  version: {
    fontSize: 13,
  },
});
