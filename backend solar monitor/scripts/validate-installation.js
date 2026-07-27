const fs = require("fs");
const path = require("path");
const { env } = require("../src/config/env");
const { prisma } = require("../src/config/prisma");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const expectedDatabase = decodeURIComponent(
    new URL(env.databaseUrl).pathname.replace(/^\/+/, ""),
  );
  const [database] = await prisma.$queryRaw`
    SELECT
      current_database() AS "database",
      current_schema() AS "schema",
      current_user AS "user",
      role.rolsuper AS "superuser"
    FROM pg_roles AS role
    WHERE role.rolname = current_user
  `;
  const [adminUsers, roles, permissions, hardeningConstraints, brinIndexes] = await Promise.all([
    prisma.usuario.count({ where: { role: { nombre: "ADMIN", activo: true } } }),
    prisma.rol.count({ where: { activo: true } }),
    prisma.permiso.count(),
    prisma.$queryRaw`
      SELECT COUNT(*)::integer AS "count"
      FROM pg_constraint
      WHERE conname LIKE '%_check'
    `,
    prisma.$queryRaw`
      SELECT COUNT(*)::integer AS "count"
      FROM pg_indexes
      WHERE indexdef ILIKE '%USING brin%'
    `,
  ]);

  assert(
    database?.database === expectedDatabase,
    `La base activa (${database?.database}) no coincide con DATABASE_URL (${expectedDatabase}).`,
  );
  assert(adminUsers >= 1, "No existe un administrador activo.");
  assert(roles >= 2, "No se encontraron los roles base.");
  assert(permissions >= 10, "No se cargaron los permisos base.");
  assert(hardeningConstraints[0]?.count >= 8, "No se aplicaron todas las restricciones de hardening.");
  assert(brinIndexes[0]?.count >= 4, "No se aplicaron todos los indices BRIN.");
  if (env.nodeEnv === "production") {
    assert(!database.superuser, "La aplicacion no debe conectarse con un superusuario en produccion.");
    assert(database.user !== "postgres", "La aplicacion no debe usar el usuario postgres en produccion.");
  }

  const backupDirectory = process.env.BACKUP_DIRECTORY?.trim();
  const backupStatus = {
    configured: Boolean(backupDirectory),
    directory: backupDirectory || null,
    exists: backupDirectory ? fs.existsSync(path.resolve(backupDirectory)) : false,
  };

  console.log(JSON.stringify({
    status: "ok",
    database,
    security: {
      applicationUsesSuperuser: Boolean(database.superuser),
      hardeningConstraints: hardeningConstraints[0]?.count ?? 0,
      brinIndexes: brinIndexes[0]?.count ?? 0,
    },
    access: { adminUsers, roles, permissions },
    backup: backupStatus,
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(`[validate:installation] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
