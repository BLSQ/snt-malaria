from decimal import Decimal
from functools import cached_property

from django.db import transaction
from rest_framework import serializers
from rest_framework.fields import empty

from iaso.models.metric import MetricType
from plugins.snt_malaria.models import Intervention, InterventionCostBreakdownLine, ScenarioRuleCostOverride
from plugins.snt_malaria.models.cost_breakdown import MAX_COVERAGE_PERCENTAGE
from plugins.snt_malaria.models.cost_unit_type import CostUnitType
from plugins.snt_malaria.providers.impact import get_provider_for_account


def _is_basis_changed(line, attrs):
    return "is_proportional" in attrs and attrs["is_proportional"] != line.is_proportional


def _is_intervention_changed(line, attrs):
    return "intervention" in attrs and attrs["intervention"].id != line.intervention_id


def _reset_rule_overrides(basis_changed_ids, intervention_changed_ids):
    ScenarioRuleCostOverride.objects.delete_for_cost_lines(intervention_changed_ids)
    ScenarioRuleCostOverride.objects.reset_basis_dependent(set(basis_changed_ids) - set(intervention_changed_ids))


class InterventionCostBreakdownLineWriteListSerializer(serializers.ListSerializer):
    def update(self, queryset, validated_data):
        request = self.context.get("request")
        request_user = request.user if request else None

        existing_lines = {line.id: line for line in queryset}
        lines_to_update = []
        lines_to_create = []
        lines_to_delete = set(existing_lines.keys())
        basis_changed_ids = set()
        intervention_changed_ids = set()
        for item in validated_data:
            line_id = item.get("id")
            if line_id and line_id in existing_lines:
                line = existing_lines[line_id]
                if _is_basis_changed(line, item):
                    basis_changed_ids.add(line_id)
                if _is_intervention_changed(line, item):
                    intervention_changed_ids.add(line_id)
                for attr, value in item.items():
                    setattr(line, attr, value)

                line.updated_by = request_user
                lines_to_update.append(line)
                lines_to_delete.discard(line_id)
            else:
                item.pop("id", None)  # Ensure ID is not set for new instances
                lines_to_create.append(
                    InterventionCostBreakdownLine(
                        created_by=request_user,
                        updated_by=request_user,
                        **item,
                    )
                )
        with transaction.atomic():
            if lines_to_update:
                InterventionCostBreakdownLine.objects.bulk_update(
                    lines_to_update,
                    fields=[
                        "name",
                        "unit_cost",
                        "unit_type",
                        "category",
                        "intervention",
                        "updated_by",
                        "population_layer",
                        "impact_metric",
                        "impact_age_group",
                        "is_proportional",
                        "conversion_factor",
                        "invert_conversion_factor",
                        "coverage",
                        "buffer",
                    ],
                )
                _reset_rule_overrides(basis_changed_ids, intervention_changed_ids)
            if lines_to_delete:
                InterventionCostBreakdownLine.objects.filter(id__in=lines_to_delete).delete()
            if lines_to_create:
                InterventionCostBreakdownLine.objects.bulk_create(lines_to_create)

        return queryset.filter(id__in=[line.id for line in lines_to_update] + [line.id for line in lines_to_create])


class UnitTypeDropdownSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class InterventionCostBreakdownLineSerializer(serializers.ModelSerializer):
    category = serializers.ChoiceField(
        choices=InterventionCostBreakdownLine.InterventionCostBreakdownLineCategory.choices,
        required=True,
    )

    unit_cost = serializers.DecimalField(max_digits=19, decimal_places=2, required=True, min_value=0)
    unit_type_label = serializers.SerializerMethodField()
    category_label = serializers.SerializerMethodField()
    population_layer_label = serializers.SerializerMethodField()

    class Meta:
        model = InterventionCostBreakdownLine
        fields = [
            "id",
            "name",
            "unit_cost",
            "unit_type",
            "unit_type_label",
            "category",
            "category_label",
            "intervention",
            "population_layer",
            "population_layer_label",
            "impact_metric",
            "impact_age_group",
            "is_proportional",
            "conversion_factor",
            "invert_conversion_factor",
            "coverage",
            "buffer",
        ]

    def get_unit_type_label(self, obj):
        return obj.unit_type.name

    def get_population_layer_label(self, obj):
        return obj.population_layer.name if obj.population_layer else None

    def get_category_label(self, obj):
        return InterventionCostBreakdownLine.InterventionCostBreakdownLineCategory(obj.category).label


class InterventionCostBreakdownLineWriteSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    name = serializers.CharField(required=True)
    unit_cost = serializers.DecimalField(max_digits=19, decimal_places=2, required=True, min_value=0)
    category = serializers.ChoiceField(
        choices=InterventionCostBreakdownLine.InterventionCostBreakdownLineCategory.choices,
        required=True,
    )
    intervention = serializers.PrimaryKeyRelatedField(
        queryset=Intervention.objects.none(),
    )
    unit_type = serializers.PrimaryKeyRelatedField(
        queryset=CostUnitType.objects.none(), required=True, allow_null=False
    )
    population_layer = serializers.PrimaryKeyRelatedField(
        queryset=MetricType.objects.none(), required=False, allow_null=True
    )
    impact_metric = serializers.ChoiceField(
        choices=InterventionCostBreakdownLine.ImpactMetric.choices, required=False, allow_null=True
    )
    impact_age_group = serializers.CharField(max_length=40, required=False, allow_null=True)
    is_proportional = serializers.BooleanField(required=False, default=False)
    conversion_factor = serializers.DecimalField(
        max_digits=19, decimal_places=6, required=False, default=Decimal("1"), min_value=0
    )
    invert_conversion_factor = serializers.BooleanField(required=False, default=False)
    coverage = serializers.DecimalField(max_digits=19, decimal_places=2, required=False, min_value=0)
    buffer = serializers.DecimalField(
        max_digits=5, decimal_places=2, required=False, allow_null=True, default=None, min_value=0
    )

    class Meta:
        model = InterventionCostBreakdownLine
        list_serializer_class = InterventionCostBreakdownLineWriteListSerializer
        fields = [
            "id",
            "name",
            "unit_cost",
            "unit_type",
            "category",
            "intervention",
            "population_layer",
            "impact_metric",
            "impact_age_group",
            "is_proportional",
            "conversion_factor",
            "invert_conversion_factor",
            "coverage",
            "buffer",
        ]

    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if request:
            account = request.user.iaso_profile.account
            fields["unit_type"].queryset = CostUnitType.objects.filter(account=account)
            fields["intervention"].queryset = Intervention.objects.filter(
                intervention_category__account=account,
            )
            fields["population_layer"].queryset = MetricType.objects.filter(account=account)
        return fields

    def _current_value(self, attrs, field):
        # A partial update only sends the changed fields; the rest come from the saved line.
        if field in attrs:
            return attrs[field]
        if isinstance(self.instance, InterventionCostBreakdownLine):
            return getattr(self.instance, field)
        default = self.fields[field].default
        return None if default is empty else default

    def _validate_driver(self, attrs):
        if not self._current_value(attrs, "is_proportional"):
            attrs.update(population_layer=None, impact_metric=None, impact_age_group=None)
            return
        if attrs.get("impact_metric") and "population_layer" not in attrs:
            attrs["population_layer"] = None
        elif attrs.get("population_layer") and "impact_metric" not in attrs:
            attrs["impact_metric"] = None

        population_layer = self._current_value(attrs, "population_layer")
        impact_metric = self._current_value(attrs, "impact_metric")
        if population_layer and impact_metric:
            raise serializers.ValidationError(
                {"impact_metric": "A cost item is driven by either a target population or an impact metric."}
            )
        if not population_layer and not impact_metric:
            raise serializers.ValidationError(
                {"population_layer": "A target population or an impact metric is required for proportional cost items."}
            )
        if not impact_metric:
            attrs["impact_age_group"] = None
        elif self._is_impact_driver_changed(attrs):
            self._validate_impact_driver(impact_metric, self._current_value(attrs, "impact_age_group"))

    def _is_impact_driver_changed(self, attrs):
        if not isinstance(self.instance, InterventionCostBreakdownLine):
            return True
        return any(
            field in attrs and attrs[field] != getattr(self.instance, field)
            for field in ("is_proportional", "impact_metric", "impact_age_group")
        )

    def _validate_impact_driver(self, impact_metric, impact_age_group):
        if not impact_age_group:
            raise serializers.ValidationError(
                {"impact_age_group": "An age group is required for cost items driven by an impact metric."}
            )
        provider = self._impact_provider
        if provider is None:
            raise serializers.ValidationError(
                {"impact_metric": "No impact data provider is configured for this account."}
            )
        if impact_metric not in self._impact_countable_metrics:
            raise serializers.ValidationError(
                {"impact_metric": "The impact data provider does not produce this metric."}
            )
        if impact_age_group not in self._impact_age_groups:
            raise serializers.ValidationError(
                {"impact_age_group": "The impact data provider does not have this age group."}
            )

    @cached_property
    def _impact_provider(self):
        return get_provider_for_account(self.context["request"].user.iaso_profile.account)

    @cached_property
    def _impact_countable_metrics(self):
        return set(self._impact_provider.get_meta().countable_metrics)

    @cached_property
    def _impact_age_groups(self):
        return set(self._impact_provider.get_age_groups())

    def validate(self, attrs):
        attrs = super().validate(attrs)
        if (
            self._current_value(attrs, "invert_conversion_factor")
            and self._current_value(attrs, "conversion_factor") == 0
        ):
            raise serializers.ValidationError({"conversion_factor": "The conversion factor cannot be 0 when inverted."})
        self._validate_driver(attrs)
        is_existing_line = isinstance(self.instance, InterventionCostBreakdownLine)
        if "coverage" not in attrs and (not is_existing_line or _is_basis_changed(self.instance, attrs)):
            attrs["coverage"] = InterventionCostBreakdownLine.default_coverage(
                self._current_value(attrs, "is_proportional")
            )
        if (
            self._current_value(attrs, "is_proportional")
            and self._current_value(attrs, "coverage") > MAX_COVERAGE_PERCENTAGE
        ):
            raise serializers.ValidationError(
                {"coverage": "The coverage of a proportional cost item cannot exceed 100%."}
            )
        return attrs


class InterventionCostBreakdownLineSingleWriteSerializer(InterventionCostBreakdownLineWriteSerializer):
    """Writes one line through the cost line endpoints, where the URL identifies the line.

    The writable ``id`` only exists for the list update of ``update_details``; here it would let a
    payload target any other line.
    """

    id = serializers.IntegerField(read_only=True)

    def update(self, instance, validated_data):
        basis_changed_ids = [instance.id] if _is_basis_changed(instance, validated_data) else []
        intervention_changed_ids = [instance.id] if _is_intervention_changed(instance, validated_data) else []
        with transaction.atomic():
            line = super().update(instance, validated_data)
            _reset_rule_overrides(basis_changed_ids, intervention_changed_ids)
        return line
