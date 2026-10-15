import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "check_iteration_outputs", ROOT / ".github/classroom/check_iteration_outputs.py"
)
CHECKS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CHECKS)


def config(backends):
    return {
        "schemaVersion": 1,
        "tribu": "F",
        "frontendUrl": "https://tribu-f.example.com",
        "backends": backends,
    }


def backend(squad):
    return {
        "id": f"squad-{squad}",
        "squad": squad,
        "module": f"Módulo {squad}",
        "baseUrl": f"https://squad-{squad}.example.com",
        "healthPath": "/api/health",
    }


class PreflightContractTests(unittest.TestCase):
    def test_accepts_single_backend_tribu(self):
        self.assertEqual(CHECKS.config_issues(config([backend(2)])), [])

    def test_accepts_multiple_backends(self):
        self.assertEqual(CHECKS.config_issues(config([backend(2)])), [])
        tribe_a = config([backend(3), backend(5)]) | {"tribu": "A"}
        self.assertEqual(CHECKS.config_issues(tribe_a), [])

    def test_rejects_duplicate_backend_identity_and_squad(self):
        duplicate = backend(3)
        issues = CHECKS.config_issues(config([backend(3), duplicate]))
        self.assertTrue(any("id de backend duplicado" in issue for issue in issues))
        self.assertTrue(any("Squad duplicado" in issue for issue in issues))

    def test_rejects_http_and_missing_health_path(self):
        invalid = backend(2) | {"baseUrl": "http://localhost:8080"}
        del invalid["healthPath"]
        issues = CHECKS.config_issues(config([invalid]))
        self.assertTrue(any("baseUrl debe ser HTTPS" in issue for issue in issues))
        self.assertTrue(any("no define healthPath" in issue for issue in issues))

    def test_rejects_backend_squads_from_another_tribe(self):
        issues = CHECKS.config_issues(config([backend(3), backend(5)]))
        self.assertTrue(any("Squads de la Tribu F" in issue for issue in issues))

    def test_requires_a_completed_business_journey_row(self):
        template = "| Paso | Acción de negocio | Ruta | Selector | Estado | Squad | Test |\n| --- | --- | --- | --- | --- | --- | --- |"
        complete = template + "\n| 1 | Registrar solicitud | /solicitudes | `crear-solicitud` | Confirmación visible | Squad 2 | E2E-01 |"
        self.assertFalse(CHECKS.table_has_completed_row(template))
        self.assertTrue(CHECKS.table_has_completed_row(complete))

    def test_ignores_the_example_journey_and_reads_only_control_selectors(self):
        example = "| 1 | Completar con la primera acción | / | Control con identificador estable | Resultado observable | Módulo y Squad | tests/e2e/recorrido-mvp.spec.js |"
        complete = "| 1 | Crear reserva | /reservas | `crear-reserva` | Reserva visible | API Squad 2 | `tests/e2e/recorrido-mvp.spec.js` |"
        self.assertFalse(CHECKS.table_has_completed_row(example))
        self.assertEqual(CHECKS.selectors_from_journey(complete), ["crear-reserva"])

    def test_rejects_invalid_backend_shapes_without_crashing(self):
        malformed = config([backend(2) | {"id": [], "squad": True}])
        issues = CHECKS.config_issues(malformed)
        self.assertTrue(any("id debe ser un texto no vacío" in issue for issue in issues))
        self.assertTrue(any("squad debe ser un entero positivo" in issue for issue in issues))


if __name__ == "__main__":
    unittest.main()
