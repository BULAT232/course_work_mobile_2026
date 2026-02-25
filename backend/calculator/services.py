from typing import Tuple


class BloodLossCalculator:
    """Service for calculating estimated blood loss during surgery"""

    BLOOD_VOLUME_FACTORS = {
        'male': 70,    # ml/kg
        'female': 65,  # ml/kg
    }

    SURGERY_TYPES = {
        'orthopedic_joint': {'name': 'Эндопротезирование сустава', 'range': '300-800 мл'},
        'cardiac': {'name': 'Кардиохирургия', 'range': '500-2000 мл'},
        'abdominal': {'name': 'Абдоминальная хирургия', 'range': '200-1000 мл'},
        'neurosurgery': {'name': 'Нейрохирургия', 'range': '200-1500 мл'},
        'thoracic': {'name': 'Торакальная хирургия', 'range': '300-1000 мл'},
        'vascular': {'name': 'Сосудистая хирургия', 'range': '500-2500 мл'},
        'gynecology': {'name': 'Гинекология', 'range': '100-500 мл'},
        'urology': {'name': 'Урология', 'range': '100-800 мл'},
        'other': {'name': 'Другое', 'range': 'Варьируется'},
    }

    @staticmethod
    def calculate(parameters: dict) -> Tuple[float, float, str, str]:
        """
        Calculate estimated blood loss based on patient parameters.

        Args:
            parameters: Dictionary with patient and surgery parameters

        Returns:
            Tuple[float, float, str, str]: (estimated_blood_loss_ml, blood_loss_percentage, blood_loss_class, risk_level)
        """
        weight = parameters.get('weight', 70)
        gender = parameters.get('gender', 'male')
        hematocrit_initial = parameters.get('hematocrit_initial', 45)
        hematocrit_final = parameters.get('hematocrit_final', 35)

        # Calculate Estimated Blood Volume (EBV)
        blood_volume_factor = BloodLossCalculator.BLOOD_VOLUME_FACTORS.get(gender, 70)
        ebv = weight * blood_volume_factor

        # Calculate Estimated Blood Loss (EBL)
        if hematocrit_initial > 0:
            ebl = ebv * (hematocrit_initial - hematocrit_final) / hematocrit_initial
        else:
            ebl = 0

        # Ensure EBL is not negative
        ebl = max(0, ebl)

        # Calculate Blood Loss Percentage
        if ebv > 0:
            blood_loss_pct = (ebl / ebv) * 100
        else:
            blood_loss_pct = 0

        # Apply additional factors modifier
        additional_factors = parameters.get('additional_factors', {})
        factor_modifier = 1.0
        if additional_factors.get('coagulopathy', False):
            factor_modifier += 0.15
        if additional_factors.get('anticoagulants', False):
            factor_modifier += 0.10
        if additional_factors.get('hypothermia', False):
            factor_modifier += 0.10
        if additional_factors.get('reoperation', False):
            factor_modifier += 0.15

        ebl *= factor_modifier
        blood_loss_pct *= factor_modifier

        # Round values
        ebl = round(ebl, 1)
        blood_loss_pct = round(blood_loss_pct, 1)

        # Determine blood loss class and risk level
        if blood_loss_pct < 15:
            blood_loss_class = 'class_1'
            risk_level = 'minimal'
        elif blood_loss_pct < 30:
            blood_loss_class = 'class_2'
            risk_level = 'moderate'
        elif blood_loss_pct < 40:
            blood_loss_class = 'class_3'
            risk_level = 'significant'
        else:
            blood_loss_class = 'class_4'
            risk_level = 'massive'

        return ebl, blood_loss_pct, blood_loss_class, risk_level

    @staticmethod
    def get_class_description(blood_loss_class: str) -> str:
        """Get Russian description of the blood loss class"""
        descriptions = {
            'class_1': 'Класс I — Минимальная потеря (до 750 мл, <15%)',
            'class_2': 'Класс II — Умеренная потеря (750-1500 мл, 15-30%)',
            'class_3': 'Класс III — Значительная потеря (1500-2000 мл, 30-40%)',
            'class_4': 'Класс IV — Массивная потеря (>2000 мл, >40%)',
        }
        return descriptions.get(blood_loss_class, 'Неизвестный класс')
