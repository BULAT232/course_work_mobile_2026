import logging
from django.conf import settings

logger = logging.getLogger(__name__)


class GigaChatService:
    """Service for generating blood loss interpretations using GigaChat API"""

    SURGERY_TYPE_NAMES = {
        'orthopedic_joint': 'Эндопротезирование сустава',
        'cardiac': 'Кардиохирургия',
        'abdominal': 'Абдоминальная хирургия',
        'neurosurgery': 'Нейрохирургия',
        'thoracic': 'Торакальная хирургия',
        'vascular': 'Сосудистая хирургия',
        'gynecology': 'Гинекология',
        'urology': 'Урология',
        'other': 'Другое',
    }

    ADDITIONAL_FACTOR_DESCRIPTIONS = {
        'coagulopathy': 'Коагулопатия',
        'anticoagulants': 'Приём антикоагулянтов',
        'hypothermia': 'Гипотермия',
        'reoperation': 'Повторная операция',
    }

    def __init__(self):
        self.credentials = settings.GIGACHAT_CREDENTIALS
        self.client = None

    def _get_client(self):
        """Lazy initialization of GigaChat client"""
        if self.client is None and self.credentials:
            try:
                from gigachat import GigaChat
                self.client = GigaChat(
                    credentials=self.credentials,
                    scope="GIGACHAT_API_PERS",
                    model="GigaChat",
                    verify_ssl_certs=False,
                )
            except Exception as e:
                logger.error(f"Failed to initialize GigaChat client: {e}")
                self.client = None
        return self.client

    def generate_interpretation(self, parameters: dict, ebl: float, blood_loss_pct: float,
                                blood_loss_class: str, risk_level: str) -> str:
        """
        Generate detailed interpretation using GigaChat API

        Args:
            parameters: Patient and surgery parameters
            ebl: Estimated blood loss in ml
            blood_loss_pct: Blood loss as percentage
            blood_loss_class: Classification (class_1 to class_4)
            risk_level: Risk level string

        Returns:
            Detailed interpretation text
        """
        client = self._get_client()

        if not client:
            return self._get_fallback_interpretation(parameters, ebl, blood_loss_pct, blood_loss_class, risk_level)

        gender = parameters.get('gender', 'male')
        gender_ru = 'мужской' if gender == 'male' else 'женский'
        surgery_type = parameters.get('surgery_type', 'other')
        surgery_name = self.SURGERY_TYPE_NAMES.get(surgery_type, 'Другое')

        # Build additional factors text
        additional_factors = parameters.get('additional_factors', {})
        active_factors = [
            self.ADDITIONAL_FACTOR_DESCRIPTIONS[key]
            for key, value in additional_factors.items()
            if value and key in self.ADDITIONAL_FACTOR_DESCRIPTIONS
        ]
        factors_text = ", ".join(active_factors) if active_factors else "отсутствуют"

        risk_level_ru = {
            'minimal': 'минимальный',
            'moderate': 'умеренный',
            'significant': 'значительный',
            'massive': 'массивный',
        }.get(risk_level, risk_level)

        class_roman = {
            'class_1': 'I',
            'class_2': 'II',
            'class_3': 'III',
            'class_4': 'IV',
        }.get(blood_loss_class, '?')

        prompt = f"""Ты — медицинский консультант. Проведена оценка потери крови во время операции.

Данные пациента:
- Пол: {gender_ru}
- Вес: {parameters.get('weight', 70)} кг
- Рост: {parameters.get('height', 170)} см
- Начальный гематокрит: {parameters.get('hematocrit_initial', 45)}%
- Конечный гематокрит: {parameters.get('hematocrit_final', 35)}%
- Тип операции: {surgery_name}
- Продолжительность операции: {parameters.get('surgery_duration', 60)} мин
- Дополнительные факторы: {factors_text}

Результаты расчёта:
- Расчётная кровопотеря: {ebl:.0f} мл
- Процент кровопотери: {blood_loss_pct:.1f}%
- Класс кровопотери: {class_roman} ({risk_level_ru})

Напиши краткую (3-5 предложений) персонализированную интерпретацию результатов для врача. Укажи:
1. Что означает данный объём кровопотери
2. На какие факторы обратить внимание
3. Общие рекомендации по восполнению кровопотери

Отвечай на русском языке, профессиональным медицинским языком."""

        try:
            response = client.chat(prompt)
            interpretation = response.choices[0].message.content
            return interpretation.strip()
        except Exception as e:
            logger.error(f"GigaChat API error: {e}")
            return self._get_fallback_interpretation(parameters, ebl, blood_loss_pct, blood_loss_class, risk_level)

    def _get_fallback_interpretation(self, parameters: dict, ebl: float, blood_loss_pct: float,
                                      blood_loss_class: str, risk_level: str) -> str:
        """Fallback interpretation when GigaChat is unavailable"""
        class_roman = {
            'class_1': 'I',
            'class_2': 'II',
            'class_3': 'III',
            'class_4': 'IV',
        }.get(blood_loss_class, '?')

        surgery_type = parameters.get('surgery_type', 'other')
        surgery_name = self.SURGERY_TYPE_NAMES.get(surgery_type, 'Другое')

        additional_factors = parameters.get('additional_factors', {})
        active_factors = [
            self.ADDITIONAL_FACTOR_DESCRIPTIONS[key]
            for key, value in additional_factors.items()
            if value and key in self.ADDITIONAL_FACTOR_DESCRIPTIONS
        ]

        interpretations = {
            'minimal': (
                f"Расчётная кровопотеря: {ebl:.0f} мл ({blood_loss_pct:.1f}%). "
                f"Класс {class_roman} — минимальная кровопотеря. "
                f"Тип операции: {surgery_name}. "
                "Гемодинамика обычно стабильна. Инфузионная терапия кристаллоидами, как правило, достаточна."
            ),
            'moderate': (
                f"Расчётная кровопотеря: {ebl:.0f} мл ({blood_loss_pct:.1f}%). "
                f"Класс {class_roman} — умеренная кровопотеря. "
                f"Тип операции: {surgery_name}. "
                "Рекомендуется активная инфузионная терапия. Контроль гемодинамики и показателей гемоглобина."
            ),
            'significant': (
                f"Расчётная кровопотеря: {ebl:.0f} мл ({blood_loss_pct:.1f}%). "
                f"Класс {class_roman} — значительная кровопотеря. "
                f"Тип операции: {surgery_name}. "
                "Необходима гемотрансфузия. Показан мониторинг в условиях реанимации."
            ),
            'massive': (
                f"Расчётная кровопотеря: {ebl:.0f} мл ({blood_loss_pct:.1f}%). "
                f"Класс {class_roman} — массивная кровопотеря. "
                f"Тип операции: {surgery_name}. "
                "Требуется массивная гемотрансфузия и интенсивная терапия. Высокий риск геморрагического шока."
            ),
        }

        base_text = interpretations.get(risk_level, f"Расчётная кровопотеря: {ebl:.0f} мл.")

        if active_factors:
            factors_text = " Дополнительные факторы риска: " + "; ".join(active_factors) + "."
            return base_text + factors_text

        return base_text


gigachat_service = GigaChatService()
