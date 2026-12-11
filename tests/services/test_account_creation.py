from decimal import Decimal

from iaso import models as m
from iaso.modules import MODULE_DEFAULT, MODULE_SNT_MALARIA
from iaso.services.organization.create_account import create_account_in_organization
from iaso.test import TestCase
from plugins.snt_malaria.models import AccountSettings, BudgetSettings, InterventionCategory


class AccountCreatedInOrganizationTestCase(TestCase):
    """SNT set-up of an account created through IASO's create_account_in_organization."""

    @classmethod
    def setUpTestData(cls):
        cls.template_account = m.Account.objects.create(
            name="template", modules=[MODULE_DEFAULT.codename, MODULE_SNT_MALARIA.codename]
        )
        organization = cls.template_account.organization
        data_source = m.DataSource.objects.create(name="pyramid", organization=organization)
        cls.source_version = m.SourceVersion.objects.create(data_source=data_source, number=1)
        cls.region = m.OrgUnitType.objects.create(name="Region", organization=organization)
        cls.district = m.OrgUnitType.objects.create(name="District", organization=organization)
        population = m.MetricType.objects.create(account=cls.template_account, code="POP", name="Population")
        AccountSettings.objects.create(
            account=cls.template_account,
            focus_org_unit_type=cls.region,
            intervention_org_unit_type=cls.district,
            default_population=population,
        )
        cls.creator = cls.create_user_with_profile(username="creator", account=cls.template_account)

    def create(self):
        return create_account_in_organization(
            name="workspace",
            source_version=self.source_version,
            creator=self.creator,
            template_account=self.template_account,
        )

    def test_account_settings_are_copied_without_the_default_population(self):
        account = self.create()

        settings = AccountSettings.objects.get(account=account)
        self.assertEqual(settings.focus_org_unit_type, self.region)
        self.assertEqual(settings.intervention_org_unit_type, self.district)
        self.assertIsNone(settings.default_population)

    def test_budget_settings_are_created_with_defaults(self):
        account = self.create()

        budget_settings = BudgetSettings.objects.get(account=account)
        self.assertEqual(budget_settings.local_currency, "USD")
        self.assertEqual(budget_settings.exchange_rate, Decimal("1"))
        self.assertEqual(budget_settings.inflation_rate, Decimal("0.03"))

    def test_intervention_catalogue_is_not_seeded(self):
        account = self.create()

        self.assertFalse(InterventionCategory.objects.filter(account=account).exists())

    def test_empty_account_settings_when_the_template_has_none(self):
        AccountSettings.objects.filter(account=self.template_account).delete()

        account = self.create()

        settings = AccountSettings.objects.get(account=account)
        self.assertIsNone(settings.focus_org_unit_type)
        self.assertIsNone(settings.intervention_org_unit_type)

    def test_account_without_the_snt_module_is_left_untouched(self):
        self.template_account.modules = [MODULE_DEFAULT.codename]
        self.template_account.save()

        account = self.create()

        self.assertFalse(AccountSettings.objects.filter(account=account).exists())
        self.assertFalse(BudgetSettings.objects.filter(account=account).exists())
