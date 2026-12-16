from django.db import models

from iaso.models.organization import OrganizationFromAccountMixin
from iaso.utils.models.encrypted_text_field import EncryptedTextField


class ImpactProviderConfig(OrganizationFromAccountMixin, models.Model):
    class ProviderKey(models.TextChoices):
        SWISSTPH = "swisstph", "SwissTPH"
        SWISSTPH_EMULATOR = "swisstph_emulator", "SwissTPH emulated"
        IDM = "idm", "IDM"
        FAKE = "fake", "Fake (demo)"

    account = models.OneToOneField(
        "iaso.Account",
        on_delete=models.CASCADE,
        related_name="impact_provider_config",
    )
    provider_key = models.CharField(
        max_length=50,
        choices=ProviderKey.choices,
        help_text="The impact data provider to use for this account.",
    )
    config = models.JSONField(
        default=dict,
        blank=True,
        help_text=(
            "Provider-specific configuration (non-secret). "
            "For database providers: {db_name, db_host, db_port, db_username}."
        ),
    )
    secret = EncryptedTextField(
        blank=True,
        null=True,
        help_text=("Provider secret (password, token, API key). For database providers this is the database password."),
    )

    DEFAULT_CACHE_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days

    cache_ttl_seconds = models.PositiveIntegerField(
        default=DEFAULT_CACHE_TTL_SECONDS,
        help_text="How long impact API responses are cached, in seconds. Default is 7 days (604800).",
    )

    class Meta:
        app_label = "snt_malaria"
        verbose_name = "Impact provider configuration"
        verbose_name_plural = "Impact provider configurations"

    def __str__(self) -> str:
        return f"{self.account.name} - {self.get_provider_key_display()}"
