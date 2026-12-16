from iaso.test import IasoMigratorTestCase


class Test0075BackfillImpactProviderConfigOrganization(IasoMigratorTestCase):
    """Impact provider configurations take their account's organization; without one they stay null."""

    migrate_from = ("snt_malaria", "0074_impactproviderconfig_organization")
    migrate_to = ("snt_malaria", "0075_backfill_impactproviderconfig_organization")

    def prepare(self):
        Organization = self.old_state.apps.get_model("iaso", "Organization")
        Account = self.old_state.apps.get_model("iaso", "Account")
        ImpactProviderConfig = self.old_state.apps.get_model("snt_malaria", "ImpactProviderConfig")

        organization = Organization.objects.create(name="Burkina Faso")
        burkina = Account.objects.create(name="burkina", organization=organization)
        no_organization = Account.objects.create(name="no organization")

        ImpactProviderConfig.objects.create(account=burkina, provider_key="fake")
        ImpactProviderConfig.objects.create(account=no_organization, provider_key="fake")

    def test_configs_take_their_account_organization(self):
        ImpactProviderConfig = self.new_state.apps.get_model("snt_malaria", "ImpactProviderConfig")

        self.assertEqual(
            dict(ImpactProviderConfig.objects.values_list("account__name", "organization__name")),
            {"burkina": "Burkina Faso", "no organization": None},
        )
