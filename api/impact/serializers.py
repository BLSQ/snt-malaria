from rest_framework import serializers

from iaso.api.common.serializer_fields import CommaSeparatedListField
from plugins.snt_malaria.models import Scenario


# -- Request serializers -----------------------------------------------------


class ImpactQuerySerializer(serializers.Serializer):
    scenario_id = serializers.PrimaryKeyRelatedField(
        queryset=Scenario.objects.none(),
        source="scenario",
    )
    age_group = serializers.CharField()
    year_from = serializers.IntegerField(required=False, allow_null=True, default=None)
    year_to = serializers.IntegerField(required=False, allow_null=True, default=None)
    org_unit_ids = CommaSeparatedListField(child=serializers.IntegerField(min_value=1), required=False, default=None)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        user = self.context["request"].user
        account = user.iaso_profile.account
        self.fields["scenario_id"].queryset = Scenario.objects.filter(account=account)

    def validate(self, attrs):
        year_from = attrs.get("year_from")
        year_to = attrs.get("year_to")
        if year_from is not None and year_to is not None and year_from > year_to:
            raise serializers.ValidationError({"year_from": "year_from must be less than or equal to year_to."})
        return attrs


# -- Response serializers ----------------------------------------------------


class MetricWithCISerializer(serializers.Serializer):
    value = serializers.FloatField(allow_null=True)
    lower = serializers.FloatField(allow_null=True)
    upper = serializers.FloatField(allow_null=True)


class ImpactMetricsSerializer(serializers.Serializer):
    number_cases = MetricWithCISerializer()
    number_severe_cases = MetricWithCISerializer()
    prevalence_rate = MetricWithCISerializer()
    direct_deaths = MetricWithCISerializer()
    number_uncomplicated_cases = MetricWithCISerializer()
    incidence = MetricWithCISerializer()
    uncomplicated_incidence = MetricWithCISerializer()
    severe_incidence = MetricWithCISerializer()


class OrgUnitMetricsSerializer(ImpactMetricsSerializer):
    org_unit_id = serializers.IntegerField()
    org_unit_name = serializers.CharField()


class YearMetricsSerializer(ImpactMetricsSerializer):
    year = serializers.IntegerField()
    org_units = OrgUnitMetricsSerializer(many=True)


class OrgUnitRefSerializer(serializers.Serializer):
    org_unit_id = serializers.IntegerField(source="id")
    org_unit_name = serializers.CharField(source="name")


class InterventionRefSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()


class InterventionWithoutImpactRefSerializer(serializers.Serializer):
    intervention = InterventionRefSerializer()
    org_units = OrgUnitRefSerializer(many=True)


class UnmatchedInterventionMixSerializer(serializers.Serializer):
    interventions = InterventionRefSerializer(many=True)
    org_units = OrgUnitRefSerializer(many=True)


class ImpactProviderMetaSerializer(serializers.Serializer):
    provider_key = serializers.CharField()
    metric_annotations = serializers.DictField(child=serializers.CharField())
    version = serializers.CharField(allow_null=True)
    countable_metrics = serializers.ListField(child=serializers.CharField())


class ScenarioImpactSerializer(ImpactMetricsSerializer):
    scenario_id = serializers.IntegerField()
    by_year = YearMetricsSerializer(many=True)
    org_units = OrgUnitMetricsSerializer(many=True)
    org_units_not_found = OrgUnitRefSerializer(many=True, default=[])
    unmatched_intervention_mixes = UnmatchedInterventionMixSerializer(many=True, default=[])
    interventions_without_impact_ref = InterventionWithoutImpactRefSerializer(many=True, default=[])
