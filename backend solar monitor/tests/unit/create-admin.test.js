const bcrypt = require("bcryptjs");
const { adminSchema, createInitialAdmin } = require("../../scripts/create-admin");

function createClient({ existing = null, adminRole = { id: "role_admin" } } = {}) {
  return {
    rol: {
      findUnique: jest.fn().mockResolvedValue(adminRole),
    },
    usuario: {
      findUnique: jest.fn().mockResolvedValue(existing),
      create: jest.fn(async ({ data }) => ({ id: "user-1", ...data })),
    },
  };
}

describe("createInitialAdmin", () => {
  test("normaliza el correo y almacena un hash bcrypt", async () => {
    const client = createClient();
    const result = await createInitialAdmin(client, {
      name: "Administrador Solar",
      email: " ADMIN@EXAMPLE.COM ",
      password: "Clave-Segura-2026",
    });

    expect(result.status).toBe("created");
    expect(result.email).toBe("admin@example.com");
    const created = client.usuario.create.mock.calls[0][0].data;
    expect(created.password).not.toBe("Clave-Segura-2026");
    expect(await bcrypt.compare("Clave-Segura-2026", created.password)).toBe(true);
  });

  test("es idempotente y no cambia la contrasena de un administrador existente", async () => {
    const client = createClient({
      existing: {
        id: "admin-1",
        email: "admin@example.com",
        roleId: "role_admin",
        role: { nombre: "ADMIN" },
      },
    });

    const result = await createInitialAdmin(client, {
      name: "Administrador Solar",
      email: "admin@example.com",
      password: "Clave-Segura-2026",
    });

    expect(result.status).toBe("exists");
    expect(client.usuario.create).not.toHaveBeenCalled();
  });

  test("rechaza contrasenas cortas", () => {
    expect(() => adminSchema.parse({
      name: "Administrador",
      email: "admin@example.com",
      password: "corta",
    })).toThrow();
  });

  test("rechaza reutilizar una cuenta operadora como administrador", async () => {
    const client = createClient({
      existing: {
        id: "operator-1",
        email: "user@example.com",
        roleId: "role_operator",
        role: { nombre: "OPERADOR" },
      },
    });

    await expect(createInitialAdmin(client, {
      name: "Administrador",
      email: "user@example.com",
      password: "Clave-Segura-2026",
    })).rejects.toThrow("no es administradora");
  });
});
