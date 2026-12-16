from unittest.mock import MagicMock, patch

from rest_framework import status

from plugins.snt_malaria.models.impact_provider_config import ImpactProviderConfig
from plugins.snt_malaria.providers.impact.base import ImpactProviderMeta, ImpactRefOption
from plugins.snt_malaria.providers.impact.swisstph import SwissTPHImpactProvider
from plugins.snt_malaria.tests.common_base import SNTMalariaAPITestCase


YEAR_RANGE_URL = "/api/snt_malaria/impact_year_range/"
AGE_GROUPS_URL = "/api/snt_malaria/impact_age_groups/"
IMPACT_REFS_URL = "/api/snt_malaria/impact_refs/"
PROVIDER_META_URL = "/api/snt_malaria/impact_provider_meta/"
IMPACT_URL = "/api/snt_malaria/impact/"


class ImpactViewsBaseTestCase(SNTMalariaAPITestCase):
    """Shared setup for all impact viewset tests."""

    auto_create_account = False

    def setUp(self):
        super().setUp()
        self.account, self.user = self.create_snt_account(name="Impact Test Account")
        self.other_account, self.other_user = self.create_snt_account(name="Other Account")

        ImpactProviderConfig.objects.create(account=self.account, provider_key="swisstph")

        self.scenario = self.create_snt_scenario(
            account=self.account,
            created_by=self.user,
            name="Test Scenario",
            start_year=2025,
            end_year=2027,
        )


class ImpactYearRangeViewTests(ImpactViewsBaseTestCase):
    def test_unauthenticated(self):
        response = self.client.get(YEAR_RANGE_URL)
        self.assertJSONResponse(response, status.HTTP_401_UNAUTHORIZED)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_authenticated_with_provider(self, mock_get_provider):
        mock_provider = MagicMock()
        mock_provider.get_year_range.return_value = (2020, 2030)
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(YEAR_RANGE_URL), status.HTTP_200_OK)
        self.assertEqual(result["min_year"], 2020)
        self.assertEqual(result["max_year"], 2030)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_no_provider_configured(self, mock_get_provider):
        mock_get_provider.return_value = None

        self.client.force_authenticate(user=self.user)
        self.assertJSONResponse(self.client.get(YEAR_RANGE_URL), status.HTTP_404_NOT_FOUND)


class ImpactAgeGroupsViewTests(ImpactViewsBaseTestCase):
    def test_unauthenticated(self):
        response = self.client.get(AGE_GROUPS_URL)
        self.assertJSONResponse(response, status.HTTP_401_UNAUTHORIZED)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_authenticated_with_provider(self, mock_get_provider):
        mock_provider = MagicMock()
        mock_provider.get_age_groups.return_value = ["allAges", "under5"]
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(AGE_GROUPS_URL), status.HTTP_200_OK)
        self.assertEqual(result["age_groups"], ["allAges", "under5"])

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_no_provider_configured(self, mock_get_provider):
        mock_get_provider.return_value = None

        self.client.force_authenticate(user=self.user)
        self.assertJSONResponse(self.client.get(AGE_GROUPS_URL), status.HTTP_404_NOT_FOUND)


class ImpactRefsViewTests(ImpactViewsBaseTestCase):
    def test_unauthenticated_request_is_rejected(self):
        response = self.client.get(IMPACT_REFS_URL)
        self.assertJSONResponse(response, status.HTTP_401_UNAUTHORIZED)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_returns_the_provider_refs_with_their_labels(self, mock_get_provider):
        mock_provider = MagicMock()
        mock_provider.get_available_impact_refs.return_value = [
            ImpactRefOption(ref="smc:pmc", label="PMC"),
            ImpactRefOption(ref="smc:smc", label="SMC"),
        ]
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(IMPACT_REFS_URL), status.HTTP_200_OK)
        self.assertEqual(
            result["refs"],
            [{"ref": "smc:pmc", "label": "PMC"}, {"ref": "smc:smc", "label": "SMC"}],
        )

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_returns_not_found_when_no_provider_is_configured(self, mock_get_provider):
        mock_get_provider.return_value = None

        self.client.force_authenticate(user=self.user)
        self.assertJSONResponse(self.client.get(IMPACT_REFS_URL), status.HTTP_404_NOT_FOUND)


class ImpactProviderMetaViewTests(ImpactViewsBaseTestCase):
    def test_unauthenticated_request_is_rejected(self):
        response = self.client.get(PROVIDER_META_URL)
        self.assertJSONResponse(response, status.HTTP_401_UNAUTHORIZED)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_returns_the_provider_key_metric_annotations_and_countable_metrics(self, mock_get_provider):
        mock_provider = MagicMock()
        mock_provider.get_meta.return_value = ImpactProviderMeta(
            provider_key="swisstph",
            metric_annotations={"number_cases": "Treated cases"},
            countable_metrics=("number_cases", "number_severe_cases"),
        )
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(PROVIDER_META_URL), status.HTTP_200_OK)
        self.assertEqual(
            result,
            {
                "provider_key": "swisstph",
                "metric_annotations": {"number_cases": "Treated cases"},
                "version": None,
                "countable_metrics": ["number_cases", "number_severe_cases"],
            },
        )

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_returns_the_provider_version(self, mock_get_provider):
        mock_provider = MagicMock()
        mock_provider.get_meta.return_value = ImpactProviderMeta(provider_key="swisstph_emulator", version="0.1.0")
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(PROVIDER_META_URL), status.HTTP_200_OK)
        self.assertEqual(result["version"], "0.1.0")

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_metric_annotations_follow_the_request_language(self, mock_get_provider):
        """The SwissTPH annotation is translated per request."""
        mock_provider = MagicMock()
        mock_provider.get_meta.return_value = SwissTPHImpactProvider.meta
        mock_get_provider.return_value = mock_provider

        self.client.force_authenticate(user=self.user)
        english = self.assertJSONResponse(
            self.client.get(PROVIDER_META_URL, HTTP_ACCEPT_LANGUAGE="en"), status.HTTP_200_OK
        )
        french = self.assertJSONResponse(
            self.client.get(PROVIDER_META_URL, HTTP_ACCEPT_LANGUAGE="fr"), status.HTTP_200_OK
        )
        self.assertNotEqual(
            english["metric_annotations"]["number_cases"],
            french["metric_annotations"]["number_cases"],
        )

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_returns_not_found_when_no_provider_is_configured(self, mock_get_provider):
        mock_get_provider.return_value = None

        self.client.force_authenticate(user=self.user)
        self.assertJSONResponse(self.client.get(PROVIDER_META_URL), status.HTTP_404_NOT_FOUND)


class ImpactViewTests(ImpactViewsBaseTestCase):
    def test_unauthenticated(self):
        response = self.client.get(IMPACT_URL)
        self.assertJSONResponse(response, status.HTTP_401_UNAUTHORIZED)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_no_provider_configured(self, mock_get_provider):
        mock_get_provider.return_value = None

        self.client.force_authenticate(user=self.user)
        self.assertJSONResponse(self.client.get(IMPACT_URL), status.HTTP_404_NOT_FOUND)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_missing_required_params(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(self.client.get(IMPACT_URL), status.HTTP_400_BAD_REQUEST)
        self.assertIn("scenario_id", result)
        self.assertIn("age_group", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_scenario_from_other_account_rejected(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        other_scenario = self.create_snt_scenario(
            account=self.other_account,
            created_by=self.other_user,
            name="Other Scenario",
            start_year=2025,
            end_year=2027,
        )

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": other_scenario.id, "age_group": "under5"}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("scenario_id", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_non_existing_scenario(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": 999999, "age_group": "under5"}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("scenario_id", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_year_from_not_integer(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": self.scenario.id, "age_group": "under5", "year_from": "abc"}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("year_from", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_year_to_not_integer(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": self.scenario.id, "age_group": "under5", "year_to": "xyz"}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("year_to", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_missing_age_group(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": self.scenario.id}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("age_group", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_empty_age_group(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(IMPACT_URL, {"scenario_id": self.scenario.id, "age_group": ""}),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("age_group", result)

    @patch("plugins.snt_malaria.api.impact.views.get_provider_for_account")
    def test_invalid_org_unit_ids(self, mock_get_provider):
        mock_get_provider.return_value = MagicMock()

        self.client.force_authenticate(user=self.user)
        result = self.assertJSONResponse(
            self.client.get(
                IMPACT_URL, {"scenario_id": self.scenario.id, "age_group": "under5", "org_unit_ids": "1,abc"}
            ),
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn("org_unit_ids", result)
