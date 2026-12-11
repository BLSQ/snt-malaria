from iaso.models import Account
from iaso.modules import MODULE_SNT_MALARIA
from plugins.snt_malaria.management.commands.support.intervention_seeder import create_default_budget_settings
from plugins.snt_malaria.models import AccountSettings


def set_up_snt_account(account: Account, template_account: Account):
    """
    Gives a new SNT account its settings, copied from the account it was created from, and default
    budget settings. The intervention catalogue is not seeded.
    """
    if MODULE_SNT_MALARIA.codename not in (account.modules or []):
        return

    template_settings = AccountSettings.objects.filter(account=template_account).first()
    AccountSettings.objects.create(
        account=account,
        focus_org_unit_type=template_settings.focus_org_unit_type if template_settings else None,
        intervention_org_unit_type=template_settings.intervention_org_unit_type if template_settings else None,
        # The default population is a layer of the template account, which the new account can't read.
        default_population=None,
    )
    create_default_budget_settings(account)
