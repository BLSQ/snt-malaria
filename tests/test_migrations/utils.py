from iaso.models import Account as CurrentAccount


def create_account(HistoricalAccount, name):
    """
    Migration tests roll back snt_malaria only: iaso stays at its latest schema, where an account needs an
    organization that the historical model may not know about. The current model creates it.
    """
    return HistoricalAccount.objects.get(pk=CurrentAccount.objects.create(name=name).pk)
