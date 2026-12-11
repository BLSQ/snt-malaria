from django.db import migrations


def backfill_impactproviderconfig_organization(apps, schema_editor):
    """Impact provider configurations take their account's organization."""
    Account = apps.get_model("iaso", "Account")
    ImpactProviderConfig = apps.get_model("snt_malaria", "ImpactProviderConfig")

    for account_id, organization_id in Account.objects.exclude(organization_id=None).values_list(
        "id", "organization_id"
    ):
        ImpactProviderConfig.objects.filter(organization_id=None, account_id=account_id).update(
            organization_id=organization_id
        )


class Migration(migrations.Migration):
    dependencies = [
        ("snt_malaria", "0074_impactproviderconfig_organization"),
    ]

    operations = [
        migrations.RunPython(backfill_impactproviderconfig_organization, migrations.RunPython.noop),
    ]
