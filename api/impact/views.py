from rest_framework import viewsets
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from plugins.snt_malaria.api.impact import cache as impact_cache
from plugins.snt_malaria.providers.impact import get_provider_for_account

from .serializers import ImpactProviderMetaSerializer, ImpactQuerySerializer


def _get_provider(request):
    """Resolve the ImpactProvider for the requesting user's account."""
    account = request.user.iaso_profile.account
    provider = get_provider_for_account(account)
    if provider is None:
        raise NotFound("No impact data provider configured for this account.")
    return provider


class ImpactYearRangeViewSet(viewsets.ViewSet):
    http_method_names = ["get", "options"]

    def list(self, request):
        provider = _get_provider(request)
        min_year, max_year = provider.get_year_range()
        return Response({"min_year": min_year, "max_year": max_year})


class ImpactAgeGroupsViewSet(viewsets.ViewSet):
    http_method_names = ["get", "options"]

    def list(self, request):
        provider = _get_provider(request)
        age_groups = provider.get_age_groups()
        return Response({"age_groups": age_groups})


class ImpactRefsViewSet(viewsets.ViewSet):
    http_method_names = ["get", "options"]

    def list(self, request):
        provider = _get_provider(request)
        refs = provider.get_available_impact_refs()
        return Response({"refs": [{"ref": option.ref, "label": option.label} for option in refs]})


class ImpactProviderMetaViewSet(viewsets.ViewSet):
    http_method_names = ["get", "options"]

    def list(self, request):
        provider = _get_provider(request)
        return Response(ImpactProviderMetaSerializer(provider.get_meta()).data)


class ImpactViewSet(viewsets.ViewSet):
    http_method_names = ["get", "options"]

    def list(self, request):
        provider = _get_provider(request)

        serializer = ImpactQuerySerializer(data=request.query_params, context={"request": request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        return Response(
            impact_cache.get_or_compute_scenario_impact(
                provider,
                data["scenario"],
                data["age_group"],
                data["year_from"],
                data["year_to"],
                data["org_unit_ids"],
            )
        )
