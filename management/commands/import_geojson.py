import json
import logging
import os

from django.contrib.gis.geos import GEOSGeometry
from django.core.management.base import BaseCommand

from iaso.models import OrgUnit
from iaso.utils.gis import simplify_geom


logger = logging.getLogger(__name__)

# FILENAME = "BFA_districts.geojson"
FILE_LOCATION = "pyramids/COD_shp.geojson"


class Command(BaseCommand):
    help = "A v1 script to add the .geojson shapes to the health pyramid"

    def handle(self, *args, **options):
        script_dir = os.path.dirname(os.path.abspath(__file__))
        json_path = os.path.join(script_dir, FILE_LOCATION)
        self.load_json_to_postgis(json_path)

    def load_json_to_postgis(self, json_path):
        with open(json_path) as file:
            data = json.load(file)

        # Add geometries to org units
        for unit in data["features"]:
            source_ref = unit["properties"]["ADM2_ID"]

            try:
                org_unit = OrgUnit.objects.get(source_ref=source_ref)
                # org_unit.geom = MultiPolygon(GEOSGeometry(json.dumps(unit["geometry"])))
                org_unit.geom = GEOSGeometry(json.dumps(unit["geometry"]))
                org_unit.simplified_geom = simplify_geom(org_unit.geom)
                org_unit.save()
                logger.info(f"Successfully parsed geom for source_ref {source_ref}")
            except Exception:
                logger.exception(f"Can't parse geom for source_ref {source_ref}")
