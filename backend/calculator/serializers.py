from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User, Calculation


class UserRegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6, max_length=100)
    full_name = serializers.CharField(min_length=1, max_length=100)

    class Meta:
        model = User
        fields = ['email', 'password', 'full_name']

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['full_name']
        )
        return user


class UserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        email = data.get('email')
        password = data.get('password')

        if email and password:
            user = authenticate(username=email, password=password)
            if not user:
                raise serializers.ValidationError('Incorrect email or password')
            if not user.is_active:
                raise serializers.ValidationError('User account is disabled')
            data['user'] = user
        else:
            raise serializers.ValidationError('Must include email and password')

        return data


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'full_name', 'created_at']
        read_only_fields = ['id', 'created_at']


class AdditionalFactorsSerializer(serializers.Serializer):
    coagulopathy = serializers.BooleanField(default=False)
    anticoagulants = serializers.BooleanField(default=False)
    hypothermia = serializers.BooleanField(default=False)
    reoperation = serializers.BooleanField(default=False)


class BloodLossParametersSerializer(serializers.Serializer):
    weight = serializers.FloatField(min_value=1, max_value=500)
    height = serializers.FloatField(min_value=30, max_value=300)
    gender = serializers.ChoiceField(choices=['male', 'female'])
    hematocrit_initial = serializers.FloatField(min_value=1, max_value=100)
    hematocrit_final = serializers.FloatField(min_value=1, max_value=100)
    surgery_type = serializers.ChoiceField(choices=[
        'orthopedic_joint', 'cardiac', 'abdominal', 'neurosurgery',
        'thoracic', 'vascular', 'gynecology', 'urology', 'other',
    ])
    surgery_duration = serializers.IntegerField(min_value=1, max_value=1440)
    additional_factors = AdditionalFactorsSerializer(required=False)


class CalculationCreateSerializer(serializers.Serializer):
    parameters = BloodLossParametersSerializer()


class CalculationSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source='user.id', read_only=True)

    class Meta:
        model = Calculation
        fields = ['id', 'user_id', 'parameters', 'estimated_blood_loss', 'blood_loss_percentage',
                  'blood_loss_class', 'risk_level', 'interpretation', 'created_at']
        read_only_fields = ['id', 'user_id', 'estimated_blood_loss', 'blood_loss_percentage',
                           'blood_loss_class', 'risk_level', 'interpretation', 'created_at']


class CalculationListSerializer(serializers.Serializer):
    calculations = CalculationSerializer(many=True)
    total = serializers.IntegerField()


class StatisticsSerializer(serializers.Serializer):
    total_calculations = serializers.IntegerField()
    average_blood_loss = serializers.FloatField()
    risk_distribution = serializers.DictField(child=serializers.IntegerField())
    recent_blood_losses = serializers.ListField(child=serializers.FloatField())
    recent_dates = serializers.ListField(child=serializers.CharField())


class TokenSerializer(serializers.Serializer):
    access_token = serializers.CharField()
    token_type = serializers.CharField(default='bearer')
