from iaso.models import Account
from iaso.test import TestCase
from plugins.snt_malaria.models import ImpactProviderConfig


class ImpactProviderConfigOrganizationTestCase(TestCase):
    def test_config_takes_its_account_organization(self):
        account = Account.objects.create(name="Burkina Faso")

        config = ImpactProviderConfig.objects.create(
            account=account, provider_key=ImpactProviderConfig.ProviderKey.FAKE
        )

        config.refresh_from_db()
        self.assertEqual(config.organization, account.organization)
