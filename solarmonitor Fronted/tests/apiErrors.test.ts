import assert from "node:assert/strict";
import test from "node:test";
import { connectionErrorMessage, responseErrorMessage } from "../src/services/apiErrors.ts";

test("distingue falta de Internet de un fallo de conexion sin atribuir una causa no comprobada", () => {
  assert.match(connectionErrorMessage(true), /Internet/);
  assert.match(connectionErrorMessage(false), /No pudimos conectar/);
});

test("oculta detalles internos de errores del servicio, incluso si vienen en JSON", () => {
  for (const status of [500, 502, 503, 504, 530]) {
    const message = responseErrorMessage(status, "Prisma: private database host");
    assert.doesNotMatch(message, /Prisma|private|database/);
    assert.match(message, /Vuelve a intentarlo/);
  }
});

test("distingue un login rechazado de una sesion que termino", () => {
  assert.match(responseErrorMessage(401, undefined, true), /datos de acceso/);
  assert.match(responseErrorMessage(401), /sesión terminó/);
});

test("conserva validaciones y explica restricciones y limites", () => {
  assert.equal(responseErrorMessage(400, "Nombre obligatorio"), "Nombre obligatorio");
  assert.match(responseErrorMessage(403), /administrador/);
  assert.match(responseErrorMessage(404), /Actualiza/);
  assert.match(responseErrorMessage(429), /Espera/);
});
