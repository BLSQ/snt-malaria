from rest_framework import serializers

from iaso.api.common.serializer_fields import CommaSeparatedListField
from plugins.snt_malaria.models import Scenario
from plugins.snt_malaria.services.impact import ImpactIssueKind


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


class ImpactIssueSerializer(serializers.Serializer):
    FIELDS_BY_KIND = {
        ImpactIssueKind.ORG_UNITS_NOT_FOUND: {"org_units"},
        ImpactIssueKind.UNMATCHED_INTERVENTION_MIX: {"interventions", "org_units"},
        ImpactIssueKind.INTERVENTION_WITHOUT_IMPACT_REF: {"interventions", "org_units"},
        ImpactIssueKind.YEARS_NOT_COVERED: {"min_year", "max_year"},
    }

    kind = serializers.CharField(source="kind.value")
    org_units = OrgUnitRefSerializer(many=True)
    interventions = InterventionRefSerializer(many=True)
    min_year = serializers.IntegerField(allow_null=True)
    max_year = serializers.IntegerField(allow_null=True)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        fields = self.FIELDS_BY_KIND[instance.kind]
        return {name: value for name, value in data.items() if name == "kind" or name in fields}


class ImpactProviderMetaSerializer(serializers.Serializer):
    provider_key = serializers.CharField()
    metric_annotations = serializers.DictField(child=serializers.CharField())
    version = serializers.CharField(allow_null=True)
    countable_metrics = serializers.ListField(child=serializers.CharField())


class ScenarioImpactSerializer(ImpactMetricsSerializer):
    scenario_id = serializers.IntegerField()
    by_year = YearMetricsSerializer(many=True)
    org_units = OrgUnitMetricsSerializer(many=True)
    issues = ImpactIssueSerializer(many=True, default=[])
