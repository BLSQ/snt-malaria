from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied

from iaso.api.common.serializer_fields import JSONSchemaField
from iaso.models import OrgUnit
from plugins.snt_malaria.models import Scenario, ScenarioRule
from plugins.snt_malaria.models.account_settings import get_account_metric_type_ids, get_intervention_org_units
from plugins.snt_malaria.models.intervention import Intervention
from plugins.snt_malaria.models.scenario import SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA
from plugins.snt_malaria.permissions import SNT_SCENARIO_FULL_WRITE_PERMISSION

from .override_serializers import (
    InterventionOverrideSerializer,
    intervention_overrides_representation,
    save_intervention_overrides,
    validate_intervention_overrides,
)


class ScenarioRuleQuerySerializer(serializers.Serializer):
    scenario = serializers.PrimaryKeyRelatedField(queryset=Scenario.objects.none())

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        user = self.context["request"].user
        account = user.iaso_profile.account
        self.fields["scenario"].queryset = Scenario.objects.filter(account=account)


def _rule_is_match_all(rule: ScenarioRule, context: dict) -> bool:
    """Read-only, derived: org_units_included/matching_criteria are the only fields that actually
    drive matching - this just tells the frontend/AI chat when org_units_included happens to amount
    to "every org unit", without a stored/settable match-all flag anywhere. Pass
    `account_org_unit_ids` via serializer context (see ScenarioRuleViewSet.list) to resolve it once
    for a whole list of rules instead of once per rule."""
    account_org_unit_ids = context.get("account_org_unit_ids")
    account = rule.scenario.account if account_org_unit_ids is None else None
    return ScenarioRule.covers_all_org_units(rule.org_units_included, account, account_org_unit_ids)


class ScenarioRuleListSerializer(serializers.ModelSerializer):
    interventions = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    intervention_overrides = serializers.SerializerMethodField()
    is_match_all = serializers.SerializerMethodField()

    class Meta:
        model = ScenarioRule
        fields = [
            "id",
            "scenario",
            "name",
            "priority",
            "color",
            "interventions",
            "intervention_overrides",
            "matching_criteria",
            "is_match_all",
            "org_units_matched",
            "org_units_excluded",
            "org_units_included",
            "org_units_scope",
        ]

    def get_is_match_all(self, obj: ScenarioRule) -> bool:
        return _rule_is_match_all(obj, self.context)

    def get_intervention_overrides(self, obj: ScenarioRule) -> list:
        return intervention_overrides_representation(obj)


class ScenarioRuleSmallSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScenarioRule
        fields = [
            "id",
            "name",
            "priority",
            "color",
        ]


class ScenarioRuleRetrieveSerializer(serializers.ModelSerializer):
    interventions = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    intervention_overrides = serializers.SerializerMethodField()
    is_match_all = serializers.SerializerMethodField()

    class Meta:
        model = ScenarioRule
        fields = [
            "id",
            "scenario",
            "name",
            "priority",
            "color",
            "interventions",
            "intervention_overrides",
            "matching_criteria",
            "is_match_all",
            "org_units_matched",
            "org_units_excluded",
            "org_units_included",
            "org_units_scope",
            "created_by",
            "created_at",
            "updated_by",
            "updated_at",
        ]

    def get_is_match_all(self, obj: ScenarioRule) -> bool:
        return _rule_is_match_all(obj, self.context)

    def get_intervention_overrides(self, obj: ScenarioRule) -> list:
        return intervention_overrides_representation(obj)


class ScenarioRulePreviewRuleSerializer(serializers.ModelSerializer):
    matching_criteria = serializers.JSONField(required=False, allow_null=True, default=None)

    class Meta:
        model = ScenarioRule
        fields = [
            "matching_criteria",
            "org_units_excluded",
            "org_units_included",
        ]


class ScenarioRulePreviewSerializer(serializers.Serializer):
    """Previews several draft rules in one request; `rules` is keyed by caller-chosen names and the
    response maps each name to the org unit ids that rule targets."""

    data_layer_years = serializers.DictField(
        child=serializers.IntegerField(), required=False, allow_null=True, default=dict
    )
    rules = serializers.DictField(child=ScenarioRulePreviewRuleSerializer(), allow_empty=False)

    def resolve(self, account) -> dict:
        data_layer_years = self.validated_data["data_layer_years"]
        return {
            key: list(
                ScenarioRule.resolve_draft_org_unit_ids(
                    account,
                    rule.get("matching_criteria"),
                    rule.get("org_units_excluded", []),
                    rule.get("org_units_included", []),
                    data_layer_years=data_layer_years,
                )
            )
            for key, rule in self.validated_data["rules"].items()
        }


class ScenarioRuleWriteSerializerBase(serializers.ModelSerializer):
    """
    Common base for both create and update serializers
    """

    interventions = serializers.PrimaryKeyRelatedField(many=True, queryset=Intervention.objects.none(), required=True)
    matching_criteria = JSONSchemaField(SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA, required=True, allow_null=True)
    org_units_excluded = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=OrgUnit.objects.none()), required=False
    )
    org_units_included = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=OrgUnit.objects.none()), required=False
    )
    org_units_scope = serializers.ListField(
        child=serializers.PrimaryKeyRelatedField(queryset=OrgUnit.objects.none()), required=False
    )
    intervention_overrides = InterventionOverrideSerializer(many=True, required=False)

    class Meta:
        model = ScenarioRule
        fields = [
            "name",
            "color",
            "interventions",
            "intervention_overrides",
            "matching_criteria",
            "org_units_excluded",
            "org_units_included",
            "org_units_scope",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        user = self.context["request"].user
        account = user.iaso_profile.account
        org_units = get_intervention_org_units(account)
        self.fields["org_units_excluded"].child.queryset = org_units
        self.fields["org_units_included"].child.queryset = org_units
        self.fields["org_units_scope"].child.queryset = org_units
        self.fields["interventions"].child_relation.queryset = Intervention.objects.filter(
            intervention_category__account=account
        )

    def validate_matching_criteria(self, matching_criteria):
        if matching_criteria is None:
            return matching_criteria

        user = self.context["request"].user
        account = user.iaso_profile.account
        account_metric_types = get_account_metric_type_ids(account)
        invalid_metric_types = []

        conditions = matching_criteria["and"]
        for condition in conditions:
            operator = next(iter(condition))
            metric_type_id = condition[operator][0]["var"]
            if metric_type_id not in account_metric_types:
                invalid_metric_types.append(metric_type_id)

        if invalid_metric_types:
            raise serializers.ValidationError(f"Invalid metric types: {invalid_metric_types}")

        return matching_criteria

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if "intervention_overrides" in attrs:
            scenario = attrs.get("scenario") or self.instance.scenario
            if "interventions" in attrs:
                intervention_ids = {intervention.id for intervention in attrs["interventions"]}
            else:
                intervention_ids = set(self.instance.interventions.values_list("id", flat=True))
            try:
                validate_intervention_overrides(attrs["intervention_overrides"], intervention_ids, scenario)
            except serializers.ValidationError as error:
                raise serializers.ValidationError({"intervention_overrides": error.detail}) from error
        return attrs


class ScenarioRuleCreateSerializer(ScenarioRuleWriteSerializerBase):
    scenario = serializers.PrimaryKeyRelatedField(queryset=Scenario.objects.none())
    duplicated_from = serializers.PrimaryKeyRelatedField(
        queryset=ScenarioRule.objects.none(),
        required=False,
        write_only=True,
        help_text="Rule this one is a copy of. The new rule is ranked right after it instead of last.",
    )

    class Meta:
        model = ScenarioRule
        fields = [
            *ScenarioRuleWriteSerializerBase.Meta.fields,
            "scenario",
            "duplicated_from",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        user = self.context["request"].user
        account = user.iaso_profile.account
        self.fields["scenario"].queryset = Scenario.objects.filter(account=account)
        self.fields["duplicated_from"].queryset = ScenarioRule.objects.filter(scenario__account=account)

    def validate_scenario(self, scenario):
        user = self.context["request"].user

        if scenario.is_locked:
            raise serializers.ValidationError("Cannot add rules to a locked scenario")

        if scenario.created_by != user and not user.has_perm(SNT_SCENARIO_FULL_WRITE_PERMISSION.full_name()):
            raise PermissionDenied("You don't have permission to edit this scenario")
        return scenario

    def validate(self, attrs):
        attrs = super().validate(attrs)
        source_rule = attrs.get("duplicated_from")
        if source_rule and source_rule.scenario_id != attrs["scenario"].id:
            raise serializers.ValidationError(
                {"duplicated_from": "The duplicated rule must belong to the same scenario."}
            )
        return attrs

    def create(self, validated_data, **kwargs):
        interventions_data = validated_data.pop("interventions", [])
        intervention_overrides = validated_data.pop("intervention_overrides", None)
        source_rule = validated_data.pop("duplicated_from", None)
        scenario = validated_data["scenario"]
        other_values = {
            "priority": (
                scenario.free_priority_after(source_rule.priority)
                if source_rule
                else scenario.get_next_available_priority()
            ),
            "org_units_excluded": [org_unit.id for org_unit in validated_data.pop("org_units_excluded", [])],
            "org_units_included": [org_unit.id for org_unit in validated_data.pop("org_units_included", [])],
            "org_units_scope": [org_unit.id for org_unit in validated_data.pop("org_units_scope", [])],
        }
        scenario_rule = ScenarioRule.objects.create(**validated_data, **other_values, **kwargs)
        scenario_rule.interventions.set(interventions_data)
        if intervention_overrides is not None:
            save_intervention_overrides(scenario_rule, intervention_overrides)
        return scenario_rule


class ScenarioRuleUpdateSerializer(ScenarioRuleWriteSerializerBase):
    # overriding parent fields in order to make them optional
    interventions = serializers.PrimaryKeyRelatedField(many=True, queryset=Intervention.objects.none(), required=False)
    matching_criteria = JSONSchemaField(SCENARIO_RULE_MATCHING_CRITERIA_SCHEMA, required=False, allow_null=True)
    name = serializers.CharField(required=False, allow_blank=True, allow_null=False)

    class Meta:
        model = ScenarioRule
        fields = [
            *ScenarioRuleWriteSerializerBase.Meta.fields,
        ]

    def update(self, instance, validated_data, **kwargs):
        interventions_data = validated_data.pop("interventions", None)
        intervention_overrides = validated_data.pop("intervention_overrides", None)

        other_optional_values = {}
        for field in ["org_units_excluded", "org_units_included", "org_units_scope"]:
            if field in validated_data:
                other_optional_values[field] = [org_unit.id for org_unit in validated_data.pop(field)]

        # A rule whose org_units_included currently amounts to "every org unit" (AI "match
        # everyone", or a manual all-select via the org unit tree) must drop that stale snapshot
        # once real criteria take over, or resolve_org_unit_ids's union with `included` would keep
        # matching everyone regardless of the new criteria. Only when this same request isn't
        # already setting org_units_included itself.
        if (
            "matching_criteria" in validated_data
            and validated_data["matching_criteria"] is not None
            and "org_units_included" not in other_optional_values
            and _rule_is_match_all(instance, self.context)
        ):
            other_optional_values["org_units_included"] = []

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        for attr, value in other_optional_values.items():
            setattr(instance, attr, value)
        for attr, value in kwargs.items():  # don't pass m2m objects please
            setattr(instance, attr, value)

        instance.save()

        if interventions_data is not None:
            instance.interventions.set(interventions_data)
        if intervention_overrides is not None:
            save_intervention_overrides(instance, intervention_overrides)

        return instance
