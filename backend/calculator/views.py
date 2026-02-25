from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404

from .models import User, Calculation
from .serializers import (
    UserRegisterSerializer,
    UserLoginSerializer,
    UserSerializer,
    CalculationCreateSerializer,
    CalculationSerializer,
    TokenSerializer,
    StatisticsSerializer,
)
from .services import BloodLossCalculator
from .gigachat_service import gigachat_service


class RootView(APIView):
    """Root endpoint"""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({
            "message": "Blood Loss Calculator API",
            "version": "1.0.0",
            "docs": "/docs"
        })


class HealthCheckView(APIView):
    """Health check endpoint"""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "healthy"})


class RegisterView(generics.CreateAPIView):
    """Register a new user"""
    permission_classes = [AllowAny]
    serializer_class = UserRegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        # Check if user already exists
        if User.objects.filter(email=request.data.get('email')).exists():
            return Response(
                {"detail": "Email already registered"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        user_serializer = UserSerializer(user)
        return Response(user_serializer.data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Login user and return JWT token"""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                {"detail": "Incorrect email or password"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)

        # Set custom claim to match FastAPI format
        refresh['sub'] = str(user.id)

        return Response({
            "access_token": str(refresh.access_token),
            "token_type": "bearer"
        })


class MeView(APIView):
    """Get current user information"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


class CalculationListCreateView(APIView):
    """List and create calculations"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get user's calculation history"""
        skip = int(request.query_params.get('skip', 0))
        limit = int(request.query_params.get('limit', 100))

        calculations = Calculation.objects.filter(user=request.user)[skip:skip + limit]
        total = Calculation.objects.filter(user=request.user).count()

        serializer = CalculationSerializer(calculations, many=True)
        return Response({
            "calculations": serializer.data,
            "total": total
        })

    def post(self, request):
        """Create a new blood loss calculation"""
        serializer = CalculationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        parameters = serializer.validated_data['parameters']

        # Calculate blood loss
        calculator = BloodLossCalculator()
        ebl, blood_loss_pct, blood_loss_class, risk_level = calculator.calculate(parameters)

        # Generate interpretation using GigaChat
        interpretation = gigachat_service.generate_interpretation(
            parameters=parameters,
            ebl=ebl,
            blood_loss_pct=blood_loss_pct,
            blood_loss_class=blood_loss_class,
            risk_level=risk_level,
        )

        # Save calculation
        calculation = Calculation.objects.create(
            user=request.user,
            parameters=parameters,
            estimated_blood_loss=ebl,
            blood_loss_percentage=blood_loss_pct,
            blood_loss_class=blood_loss_class,
            risk_level=risk_level,
            interpretation=interpretation,
        )

        response_serializer = CalculationSerializer(calculation)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class CalculationDetailView(APIView):
    """Get or delete specific calculation"""
    permission_classes = [IsAuthenticated]

    def get(self, request, calculation_id):
        """Get specific calculation by ID"""
        calculation = get_object_or_404(
            Calculation,
            id=calculation_id,
            user=request.user
        )
        serializer = CalculationSerializer(calculation)
        return Response(serializer.data)

    def delete(self, request, calculation_id):
        """Delete a calculation"""
        calculation = get_object_or_404(
            Calculation,
            id=calculation_id,
            user=request.user
        )
        calculation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StatisticsView(APIView):
    """Get user's calculation statistics"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user_calculations = Calculation.objects.filter(user=request.user)

        # Total calculations
        total = user_calculations.count()

        # Average blood loss
        avg_blood_loss = user_calculations.aggregate(Avg('estimated_blood_loss'))['estimated_blood_loss__avg'] or 0.0

        # Risk distribution
        risk_counts = user_calculations.values('risk_level').annotate(count=Count('id'))
        risk_distribution = {
            "minimal": 0,
            "moderate": 0,
            "significant": 0,
            "massive": 0,
        }
        for item in risk_counts:
            risk_distribution[item['risk_level']] = item['count']

        # Recent blood losses (last 10 for chart)
        recent_calcs = list(user_calculations.order_by('-created_at')[:10])
        recent_calcs.reverse()

        recent_blood_losses = [calc.estimated_blood_loss for calc in recent_calcs]
        recent_dates = [calc.created_at.strftime("%d.%m") for calc in recent_calcs]

        data = {
            "total_calculations": total,
            "average_blood_loss": round(avg_blood_loss, 1),
            "risk_distribution": risk_distribution,
            "recent_blood_losses": recent_blood_losses,
            "recent_dates": recent_dates,
        }

        serializer = StatisticsSerializer(data)
        return Response(serializer.data)
