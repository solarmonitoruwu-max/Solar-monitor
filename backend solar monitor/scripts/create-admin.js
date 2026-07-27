require("dotenv").config();

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");

const passwordSchema = z.string()
  .min(12, "La contrasena debe tener al menos 12 caracteres.")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "La contrasena no puede superar 72 bytes por compatibilidad con bcrypt.",
  );

const adminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

async function createInitialAdmin(client, payload) {
  const parsed = adminSchema.parse(payload);
  const adminRole = await client.rol.findUnique({ where: { nombre: "ADMIN" } });
  if (!adminRole) {
    throw new Error("No existe el rol ADMIN. Ejecuta primero npm run prisma:seed.");
  }

  const existing = await client.usuario.findUnique({
    where: { email: parsed.email },
    include: { role: true },
  });
  if (existing) {
    if (existing.roleId !== adminRole.id) {
      throw new Error("El correo ya pertenece a una cuenta que no es administradora.");
    }
    return {
      status: "exists",
      id: existing.id,
      email: existing.email,
      message: "El administrador ya existe; no se modifico su contrasena.",
    };
  }

  const user = await client.usuario.create({
    data: {
      nombre: parsed.name,
      email: parsed.email,
      password: await bcrypt.hash(parsed.password, 12),
      roleId: adminRole.id,
    },
  });

  return {
    status: "created",
    id: user.id,
    email: user.email,
    message: "Administrador inicial creado correctamente.",
  };
}

async function readPayloadFromStdin() {
  if (process.stdin.isTTY) {
    throw new Error("Envia nombre, correo y contrasena como JSON mediante stdin. Usa el instalador PowerShell.");
  }

  process.stdin.setEncoding("utf8");
  let input = "";
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 16_384) throw new Error("La entrada es demasiado grande.");
  }
  if (!input.trim()) throw new Error("No se recibieron los datos del administrador.");

  try {
    return JSON.parse(input);
  } catch {
    throw new Error("Los datos del administrador no contienen JSON valido.");
  }
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const payload = await readPayloadFromStdin();
    const result = await createInitialAdmin(prisma, payload);
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`[admin:create] ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { adminSchema, createInitialAdmin, readPayloadFromStdin };
