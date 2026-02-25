import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { Text, Button, Surface, TextInput, Checkbox, SegmentedButtons } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { calculatorAPI } from '../services/api';
import { BloodLossParameters, AdditionalFactors } from '../types';
import { useTheme } from '../context/ThemeContext';

const SURGERY_TYPES = [
  { value: 'orthopedic_joint', label: 'Эндопротезирование сустава', range: '300-800 мл' },
  { value: 'cardiac', label: 'Кардиохирургия', range: '500-2000 мл' },
  { value: 'abdominal', label: 'Абдоминальная хирургия', range: '200-1000 мл' },
  { value: 'neurosurgery', label: 'Нейрохирургия', range: '200-1500 мл' },
  { value: 'thoracic', label: 'Торакальная хирургия', range: '300-1000 мл' },
  { value: 'vascular', label: 'Сосудистая хирургия', range: '500-2500 мл' },
  { value: 'gynecology', label: 'Гинекология', range: '100-500 мл' },
  { value: 'urology', label: 'Урология', range: '100-800 мл' },
  { value: 'other', label: 'Другое', range: '' },
];

const ADDITIONAL_FACTORS_LIST = [
  { key: 'coagulopathy', label: 'Коагулопатия', desc: 'Нарушение свёртываемости крови' },
  { key: 'anticoagulants', label: 'Антикоагулянты', desc: 'Приём антикоагулянтов' },
  { key: 'hypothermia', label: 'Гипотермия', desc: 'Снижение температуры тела' },
  { key: 'reoperation', label: 'Повторная операция', desc: 'Реоперация в той же области' },
];

export const CalculatorScreen: React.FC = () => {
  const { theme } = useTheme();
  const colors = theme.colors as any;

  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [hematocritInitial, setHematocritInitial] = useState('');
  const [hematocritFinal, setHematocritFinal] = useState('');
  const [surgeryType, setSurgeryType] = useState('abdominal');
  const [surgeryDuration, setSurgeryDuration] = useState('');
  const [additionalFactors, setAdditionalFactors] = useState<AdditionalFactors>({
    coagulopathy: false,
    anticoagulants: false,
    hypothermia: false,
    reoperation: false,
  });
  const [showSurgeryPicker, setShowSurgeryPicker] = useState(false);

  const [result, setResult] = useState<{
    estimated_blood_loss: number;
    blood_loss_percentage: number;
    blood_loss_class: string;
    risk_level: string;
    interpretation: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleFactor = (key: keyof AdditionalFactors) => {
    setAdditionalFactors((prev) => ({ ...prev, [key]: !prev[key] }));
    setResult(null);
  };

  const calculateBloodLoss = async () => {
    setErrorMessage(null);

    if (!weight || !height || !hematocritInitial || !hematocritFinal || !surgeryDuration) {
      setErrorMessage('Заполните все обязательные поля');
      return;
    }

    const hctInitial = parseFloat(hematocritInitial);
    const hctFinal = parseFloat(hematocritFinal);

    if (hctFinal >= hctInitial) {
      setErrorMessage('Конечный гематокрит должен быть меньше начального');
      return;
    }

    const parameters: BloodLossParameters = {
      weight: parseFloat(weight),
      height: parseFloat(height),
      gender,
      hematocrit_initial: hctInitial,
      hematocrit_final: hctFinal,
      surgery_type: surgeryType,
      surgery_duration: parseInt(surgeryDuration),
      additional_factors: additionalFactors,
    };

    setLoading(true);
    try {
      const response = await calculatorAPI.calculate(parameters);
      setResult({
        estimated_blood_loss: response.estimated_blood_loss,
        blood_loss_percentage: response.blood_loss_percentage,
        blood_loss_class: response.blood_loss_class,
        risk_level: response.risk_level,
        interpretation: response.interpretation,
      });
    } catch (error: any) {
      setErrorMessage(error.response?.data?.detail || 'Не удалось выполнить расчет');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setWeight('');
    setHeight('');
    setGender('male');
    setHematocritInitial('');
    setHematocritFinal('');
    setSurgeryType('abdominal');
    setSurgeryDuration('');
    setAdditionalFactors({
      coagulopathy: false,
      anticoagulants: false,
      hypothermia: false,
      reoperation: false,
    });
    setResult(null);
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
        return 'Класс I — Минимальная';
      case 'moderate':
        return 'Класс II — Умеренная';
      case 'significant':
        return 'Класс III — Значительная';
      case 'massive':
        return 'Класс IV — Массивная';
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

  const selectedSurgery = SURGERY_TYPES.find((s) => s.value === surgeryType);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Surface style={[styles.headerIcon, { backgroundColor: colors.primaryContainer }]} elevation={0}>
            <MaterialCommunityIcons name="blood-bag" size={32} color={colors.primary} />
          </Surface>
          <Text style={[styles.title, { color: colors.onBackground }]}>Калькулятор кровопотери</Text>
          <Text style={[styles.subtitle, { color: colors.onSurfaceVariant }]}>
            Примерный расчёт потери крови во время операции
          </Text>
        </View>

        {/* Patient Parameters */}
        <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="account" size={22} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Данные пациента</Text>
          </View>

          <View style={styles.row}>
            <TextInput
              label="Вес (кг)"
              value={weight}
              onChangeText={setWeight}
              mode="outlined"
              keyboardType="decimal-pad"
              style={styles.halfInput}
              outlineStyle={styles.inputOutline}
              left={<TextInput.Icon icon="weight-kilogram" />}
            />
            <TextInput
              label="Рост (см)"
              value={height}
              onChangeText={setHeight}
              mode="outlined"
              keyboardType="decimal-pad"
              style={styles.halfInput}
              outlineStyle={styles.inputOutline}
              left={<TextInput.Icon icon="human-male-height" />}
            />
          </View>

          <Text style={[styles.fieldLabel, { color: colors.onSurfaceVariant }]}>Пол</Text>
          <SegmentedButtons
            value={gender}
            onValueChange={(value) => setGender(value as 'male' | 'female')}
            buttons={[
              { value: 'male', label: 'Мужской', icon: 'gender-male' },
              { value: 'female', label: 'Женский', icon: 'gender-female' },
            ]}
            style={styles.segmented}
          />

          <Text style={[styles.fieldLabel, { color: colors.onSurfaceVariant }]}>Гематокрит</Text>
          <TextInput
            label="Начальный гематокрит (%)"
            value={hematocritInitial}
            onChangeText={setHematocritInitial}
            mode="outlined"
            keyboardType="decimal-pad"
            style={styles.fullInput}
            outlineStyle={styles.inputOutline}
            left={<TextInput.Icon icon="test-tube" />}
          />
          <Text style={[styles.hintText, { color: colors.onSurfaceVariant }]}>
            До операции (норма: муж. 40-54%, жен. 36-48%)
          </Text>
          <TextInput
            label="Конечный гематокрит (%)"
            value={hematocritFinal}
            onChangeText={setHematocritFinal}
            mode="outlined"
            keyboardType="decimal-pad"
            style={styles.fullInput}
            outlineStyle={styles.inputOutline}
            left={<TextInput.Icon icon="test-tube-off" />}
          />
          <Text style={[styles.hintText, { color: colors.onSurfaceVariant }]}>
            Во время / после операции (меньше начального)
          </Text>
        </Surface>

        {/* Surgery Parameters */}
        <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="hospital-box" size={22} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Параметры операции</Text>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.onSurfaceVariant }]}>Тип операции</Text>
          <Pressable onPress={() => setShowSurgeryPicker(!showSurgeryPicker)}>
            <Surface style={[styles.pickerButton, { backgroundColor: colors.surfaceVariant }]} elevation={0}>
              <View style={styles.pickerContent}>
                <MaterialCommunityIcons name="medical-bag" size={20} color={colors.primary} />
                <View style={styles.pickerTextContainer}>
                  <Text style={[styles.pickerLabel, { color: colors.onSurface }]}>
                    {selectedSurgery?.label || 'Выберите тип'}
                  </Text>
                  {selectedSurgery?.range ? (
                    <Text style={[styles.pickerRange, { color: colors.onSurfaceVariant }]}>
                      Типичная кровопотеря: {selectedSurgery.range}
                    </Text>
                  ) : null}
                </View>
                <MaterialCommunityIcons
                  name={showSurgeryPicker ? 'chevron-up' : 'chevron-down'}
                  size={24}
                  color={colors.onSurfaceVariant}
                />
              </View>
            </Surface>
          </Pressable>

          {showSurgeryPicker && (
            <View style={[styles.pickerDropdown, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
              {SURGERY_TYPES.map((type) => (
                <Pressable
                  key={type.value}
                  onPress={() => {
                    setSurgeryType(type.value);
                    setShowSurgeryPicker(false);
                    setResult(null);
                  }}
                  style={[
                    styles.pickerOption,
                    surgeryType === type.value && { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <Text style={[styles.pickerOptionLabel, { color: colors.onSurface }]}>{type.label}</Text>
                  {type.range ? (
                    <Text style={[styles.pickerOptionRange, { color: colors.onSurfaceVariant }]}>{type.range}</Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )}

          <TextInput
            label="Продолжительность (мин)"
            value={surgeryDuration}
            onChangeText={setSurgeryDuration}
            mode="outlined"
            keyboardType="number-pad"
            style={styles.fullInput}
            outlineStyle={styles.inputOutline}
            left={<TextInput.Icon icon="clock-outline" />}
          />
        </Surface>

        {/* Additional Factors */}
        <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="alert-circle" size={22} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Дополнительные факторы</Text>
          </View>

          {ADDITIONAL_FACTORS_LIST.map((factor, index) => (
            <Pressable
              key={factor.key}
              onPress={() => toggleFactor(factor.key as keyof AdditionalFactors)}
              style={[
                styles.factorItem,
                {
                  backgroundColor: additionalFactors[factor.key as keyof AdditionalFactors]
                    ? colors.primaryContainer
                    : 'transparent',
                },
                index < ADDITIONAL_FACTORS_LIST.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
              ]}
            >
              <View style={styles.factorContent}>
                <Text style={[styles.factorLabel, { color: colors.onSurface }]}>{factor.label}</Text>
                <Text style={[styles.factorDesc, { color: colors.onSurfaceVariant }]}>{factor.desc}</Text>
              </View>
              <Checkbox
                status={additionalFactors[factor.key as keyof AdditionalFactors] ? 'checked' : 'unchecked'}
                onPress={() => toggleFactor(factor.key as keyof AdditionalFactors)}
                color={colors.primary}
              />
            </Pressable>
          ))}
        </Surface>

        {/* Result Card */}
        {result && (
          <Surface
            style={[
              styles.resultCard,
              {
                backgroundColor: colors.surface,
                borderLeftWidth: 4,
                borderLeftColor: getRiskColor(result.risk_level),
              }
            ]}
            elevation={2}
          >
            <View style={styles.resultHeader}>
              <View style={[styles.resultIcon, { backgroundColor: getRiskColor(result.risk_level) + '20' }]}>
                <MaterialCommunityIcons
                  name={getRiskIcon(result.risk_level)}
                  size={28}
                  color={getRiskColor(result.risk_level)}
                />
              </View>
              <View style={styles.resultHeaderText}>
                <Text style={[styles.resultTitle, { color: colors.onSurface }]}>Результат</Text>
                <Text style={[styles.resultRisk, { color: getRiskColor(result.risk_level) }]}>
                  {getRiskText(result.risk_level)}
                </Text>
              </View>
            </View>

            <View style={styles.resultStats}>
              <View style={styles.resultStatItem}>
                <Text style={[styles.resultStatValue, { color: colors.primary }]}>
                  {result.estimated_blood_loss.toFixed(0)}
                </Text>
                <Text style={[styles.resultStatLabel, { color: colors.onSurfaceVariant }]}>мл крови</Text>
              </View>
              <View style={[styles.resultStatDivider, { backgroundColor: colors.outlineVariant }]} />
              <View style={styles.resultStatItem}>
                <Text style={[styles.resultStatValue, { color: getRiskColor(result.risk_level) }]}>
                  {result.blood_loss_percentage.toFixed(1)}%
                </Text>
                <Text style={[styles.resultStatLabel, { color: colors.onSurfaceVariant }]}>от объёма</Text>
              </View>
              <View style={[styles.resultStatDivider, { backgroundColor: colors.outlineVariant }]} />
              <View style={styles.resultStatItem}>
                <Text style={[styles.resultStatValue, { color: getRiskColor(result.risk_level) }]}>
                  {getClassRoman(result.blood_loss_class)}
                </Text>
                <Text style={[styles.resultStatLabel, { color: colors.onSurfaceVariant }]}>класс</Text>
              </View>
            </View>

            {result.interpretation && (
              <View style={[styles.interpretationBox, { backgroundColor: colors.surfaceVariant }]}>
                <MaterialCommunityIcons name="information" size={18} color={colors.primary} />
                <Text style={[styles.interpretationText, { color: colors.onSurface }]}>
                  {result.interpretation}
                </Text>
              </View>
            )}
          </Surface>
        )}

        {/* Error Message */}
        {errorMessage && (
          <Surface style={[styles.errorCard, { backgroundColor: colors.dangerContainer }]} elevation={0}>
            <MaterialCommunityIcons name="alert-circle" size={20} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
          </Surface>
        )}

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={calculateBloodLoss}
            loading={loading}
            disabled={loading}
            style={[styles.calculateButton, { borderRadius: 16 }]}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
            icon="calculator"
          >
            Рассчитать
          </Button>

          <Button
            mode="outlined"
            onPress={resetForm}
            style={[styles.resetButton, { borderRadius: 16, borderColor: colors.outline }]}
            contentStyle={styles.buttonContent}
            labelStyle={[styles.buttonLabel, { color: colors.onSurface }]}
            icon="refresh"
          >
            Сбросить
          </Button>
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
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  sectionCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  halfInput: {
    flex: 1,
  },
  fullInput: {
    marginTop: 12,
  },
  inputOutline: {
    borderRadius: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
    marginLeft: 4,
  },
  hintText: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
    marginLeft: 4,
  },
  segmented: {
    marginBottom: 16,
  },
  pickerButton: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 4,
  },
  pickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pickerTextContainer: {
    flex: 1,
  },
  pickerLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  pickerRange: {
    fontSize: 12,
    marginTop: 2,
  },
  pickerDropdown: {
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  pickerOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pickerOptionLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  pickerOptionRange: {
    fontSize: 12,
    marginTop: 2,
  },
  factorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  factorContent: {
    flex: 1,
  },
  factorLabel: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  factorDesc: {
    fontSize: 12,
  },
  resultCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  resultHeaderText: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  resultRisk: {
    fontSize: 20,
    fontWeight: '700',
  },
  resultStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  resultStatValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 2,
  },
  resultStatLabel: {
    fontSize: 12,
  },
  resultStatDivider: {
    width: 1,
    height: 40,
    marginHorizontal: 8,
  },
  interpretationBox: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 12,
    gap: 10,
  },
  interpretationText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  buttonContainer: {
    gap: 12,
  },
  calculateButton: {
    elevation: 2,
  },
  resetButton: {},
  buttonContent: {
    paddingVertical: 8,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
