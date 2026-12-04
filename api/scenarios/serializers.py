from decimal import Decimal

import pandas as pd

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from iaso.api.common import UserSerializer
from iaso.api.common.serializer_fields import JSONSchemaField
from plugins.snt_malaria.api.scenarios.utils import get_interventions, get_missing_headers
from plugins.snt_malaria.models import Intervention, Scenario, ScenarioRule
from plugins.snt_malaria.models.account_settings import get_account_metric_type_ids, get_intervention_org_units
from plugins.snt_malaria.models.scenario import (
    SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA,
    matching_criteria_metric_type_ids,
)
from plugins.snt_malaria.providers.impact import get_provider_for_account
from plugins.snt_malaria.services.budget_optimizer import (
    DEFAULT_OBJECTIVE,
    OBJECTIVES,
    PRIORITY_HIGH_FIRST,
    PRIORITY_ORDERS,
    ROLE_OPTIMIZE,
    ROLES,
    BudgetOptimizationError,
    InterventionSetting,
    optimize_for_budget,
)


class ScenarioSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)

    class Meta:
        model = Scenario
        fields = [
            "id",
            "created_by",
            "name",
            "description",
            "created_at",
            "updated_at",
            "start_year",
            "end_year",
            "data_layer_years",
            "is_locked",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


class ScenarioWriteSerializer(serializers.ModelSerializer):
    name = serializers.CharField(required=True)
    description = serializers.CharField(required=False, allow_blank=True)
    start_year = serializers.IntegerField(required=True)
    end_year = serializers.IntegerField(required=True)
    # No `default=`: DRF would use it to silently overwrite an omitted field with `{}` on a full PUT.
    data_layer_years = serializers.DictField(child=serializers.IntegerField(), required=False)

    SCENARIO_MIN_YEAR = 2024
    SCENARIO_MAX_YEAR = 2035

    class Meta:
        model = Scenario
        fields = ["id", "name", "description", "start_year", "end_year", "data_layer_years", "is_locked"]
        read_only_fields = ["id"]

    def validate(self, data):
        if self.instance and self.instance.is_locked:
            # Only allow changing is_locked if scenario is locked
            changed_fields = {key for key in data if getattr(self.instance, key, None) != data[key]}
            if not changed_fields.issubset({"is_locked"}):
                raise serializers.ValidationError(_("Cannot modify a locked scenario."))
        return data

    def validate_start_year(self, value):
        if value < ScenarioWriteSerializer.SCENARIO_MIN_YEAR or value > ScenarioWriteSerializer.SCENARIO_MAX_YEAR:
            raise serializers.ValidationError(_("Start year must be between 2024 and 2035."))

        if self.initial_data.get("end_year") and value > int(self.initial_data["end_year"]):
            raise serializers.ValidationError(_("Start year should be lower or equal end year."))

        return value

    def validate_data_layer_years(self, value):
        if not value:
            return value

        request = self.context.get("request")
        account = request.user.iaso_profile.account
        account_metric_type_ids = {str(mt_id) for mt_id in get_account_metric_type_ids(account)}
        invalid_keys = [key for key in value if key not in account_metric_type_ids]
        if invalid_keys:
            raise serializers.ValidationError(_("Invalid metric type ids: %(ids)s") % {"ids": invalid_keys})

        return value

    def validate_name(self, value):
        # If we update, we don't want to check for duplicates as long as the name is not changed
        if self.instance is not None and self.instance.name == value:
            return value

        request = self.context.get("request")
        account = request.user.iaso_profile.account

        if Scenario.objects.filter(name=value, account=account).exists():
            raise serializers.ValidationError(_("A scenario with this name already exists for your account."))

        return value


class ImportScenarioSerializer(serializers.Serializer):
    file = serializers.FileField(required=True)

    def validate_file(self, value):
        if not value.name.endswith(".csv"):
            raise serializers.ValidationError(_("The file must be a CSV."))

        request = self.context.get("request")
        interventions = get_interventions(request.user.iaso_profile.account)
        df = pd.read_csv(value)

        self.context["assignment_df"] = df
        self.context["interventions"] = interventions

        # Raise this before the rest as this is a blocking issue
        if "org_unit_id" not in df.columns:
            raise serializers.ValidationError(_("The CSV must contain an 'org_unit_id' column."))

        # We are more interested in missing headers for intervention names than fixed ones
        header_errors = get_missing_headers(df, interventions)

        csv_org_unit_ids = set(df["org_unit_id"].dropna().astype(int).unique().tolist())
        org_units = get_intervention_org_units(request.user.iaso_profile.account)
        available_org_unit_ids = set(org_units.values_list("id", flat=True))
        not_found_org_units = csv_org_unit_ids - available_org_unit_ids
        missing_org_units_from_file = available_org_unit_ids - csv_org_unit_ids

        if header_errors or not_found_org_units or missing_org_units_from_file:
            errors = {
                "header_errors": header_errors,
                "not_found_org_units": list(not_found_org_units),
                "missing_org_units_from_file": list(missing_org_units_from_file),
            }
            raise serializers.ValidationError(errors)

        return value


class ScenarioRulesReorderSerializer(serializers.Serializer):
    new_order = serializers.PrimaryKeyRelatedField(many=True, queryset=ScenarioRule.objects.none(), required=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        scenario = self.context["scenario"]
        self.fields["new_order"].child_relation.queryset = ScenarioRule.objects.filter(scenario=scenario)

    def validate_new_order(self, new_order):
        scenario = self.context["scenario"]

        if scenario.is_locked:
            raise serializers.ValidationError("Cannot reorder rules for a locked scenario.")

        received_ids = set(rule.id for rule in new_order)
        scenario_rules_ids = set(scenario.rules.order_by("id").values_list("id", flat=True))

        missing_rules = scenario_rules_ids - received_ids
        if missing_rules:
            raise serializers.ValidationError(f"Missing rule IDs that belong to the scenario - {missing_rules}")

        return new_order


class OptimizerInterventionSettingSerializer(serializers.Serializer):
    intervention_id = serializers.IntegerField()
    role = serializers.ChoiceField(choices=ROLES, default=ROLE_OPTIMIZE)
    eligibility = JSONSchemaField(SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA, required=False, allow_null=True)
    priority_metric_type_id = serializers.IntegerField(required=False, allow_null=True)
    priority_order = serializers.ChoiceField(choices=PRIORITY_ORDERS, default=PRIORITY_HIGH_FIRST)


class OptimizeForBudgetSerializer(serializers.Serializer):
    start_year = serializers.IntegerField(required=False)
    end_year = serializers.IntegerField(required=False)
    age_group = serializers.CharField(required=False)
    budget = serializers.DecimalField(required=False, max_digits=20, decimal_places=2, min_value=Decimal("0.01"))
    objective = serializers.ChoiceField(choices=OBJECTIVES, default=DEFAULT_OBJECTIVE)
    respect_grants = serializers.BooleanField(default=True)
    interventions = OptimizerInterventionSettingSerializer(many=True, required=False)

    def validate_interventions(self, settings):
        account = self.context["request"].user.iaso_profile.account
        account_intervention_ids = set(
            Intervention.objects.filter(intervention_category__account=account).values_list("id", flat=True)
        )
        account_metric_type_ids = get_account_metric_type_ids(account)

        unknown_interventions = [
            s["intervention_id"] for s in settings if s["intervention_id"] not in account_intervention_ids
        ]
        if unknown_interventions:
            raise serializers.ValidationError(f"Invalid interventions: {unknown_interventions}")
        used_metric_type_ids = {s["priority_metric_type_id"] for s in settings if s.get("priority_metric_type_id")}
        for s in settings:
            used_metric_type_ids |= matching_criteria_metric_type_ids(s.get("eligibility"))
        unknown_metric_types = sorted(used_metric_type_ids - account_metric_type_ids)
        if unknown_metric_types:
            raise serializers.ValidationError(f"Invalid metric types: {unknown_metric_types}")

        return {
            s["intervention_id"]: InterventionSetting(
                role=s["role"],
                eligibility=s.get("eligibility"),
                priority_metric_type_id=s.get("priority_metric_type_id"),
                priority_order=s["priority_order"],
            )
            for s in settings
        }

    def validate(self, attrs):
        provider = get_provider_for_account(self.context["request"].user.iaso_profile.account)
        if provider is None:
            raise serializers.ValidationError(_("No impact data provider configured for this account."))
        start_year, end_year = attrs.get("start_year"), attrs.get("end_year")
        if start_year and end_year and start_year > end_year:
            raise serializers.ValidationError(_("Start year should be lower or equal end year."))
        attrs["provider"] = provider
        return attrs

    def save(self, **kwargs):
        user = self.context["request"].user
        try:
            return optimize_for_budget(
                account=user.iaso_profile.account,
                user=user,
                provider=self.validated_data["provider"],
                start_year=self.validated_data.get("start_year"),
                end_year=self.validated_data.get("end_year"),
                age_group=self.validated_data.get("age_group"),
                budget=float(self.validated_data["budget"]) if "budget" in self.validated_data else None,
                objective=self.validated_data["objective"],
                respect_grants=self.validated_data["respect_grants"],
                intervention_settings=self.validated_data.get("interventions"),
            )
        except BudgetOptimizationError as error:
            raise serializers.ValidationError(str(error)) from error

    def to_representation(self, result):
        return {
            "id": result.scenario.id,
            "name": result.scenario.name,
            "objective": result.objective,
            "respect_grants": result.respect_grants,
            "budget": result.budget,
            "planned_cost": result.planned_cost,
            "planned_averted": result.planned_averted,
            "planned_value": result.planned_value,
            "org_unit_count": result.org_unit_count,
            "mix_count": result.mix_count,
            "provider_calls": result.provider_calls,
            "seconds": result.seconds,
        }
